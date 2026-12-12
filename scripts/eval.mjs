// Runs the skill's test cases with Claude Code:
//   node scripts/eval.mjs [claude plugin eval options, such as --model haiku]
// claude plugin eval reads cases only from inside the plugin folder, and the
// cases must not ship with the plugin, so they are joined in a temporary copy.
// Each case also runs without the plugin, so the report shows what it adds.
// Results go to evals/results/<time>/.
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const work = mkdtempSync(join(tmpdir(), 'solopewpew-eval-'));
let status = 1;
try {
  const plugin = join(work, 'solopewpew');
  cpSync(join(root, 'plugins', 'solopewpew'), plugin, { recursive: true });
  cpSync(join(root, 'evals'), join(plugin, 'evals'), { recursive: true, filter: (source) => !source.startsWith(join(root, 'evals', 'results')) });

  const out = join(root, 'evals', 'results', new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z'));
  mkdirSync(out, { recursive: true });
  const result = spawnSync('claude', [
    'plugin', 'eval', plugin, '--no-publish', '--trust-plugin',
    '--output-dir', out, '--report', join(out, 'report.html'), '--json', join(out, 'result.json'),
    ...process.argv.slice(2),
  ], { stdio: 'inherit' });
  status = result.status ?? 1;
  console.log(`Results: ${out}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
process.exit(status);
