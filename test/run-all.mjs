/**
 * Build, then every test of the project. Stops at the first failing suite.
 *
 *   node test/run-all.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const py = process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python';
if (!existsSync(py)) {
  console.error('No .venv: create it with uv (see README, Commands).');
  process.exit(1);
}
const steps = [
  ['manifests', py, ['-I', '-X', 'utf8', 'tools/manifest.py', 'verify']],
  ['build', process.execPath, ['build.mjs']],
  ['figure 1.4 (a)', process.execPath, ['test/fig-1-4a.mjs']],
  ['lecture 1', process.execPath, ['test/lecture-1.mjs']],
  ['lecture 2', process.execPath, ['test/lecture-2.mjs']],
  ['lecture 2 stages', process.execPath, ['test/lecture-2-stages.mjs']],
  ['lecture 3', process.execPath, ['test/lecture-3.mjs']],
  ['lecture 3 stages', process.execPath, ['test/lecture-3-stages.mjs']],
  ['lecture 4', process.execPath, ['test/lecture-4.mjs']],
  ['start page', process.execPath, ['test/start.mjs']],
  ['oracle 1.4 (a)', py, ['-I', '-X', 'utf8', 'test/oracle_plate.py']],
];
for (const [name, cmd, args] of steps) {
  console.log(`--- ${name}`);
  try {
    execFileSync(cmd, args, { stdio: 'inherit' });
  } catch {
    console.error(`FAILED: ${name}`);
    process.exit(1);
  }
}
console.log('all suites passed');
