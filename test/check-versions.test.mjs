import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkVersions } from '../scripts/check-versions.mjs';

const repo = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const copies = [];
after(() => copies.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

// A copy of the files the check reads, so each test can change one.
function copy() {
  const dir = mkdtempSync(join(tmpdir(), 'solopewpew-versions-'));
  copies.push(dir);
  for (const path of ['VERSION', 'plugins/solopewpew/.claude-plugin/plugin.json', 'openai/plugin.json', '.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json']) {
    cpSync(join(repo, path), join(dir, path), { recursive: true });
  }
  return dir;
}

function edit(dir, path, change) {
  const data = JSON.parse(readFileSync(join(dir, path), 'utf8'));
  change(data);
  writeFileSync(join(dir, path), JSON.stringify(data));
}

test('the repo as committed agrees on one version', () => {
  const { version, problems } = checkVersions(repo);
  assert.deepEqual(problems, []);
  assert.equal(version, readFileSync(join(repo, 'VERSION'), 'utf8').trim());
});

test('a manifest at another version fails', () => {
  for (const manifest of ['plugins/solopewpew/.claude-plugin/plugin.json', 'openai/plugin.json']) {
    const dir = copy();
    edit(dir, manifest, (data) => { data.version = '9.9.9'; });
    const { problems } = checkVersions(dir);
    assert.equal(problems.length, 1, manifest);
    assert.match(problems[0], new RegExp(`^${manifest.replace(/[.]/g, '\\.')} has version "9\\.9\\.9"`));
  }
});

test('VERSION that is not one x.y.z fails', () => {
  for (const text of ['1.2\n', 'v1.2.3\n', '1.2.3\n1.2.4\n', '']) {
    const dir = copy();
    writeFileSync(join(dir, 'VERSION'), text);
    assert.match(checkVersions(dir).problems.join('\n'), /VERSION must hold one version/, JSON.stringify(text));
  }
});

test('a marketplace entry with its own version or another source fails', () => {
  let dir = copy();
  edit(dir, '.claude-plugin/marketplace.json', (data) => { data.plugins[0].version = '0.1.0'; });
  assert.match(checkVersions(dir).problems.join('\n'), /sets a version on the solopewpew entry/);

  dir = copy();
  edit(dir, '.agents/plugins/marketplace.json', (data) => { data.plugins[0].source.path = './plugins/other'; });
  assert.match(checkVersions(dir).problems.join('\n'), /must list the solopewpew plugin with the source \.\/plugins\/solopewpew/);
});

test('a release tag must be VERSION\'s tag', () => {
  const { version } = checkVersions(repo);
  assert.deepEqual(checkVersions(repo, `v${version}`).problems, []);
  assert.match(checkVersions(repo, 'v0.0.1').problems.join('\n'), /not v0\.0\.1/);
});
