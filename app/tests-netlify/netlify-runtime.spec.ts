import { test, expect, request as playwrightRequest } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import {
  TEST_PROPOSAL_CODE_B,
  TEST_LAB_CODE,
  NETLIFY_DEV_URL,
} from './fixtures';

/**
 * These tests exercise the real Netlify local runtime: netlify.toml routing, the
 * bundled Node Functions under netlify/functions, and the auth-guard Edge
 * Function running on Deno. They are deliberately independent of
 * scripts/vite-auth-plugin.ts, which only simulates this layer for `vite preview`.
 */

/** A request context with its own cookie jar, so sessions never leak between tests. */
async function anonymousContext(): Promise<APIRequestContext> {
  return playwrightRequest.newContext({ baseURL: NETLIFY_DEV_URL });
}

async function signedInContext(role: 'proposal' | 'lab'): Promise<APIRequestContext> {
  const context = await anonymousContext();
  const data = role === 'lab' ? { code: TEST_LAB_CODE, role } : { role };
  const response = await context.post('/api/auth/login', { data });
  expect(response.status(), `${role} login should succeed`).toBe(200);
  return context;
}

const PROTECTED_ASSETS = [
  '/images/hero-phone.png',
  '/images/ui-trust-hub.jpg',
  '/slides/slide-01.png',
  '/audio/madhmun2026.mp3',
  '/audio/audio-iraq_digital_economy.mp3',
  '/protected/video/trust-hub-bg.mp4',
  '/protected/madhmun-investor-document.pdf',
  '/protected/slides/Madhmun-National-Network.pdf',
  '/customer-app-design.html',
];

const PUBLIC_ASSETS = ['/images/logo-dark.png', '/video/trust-hub-bg.mp4'];

test.describe('Netlify runtime - auth functions', () => {
  test('GET /api/auth/session returns 200 and authenticated:false before login', async () => {
    const context = await anonymousContext();
    const response = await context.get('/api/auth/session');

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ authenticated: false, roles: [] });

    await context.dispose();
  });

  test('POST /api/auth/login with a wrong lab code returns a controlled 401, not 404', async () => {
    const context = await anonymousContext();
    const response = await context.post('/api/auth/login', {
      data: { code: 'definitely-not-the-code', role: 'lab' },
    });

    // 404 here is the production regression this suite exists to catch: it means
    // the /api/auth/login redirect resolved to a Function that was never deployed.
    expect(response.status(), 'login must reach the deployed function').not.toBe(404);
    expect(response.status()).toBe(401);

    await context.dispose();
  });

  test('POST /api/auth/login opens the proposal without a password and sets madhmun_session', async () => {
    const context = await anonymousContext();
    const response = await context.post('/api/auth/login', {
      data: { role: 'proposal' },
    });

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, roles: ['proposal'] });

    const setCookie = response
      .headersArray()
      .filter((header) => header.name.toLowerCase() === 'set-cookie')
      .map((header) => header.value)
      .join('\n');

    expect(setCookie).toContain('madhmun_session=');
    expect(setCookie).toContain('HttpOnly');

    await context.dispose();
  });

  test('POST /api/auth/logout returns 200 and invalidates the session', async () => {
    const context = await signedInContext('proposal');

    expect(await (await context.get('/api/auth/session')).json()).toMatchObject({ authenticated: true });

    const logout = await context.post('/api/auth/logout');
    expect(logout.status()).toBe(200);

    expect(await (await context.get('/api/auth/session')).json()).toMatchObject({
      authenticated: false,
      roles: [],
    });

    expect((await context.get('/protected/proposal/index.html')).status()).toBe(403);

    await context.dispose();
  });
});

test.describe('Netlify runtime - proposal edge protection', () => {
  test('GET /proposal without a session redirects to the public entry', async () => {
    const context = await anonymousContext();
    const response = await context.get('/proposal', {
      headers: { Accept: 'text/html' },
      maxRedirects: 0,
    });

    expect(response.status()).toBe(302);
    expect(response.headers()['location']).toContain('error=auth_required');

    await context.dispose();
  });

  test('GET /proposal with a valid proposal session serves the protected proposal HTML', async () => {
    // This is also the end-to-end proof that the HMAC session token signed by the
    // Node Function (auth-login.mts, node:crypto) verifies inside the Deno Edge
    // Function (auth-guard.ts, Web Crypto) using the same ACCESS_SESSION_SECRET.
    const context = await signedInContext('proposal');
    const response = await context.get('/proposal', { headers: { Accept: 'text/html' } });

    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body.toLowerCase()).toContain('<!doctype html>');

    await context.dispose();
  });

  test('GET /protected/proposal/index.html without a session fails closed with 403', async () => {
    const context = await anonymousContext();
    const response = await context.get('/protected/proposal/index.html');

    expect(response.status()).toBe(403);
    expect(await response.text()).toContain('Access Denied');

    await context.dispose();
  });

  test('an unrecognised /protected/* path fails closed with 403', async () => {
    const context = await signedInContext('proposal');
    const response = await context.get('/protected/not-a-real-area/secret.txt');

    expect(response.status()).toBe(403);
    expect(await response.text()).toContain('Unrecognized Protected Path');

    await context.dispose();
  });
});

test.describe('Netlify runtime - role isolation', () => {
  test('a lab session gains no proposal access', async () => {
    const context = await signedInContext('lab');

    expect(await (await context.get('/api/auth/session')).json()).toMatchObject({ roles: ['lab'] });

    const proposalPage = await context.get('/proposal', {
      headers: { Accept: 'text/html' },
      maxRedirects: 0,
    });
    expect(proposalPage.status()).toBe(302);

    expect((await context.get('/protected/proposal/index.html')).status()).toBe(403);

    for (const asset of PROTECTED_ASSETS) {
      const response = await context.get(asset);
      expect(response.status(), `${asset} must stay closed to a lab session`).toBe(403);
    }

    await context.dispose();
  });

  test('a proposal session gains no lab access', async () => {
    const context = await signedInContext('proposal');

    expect(await (await context.get('/api/auth/session')).json()).toMatchObject({ roles: ['proposal'] });
    expect((await context.get('/protected/lab/index.html')).status()).toBe(403);

    await context.dispose();
  });

  test('a lab session can reach the protected lab workbench', async () => {
    const context = await signedInContext('lab');

    expect((await context.get('/protected/lab/index.html')).status()).toBe(200);

    await context.dispose();
  });
});

test.describe('Netlify runtime - protected assets', () => {
  test('protected media is denied without a session', async () => {
    const context = await anonymousContext();

    for (const asset of PROTECTED_ASSETS) {
      const response = await context.get(asset);
      expect(response.status(), `${asset} must be 403 when unauthenticated`).toBe(403);
    }

    await context.dispose();
  });

  test('protected media is served to a valid proposal session', async () => {
    const context = await signedInContext('proposal');

    for (const asset of PROTECTED_ASSETS) {
      const response = await context.get(asset);
      expect(response.status(), `${asset} must be 200 for a proposal session`).toBe(200);
    }

    await context.dispose();
  });

  test('the investment deck (slides with spaces in their names, thumbnails, PDF) and the investment study are served to a proposal session only', async () => {
    const deck = [
      `/slides/${encodeURIComponent('slide (1).jpg')}`,
      `/slides/${encodeURIComponent('slide (44).jpg')}`,
      '/slides/thumbs/slide-01.webp',
      '/slides/presentation.pdf',
      '/documentations/Iraq_Digital_Economy_AR.pdf',
      encodeURI('/documentations/المخطط المعماري والهندسي والتنفيذي — V1.1.pdf'),
    ];
    const anonymous = await anonymousContext();
    for (const asset of deck) {
      expect((await anonymous.get(asset)).status(), `${asset} must be 403 when unauthenticated`).toBe(403);
    }
    await anonymous.dispose();

    const context = await signedInContext('proposal');
    for (const asset of deck) {
      const response = await context.get(asset);
      expect(response.status(), `${asset} must be 200 for a proposal session`).toBe(200);
    }
    const pdf = await context.get('/slides/presentation.pdf');
    expect(pdf.headers()['content-type']).toContain('application/pdf');
    expect((await pdf.body()).length).toBe(14945802);
    await context.dispose();
  });

  test('the project podcast is served as audio to a proposal session only', async () => {
    const podcast = '/audio/audio-iraq_digital_economy.mp3';
    const anonymous = await anonymousContext();
    expect((await anonymous.get(podcast)).status()).toBe(403);
    await anonymous.dispose();

    const context = await signedInContext('proposal');
    const full = await context.get(podcast);
    expect(full.status()).toBe(200);
    expect(full.headers()['content-type']).toContain('audio/mpeg');
    expect((await full.body()).length).toBe(22950198);
    // Byte-range (206) replies are not asserted: `netlify dev` answers the edge rewrite with
    // the whole file. Seeking is covered by the smoke suite and must be rechecked on a deploy.
    await context.dispose();
  });

  test('public landing assets stay public', async () => {
    const context = await anonymousContext();

    expect((await context.get('/')).status()).toBe(200);

    for (const asset of PUBLIC_ASSETS) {
      const response = await context.get(asset);
      expect(response.status(), `${asset} must stay public`).toBe(200);
    }

    await context.dispose();
  });

  test('public assets served through the guard keep the site security headers', async () => {
    // netlify.toml [[headers]] rules are not applied to paths handled by an edge
    // function, so auth-guard re-applies the baseline itself.
    const context = await anonymousContext();
    const headers = (await context.get('/images/logo-dark.png')).headers();

    expect(headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');

    await context.dispose();
  });
});

test.describe('Netlify runtime - fail closed', () => {
  test('a forged session token never opens protected resources', async () => {
    const context = await anonymousContext();

    const payload = Buffer.from(
      JSON.stringify({ roles: ['proposal', 'lab', 'admin'], iat: 0, exp: 4102444800 })
    ).toString('base64url');

    const forgedTokens = [`${payload}.notarealsignature`, payload, `${payload}.`, 'garbage'];

    for (const token of forgedTokens) {
      const response = await context.get('/protected/proposal/index.html', {
        headers: { Cookie: `madhmun_session=${token}` },
      });
      expect(response.status(), 'a token not signed with the session secret must be rejected').toBe(403);
    }

    await context.dispose();
  });

  test('the login function reports 503 when its configuration is unusable', async () => {
    const context = await anonymousContext();
    const response = await context.post('/api/auth/login', {
      data: { role: 'proposal' },
      headers: { 'x-test-simulate-missing-env': 'true' },
    });

    expect(response.status()).toBe(503);
    expect((await context.get('/protected/proposal/index.html')).status()).toBe(403);

    await context.dispose();
  });
});

test.describe('Netlify runtime - passwordless proposal access', () => {
  test('a proposal session reaches the proposal but never the lab', async () => {
    const context = await anonymousContext();

    const login = await context.post('/api/auth/login', { data: { role: 'proposal' } });
    expect(login.status()).toBe(200);
    expect(await login.json()).toMatchObject({ success: true, roles: ['proposal'] });
    expect((await context.get('/protected/proposal/index.html')).status()).toBe(200);
    expect((await context.get('/protected/lab/index.html')).status()).toBe(403);

    await context.dispose();
  });

  test('a proposal code still cannot authenticate as lab', async () => {
    const context = await anonymousContext();

    expect(
      (await context.post('/api/auth/login', { data: { code: TEST_PROPOSAL_CODE_B, role: 'lab' } })).status(),
    ).toBe(401);

    await context.dispose();
  });
});
