import { test, expect, type Page } from '@playwright/test';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * "القدرة على التنفيذ" section (deck V2.1 slides 40–41): institutional capabilities and prior work,
 * no personal names, original VENERA Technology logo, no clipped text on desktop, tablet and mobile.
 * Screenshots for manual review land in test-results/capabilities-review/.
 */

const REVIEW_DIR = path.join(process.cwd(), 'test-results', 'capabilities-review');
/** SHA-256 prefix of ppt/media/image-40-1.png in source/presentation.pptx (the logo shown on slide 40). */
const PPTX_LOGO_SHA256 = '3d349512544ac61d7d0c';
/** Wording of the removed personal cards; matched as whole words. */
const REMOVED_PERSONAL_TEXT = [/(^|\s)علي(\s|$)/, /بهاء/, /فريق مؤسس/, /الفريق المؤسس/, /22 عاماً/, /قطاع الكهرباء/];

async function openTeam(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
  await expect(page).toHaveURL(/\/proposal/);
  const section = page.locator('section#team');
  await section.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.querySelectorAll('#team .reveal').forEach((node) => node.classList.add('is-visible')));
  return section;
}

test.describe('Engineering capabilities section', () => {
  test('content follows slides 40–41 without personal names', async ({ page }) => {
    const section = await openTeam(page);
    await expect(section.getByRole('heading', { level: 2 })).toHaveText('قدرات هندسية وخبرات تقنية نبني عليها');
    await expect(section).toContainText('القدرة على التنفيذ');
    await expect(section).toContainText('الجهة المعدّة للمبادرة');
    await expect(section.getByTestId('capability-grid').locator('li')).toHaveCount(6);
    await expect(section.getByTestId('prior-work').locator('li')).toHaveCount(3);
    for (const name of ['VeneraSwap', 'OrbitraAI', 'National Infrastructure Research']) {
      await expect(section.getByTestId('prior-work')).toContainText(name);
    }
    await expect(section).toContainText('استكمال الجاهزية التشغيلية والتنظيمية');

    const text = (await section.innerText()).replace(/\s+/g, ' ');
    for (const forbidden of REMOVED_PERSONAL_TEXT) {
      expect(forbidden.test(text), `${forbidden} must not appear in the section`).toBe(false);
    }
    await expect(section.locator('svg.lucide-user-round, svg.lucide-user, svg.lucide-users')).toHaveCount(0);
    await expect(section.locator('img')).toHaveCount(1);
    expect(await section.evaluate((node) => getComputedStyle(node).direction)).toBe('rtl');
  });

  test('the logo is the original VENERA Technology image from the deck', async ({ page }) => {
    const section = await openTeam(page);
    const logo = section.getByTestId('venera-logo');
    await expect(logo).toBeVisible();
    await expect.poll(() => logo.evaluate((img: HTMLImageElement) => (img.complete ? img.naturalWidth : 0))).toBe(600);
    const src = await logo.getAttribute('src');
    const response = await page.request.get(new URL(src ?? '', page.url()).toString());
    expect(response.status()).toBe(200);
    const served = crypto.createHash('sha256').update(await response.body()).digest('hex');
    const local = crypto
      .createHash('sha256')
      .update(fs.readFileSync(path.join(process.cwd(), 'src', 'assets', 'venera-technology-logo.png')))
      .digest('hex');
    expect(served).toBe(local);
    expect(local.startsWith(PPTX_LOGO_SHA256)).toBe(true);
  });

  test('neighbouring sections are still in place', async ({ page }) => {
    await openTeam(page);
    const order = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main section[id]')).map((node) => ({ id: node.id, media: node.hasAttribute('data-media-kind') })),
    );
    const team = order.findIndex((entry) => entry.id === 'team');
    expect(team).toBeGreaterThan(0);
    expect(order[team - 1].id).toBe('partnership');
    expect(order[team + 1].media).toBe(true);
  });

  const viewports = [
    { name: 'desktop', width: 1440, height: 900, columns: 3 },
    { name: 'tablet', width: 820, height: 1180, columns: 2 },
    { name: 'mobile', width: 390, height: 844, columns: 1 },
  ];

  for (const viewport of viewports) {
    test(`layout and clipping on ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const section = await openTeam(page);

      const tops = await section.getByTestId('capability-grid').locator('li').evaluateAll((items) =>
        items.map((item) => Math.round(item.getBoundingClientRect().top)),
      );
      expect(new Set(tops.slice(0, viewport.columns)).size).toBe(1);
      expect(tops[viewport.columns]).toBeGreaterThan(tops[0]);

      const overflow = await section.evaluate((root) => {
        const issues: string[] = [];
        for (const node of Array.from(root.querySelectorAll<HTMLElement>('h2, h3, h4, p, li, img'))) {
          if (node.scrollWidth > node.clientWidth + 1) issues.push(`${node.tagName} overflows "${node.textContent?.slice(0, 30)}"`);
          const rect = node.getBoundingClientRect();
          if (rect.width > 0 && (rect.left < -1 || rect.right > window.innerWidth + 1)) {
            issues.push(`${node.tagName} outside viewport "${node.textContent?.slice(0, 30)}"`);
          }
        }
        return issues;
      });
      expect(overflow).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

      const logo = section.getByTestId('venera-logo');
      await logo.scrollIntoViewIfNeeded();
      await expect.poll(() => logo.evaluate((img: HTMLImageElement) => (img.complete ? img.naturalWidth : 0))).toBe(600);
      fs.mkdirSync(REVIEW_DIR, { recursive: true });
      // Hide the sticky header only for the capture so it does not overlap the stitched element screenshot.
      await page.addStyleTag({ content: 'header, [role="banner"] { visibility: hidden !important; }' });
      await section.screenshot({ path: path.join(REVIEW_DIR, `team-${viewport.name}.png`), animations: 'disabled' });
    });
  }
});
