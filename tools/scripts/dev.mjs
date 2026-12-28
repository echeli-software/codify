// `pnpm dev`: databases, API, admin and student together, in Nx's task list
// (pick an app there to read its log). The list can only show target names, so
// each app has a target named after its address that runs its `serve`.
import { spawn, spawnSync } from 'node:child_process';

const services = [
  { name: 'Student', url: 'http://localhost:4201' },
  { name: 'Admin', url: 'http://localhost:4202' },
  { name: 'API', url: 'http://localhost:3000/api/health' },
];

/** Any HTTP answer, or a server too busy to answer in time, holds the port. */
async function inUse({ url }) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(2000) });
    return true;
  } catch (err) {
    return err.name === 'TimeoutError';
  }
}

const checks = await Promise.all(services.map(inUse));
const busy = services.filter((_, i) => checks[i]);
if (busy.length) {
  const lines = busy.map(({ name, url }) => `    ${name.padEnd(9)}${url}`);
  console.log(
    `\n  Already in use. Stop these first, then run pnpm dev again:\n\n${lines.join('\n')}\n`,
  );
  process.exit(1);
}

const db = spawnSync('pnpm', ['db:up'], { stdio: 'inherit' });
if (db.status !== 0) process.exit(db.status ?? 1);

const targets = services.map(({ url }) => url);
const nx = spawn(
  'pnpm',
  ['exec', 'nx', 'run-many', '-t', ...targets, '--parallel=3'],
  {
    stdio: 'inherit',
    env: { ...process.env, NX_IGNORE_UNSUPPORTED_TS_SETUP: 'true' },
  },
);
// Ctrl+C already reaches Nx through the terminal: wait for it to close the apps.
process.on('SIGINT', () => undefined);
process.on('SIGTERM', () => nx.kill('SIGTERM'));
nx.on('exit', (code) => process.exit(code ?? 0));
