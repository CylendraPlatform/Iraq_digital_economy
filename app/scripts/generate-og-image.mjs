/**
 * Renders, from the logo file public/images/brand-mark.png, using the Playwright Chromium already
 * used by the test suite:
 *   - public/images/og-image.png        1200x630 share card
 *   - public/images/apple-touch-icon.png 180x180, square and opaque (white), as iOS expects
 *   - public/favicon.svg                 light SVG wrapping a 128px rendering of the logo on a white tile
 *   - public/favicon-32.png              PNG fallback for browsers without SVG favicons
 * The logo file itself is never modified.
 *
 * Run manually after changing the project name or palette:
 *   node scripts/generate-og-image.mjs
 *
 * Text is read from src/config/content-manifest.json and src/config/site.ts is the
 * source of truth for the display name below — keep them in sync.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(appRoot, 'public');
const imagesDir = path.join(publicDir, 'images');
const LOGO_URI = `data:image/png;base64,${(await readFile(path.join(imagesDir, 'brand-mark.png'))).toString('base64')}`;

const NAME = 'المنظومة العراقية للعملات المشفرة وتقنيات البلوك تشين';
const TAGLINE = 'تصوّر عراقي لبناء سوق أكثر شفافية، وحوكمة أقوى، وابتكار مسؤول';
const STATUS = 'مشروع مقترح قيد الدراسة والتطوير — ليس منصة تداول ولا خدمة مالية';

// The logo is 500x392 with a transparent background.
const markImg = (width) => `<img src="${LOGO_URI}" width="${width}" height="${Math.round((width * 392) / 500)}" alt="">`;

const ogHtml = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@500;800&display=swap" rel="stylesheet">
<style>
  *{margin:0;box-sizing:border-box}
  body{width:1200px;height:630px;font-family:Tajawal,sans-serif;background:#FAF8F4;color:#0B1F3A;
    background-image:linear-gradient(rgba(11,31,58,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(11,31,58,.05) 1px,transparent 1px);
    background-size:48px 48px;display:flex;flex-direction:column;justify-content:center;padding:0 88px;gap:28px;position:relative}
  .bar{position:absolute;inset:auto 0 0 0;height:18px;background:linear-gradient(90deg,#0F766E,#0B1F3A)}
  h1{font-size:60px;font-weight:800;line-height:1.35;max-width:980px}
  p{font-size:30px;font-weight:500;color:#4F5B6A}
  .status{display:inline-block;font-size:24px;font-weight:500;color:#0F766E;background:#E6F2F0;border-radius:999px;padding:10px 24px;align-self:flex-start}
  .mark{align-self:flex-start;display:block}
</style></head><body><span class="mark">${markImg(128)}</span><h1>${NAME}</h1><p>${TAGLINE}</p><span class="status">${STATUS}</span><div class="bar"></div></body></html>`;

const iconHtml = `<!doctype html><html><body style="margin:0;width:180px;height:180px;display:flex;align-items:center;justify-content:center;background:#fff">${markImg(140)}</body></html>`;
// White rounded tile so the navy link stays visible on dark browser tab bars too.
const faviconHtml = (size) => `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;background:transparent">
<div style="width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.22)}px;background:#fff;display:flex;align-items:center;justify-content:center">${markImg(Math.round(size * 0.86))}</div></body></html>`;

await mkdir(imagesDir, { recursive: true });
// Prefer Playwright's bundled Chromium; fall back to an installed Edge/Chrome channel.
async function launchBrowser() {
  for (const options of [{}, { channel: 'msedge' }, { channel: 'chrome' }]) {
    try {
      return await chromium.launch(options);
    } catch {
      // try the next option
    }
  }
  throw new Error('No Chromium-based browser available. Run `npx playwright install chromium`.');
}

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(ogHtml, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(imagesDir, 'og-image.png') });

  await page.setViewportSize({ width: 180, height: 180 });
  await page.setContent(iconHtml);
  await page.screenshot({ path: path.join(imagesDir, 'apple-touch-icon.png') });

  await page.setViewportSize({ width: 32, height: 32 });
  await page.setContent(faviconHtml(32));
  await page.screenshot({ path: path.join(publicDir, 'favicon-32.png'), omitBackground: true });

  await page.setViewportSize({ width: 128, height: 128 });
  await page.setContent(faviconHtml(128));
  const tile = (await page.screenshot({ omitBackground: true })).toString('base64');
  await writeFile(
    path.join(publicDir, 'favicon.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,${tile}"/></svg>\n`,
  );
} finally {
  await browser.close();
}

process.stdout.write('[og] wrote og-image.png, apple-touch-icon.png, favicon.svg and favicon-32.png from brand-mark.png\n');
