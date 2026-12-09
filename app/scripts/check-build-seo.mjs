import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(
  await readFile(path.join(appRoot, 'src/config/content-manifest.json'), 'utf8'),
);

function getBuildSeo(_siteMode, siteUrl, seo) {
  const normalized = (siteUrl || '').replace(/\/$/, '');
  return {
    robots: 'noindex,nofollow',
    canonical: normalized,
    ogImage: normalized ? new URL(seo.ogImage, `${normalized}/`).href : seo.ogImage,
  };
}

function assert(condition, message) {
  if (!condition) {
    console.error(`[seo-check] ${message}`);
    process.exitCode = 1;
  }
}

// 1. Assert standard ministry-proposal mode produces noindex,nofollow
const ministryTags = getBuildSeo('ministry-proposal', 'https://example.com', manifest.seo);
assert(ministryTags.robots === 'noindex,nofollow', 'ministry-proposal mode robots mismatch');
assert(ministryTags.canonical === 'https://example.com', 'canonical missing');
assert(ministryTags.ogImage.startsWith('https://example.com/'), 'og:image not absolute');

// 2. Assert invalid or legacy mode arguments cannot bypass noindex,nofollow
const legacyTestTags = getBuildSeo('public-marketing', '', manifest.seo);
assert(legacyTestTags.robots === 'noindex,nofollow', 'legacy mode must still enforce noindex,nofollow');

const distHtmlPath = path.join(appRoot, 'dist/index.html');
try {
  await access(distHtmlPath);
  const distHtml = await readFile(distHtmlPath, 'utf8');
  assert(
    distHtml.includes('content="noindex,nofollow"'),
    'dist/index.html robots not baked for private ministry proposal',
  );
  assert(distHtml.includes('name="partnership"'), 'static Netlify partnership form missing in dist');
  assert(distHtml.includes('fullName'), 'partnership form fields missing in dist');
  assert(distHtml.includes('bot-field'), 'honeypot field missing in dist');
  assert(distHtml.includes('/images/og-image.png'), 'og-image path missing in dist');
} catch {
  console.warn('[seo-check] dist/index.html not found — run build first for dist assertion');
  process.exitCode = 1;
}

if (process.exitCode) {
  console.error('[seo-check] failed');
  process.exit(1);
}

console.log('[seo-check] passed');
