import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Mobile bottom navigation: six equal items linked to existing sections, phone widths only.
 * Screenshots for manual review land in test-results/bottom-nav-review/.
 */

const ITEMS = [
  { id: 'ecosystem', label: 'المنظومة', name: 'المنظومة المقترحة' },
  { id: 'media-video', label: 'الفيديو', name: 'الفيديو التعريفي' },
  { id: 'media-podcast', label: 'البودكاست', name: 'البودكاست' },
  { id: 'media-presentation', label: 'العرض', name: 'العرض التقديمي' },
  { id: 'media-document', label: 'الوثائق', name: 'الوثائق: الدراسة الاستثمارية والمخطط التقني' },
  { id: 'contact', label: 'تواصل', name: 'تواصل وطلب اجتماع تعريفي' },
] as const;
const REVIEW_DIR = path.join(process.cwd(), 'test-results', 'bottom-nav-review');

async function openProposal(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
  await expect(page).toHaveURL(/\/proposal/);
  return page.getByRole('navigation', { name: 'التنقل السريع' });
}

test.describe('Mobile bottom navigation', () => {
  for (const viewport of [
    { name: 'small-phone', width: 320, height: 640 },
    { name: 'phone', width: 390, height: 844 },
  ]) {
    test(`six equal, unclipped items in RTL order on ${viewport.name}`, async ({ page }) => {
      const nav = await openProposal(page, viewport.width, viewport.height);
      await expect(nav).toBeVisible();
      const links = nav.getByRole('link');
      await expect(links).toHaveCount(6);

      const boxes = [];
      for (const [index, item] of ITEMS.entries()) {
        const link = nav.getByRole('link', { name: item.name, exact: true });
        await expect(link).toHaveAttribute('href', `#${item.id}`);
        await expect(link).toContainText(item.label);
        await expect(page.locator(`#${item.id}`)).toHaveCount(1);
        const box = await link.boundingBox();
        if (!box) throw new Error(`${item.id} not rendered`);
        boxes.push(box);
        if (index > 0) expect(box.x).toBeLessThan(boxes[index - 1].x); // RTL: first item on the right
      }
      const widths = boxes.map((box) => box.width);
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
      expect(Math.min(...widths)).toBeGreaterThanOrEqual(viewport.width / 6 - 1);
      // Labels fit their cell: nothing truncated or spilling into a neighbour.
      const clipped = await nav.locator('a > span:last-child').evaluateAll((spans) =>
        spans.filter((span) => span.scrollWidth > span.clientWidth + 0.5).map((span) => span.textContent),
      );
      expect(clipped).toEqual([]);
      // Fixed to the bottom edge, inside the viewport.
      const bar = await nav.boundingBox();
      expect(Math.round((bar?.y ?? 0) + (bar?.height ?? 0))).toBe(viewport.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

      fs.mkdirSync(REVIEW_DIR, { recursive: true });
      await nav.getByRole('link', { name: 'البودكاست', exact: true }).click();
      await expect(nav.getByRole('link', { name: 'البودكاست', exact: true })).toHaveAttribute('aria-current', 'location');
      await page.screenshot({ path: path.join(REVIEW_DIR, `${viewport.name}.png`) });
    });
  }

  test('each item scrolls to its section with the title clear of the header and the bar', async ({ page }) => {
    const nav = await openProposal(page, 360, 740);
    const header = page.locator('header').first();
    for (const item of ITEMS) {
      const link = nav.getByRole('link', { name: item.name, exact: true });
      await link.click();
      const title = page.locator(`#${item.id} h2`).first();
      await expect.poll(async () => {
        const [titleBox, headerBox, barBox] = await Promise.all([title.boundingBox(), header.boundingBox(), nav.boundingBox()]);
        if (!titleBox || !headerBox || !barBox) return false;
        return titleBox.y >= headerBox.y + headerBox.height - 1 && titleBox.y + titleBox.height <= barBox.y;
      }, { message: `${item.id} title visible between header and bar`, timeout: 10_000 }).toBe(true);
      await expect(link, `${item.id} marked as current`).toHaveAttribute('aria-current', 'location', { timeout: 5_000 });
    }
  });

  test('works from the keyboard', async ({ page }) => {
    const nav = await openProposal(page, 390, 844);
    const link = nav.getByRole('link', { name: 'العرض التقديمي', exact: true });
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#media-presentation h2').first()).toBeInViewport();
    await page.keyboard.press('Tab');
    await expect(nav.getByRole('link', { name: /^الوثائق/ })).toBeFocused();
  });

  test('page reserves space so the bar never covers the end of the page', async ({ page }) => {
    const nav = await openProposal(page, 390, 844);
    const barHeight = (await nav.boundingBox())?.height ?? 0;
    expect(barHeight).toBeGreaterThan(0);
    // Measured in document coordinates, so it does not depend on where the page is scrolled: when scrolled to
    // the very end, the last bar-height of the page sits under the bar and must hold no footer content.
    const layout = await page.locator('footer').evaluate((footer) => {
      const nodes = Array.from(footer.querySelectorAll('p, a, li, span')).filter((node) => (node as HTMLElement).offsetParent !== null);
      const lastLine = Math.max(...nodes.map((node) => node.getBoundingClientRect().bottom)) + window.scrollY;
      return { lastLine, pageEnd: document.documentElement.scrollHeight };
    });
    expect(layout.lastLine).toBeLessThanOrEqual(layout.pageEnd - barHeight + 0.5);
    const padding = await page.locator('#root > div').first().evaluate((el) => parseFloat(getComputedStyle(el).paddingBottom));
    expect(padding).toBeGreaterThanOrEqual(barHeight);
  });

  test('hidden on desktop and tablet; desktop navigation unchanged', async ({ page }) => {
    for (const width of [768, 1440]) {
      const nav = await openProposal(page, width, 900);
      await expect(nav).toBeHidden();
      expect(await page.locator('#root > div').first().evaluate((el) => getComputedStyle(el).paddingBottom)).toBe('0px');
    }
    await expect(page.getByRole('navigation', { name: 'التنقل الرئيسي' })).toBeVisible();
  });
});
