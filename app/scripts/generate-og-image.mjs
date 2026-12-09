/**
 * Renders public/images/og-image.png (1200x630) and public/images/apple-touch-icon.png
 * from inline HTML using the Playwright Chromium already used by the test suite.
 *
 * Run manually after changing the project name or palette:
 *   node scripts/generate-og-image.mjs
 *
 * Text is read from src/config/content-manifest.json and src/config/site.ts is the
 * source of truth for the display name below — keep them in sync.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imagesDir = path.join(appRoot, 'public', 'images');

const NAME = 'المنظومة العراقية للعملات المشفرة وتقنيات البلوك تشين';
const TAGLINE = 'تصوّر عراقي لبناء سوق أكثر شفافية، وحوكمة أقوى، وابتكار مسؤول';
const STATUS = 'مشروع مقترح قيد الدراسة والتطوير — ليس منصة تداول ولا خدمة مالية';

const MARK = `<svg viewBox="0 0 40 40" width="96" height="96"><rect width="40" height="40" rx="10" fill="#0B1F3A"/><path d="M11 15.5 20 10l9 5.5v9L20 30l-9-5.5z" fill="none" stroke="#2DAA9E" stroke-width="2" stroke-linejoin="round"/><path d="M20 10v20M11 15.5l18 9M29 15.5l-18 9" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/><circle cx="20" cy="20" r="3" fill="#fff"/></svg>`;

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
</style></head><body>${MARK}<h1>${NAME}</h1><p>${TAGLINE}</p><span class="status">${STATUS}</span><div class="bar"></div></body></html>`;

const iconHtml = `<!doctype html><html><body style="margin:0;width:180px;height:180px;display:flex;align-items:center;justify-content:center;background:#0B1F3A">${MARK.replace('width="96" height="96"', 'width="180" height="180"')}</body></html>`;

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
} finally {
  await browser.close();
}

process.stdout.write('[og] wrote public/images/og-image.png and apple-touch-icon.png\n');
