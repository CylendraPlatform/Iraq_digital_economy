import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Project documents section: the investment study (40 pages) and the technical blueprint V1.1
 * (33 pages) are real PDFs behind the proposal session, each with its own download.
 * Screenshots for manual review land in test-results/documents-review/.
 */

const STUDY_SRC = '/documentations/Iraq_Digital_Economy_AR.pdf';
const STUDY_FILE = path.join(process.cwd(), 'public', 'documentations', 'Iraq_Digital_Economy_AR.pdf');
const BLUEPRINT_NAME = 'المخطط المعماري والهندسي والتنفيذي — V1.1.pdf';
const BLUEPRINT_SRC = `/documentations/${BLUEPRINT_NAME}`;
const BLUEPRINT_FILE = path.join(process.cwd(), 'public', 'documentations', BLUEPRINT_NAME);
const REVIEW_DIR = path.join(process.cwd(), 'test-results', 'documents-review');

async function openDocuments(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
  await expect(page).toHaveURL(/\/proposal/);
  const section = page.locator('#media-document');
  await section.scrollIntoViewIfNeeded();
  return section;
}

test.describe('Project documents section', () => {
  test('the source files are PDFs with the page counts shown on the cards', () => {
    for (const [file, pages] of [[STUDY_FILE, 40], [BLUEPRINT_FILE, 33]] as const) {
      const bytes = fs.readFileSync(file);
      expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
      expect(bytes.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length).toBe(pages);
    }
  });

  test('study card downloads the real PDF', async ({ page }) => {
    const section = await openDocuments(page);
    const study = section.getByTestId('doc-study');
    await expect(study).toHaveAttribute('data-document-status', 'ready');
    await expect(study).toContainText('Strategic Investment Study');
    await expect(study).toContainText('40 صفحة');
    await expect(study).toContainText('متوفرة');
    const link = study.getByTestId('doc-study-download');
    await expect(link).toHaveText(/تحميل PDF/);
    await expect(link).toHaveAttribute('href', STUDY_SRC);

    const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
    expect(download.suggestedFilename()).toBe('iraq-digital-economy-strategic-investment-study.pdf');
    const saved = await download.path();
    expect(fs.statSync(saved).size).toBe(fs.statSync(STUDY_FILE).size);
  });

  test('neither PDF is served without a session', async ({ request }) => {
    for (const src of [STUDY_SRC, BLUEPRINT_SRC]) {
      expect((await request.get(src)).status(), src).toBe(403);
    }
  });

  test('blueprint card downloads the real V1.1 PDF', async ({ page }) => {
    const section = await openDocuments(page);
    const blueprint = section.getByTestId('doc-blueprint');
    await expect(blueprint).toHaveAttribute('data-document-status', 'ready');
    await expect(blueprint).toContainText('Technical Architecture & Execution Blueprint');
    await expect(blueprint).toContainText('متوفرة');
    await expect(blueprint).toContainText('33 صفحة');
    await expect(blueprint).toContainText('الإصدار 1.1');
    await expect(blueprint).not.toContainText('قيد الإعداد');
    const link = blueprint.getByTestId('doc-blueprint-download');
    await expect(link).toHaveText(/تحميل PDF/);
    expect(decodeURI(new URL((await link.getAttribute('href')) ?? '', page.url()).pathname)).toBe(BLUEPRINT_SRC);

    const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
    expect(download.suggestedFilename()).toBe('iraq-digital-economy-technical-architecture-blueprint-v1.1.pdf');
    expect(fs.readFileSync(await download.path()).equals(fs.readFileSync(BLUEPRINT_FILE))).toBe(true);
    await expect(section.locator('a[download]')).toHaveCount(2);
  });

  for (const viewport of [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'mobile', width: 390, height: 844 },
  ]) {
    test(`layout on ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const section = await openDocuments(page);
      const study = await section.getByTestId('doc-study').boundingBox();
      const blueprint = await section.getByTestId('doc-blueprint').boundingBox();
      if (!study || !blueprint) throw new Error('document cards are not rendered');

      if (viewport.name === 'desktop') {
        // Side by side, RTL: the study on the right, equal heights, buttons on one line.
        expect(Math.round(study.y)).toBe(Math.round(blueprint.y));
        expect(study.x).toBeGreaterThan(blueprint.x);
        expect(Math.round(study.height)).toBe(Math.round(blueprint.height));
        const buttons = await Promise.all(['doc-study-download', 'doc-blueprint-download'].map((id) => section.getByTestId(id).boundingBox()));
        expect(Math.round(buttons[0]?.y ?? -1)).toBe(Math.round(buttons[1]?.y ?? -2));
      } else {
        expect(blueprint.y).toBeGreaterThan(study.y + study.height - 1);
      }

      const overflow = await section.evaluate((root) =>
        Array.from(root.querySelectorAll<HTMLElement>('h2, h3, p, li, a'))
          .filter((node) => {
            const rect = node.getBoundingClientRect();
            return node.scrollWidth > node.clientWidth + 1 || rect.left < -1 || rect.right > window.innerWidth + 1;
          })
          .map((node) => node.textContent?.slice(0, 30)),
      );
      expect(overflow).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

      fs.mkdirSync(REVIEW_DIR, { recursive: true });
      await page.addStyleTag({ content: 'header, [role="banner"] { visibility: hidden !important; }' });
      await section.screenshot({ path: path.join(REVIEW_DIR, `documents-${viewport.name}.png`), animations: 'disabled' });
    });
  }
});
