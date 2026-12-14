#!/usr/bin/env node
/**
 * FreshPick test orchestrator.
 *
 * Runs the suite registry sequentially, provisioning the disposable
 * PostgreSQL database, applying migrations, managing the built server and
 * printing a pass/fail summary. It never reads or rewrites `.env`: every
 * child process receives an explicit test environment.
 *
 *   node scripts/run-tests.mjs                    # everything
 *   node scripts/run-tests.mjs --only=db,unit     # selected suites
 *   node scripts/run-tests.mjs --skip=e2e,visual  # everything else
 *   node scripts/run-tests.mjs --list
 */

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

const TEST_DATABASE = 'freshpick_test';
const DEFAULT_LOCAL_PORT = '5433';
const DEFAULT_APP_PORT = process.env.TEST_APP_PORT || '3100';

const args = process.argv.slice(2);
const option = (name) => {
  const hit = args.find((arg) => arg.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3).split(',').map((value) => value.trim()).filter(Boolean) : [];
};

const only = option('only');
const skip = new Set(option('skip'));
const sourceEnv = { ...process.env };

function fail(message) {
  console.error(`\n[test] ${message}`);
  process.exit(1);
}

function isLocalHost(hostname) {
  return ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname);
}

function testDatabaseUrl() {
  const explicit = process.env.TEST_DATABASE_URL;
  if (explicit) return new URL(explicit);
  // CI may already point DATABASE_URL at the dedicated postgres service.
  if (process.env.CI && process.env.DATABASE_URL) {
    const candidate = new URL(process.env.DATABASE_URL);
    if (candidate.pathname === `/${TEST_DATABASE}`) return candidate;
  }
  const port = process.env.TEST_DB_PORT || DEFAULT_LOCAL_PORT;
  return new URL(`postgresql://postgres:postgres@localhost:${port}/${TEST_DATABASE}?schema=public`);
}

const databaseUrl = testDatabaseUrl();
if (!isLocalHost(databaseUrl.hostname) || databaseUrl.pathname !== `/${TEST_DATABASE}`) {
  fail(`Refusing to run database suites against ${databaseUrl.host}. Expected localhost/${TEST_DATABASE}.`);
}

const plainDatabaseUrl = (url) => {
  const copy = new URL(url.toString());
  copy.search = '';
  return copy.toString();
};

const adminUrl = new URL(databaseUrl.toString());
adminUrl.pathname = '/postgres';
adminUrl.search = '';

function dockerPsql(args, database = TEST_DATABASE, input) {
  if (process.env.CI) fail('psql is required to provision the test database.');
  const result = spawnSync(
    'docker',
    ['compose', 'exec', '-T', 'postgres', 'psql', '-U', 'postgres', '-d', database, '-v', 'ON_ERROR_STOP=1', ...args],
    { stdio: input ? ['pipe', 'inherit', 'inherit'] : 'inherit', input },
  );
  if (result.status !== 0) fail('psql is unavailable and the Docker fallback failed.');
}

function psqlFile(file) {
  const binary = spawnSync('psql', ['--version'], { encoding: 'utf8' });
  if (binary.error) return dockerPsql([], TEST_DATABASE, readFileSync(file));
  const result = spawnSync('psql', [plainDatabaseUrl(databaseUrl), '-v', 'ON_ERROR_STOP=1', '-f', file], { stdio: 'inherit' });
  if (result.status !== 0) fail(`psql failed: ${file}`);
}

function psqlSql(sql, url = plainDatabaseUrl(adminUrl)) {
  const binary = spawnSync('psql', ['--version'], { encoding: 'utf8' });
  if (binary.error) return dockerPsql(['-c', sql], 'postgres');
  const result = spawnSync('psql', [url, '-v', 'ON_ERROR_STOP=1', '-c', sql], { stdio: 'inherit' });
  if (result.status !== 0) fail(`psql failed: ${sql}`);
}

function run(command, extraEnv = {}, allowFailure = false) {
  const result = spawnSync(command, {
    shell: true,
    stdio: 'inherit',
    env: { ...sourceEnv, ...testEnv(), ...extraEnv },
  });
  if (result.status !== 0 && !allowFailure) {
    throw new Error(`Command failed (${result.status}): ${command}`);
  }
  return result.status ?? 1;
}

function testEnv() {
  return {
    DATABASE_URL: databaseUrl.toString(),
    TEST_DATABASE_URL: databaseUrl.toString(),
    JWT_SECRET: 'test_jwt_secret_that_is_long_enough_for_tests',
    NODE_ENV: 'test',
    DELIVERY_FEE_LKR: '5',
    DELIVERY_FREE_ABOVE_LKR: '50',
    NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${DEFAULT_APP_PORT}`,
    FRONTEND_URL: `http://127.0.0.1:${DEFAULT_APP_PORT}`,
    MCP_ALLOWED_ORIGINS: `http://127.0.0.1:${DEFAULT_APP_PORT}`,
    FRESHPICK_VISUAL_FIXTURES: '1',
    FRESHPICK_E2E_FIXTURES: '1',
    E2E_FIXTURE_PASSWORD: 'E2eFixtureOnly123!',
    VISUAL_LOGIN: 'visual-review@example.invalid',
    VISUAL_PASSWORD: 'VisualFixtureOnly123!',
    VISUAL_BASE_URL: `http://127.0.0.1:${DEFAULT_APP_PORT}`,
  };
}

function ensureDatabase() {
  const exists = spawnSync('psql', [plainDatabaseUrl(adminUrl), '-tAc', `SELECT 1 FROM pg_database WHERE datname='${TEST_DATABASE}'`], {
    encoding: 'utf8',
  });
  if (exists.status !== 0) {
    fail(`Cannot reach the test PostgreSQL server at ${adminUrl.host}. Start it with "npm run db:up" or set TEST_DATABASE_URL.`);
  }
  if (exists.stdout.trim() !== '1') {
    console.log(`[test] Creating database ${TEST_DATABASE} on ${adminUrl.host}`);
    psqlSql(`CREATE DATABASE "${TEST_DATABASE}"`);
  }
}

function migrate(schema = 'public') {
  const url = new URL(databaseUrl.toString());
  if (schema !== 'public') url.searchParams.set('schema', schema);
  run('npx prisma migrate deploy', { DATABASE_URL: url.toString() });
  return url;
}

function ensureBuild() {
  if (!existsSync('.next/BUILD_ID')) {
    console.log('[test] No production build found; building first.');
    ensureDatabase();
    migrate();
    run('npm run build', { NODE_ENV: 'production' });
  }
}

function withServer(callback) {
  const port = DEFAULT_APP_PORT;
  const baseUrl = `http://127.0.0.1:${port}`;
  ensureBuild();
  console.log(`[test] Starting built app on ${baseUrl}`);
  const server = spawn('npm', ['start', '--', '--hostname', '127.0.0.1', '--port', port], {
    shell: true,
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...sourceEnv, ...testEnv(), NODE_ENV: 'production', PORT: port },
  });
  let log = '';
  server.stdout?.on('data', (chunk) => { log += chunk.toString(); });
  server.stderr?.on('data', (chunk) => { log += chunk.toString(); });

  const stop = () => {
    try { process.kill(-server.pid, 'SIGTERM'); } catch { /* already gone */ }
  };

  return (async () => {
    const deadline = Date.now() + 180_000;
    let ready = false;
    while (Date.now() < deadline) {
      if (server.exitCode !== null) break;
      try {
        const response = await fetch(`${baseUrl}/api/orders`, { redirect: 'manual' });
        if (response.status < 500) { ready = true; break; }
      } catch { /* not listening yet */ }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    if (!ready) {
      console.error(log.slice(-8000));
      stop();
      fail('The built app did not become ready.');
    }
    try {
      return await callback({ baseUrl, stop });
    } finally {
      stop();
    }
  })();
}

const suites = [
  {
    name: 'static',
    label: 'Lint, types, route conflicts and jobs bundle',
    run: () => run('npm run test:static'),
  },
  {
    name: 'release',
    label: 'node:test probe and script suites',
    run: () => run('npm run test:release'),
  },
  {
    name: 'unit',
    label: 'Jest node suites (api, lib, ui source, root)',
    run: () => run('npm run test:node -- --runInBand'),
  },
  {
    name: 'components',
    label: 'Jest jsdom component and hook suites',
    run: () => run('npm run test:components'),
  },
  {
    name: 'db',
    label: 'Migrations, discovery seed idempotency and DB constraints',
    run: () => {
      ensureDatabase();
      migrate();
      psqlFile('prisma/seeds/freshpick-discovery.sql');
      psqlFile('prisma/seeds/freshpick-discovery.sql');
      run('node scripts/verify-discovery-seed.mjs');
      run('node scripts/verify-live-vendors.mjs');
      run('node scripts/verify-data-community-growth.mjs');
      run('node scripts/verify-growth-integrity.cjs');
      run('node scripts/check-platform-readiness.cjs --schema-only');
    },
  },
  {
    name: 'checkout-db',
    label: 'Isolated checkout/stock/subscription integrity',
    run: () => {
      ensureDatabase();
      const schema = `checkout_test_${Date.now()}`;
      const url = migrate(schema);
      const checkoutUrl = new URL(url.toString());
      checkoutUrl.searchParams.set('schema', schema);
      run('node scripts/verify-checkout-integrity.cjs', {
        DATABASE_URL: checkoutUrl.toString(),
        CHECKOUT_TEST_DATABASE_URL: checkoutUrl.toString(),
      });
    },
  },
  {
    name: 'build',
    label: 'Production build against the test database',
    run: () => {
      ensureDatabase();
      migrate();
      run('npm run build', { NODE_ENV: 'production' });
    },
  },
  {
    name: 'smoke',
    label: 'HTTP smoke suite against the built app',
    run: () => withServer(({ baseUrl }) => run('npx jest --config jest.config.json --testPathPattern=smoke --runInBand', { BASE_URL: baseUrl })),
  },
  {
    name: 'http',
    label: 'Discovery HTTP probes against the built app',
    run: () => withServer(({ baseUrl }) => run(`node scripts/check-discovery-http.cjs ${baseUrl}`)),
  },
  {
    name: 'e2e',
    label: 'Playwright browser journeys',
    run: () => {
      ensureDatabase();
      migrate();
      run('node scripts/e2e-seed.mjs');
      ensureBuild();
      run('npx playwright test');
    },
  },
  {
    name: 'visual',
    label: 'Responsive visual audit scripts',
    run: () => {
      ensureDatabase();
      migrate();
      run('node scripts/visual-review-seed.mjs');
      return withServer(async ({ baseUrl }) => {
        run('node scripts/breakfast-trail-browser.mjs', { VISUAL_BASE_URL: baseUrl });
        run('node scripts/editorial-sync-browser.mjs', { VISUAL_BASE_URL: baseUrl });
        run('node scripts/seo-browser-audit.mjs', { VISUAL_BASE_URL: baseUrl });
        run('node scripts/visual-review.mjs', { VISUAL_BASE_URL: baseUrl });
      });
    },
  },
  {
    name: 'audit',
    label: 'Production dependency audit (report)',
    allowFailure: true,
    run: () => run('npm audit --omit=dev --audit-level=high', {}, true),
  },
];

const selected = suites.filter((suite) => (only.length === 0 || only.includes(suite.name)) && !skip.has(suite.name));

if (args.includes('--list')) {
  console.log('Suites:');
  for (const suite of suites) console.log(`  ${suite.name.padEnd(12)} ${suite.label}`);
  process.exit(0);
}

if (only.length && selected.length === 0) {
  fail(`No suites matched --only=${only.join(',')}. Use --list to see names.`);
}

const results = [];
let failed = false;

for (const suite of selected) {
  console.log(`\n[test] === ${suite.name}: ${suite.label} ===`);
  const started = performance.now();
  try {
    await suite.run();
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    results.push({ name: suite.name, status: 'pass', seconds });
    console.log(`[test] PASS ${suite.name} (${seconds}s)`);
  } catch (error) {
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    results.push({ name: suite.name, status: suite.allowFailure ? 'warn' : 'fail', seconds, error: String(error?.message || error) });
    console.error(`[test] ${suite.allowFailure ? 'WARN' : 'FAIL'} ${suite.name} (${seconds}s)`);
    if (!suite.allowFailure) failed = true;
  }
}

console.log('\n[test] Summary');
console.log('[test] ------------------------------------------');
for (const result of results) {
  const status = result.status === 'pass' ? 'PASS' : result.status === 'warn' ? 'WARN' : 'FAIL';
  console.log(`[test] ${status.padEnd(4)} ${result.name.padEnd(12)} ${result.seconds}s`);
}
const skipped = suites.filter((suite) => !selected.includes(suite)).map((suite) => suite.name);
if (skipped.length) console.log(`[test] SKIP ${skipped.join(', ')}`);

process.exit(failed ? 1 : 0);
