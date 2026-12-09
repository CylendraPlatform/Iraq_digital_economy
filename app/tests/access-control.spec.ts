import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

test.describe('Access Control & Edge Gatekeeper Suite', () => {
  test('1. Public entry renders a passwordless proposal button', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('المشفرة وتقنيات البلوك تشين');
    await expect(page.getByText('مشروع مقترح قيد الدراسة والتطوير').first()).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /الدخول إلى عرض المشروع/ })).toBeVisible();

    // Verify sensitive layers and platform details are NOT present on public /
    await expect(page.locator('#ecosystem')).toHaveCount(0);
    await expect(page.locator('#roadmap')).toHaveCount(0);
    await expect(page.locator('#governance')).toHaveCount(0);
  });

  test('2. Proposal button enters directly without a password', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();

    await expect(page).toHaveURL(/\/proposal/);
    await expect(page.locator('h1').first()).toBeVisible();
  });

  test('3. Passwordless proposal session stays isolated from the lab', async ({ request }) => {
    const login = await request.post('/api/auth/login', { data: { role: 'proposal' } });
    expect(login.status()).toBe(200);
    expect((await request.get('/protected/proposal/index.html')).status()).toBe(200);
    expect((await request.get('/protected/lab/index.html')).status()).toBe(403);
  });

  test('4. Direct access to /proposal without cookie redirects to /', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('/proposal');
    // Follow redirect or land on public page
    await expect(page).toHaveURL(/\/(|\?error=auth_required)$/);
    await expect(page.locator('h1')).toContainText('المشفرة وتقنيات البلوك تشين');
  });

  test('5. Session persists on reload inside /proposal', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
    await expect(page).toHaveURL(/\/proposal/);

    await page.reload();
    await expect(page).toHaveURL(/\/proposal/);
    await expect(page.locator('header')).toBeVisible();
  });

  test('6. Logout clears session and redirects to /', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
    await expect(page).toHaveURL(/\/proposal/);

    const logoutBtn = page.getByRole('button', { name: /إنهاء الجلسة/ }).first();
    await expect(logoutBtn).toBeVisible();
    await logoutBtn.click();

    await expect(page).toHaveURL(/\/(#.*)?$/);

    // Try navigating back to /proposal to ensure session is truly dead
    await page.goto('/proposal');
    await expect(page).toHaveURL(/\/(|\?error=auth_required)$/);
  });

  test('7. /lab unauthenticated renders public lab gate without 403 on assets', async ({ page }) => {
    const assetErrors: string[] = [];
    page.on('response', (res) => {
      if (res.status() === 403) assetErrors.push(res.url());
    });

    await page.goto('/lab');
    await expect(page.getByText('دخول المختبر الفني')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    expect(assetErrors).toHaveLength(0);
  });

  test('8. /lab rejects proposal code and accepts independent lab code', async ({ page }) => {
    await page.goto('/lab');
    await expect(page.getByText('دخول المختبر الفني')).toBeVisible();

    // Try proposal code
    await page.locator('input[type="password"]').fill('not-the-lab-code');
    await page.getByRole('button', { name: /الدخول إلى المختبر الفني/ }).click();
    await expect(page.locator('div[role="alert"]')).toContainText('غير صحيح');

    // Submit valid lab code
    await page.locator('input[type="password"]').fill('lab2026');
    await page.getByRole('button', { name: /الدخول إلى المختبر الفني/ }).click();

    // Verify workbench is loaded
    await expect(page.getByText('لا توجد نماذج تجريبية بعد')).toBeVisible();
  });

  test('9. Lab session cannot access protected proposal bundle or proposal media', async ({ request }) => {
    // Authenticate with lab code ONLY
    const loginRes = await request.post('/api/auth/login', {
      data: { code: 'lab2026', role: 'lab' },
    });
    expect(loginRes.status()).toBe(200);
    const setCookie = loginRes.headers()['set-cookie'] || '';
    const cookieMatch = setCookie.match(/madhmun_session=([^;]+)/);
    const token = cookieMatch ? cookieMatch[1] : '';

    // Attempt to access proposal protected bundle
    const proposalBundleRes = await request.get('/protected/proposal/index.html', {
      headers: { Cookie: `madhmun_session=${token}` },
    });
    expect(proposalBundleRes.status()).toBe(403);

    // Attempt to access proposal slides
    const slideRes = await request.get('/protected/slides/slide-01.png', {
      headers: { Cookie: `madhmun_session=${token}` },
    });
    expect(slideRes.status()).toBe(403);

    // Attempt to access proposal sensitive images
    const sensitiveImgRes = await request.get('/images/hero-phone.png', {
      headers: { Cookie: `madhmun_session=${token}` },
    });
    expect(sensitiveImgRes.status()).toBe(403);
  });

  test('10. Sensitive images are protected from unauthenticated access and rewritten for proposal', async ({ request }) => {
    // 1. Unauthenticated request to sensitive image -> 403
    const unauthImg = await request.get('/images/hero-phone.png');
    expect(unauthImg.status()).toBe(403);

    // 2. Unauthenticated request to public branding image -> 200 OK
    const publicBrandImg = await request.get('/images/og-image.png');
    expect(publicBrandImg.status()).toBe(200);

    // 3. Authenticated proposal session -> 200 OK (rewritten)
    const loginRes = await request.post('/api/auth/login', {
      data: { role: 'proposal' },
    });
    const setCookie = loginRes.headers()['set-cookie'] || '';
    const cookieMatch = setCookie.match(/madhmun_session=([^;]+)/);
    const token = cookieMatch ? cookieMatch[1] : '';

    const authImg = await request.get('/images/hero-phone.png', {
      headers: { Cookie: `madhmun_session=${token}` },
    });
    // The legacy image file no longer ships; the guard must let the session through (404, never 403).
    expect(authImg.status()).not.toBe(403);
  });

  test('11. /protected/* fails closed by default on unrecognized sub-paths', async ({ request }) => {
    // Unrecognized file under /protected/
    const unauthRes = await request.get('/protected/unrecognized-secret-file.txt');
    expect(unauthRes.status()).toBe(403);

    // Even with authenticated proposal session, unrecognized /protected/* paths must be 403
    const loginRes = await request.post('/api/auth/login', {
      data: { role: 'proposal' },
    });
    const setCookie = loginRes.headers()['set-cookie'] || '';
    const cookieMatch = setCookie.match(/madhmun_session=([^;]+)/);
    const token = cookieMatch ? cookieMatch[1] : '';

    const authRes = await request.get('/protected/some-unmapped-internal-file.json', {
      headers: { Cookie: `madhmun_session=${token}` },
    });
    expect(authRes.status()).toBe(403);
  });

  test('12. Missing or short environment variables result in fail-closed 503 response', async ({ request }) => {
    const res = await request.post('/api/auth/login', {
      headers: { 'x-test-simulate-missing-env': 'true' },
      data: { role: 'proposal' },
    });

    expect(res.status()).toBe(503);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('الخدمة غير متوفرة حاليًا');
    // Ensure no internal variable names or stack traces are leaked to the user
    expect(JSON.stringify(body)).not.toContain('ACCESS_SESSION_SECRET');
    expect(JSON.stringify(body)).not.toContain('PROPOSAL_ACCESS_CODE');
  });

  test('13. Comprehensive Public JS Bundle Isolation scanning', async () => {
    const distAssetsDir = path.resolve(process.cwd(), 'dist/assets');
    expect(fs.existsSync(distAssetsDir)).toBe(true);

    const publicFiles = fs.readdirSync(distAssetsDir).filter((f) => f.endsWith('.js'));
    expect(publicFiles.length).toBeGreaterThan(0);

    const sensitiveTerms = [
      'المراحل اللاحقة مشروطة بالنتائج والموافقات',
      'تُحدَّد التفاصيل ضمن الدراسة التنظيمية والتشغيلية',
      'اطلب اجتماعاً تعريفياً',
    ];

    for (const file of publicFiles) {
      const filePath = path.join(distAssetsDir, file);
      const content = fs.readFileSync(filePath, 'utf-8');

      for (const term of sensitiveTerms) {
        expect(
          content.includes(term),
          `Security Leak Violation: Public bundle "${file}" contains sensitive term: "${term}"`
        ).toBe(false);
      }
    }
  });

  test('14. Institutional watermark is visible on proposal page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
    await expect(page).toHaveURL(/\/proposal/);

    const watermark = page.locator('header').getByText('تصوّر مقترح للنقاش — ليس خدمة مالية ولا ترخيصاً');
    await expect(watermark).toBeVisible();
  });

  test('15. Mobile and Desktop rendering of entry page without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    // Desktop
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();

    // Mobile
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /الدخول إلى عرض المشروع/ })).toBeVisible();

    expect(errors.filter((e) => !e.includes('favicon') && !e.includes('404') && !e.includes('ERR_NETWORK_ACCESS_DENIED'))).toHaveLength(0);
  });

  test('17. Local burst rate limiter triggers 429 Too Many Requests after rapid failed attempts', async ({ request }) => {
    // The burst limiter keys on the client IP and, once tripped, rejects even a
    // correct code for the rest of the window. Run this test under a dedicated
    // synthetic client IP so it cannot lock out the logins performed by every
    // other test sharing this preview server.
    const isolatedClientIp = '203.0.113.17';

    // Perform rapid failed attempts from same client
    let hit429 = false;
    for (let i = 0; i < 7; i++) {
      const res = await request.post('/api/auth/login', {
        data: { code: `bruteforce_${i}`, role: 'lab' },
        headers: { 'x-forwarded-for': isolatedClientIp },
      });
      if (res.status() === 429) {
        hit429 = true;
        const body = await res.json();
        expect(body.error).toContain('تم تجاوز عدد محاولات الدخول');
        expect(res.headers()['retry-after']).toBeDefined();
        break;
      }
    }
    expect(hit429).toBe(true);
  });

  test('18. Proposal login succeeds without legacy proposal-code variables', async ({ request }) => {
    const login = await request.post('/api/auth/login', { data: { role: 'proposal' } });
    expect(login.status()).toBe(200);
    expect(await login.json()).toMatchObject({ success: true, roles: ['proposal'] });
    expect(await (await request.get('/api/auth/session')).json()).toMatchObject({
      authenticated: true,
      roles: ['proposal'],
    });
  });

  test('19. Lab still rejects missing and incorrect codes', async ({ request }) => {
    // Scoped to its own synthetic client IP so the burst limiter cannot leak
    // into other tests sharing this preview server.
    const headers = { 'x-forwarded-for': '203.0.113.19' };

    const missing = await request.post('/api/auth/login', {
      data: { role: 'lab' },
      headers,
    });
    expect(missing.status()).toBe(400);

    const wrong = await request.post('/api/auth/login', {
      data: { code: 'not-the-lab-code', role: 'lab' },
      headers,
    });
    expect(wrong.status()).toBe(401);

    const proposalAsLab = await request.post('/api/auth/login', {
      data: { code: 'preview-proposal-code-b', role: 'lab' },
      headers,
    });
    expect(proposalAsLab.status()).toBe(401);
  });
});
