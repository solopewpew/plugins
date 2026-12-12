import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { buildZip } from '../scripts/build-zip.mjs';

const repo = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const dirs = [];
after(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function temp(prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}

// A throwaway git repo holding this repo's package files, committed once.
function fixture() {
  const dir = temp('solopewpew-zip-repo-');
  for (const path of ['VERSION', 'openai', 'plugins', 'evals']) cpSync(join(repo, path), join(dir, path), { recursive: true });
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'core.autocrlf=false', ...args], { cwd: dir, stdio: 'pipe' });
  git('init', '-q');
  git('add', '-A');
  git('commit', '-q', '-m', 'Fixture');
  return { dir, git };
}

function walk(dir, base = dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path, base) : [relative(base, path).split('\\').join('/')];
  });
}

// Reads a zip's entries with Node alone: the central directory, then each
// entry's data, stored or deflated.
function readZip(file) {
  const buf = readFileSync(file);
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(end + 10);
  let at = buf.readUInt32LE(end + 16);
  const entries = new Map();
  for (let i = 0; i < count; i += 1) {
    assert.equal(buf.readUInt32LE(at), 0x02014b50);
    const method = buf.readUInt16LE(at + 10);
    const size = buf.readUInt32LE(at + 20);
    const nameLength = buf.readUInt16LE(at + 28);
    const extraLength = buf.readUInt16LE(at + 30);
    const commentLength = buf.readUInt16LE(at + 32);
    const local = buf.readUInt32LE(at + 42);
    const name = buf.subarray(at + 46, at + 46 + nameLength).toString('utf8');
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    if (!name.endsWith('/')) entries.set(name, method === 8 ? inflateRawSync(raw) : Buffer.from(raw));
    at += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

test('the zip is openai/ plus the plugin folder\'s skills, README and licence, byte for byte', () => {
  const { dir } = fixture();
  const out = join(temp('solopewpew-zip-out-'), 'package.zip');
  const { zip, version } = buildZip({ root: dir, out });
  assert.equal(version, readFileSync(join(repo, 'VERSION'), 'utf8').trim());

  const want = new Map();
  for (const file of walk(join(dir, 'openai'))) want.set(file, readFileSync(join(dir, 'openai', file)));
  for (const file of walk(join(dir, 'plugins/solopewpew/skills'))) want.set(`skills/${file}`, readFileSync(join(dir, 'plugins/solopewpew/skills', file)));
  for (const file of ['README.md', 'LICENSE']) want.set(file, readFileSync(join(dir, 'plugins/solopewpew', file)));

  const got = readZip(zip);
  assert.deepEqual([...got.keys()].sort(), [...want.keys()].sort());
  for (const [file, bytes] of want) assert.ok(got.get(file).equals(bytes), `${file} differs`);
  assert.ok(got.get('mcp.json').equals(readFileSync(join(dir, 'openai/mcp.json'))));
  assert.ok(got.get('plugin.json').equals(readFileSync(join(dir, 'openai/plugin.json'))));
});

test('the zip holds nothing only Claude reads', () => {
  const { dir } = fixture();
  const { zip } = buildZip({ root: dir, out: join(temp('solopewpew-zip-out-'), 'package.zip') });
  for (const name of readZip(zip).keys()) {
    assert.doesNotMatch(name, /(^|\/)\.claude-plugin\//, name);
    assert.notEqual(name, '.mcp.json');
    assert.doesNotMatch(name, /^evals\//, name);
  }
});

test('uncommitted changes never reach the zip', () => {
  const { dir } = fixture();
  writeFileSync(join(dir, 'plugins/solopewpew/README.md'), 'Changed after the commit.\n');
  writeFileSync(join(dir, 'openai/extra.txt'), 'Not committed.\n');
  const { zip } = buildZip({ root: dir, out: join(temp('solopewpew-zip-out-'), 'package.zip') });
  const got = readZip(zip);
  assert.ok(got.get('README.md').equals(readFileSync(join(repo, 'plugins/solopewpew/README.md'))));
  assert.equal(got.has('extra.txt'), false);
});

test('a Claude-only file committed in openai/ is refused', () => {
  for (const path of ['openai/.mcp.json', 'openai/.claude-plugin/plugin.json', 'openai/evals/case/prompt.md']) {
    const { dir, git } = fixture();
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), '{}\n');
    git('add', '-A');
    git('commit', '-q', '-m', 'Add a Claude-only file');
    assert.throws(() => buildZip({ root: dir, out: join(temp('solopewpew-zip-out-'), 'package.zip') }), /Claude-only files/, path);
  }
});

test('a ref that is not a commit is refused', () => {
  const { dir } = fixture();
  assert.throws(() => buildZip({ root: dir, ref: 'v9.9.9', out: join(temp('solopewpew-zip-out-'), 'package.zip') }), /v9\.9\.9 is not a commit or tag/);
});
