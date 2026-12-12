// Checks that VERSION, both manifests and both marketplaces agree:
//   node scripts/check-versions.mjs [v<version>]
// With a tag, it also fails unless VERSION is that tag's version. In GitHub
// Actions it writes the version to the step's `version` output.
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PLUGIN = 'solopewpew';
export const SOURCE = `./plugins/${PLUGIN}`;
const MANIFESTS = [`plugins/${PLUGIN}/.claude-plugin/plugin.json`, 'openai/plugin.json'];
const MARKETPLACES = [
  ['.claude-plugin/marketplace.json', (source) => source],
  ['.agents/plugins/marketplace.json', (source) => (source?.source === 'local' ? source.path : undefined)],
];

/**
 * @param {string} root the repo's folder
 * @param {string} [tag] the tag being released, such as v1.2.3
 * @returns {{ version: string | undefined, problems: string[] }}
 */
export function checkVersions(root, tag) {
  const problems = [];
  const read = (path) => {
    try {
      return JSON.parse(readFileSync(join(root, path), 'utf8'));
    } catch (error) {
      problems.push(`${path} can't be read as JSON (${error.code ?? error.message}).`);
      return undefined;
    }
  };

  let version;
  try {
    version = readFileSync(join(root, 'VERSION'), 'utf8');
  } catch (error) {
    problems.push(`VERSION can't be read (${error.code ?? error.message}).`);
  }
  if (version !== undefined) {
    if (!/^\d+\.\d+\.\d+\n?$/.test(version)) {
      problems.push(`VERSION must hold one version such as 1.2.3 and nothing else, not ${JSON.stringify(version)}.`);
      version = undefined;
    } else {
      version = version.trim();
    }
  }

  for (const path of MANIFESTS) {
    const manifest = read(path);
    if (manifest && version && manifest.version !== version) {
      problems.push(`${path} has version ${JSON.stringify(manifest.version)}, but VERSION is ${version}. Raise them together.`);
    }
  }

  // The marketplaces install the plugin folder of the same commit, and Claude
  // Code takes the version from the plugin's own manifest, so an entry names
  // no version of its own.
  for (const [path, sourcePath] of MARKETPLACES) {
    const marketplace = read(path);
    if (marketplace === undefined) continue;
    const entry = Array.isArray(marketplace.plugins) ? marketplace.plugins.find((plugin) => plugin?.name === PLUGIN) : undefined;
    if (!entry) {
      problems.push(`${path} doesn't list the ${PLUGIN} plugin.`);
      continue;
    }
    const found = sourcePath(entry.source);
    if (found !== SOURCE) problems.push(`${path} must list the ${PLUGIN} plugin with the source ${SOURCE}, not ${JSON.stringify(entry.source)}.`);
    if ('version' in entry) problems.push(`${path} sets a version on the ${PLUGIN} entry; the plugin's manifest gives it. Remove it.`);
  }

  if (tag !== undefined && version && tag !== `v${version}`) problems.push(`VERSION is ${version}, so its tag is v${version}, not ${tag}.`);
  return { version, problems };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
  const { version, problems } = checkVersions(root, process.argv[2]);
  for (const problem of problems) console.log(`::error::${problem}`);
  if (problems.length) process.exit(1);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
  console.log(`VERSION and both manifests are at ${version}, and both marketplaces list ${SOURCE}.`);
}
