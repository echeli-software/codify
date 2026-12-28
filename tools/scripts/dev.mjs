// `pnpm dev`: databases, API, admin and student together. Prints the list of
// addresses once all three apps answer, so it isn't lost in the build output.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const fileEnv = existsSync('.env')
  ? parseEnv(readFileSync('.env', 'utf8'))
  : {};
const apiPort = process.env.API_PORT ?? fileEnv.API_PORT ?? '3000';

const services = [
  { name: 'Student', url: 'http://localhost:4201' },
  { name: 'Admin', url: 'http://localhost:4202' },
  {
    name: 'API',
    url: `http://localhost:${apiPort}/api`,
    probe: `http://localhost:${apiPort}/api/health`,
  },
];
const SLOW_START_MS = 120_000;

/** Any HTTP answer counts, or only a successful one with `okOnly`. */
async function answers({ url, probe = url }, okOnly = true) {
  try {
    const res = await fetch(probe, { signal: AbortSignal.timeout(2000) });
    return okOnly ? res.ok : true;
  } catch {
    return false;
  }
}

function printUrls(title, list) {
  const lines = list.map(({ name, url }) => `    ${name.padEnd(9)}${url}`);
  console.log(`\n  ${title}\n\n${lines.join('\n')}\n`);
}

const busy = [];
for (const service of services) {
  if (await answers(service, false)) busy.push(service);
}
if (busy.length) {
  printUrls('Already in use. Stop these first, then run pnpm dev again:', busy);
  process.exit(1);
}

const db = spawnSync('pnpm', ['db:up'], { stdio: 'inherit' });
if (db.status !== 0) process.exit(db.status ?? 1);

// Nx's full-screen view would hide the list, so it is off here.
const nx = spawn(
  'pnpm',
  [
    'exec',
    'nx',
    'run-many',
    '-t',
    'serve',
    '--projects=api,admin,student',
    '--parallel=3',
  ],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      NX_IGNORE_UNSUPPORTED_TS_SETUP: 'true',
      NX_TUI: 'false',
    },
  },
);
// Ctrl+C already reaches Nx through the terminal: wait for it to close the apps.
process.on('SIGINT', () => {});
process.on('SIGTERM', () => nx.kill('SIGTERM'));
nx.on('exit', (code) => process.exit(code ?? 0));

const startedAt = Date.now();
let warned = false;
for (;;) {
  const up = await Promise.all(services.map((service) => answers(service)));
  if (up.every(Boolean)) break;
  if (!warned && Date.now() - startedAt > SLOW_START_MS) {
    warned = true;
    printUrls(
      'Still waiting for (check the output above for errors):',
      services.filter((_, i) => !up[i]),
    );
  }
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
printUrls('Codify is running (Ctrl+C to stop):', services);
