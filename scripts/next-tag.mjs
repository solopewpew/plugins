// Decides whether this commit gets the tag v<VERSION>:
//   node scripts/next-tag.mjs
// "tag" when no tag has that name and it is above every release tag, "skip"
// when the tag exists (tags never move), and a failure when VERSION is below
// the newest release tag. In GitHub Actions it writes `action` and `tag` to
// the step's outputs.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RELEASE_TAG = /^v(\d+)\.(\d+)\.(\d+)$/;

/** @param {string} a @param {string} b tags such as v1.2.3 */
export function compareTags(a, b) {
  const [x, y] = [a, b].map((tag) => tag.match(RELEASE_TAG).slice(1).map(Number));
  for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/**
 * @param {string} version VERSION's content, such as 1.2.3
 * @param {string[]} tags every tag in the repo
 * @returns {{ action: 'tag' | 'skip' | 'refuse', tag: string, reason: string }}
 */
export function decideTag(version, tags) {
  const tag = `v${version}`;
  if (!RELEASE_TAG.test(tag)) return { action: 'refuse', tag, reason: `VERSION ${JSON.stringify(version)} is not a version such as 1.2.3.` };
  if (tags.includes(tag)) return { action: 'skip', tag, reason: `${tag} exists already. Tags never move: raise VERSION for a new release.` };
  const newest = tags.filter((t) => RELEASE_TAG.test(t)).sort(compareTags).at(-1);
  if (newest && compareTags(tag, newest) < 0) return { action: 'refuse', tag, reason: `VERSION ${version} is below the newest release, ${newest}. Raise it above ${newest}.` };
  return { action: 'tag', tag, reason: newest ? `${tag} follows ${newest}.` : `${tag} is the first release.` };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
  const version = readFileSync(join(root, 'VERSION'), 'utf8').trim();
  const tags = execFileSync('git', ['tag', '--list'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  const { action, tag, reason } = decideTag(version, tags);
  console.log(action === 'refuse' ? `::error::${reason}` : reason);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `action=${action}\ntag=${tag}\n`);
  if (action === 'refuse') process.exit(1);
}
