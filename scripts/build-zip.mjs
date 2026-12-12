// Builds ChatGPT's package from a commit or tag:
//   node scripts/build-zip.mjs [<ref>] [<out.zip>]
// The zip's root is openai/ (plugin.json, mcp.json, assets/), with the Claude
// plugin folder's skills/, README.md and LICENSE beside it, and nothing else
// of Claude's. Every file comes from <ref> byte for byte (default HEAD), so
// uncommitted changes never reach the package. The default output is
// dist/solopewpew-<version>.zip. In GitHub Actions it writes the path to the
// step's `zip` output.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN_DIR = 'plugins/solopewpew';
const SHARED_FILES = ['README.md', 'LICENSE'];
// Claude-only names that must never reach ChatGPT's package root.
const CLAUDE_ONLY = new Set(['.claude-plugin', '.mcp.json', 'evals']);

/**
 * @param {{ root: string, ref?: string, out?: string }} options
 * @returns {{ zip: string, version: string, files: string[] }}
 */
export function buildZip({ root, ref = 'HEAD', out }) {
  const git = (args, env) => execFileSync('git', args, { cwd: root, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let commit;
  try {
    commit = git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]).trim();
  } catch {
    throw new Error(`${ref} is not a commit or tag in this repo.`);
  }
  const version = git(['show', `${commit}:VERSION`]).trim();
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`VERSION at ${ref} is not a version such as 1.2.3.`);

  const openaiFiles = git(['ls-tree', '-r', '--name-only', `${commit}:openai`]).split('\n').filter(Boolean);
  const stray = openaiFiles.filter((file) => CLAUDE_ONLY.has(file.split('/')[0]));
  if (stray.length) throw new Error(`openai/ holds Claude-only files, which ChatGPT's package must not carry: ${stray.join(', ')}.`);
  for (const file of ['plugin.json', 'mcp.json']) {
    if (!openaiFiles.includes(file)) throw new Error(`openai/${file} is missing at ${ref}.`);
  }

  const zip = resolve(root, out ?? join('dist', `solopewpew-${version}.zip`));
  mkdirSync(dirname(zip), { recursive: true });
  // A separate index, so the working tree and the real index stay as they are.
  const work = mkdtempSync(join(tmpdir(), 'solopewpew-zip-'));
  try {
    const env = { GIT_INDEX_FILE: join(work, 'index') };
    git(['read-tree', `${commit}:openai`], env);
    git(['read-tree', `--prefix=skills/`, `${commit}:${PLUGIN_DIR}/skills`], env);
    for (const file of SHARED_FILES) {
      const blob = git(['rev-parse', '--verify', `${commit}:${PLUGIN_DIR}/${file}`]).trim();
      git(['update-index', '--add', '--cacheinfo', `100644,${blob},${file}`], env);
    }
    const tree = git(['write-tree'], env).trim();
    // git archive applies line-ending conversion from the local git config,
    // such as Git for Windows' core.autocrlf=true; the package must hold the
    // committed bytes.
    git(['-c', 'core.autocrlf=false', '-c', 'core.eol=lf', 'archive', '--format=zip', '-o', zip, tree]);
    const files = git(['ls-tree', '-r', '--name-only', tree]).split('\n').filter(Boolean);
    return { zip, version, files };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
  try {
    const { zip, version, files } = buildZip({ root, ref: process.argv[2], out: process.argv[3] });
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `zip=${zip}\n`);
    console.log(`Built ${zip} for version ${version}, with ${files.length} files:`);
    for (const file of files) console.log(`  ${file}`);
  } catch (error) {
    console.log(`::error::${error.stderr?.toString().trim() || error.message}`);
    process.exit(1);
  }
}
