import { test, expect, request as playwrightRequest } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import { spawn, execFileSync } from 'child_process';
import type { ChildProcess } from 'child_process';
import { TEST_PROPOSAL_CODE } from './fixtures';

/**
 * Fail-closed configuration check.
 *
 * A second Netlify runtime is started with a deliberately unusable
 * ACCESS_SESSION_SECRET (shorter than the 32 character minimum). A deployment in
 * that state must refuse to serve protected resources rather than fall back to
 * serving them, which is precisely the failure mode that put the proposal bundle
 * on the public internet.
 */

const FAIL_CLOSED_PORT = 8799;
const FAIL_CLOSED_URL = `http://127.0.0.1:${FAIL_CLOSED_PORT}`;

let server: ChildProcess | undefined;
let context: APIRequestContext;

function killTree(child: ChildProcess) {
  if (!child.pid) return;
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      return;
    } catch {
      // Fall through to the portable kill below.
    }
  }
  try {
    child.kill('SIGTERM');
  } catch {
    // Already gone.
  }
}

test.beforeAll(async () => {
  // Booting a second Netlify runtime (CLI startup plus Deno edge bundling) takes
  // well over the suite's per-test timeout, which hooks inherit by default.
  test.setTimeout(300_000);

  server = spawn(process.execPath, ['scripts/start-netlify-test-server.mjs', String(FAIL_CLOSED_PORT)], {
    cwd: process.cwd(),
    stdio: 'ignore',
    env: { ...process.env, MADHMUN_IT_SESSION_SECRET: 'too-short' },
  });

  context = await playwrightRequest.newContext({ baseURL: FAIL_CLOSED_URL });

  const deadline = Date.now() + 240_000;
  for (;;) {
    try {
      const response = await context.get('/', { timeout: 5_000 });
      if (response.status() === 200) break;
    } catch {
      // Not listening yet.
    }
    if (Date.now() > deadline) throw new Error('fail-closed Netlify runtime did not start in time');
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
});

test.afterAll(async () => {
  await context?.dispose();
  if (server) killTree(server);
});

test('an unusable session secret makes the edge guard refuse protected resources', async () => {
  for (const path of ['/protected/proposal/index.html', '/proposal', '/slides/slide-01.png', '/images/hero-phone.png']) {
    const response = await context.get(path, { headers: { Accept: 'text/html' }, maxRedirects: 0 });
    expect(response.status(), `${path} must fail closed, never open`).toBe(503);
  }
});

test('an unusable session secret makes the login function refuse to issue sessions', async () => {
  const response = await context.post('/api/auth/login', {
    data: { code: TEST_PROPOSAL_CODE, role: 'proposal' },
  });

  expect(response.status()).toBe(503);
  expect(response.headers()['set-cookie']).toBeUndefined();
});

test('public landing assets remain reachable even while the secret is unusable', async () => {
  // Failing closed must not take the public site down with it.
  expect((await context.get('/')).status()).toBe(200);
  expect((await context.get('/images/logo-dark.png')).status()).toBe(200);
});
