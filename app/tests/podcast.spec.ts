import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Podcast section: real cover photo and real audio, served from the site's own paths.
 * Player behaviour (duration, play, pause, seek, volume) is covered in tests/smoke.spec.ts.
 * Screenshots for manual review land in test-results/podcast-review/.
 */

const COVER_SRC = '/images/podcast.png';
const COVER_FILE = path.join(process.cwd(), 'public', 'images', 'podcast.png');
const AUDIO_FILE = path.join(process.cwd(), 'public', 'audio', 'audio-iraq_digital_economy.mp3');
const REVIEW_DIR = path.join(process.cwd(), 'test-results', 'podcast-review');

async function openPodcast(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
  await expect(page).toHaveURL(/\/proposal/);
  const section = page.locator('#media-podcast');
  await section.scrollIntoViewIfNeeded();
  return section;
}

test.describe('Podcast section', () => {
  test('cover is the supplied photo, served unchanged, with alt text', async ({ page }) => {
    const section = await openPodcast(page);
    const cover = section.getByTestId('podcast-cover').getByRole('img');
    await expect(cover).toHaveAttribute('src', COVER_SRC);
    await expect(cover).toHaveAttribute('alt', /غلاف الحلقة.*استوديو/);
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth), { timeout: 15_000 }).toBe(1672);
    const body = await (await page.request.get(COVER_SRC)).body();
    expect(body.equals(fs.readFileSync(COVER_FILE))).toBe(true);
  });

  test('audio file served to the session is the real file', async ({ page }) => {
    await openPodcast(page);
    const size = fs.statSync(AUDIO_FILE).size;
    const response = await page.request.get('/audio/audio-iraq_digital_economy.mp3', { headers: { Range: `bytes=${size - 16}-${size - 1}` } });
    expect(response.status()).toBe(206);
    expect(response.headers()['content-range']).toBe(`bytes ${size - 16}-${size - 1}/${size}`);
  });

  test('no decorative waveform; progress bar follows the real position', async ({ page }) => {
    const section = await openPodcast(page);
    await expect(section.locator('[data-decorative]')).toHaveCount(0);
    const audio = section.locator('audio');
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration), { timeout: 20_000 }).toBeGreaterThan(60);
    const duration = await audio.evaluate((el: HTMLAudioElement) => el.duration);
    await section.getByRole('slider', { name: 'موضع التشغيل في الحلقة' }).fill(String(Math.floor(duration / 2)));
    const bar = section.getByTestId('podcast-progress').locator('span');
    await expect.poll(() => bar.evaluate((el) => Math.round(parseFloat((el as HTMLElement).style.width)))).toBe(50);
  });

  test('play button works from the keyboard', async ({ page }) => {
    const section = await openPodcast(page);
    const audio = section.locator('audio');
    await audio.evaluate((el: HTMLAudioElement) => { el.muted = true; });
    await section.getByRole('button', { name: 'تشغيل البودكاست' }).focus();
    await page.keyboard.press('Enter');
    await expect(section.getByTestId('podcast-state')).toHaveText('قيد التشغيل', { timeout: 15_000 });
    await page.keyboard.press('Space');
    await expect(section.getByTestId('podcast-state')).toHaveText('متوقف مؤقتاً');
  });

  for (const viewport of [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'mobile', width: 390, height: 844 },
  ]) {
    test(`layout on ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const section = await openPodcast(page);
      const cover = await section.getByTestId('podcast-cover').boundingBox();
      const player = await section.getByTestId('podcast-player').boundingBox();
      if (!cover || !player) throw new Error('podcast episode is not rendered');
      if (viewport.name === 'desktop') {
        // RTL: cover on the right, player beside it.
        expect(cover.x).toBeGreaterThan(player.x);
      } else {
        expect(player.y).toBeGreaterThan(cover.y + cover.height - 1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await expect.poll(() => section.locator('audio').evaluate((el: HTMLAudioElement) => el.duration), { timeout: 20_000 }).toBeGreaterThan(60);
      await expect.poll(() => section.getByTestId('podcast-cover').getByRole('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1672);

      fs.mkdirSync(REVIEW_DIR, { recursive: true });
      await page.addStyleTag({ content: 'header, [role="banner"] { visibility: hidden !important; }' });
      // The episode card fits the viewport; capturing the whole (taller) section can drop the decoded cover.
      const episode = section.getByTestId('podcast-episode');
      await episode.scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(REVIEW_DIR, `podcast-${viewport.name}.png`), clip: (await episode.boundingBox()) ?? undefined, animations: 'disabled' });
    });
  }
});
