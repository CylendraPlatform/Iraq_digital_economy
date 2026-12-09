/**
 * Boots `netlify dev` against a hermetic copy of the project so the Netlify
 * runtime integration suite runs with known credentials.
 *
 * Why this exists instead of just exporting environment variables:
 *
 *   `netlify dev` resolves environment variables differently for the two
 *   runtimes. Node Functions honour the parent process environment (the CLI
 *   even logs "Ignored .env file env var: X (defined in process)"), but the Deno
 *   Edge runtime is handed the values from the project's .env file regardless.
 *   With a developer .env present, auth-login therefore signs a session with one
 *   secret while auth-guard verifies it with another, and every authenticated
 *   request fails locally for reasons that do not exist in production.
 *
 * This script sidesteps that by running the dev server from a throwaway project
 * directory containing the real netlify.toml and the real netlify/ sources, a
 * link to the real dist/, and a .env holding only test credentials. The
 * developer's own .env is never read or modified.
 *
 * Usage: node scripts/start-netlify-test-server.mjs <port>
 */

import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(__dirname, '..');

const port = process.argv[2] || '8899';

// The fail-closed test starts a second instance with a deliberately invalid
// secret to prove that a misconfigured deployment denies rather than exposes.
const secretOverride = process.env.MADHMUN_IT_SESSION_SECRET;

// Keep these in sync with tests-netlify/fixtures.ts.
const TEST_ENV = {
  // Migration mode on purpose: one code via the legacy variable, one via the
  // JSON list, so the runtime suite proves both sources authenticate.
  PROPOSAL_ACCESS_CODE: 'netlify-it-proposal-code-a',
  PROPOSAL_ACCESS_CODES: '["netlify-it-proposal-code-b"]',
  LAB_ACCESS_CODE: 'netlify-it-lab-code',
  ACCESS_SESSION_SECRET: 'madhmun-netlify-integration-test-secret-key-0001',
};

const distDir = path.join(appDir, 'dist');
if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('[netlify-test-server] dist/ is missing or empty. Run `npm run build` first.');
  process.exit(1);
}

const runtimeDir = path.join(os.tmpdir(), `madhmun-netlify-integration-${port}`);
fs.rmSync(runtimeDir, { recursive: true, force: true });
fs.mkdirSync(runtimeDir, { recursive: true });

// The real configuration and the real function sources: this suite is only
// meaningful if it exercises the files that actually ship.
fs.copyFileSync(path.join(appDir, 'netlify.toml'), path.join(runtimeDir, 'netlify.toml'));
fs.cpSync(path.join(appDir, 'netlify'), path.join(runtimeDir, 'netlify'), { recursive: true });

// dist/ is ~100MB, so link it rather than copying it.
const linkedDist = path.join(runtimeDir, 'dist');
try {
  fs.symlinkSync(distDir, linkedDist, process.platform === 'win32' ? 'junction' : 'dir');
} catch {
  fs.cpSync(distDir, linkedDist, { recursive: true });
}

fs.writeFileSync(
  path.join(runtimeDir, 'package.json'),
  JSON.stringify({ name: 'madhmun-netlify-integration', private: true, version: '0.0.0', type: 'module' }, null, 2)
);

fs.writeFileSync(
  path.join(runtimeDir, '.env'),
  Object.entries({ ...TEST_ENV, ...(secretOverride ? { ACCESS_SESSION_SECRET: secretOverride } : {}) })
    .map(([key, value]) => `${key}=${value}`)
    .join('\n') + '\n'
);

const cliEntry = path.join(appDir, 'node_modules', 'netlify-cli', 'bin', 'run.js');
if (!fs.existsSync(cliEntry)) {
  console.error('[netlify-test-server] netlify-cli is not installed. Run `npm ci` in app/.');
  process.exit(1);
}

console.log(`[netlify-test-server] runtime project: ${runtimeDir}`);
console.log(`[netlify-test-server] starting netlify dev on port ${port}`);

// Offset by 1000, not 100: the fail-closed suite starts a second instance on a
// nearby port, and a smaller offset makes one instance's origin server collide
// with the other instance's proxy port.
const originPort = Number(port) + 1000;

// Copied into the runtime project and invoked with a relative path: a Windows
// shell cannot reliably run a command containing quoted absolute paths.
fs.copyFileSync(path.join(appDir, 'scripts', 'serve-dist-origin.mjs'), path.join(runtimeDir, 'origin-server.mjs'));

const child = spawn(
  process.execPath,
  [
    cliEntry,
    'dev',
    '--offline',
    '--no-open',
    '--port',
    String(port),
    '--target-port',
    String(originPort),
    '--command',
    `node origin-server.mjs dist ${originPort}`,
  ],
  {
    cwd: runtimeDir,
    stdio: 'inherit',
    env: { ...process.env, BROWSER: 'none', NETLIFY_DEV: 'true', FORCE_COLOR: '0' },
  }
);

const shutdown = () => {
  if (!child.killed) child.kill();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('exit', shutdown);

child.on('exit', (code) => process.exit(code ?? 0));
