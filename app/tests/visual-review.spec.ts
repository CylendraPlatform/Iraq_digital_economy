import { test, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Screenshots go to test-results/ (never into public/, so they cannot ship with the site).
const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(appRoot, 'test-results/visual-review');

const SECTIONS = ['top', 'why-now', 'ecosystem', 'roadmap', 'governance', 'partnership', 'contact'];

async function gotoProposal(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
  await page.waitForURL(/\/proposal/);
}

async function captureSections(page: Page, prefix: string) {
  await page.screenshot({ path: path.join(outDir, `${prefix}-landing.png`) });
  for (const id of SECTIONS) {
    const section = page.locator(`#${id}`);
    await section.scrollIntoViewIfNeeded();
    await section.screenshot({ path: path.join(outDir, `${prefix}-${id}.png`) });
  }
}

test.describe('Visual review screenshot captures', () => {
  test.setTimeout(90_000);

  test('desktop 1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await gotoProposal(page);
    await captureSections(page, 'desktop');
  });

  test('mobile 390x844', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await gotoProposal(page);
    await captureSections(page, 'mobile');
  });
});
