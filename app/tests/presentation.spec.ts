import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Presentation viewer: source files, browse mode, presenter mode, progressive reveal, audience window sync,
 * offline behaviour and visual captures on desktop, tablet and mobile.
 * Screenshots for manual review land in test-results/presentation-review/.
 */

const SLIDE_COUNT = 44;
const SLIDES_DIR = path.join(process.cwd(), 'public', 'slides');
const REVIEW_DIR = path.join(process.cwd(), 'test-results', 'presentation-review');
const REVEALS = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'src', 'features', 'presentation', 'slide-reveals.json'), 'utf8'),
) as { slides: Record<string, { label: string; rects: { x: number; y: number; w: number; h: number; c: string }[] }[]> };

const NOTES = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'src', 'features', 'presentation', 'speaker-notes.json'), 'utf8'),
) as Record<string, string>;
const firstNoteLine = (slide: number): string => NOTES[String(slide)].split(/\r?\n/)[0].trim();

const stepsOf = (slide: number): number => REVEALS.slides[String(slide)]?.length ?? 0;

async function openProposal(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
  await expect(page).toHaveURL(/\/proposal/);
  await expect(page.locator('#top')).toBeVisible();
}

async function openViewer(page: Page) {
  await openProposal(page);
  const viewer = page.getByTestId('deck-viewer');
  await viewer.scrollIntoViewIfNeeded();
  await expect(page.getByTestId('deck-stage')).toHaveAttribute('data-load', 'ready');
  return viewer;
}

/** Collects console errors, failed requests and any request leaving the local origin. */
function watchPage(page: Page) {
  const errors: string[] = [];
  const failed: string[] = [];
  const external: string[] = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('response', (res) => { if (res.status() >= 400) failed.push(`${res.status()} ${res.url()}`); });
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return;
    if (!['127.0.0.1', 'localhost'].includes(url.hostname)) external.push(req.url());
  });
  return { errors, failed, external };
}

test.describe('Presentation source files', () => {
  test('44 numbered slides, 44 thumbnails and a PDF with 44 pages', () => {
    const names = fs.readdirSync(SLIDES_DIR).filter((n) => n.toLowerCase().endsWith('.jpg'));
    const numbers = names.map((n) => Number(/^slide \((\d+)\)\.jpg$/.exec(n)?.[1])).sort((a, b) => a - b);
    expect(numbers).toEqual(Array.from({ length: SLIDE_COUNT }, (_, i) => i + 1));

    const thumbs = fs.readdirSync(path.join(SLIDES_DIR, 'thumbs')).sort();
    expect(thumbs).toEqual(Array.from({ length: SLIDE_COUNT }, (_, i) => `slide-${String(i + 1).padStart(2, '0')}.webp`));

    const pdf = fs.readFileSync(path.join(SLIDES_DIR, 'presentation.pdf'));
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) ?? [];
    expect(pages.length).toBe(SLIDE_COUNT);
  });

  test('reveal data is valid: real slides, rectangles inside the slide, labelled steps', () => {
    const keys = Object.keys(REVEALS.slides).map(Number);
    expect(keys.length).toBe(43);
    expect(keys).not.toContain(1); // the cover stays whole
    for (const key of keys) {
      expect(key).toBeGreaterThanOrEqual(1);
      expect(key).toBeLessThanOrEqual(SLIDE_COUNT);
      for (const step of REVEALS.slides[String(key)]) {
        expect(step.label.trim().length, `slide ${key} label`).toBeGreaterThan(0);
        expect(step.rects.length).toBeGreaterThan(0);
        for (const r of step.rects) {
          expect(r.x).toBeGreaterThanOrEqual(0);
          expect(r.y).toBeGreaterThanOrEqual(0);
          expect(r.x + r.w).toBeLessThanOrEqual(100.001);
          expect(r.y + r.h).toBeLessThanOrEqual(100.001);
          expect(r.c).toMatch(/^#[0-9a-f]{6}$/i);
        }
      }
    }
    // Click counts follow content, so they differ from slide to slide.
    expect(new Set(keys.map(stepsOf)).size).toBeGreaterThan(3);
  });
});

test.describe('Presentation browse mode', () => {
  test('header copy, counter and end-stop navigation without wrap-around', async ({ page }) => {
    const watch = watchPage(page);
    const viewer = await openViewer(page);
    const section = page.locator('#media-presentation');
    await expect(section).toContainText('العرض الاستثماري · 2027–2035');
    await expect(section.getByRole('heading', { name: 'استعرض العرض الاستثماري للمشروع' })).toBeVisible();
    await expect(section).toContainText('44 شريحة تستعرض التحول العالمي');

    await expect(page.getByTestId('deck-counter')).toHaveText('الشريحة 1 من 44');
    await expect(page.getByTestId('deck-prev')).toBeDisabled();
    await page.getByTestId('deck-next').click();
    await expect(page.getByTestId('deck-counter')).toHaveText('الشريحة 2 من 44');

    await viewer.focus();
    await page.keyboard.press('End');
    await expect(page.getByTestId('deck-counter')).toHaveText('الشريحة 44 من 44');
    await expect(page.getByTestId('deck-next')).toBeDisabled();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('deck-counter')).toHaveText('الشريحة 44 من 44');
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByTestId('deck-counter')).toHaveText('الشريحة 43 من 44');
    await page.keyboard.press('Home');
    await expect(page.getByTestId('deck-counter')).toHaveText('الشريحة 1 من 44');

    expect(watch.errors).toEqual([]);
    expect(watch.failed).toEqual([]);
    expect(watch.external, 'viewer must not need the internet').toEqual([]);
  });

  test('every thumbnail opens the slide with the same number, shown whole at 16:9', async ({ page }) => {
    test.setTimeout(120_000);
    await openViewer(page);
    const thumbs = page.getByTestId('deck-thumbs').locator('li');
    await expect(thumbs).toHaveCount(SLIDE_COUNT);
    for (let n = 1; n <= SLIDE_COUNT; n += 1) {
      const thumb = page.locator(`[data-thumb="${n}"] button`);
      await expect(thumb).toContainText(String(n));
      await thumb.click();
      await expect(page.getByTestId('deck-counter')).toHaveText(`الشريحة ${n} من 44`);
      const stage = page.getByTestId('deck-stage');
      await expect(stage).toHaveAttribute('data-load', 'ready');
      await expect(stage.locator('img')).toHaveAttribute('src', `/slides/${encodeURIComponent(`slide (${n}).jpg`)}`);
      await expect(thumb).toHaveAttribute('aria-current', 'true');
      await expect(thumb).toBeInViewport();
    }
    const fit = await page.getByTestId('deck-stage').locator('img').evaluate((el: HTMLImageElement) => ({
      natural: el.naturalWidth / el.naturalHeight,
      box: el.getBoundingClientRect().width / el.getBoundingClientRect().height,
      fit: getComputedStyle(el).objectFit,
    }));
    expect(fit.fit).toBe('contain');
    expect(Math.abs(fit.natural - 16 / 9)).toBeLessThan(0.01);
    expect(Math.abs(fit.box - 16 / 9)).toBeLessThan(0.01);
  });

  test('thumbnails load lazily (not all 44 at once)', async ({ page }) => {
    await openViewer(page);
    const lazy = await page.getByTestId('deck-thumbs').locator('img').evaluateAll((imgs) => imgs.every((i) => (i as HTMLImageElement).loading === 'lazy'));
    expect(lazy).toBe(true);
  });

  test('PDF can be opened and downloaded and is served whole', async ({ page }) => {
    await openViewer(page);
    const download = page.getByTestId('deck-pdf-download');
    await expect(download).toContainText('تحميل العرض PDF');
    await expect(download).toHaveAttribute('href', '/slides/presentation.pdf');
    await expect(download).toHaveAttribute('download', 'iraq-digital-economy-presentation.pdf');
    await expect(page.getByTestId('deck-pdf-open')).toHaveAttribute('target', '_blank');
    const response = await page.request.get('/slides/presentation.pdf');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/pdf');
    expect((await response.body()).length).toBe(fs.statSync(path.join(SLIDES_DIR, 'presentation.pdf')).size);
  });

  test('slides and PDF stay behind the proposal session', async ({ request }) => {
    for (const url of ['/slides/presentation.pdf', `/slides/${encodeURIComponent('slide (2).jpg')}`, '/slides/thumbs/slide-02.webp']) {
      const res = await request.get(url, { maxRedirects: 0 });
      expect(res.status(), url).not.toBe(200);
    }
  });

  test('fullscreen button opens the whole-slide view and closes back to the same slide', async ({ page }) => {
    await openViewer(page);
    await page.locator('[data-thumb="5"] button').click();
    await page.getByTestId('deck-fullscreen').click();
    const show = page.getByTestId('deck-show');
    await expect(show).toBeVisible();
    await expect(show).toHaveAttribute('data-progressive', 'false');
    await expect(page.getByTestId('show-stage')).toHaveAttribute('data-step', String(stepsOf(5)));
    await page.getByTestId('show-next').click();
    await expect(page.getByTestId('deck-show-counter')).toContainText('الشريحة 6 من 44');
    await page.getByTestId('close-show').click();
    await expect(show).toHaveCount(0);
    await expect(page.getByTestId('deck-counter')).toHaveText('الشريحة 6 من 44');
  });
});

test.describe('Presentation presenter mode', () => {
  test('a slide advances only after its reveal steps, and going back hides them again', async ({ page }) => {
    await openViewer(page);
    await page.locator('[data-thumb="2"] button').click();
    await page.getByTestId('start-show').click();
    const stage = page.getByTestId('show-stage');
    await expect(stage).toHaveAttribute('data-slide', '2');
    await expect(stage).toHaveAttribute('data-step', '0');
    await expect(stage).toHaveAttribute('data-load', 'ready');

    const steps = stepsOf(2);
    for (let s = 1; s <= steps; s += 1) {
      await page.keyboard.press(s % 2 ? 'Space' : 'ArrowRight');
      await expect(stage).toHaveAttribute('data-step', String(s));
      await expect(stage.locator(`[data-reveal-step="${s}"]`)).toHaveAttribute('data-revealed', 'true');
      if (s < steps) await expect(stage.locator(`[data-reveal-step="${s + 1}"]`)).toHaveAttribute('data-revealed', 'false');
    }
    await page.keyboard.press('Enter');
    await expect(stage).toHaveAttribute('data-slide', '3');
    await expect(stage).toHaveAttribute('data-step', '0');

    await page.keyboard.press('ArrowLeft');
    await expect(stage).toHaveAttribute('data-slide', '2');
    await expect(stage).toHaveAttribute('data-step', String(steps));
    await page.keyboard.press('Backspace');
    await expect(stage).toHaveAttribute('data-step', String(steps - 1));
    await page.keyboard.press('r');
    await expect(stage).toHaveAttribute('data-step', '0');
  });

  test('keyboard: Home, End, G go-to, B blackout, typing does not trigger shortcuts', async ({ page }) => {
    await openViewer(page);
    await page.getByTestId('start-show').click();
    const stage = page.getByTestId('show-stage');
    await page.keyboard.press('End');
    await expect(stage).toHaveAttribute('data-slide', '44');
    await page.keyboard.press('Home');
    await expect(stage).toHaveAttribute('data-slide', '1');

    await page.keyboard.press('g');
    const input = page.getByLabel('رقم الشريحة');
    await expect(input).toBeFocused();
    await input.pressSequentially('38');
    await expect(stage).toHaveAttribute('data-slide', '1');
    await input.press('Enter');
    await expect(stage).toHaveAttribute('data-slide', '38');
    await expect(stage).toHaveAttribute('data-step', '0');

    await page.keyboard.press('b');
    await expect(page.getByTestId('deck-blackout')).toBeVisible();
    await page.keyboard.press('b');
    await expect(page.getByTestId('deck-blackout')).toHaveCount(0);
  });

  test('arrow direction is configurable', async ({ page }) => {
    await openViewer(page);
    await page.getByTestId('start-show').click();
    const stage = page.getByTestId('show-stage');
    await page.getByTestId('arrow-direction').selectOption('rtl');
    await page.getByTestId('show-advance').click(); // cover slide has no steps: moves on
    await expect(stage).toHaveAttribute('data-slide', '2');
    await page.keyboard.press('ArrowLeft');
    await expect(stage).toHaveAttribute('data-step', '1');
    await page.keyboard.press('ArrowRight');
    await expect(stage).toHaveAttribute('data-step', '0');
  });

  test('"show full slide" switch turns progressive reveal off', async ({ page }) => {
    await openViewer(page);
    await page.locator('[data-thumb="14"] button').click();
    await page.getByTestId('start-show').click();
    await expect(page.getByTestId('show-stage')).toHaveAttribute('data-step', '0');
    await page.getByTestId('toggle-progressive').uncheck();
    await expect(page.getByTestId('show-stage')).toHaveAttribute('data-step', String(stepsOf(14)));
    await page.getByTestId('show-next').click();
    await expect(page.getByTestId('show-stage')).toHaveAttribute('data-slide', '15');
    await expect(page.getByTestId('show-stage')).toHaveAttribute('data-step', String(stepsOf(15)));
  });

  test('speaker notes come from the PPTX: one non-empty note per slide', () => {
    expect(fs.existsSync(path.join(process.cwd(), 'source', 'presentation.pptx'))).toBe(true);
    expect(fs.existsSync(path.join(SLIDES_DIR, 'presentation.pptx')), 'the PPTX must stay out of public/').toBe(false);
    expect(Object.keys(NOTES).sort((a, b) => Number(a) - Number(b))).toEqual(
      Array.from({ length: SLIDE_COUNT }, (_, i) => String(i + 1)),
    );
    for (const [slide, note] of Object.entries(NOTES)) {
      expect(note.trim().length, `slide ${slide} note`).toBeGreaterThan(40);
    }
  });

  test('presenter console: next step label, remaining steps, timer and speaker notes', async ({ page }) => {
    await openViewer(page);
    await page.locator('[data-thumb="38"] button').click();
    await page.getByTestId('start-presenter').click();
    const consoleView = page.getByTestId('presenter-console');
    await expect(consoleView).toBeVisible();
    await expect(page.getByTestId('presenter-remaining')).toHaveText(String(stepsOf(38)));
    await expect(page.getByTestId('presenter-next-label')).toContainText(REVEALS.slides['38'][0].label);
    await page.getByTestId('presenter-next').click();
    await expect(page.getByTestId('presenter-remaining')).toHaveText(String(stepsOf(38) - 1));
    const notes = page.getByTestId('speaker-notes-text');
    await expect(notes).toContainText(firstNoteLine(38));
    await page.getByTestId('presenter-current').waitFor();
    await page.keyboard.press('End');
    await expect(notes).toContainText(firstNoteLine(44));
    await expect(notes).not.toContainText(firstNoteLine(38));
    await expect(consoleView).toContainText('الوقت المنقضي');
  });

  test('audience window follows the presenter, never shows notes, and resyncs when reopened', async ({ page, context }) => {
    await openViewer(page);
    await page.locator('[data-thumb="31"] button').click();
    await page.getByTestId('start-presenter').click();

    await expect(page.getByTestId('speaker-notes-text')).toContainText(firstNoteLine(31));
    const notesChunkRequests: string[] = [];
    context.on('request', (request) => {
      // URL first: request.frame() throws for the popup's own navigation request (issued before its frame exists).
      if (/speaker-notes/.test(request.url()) && request.frame().page() !== page) notesChunkRequests.push(request.url());
    });
    const [audience] = await Promise.all([context.waitForEvent('page'), page.getByTestId('open-audience').click()]);
    await audience.waitForLoadState();
    const aStage = audience.getByTestId('audience-stage');
    await expect(aStage).toHaveAttribute('data-slide', '31');
    await expect(aStage).toHaveAttribute('data-step', '0');
    await expect(audience.getByTestId('speaker-notes')).toHaveCount(0);
    await expect(audience.locator('body')).not.toContainText('ملاحظات المتحدث');
    await expect(audience.locator('body')).not.toContainText(firstNoteLine(31));

    await page.getByTestId('presenter-next').click();
    await page.getByTestId('presenter-next').click();
    await expect(aStage).toHaveAttribute('data-step', '2');

    await audience.close();
    await page.getByTestId('presenter-next').click();
    const [reopened] = await Promise.all([context.waitForEvent('page'), page.getByTestId('open-audience').click()]);
    await expect(reopened.getByTestId('audience-stage')).toHaveAttribute('data-step', '3');
    await expect(reopened.getByTestId('audience-stage')).toHaveAttribute('data-slide', '31');
    await expect(reopened.locator('body')).not.toContainText(firstNoteLine(31));
    expect(notesChunkRequests, 'the audience window must never fetch the notes chunk').toEqual([]);
  });
});

test.describe('Presentation visual review', () => {
  const viewports = [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'tablet', width: 820, height: 1180 },
    { name: 'mobile', width: 390, height: 844 },
  ] as const;

  for (const vp of viewports) {
    test(`renders without overflow on ${vp.name}`, async ({ page }) => {
      const watch = watchPage(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await openViewer(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      await page.locator('#media-presentation').screenshot({ path: path.join(REVIEW_DIR, `section-${vp.name}.png`) });

      await page.getByTestId('start-show').click();
      await expect(page.getByTestId('show-stage')).toHaveAttribute('data-load', 'ready');
      const box = await page.getByTestId('show-stage').boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        expect(box.width).toBeLessThanOrEqual(vp.width);
        expect(Math.abs(box.width / box.height - 16 / 9)).toBeLessThan(0.02);
      }
      await page.screenshot({ path: path.join(REVIEW_DIR, `show-${vp.name}.png`) });
      await page.getByTestId('toggle-console').click();
      await expect(page.getByTestId('presenter-current')).toHaveAttribute('data-load', 'ready');
      await page.screenshot({ path: path.join(REVIEW_DIR, `console-${vp.name}.png`) });
      expect(watch.errors).toEqual([]);
      expect(watch.failed).toEqual([]);
      expect(watch.external).toEqual([]);
    });
  }

  test('reveal steps of pilot slides 2, 14, 27, 31, 36, 38 (captures for review)', async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openViewer(page);
    await page.getByTestId('start-show').click();
    const stage = page.getByTestId('show-stage');
    for (const slide of [2, 14, 27, 31, 36, 38]) {
      await page.keyboard.press('g');
      await page.getByLabel('رقم الشريحة').fill(String(slide));
      await page.getByLabel('رقم الشريحة').press('Enter');
      await expect(stage).toHaveAttribute('data-slide', String(slide));
      await expect(stage).toHaveAttribute('data-load', 'ready');
      for (let s = 0; s <= stepsOf(slide); s += 1) {
        await expect(stage).toHaveAttribute('data-step', String(s));
        await stage.screenshot({ path: path.join(REVIEW_DIR, `reveal-${String(slide).padStart(2, '0')}-step-${s}.png`) });
        if (s < stepsOf(slide)) await page.keyboard.press('Space');
      }
    }
  });
});
