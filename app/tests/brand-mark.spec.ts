import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Header mark: the logo file public/images/brand-mark.png, not an inline drawing. The favicon, Apple
 * touch icon and share image are rendered from it by scripts/generate-og-image.mjs.
 * Screenshots for manual review land in test-results/brand-review/.
 */

const MARK_SRC = '/images/brand-mark.png';
const MARK_FILE = path.join(process.cwd(), 'public', 'images', 'brand-mark.png');
const PUBLIC_DIR = path.join(process.cwd(), 'public');

/** PNG width/height and whether it has an alpha channel, read from the IHDR chunk. */
function pngInfo(file: string) {
  const bytes = fs.readFileSync(file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), alpha: bytes[25] === 6 || bytes[25] === 4 };
}
const REVIEW_DIR = path.join(process.cwd(), 'test-results', 'brand-review');

async function expectMarkLoaded(page: Page, scope: string) {
  const mark = page.locator(scope).getByTestId('brand-mark').first();
  await expect(mark).toHaveAttribute('src', MARK_SRC);
  await expect.poll(() => mark.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(500);
  const box = await mark.locator('..').boundingBox();
  expect(box?.width).toBe(40);
  expect(box?.height).toBe(40);
  await expect(page.locator(scope).locator('svg rect[rx="10"]')).toHaveCount(0);
}

test.describe('Brand mark and icons', () => {
  test('header and footer use the new logo file, served unchanged', async ({ page }) => {
    await page.goto('/');
    await expectMarkLoaded(page, 'header');
    const body = await (await page.request.get(MARK_SRC)).body();
    expect(body.equals(fs.readFileSync(MARK_FILE))).toBe(true);

    await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
    await expect(page).toHaveURL(/\/proposal/);
    await expectMarkLoaded(page, 'header');
    await expectMarkLoaded(page, 'footer');
    // On the navy footer the transparent logo sits on a white tile.
    const tile = page.locator('footer').getByTestId('brand-mark').first().locator('..');
    expect(await tile.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
  });

  test('favicon, Apple touch icon and Open Graph image are declared separately', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/favicon.svg');
    await expect(page.locator('link[rel="icon"][type="image/png"]')).toHaveAttribute('href', '/favicon-32.png');
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/images/apple-touch-icon.png');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', '/images/og-image.png');
    for (const asset of ['/favicon.svg', '/favicon-32.png', '/images/apple-touch-icon.png', '/images/og-image.png']) {
      expect((await page.request.get(asset)).status(), asset).toBe(200);
    }
    // Light favicon (the old one was 1.4 MB), square opaque Apple icon, full-size share card.
    expect(fs.statSync(path.join(PUBLIC_DIR, 'favicon.svg')).size).toBeLessThan(50_000);
    expect(pngInfo(path.join(PUBLIC_DIR, 'favicon-32.png'))).toMatchObject({ width: 32, height: 32 });
    expect(pngInfo(path.join(PUBLIC_DIR, 'images', 'apple-touch-icon.png'))).toEqual({ width: 180, height: 180, alpha: false });
    expect(pngInfo(path.join(PUBLIC_DIR, 'images', 'og-image.png'))).toMatchObject({ width: 1200, height: 630 });
  });

  for (const viewport of [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'mobile', width: 390, height: 844 },
  ]) {
    test(`header mark on ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/');
      await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
      await expect(page).toHaveURL(/\/proposal/);
      await expectMarkLoaded(page, 'header');
      const markImg = page.locator('header').getByTestId('brand-mark').first();
      const mark = await markImg.boundingBox();
      // The row that holds the mark (the header also has a second row below it).
      const row = await markImg.locator('xpath=ancestor::*[contains(@class,"items-center")][2]').boundingBox();
      const header = await page.locator('header').first().boundingBox();
      if (!mark || !row || !header) throw new Error('header not rendered');
      // Vertically centred in its row and inside the viewport.
      expect(Math.abs(mark.y + mark.height / 2 - (row.y + row.height / 2))).toBeLessThan(3);
      expect(mark.x + mark.width).toBeLessThanOrEqual(viewport.width);
      fs.mkdirSync(REVIEW_DIR, { recursive: true });
      await page.screenshot({ path: path.join(REVIEW_DIR, `header-${viewport.name}.png`), clip: { x: 0, y: 0, width: viewport.width, height: header.height } });
      const footer = page.locator('footer');
      await footer.scrollIntoViewIfNeeded();
      await footer.getByTestId('brand-mark').first().locator('..').screenshot({ path: path.join(REVIEW_DIR, `footer-mark-${viewport.name}.png`) });
    });
  }
});
