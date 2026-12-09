import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(appRoot, 'public');
const manifestPath = path.join(appRoot, 'src/config/content-manifest.json');

const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));

/**
 * Media entries marked "ready" must point at a real file under public/.
 * Entries that are disabled or still "preparing"/"unavailable" render as placeholders.
 * @param {Record<string, { enabled?: boolean, status?: string, src?: string, poster?: string }>} media
 * @returns {string[]}
 */
function readyMediaFiles(media = {}) {
  return Object.values(media).flatMap((entry) => {
    if (!entry?.enabled || entry.status !== 'ready') return [];
    return [entry.src, entry.poster]
      .filter((value) => typeof value === 'string' && value.trim() !== '')
      .map((value) => value.replace(/^\/+/, ''));
  });
}

const ASSETS = {
  critical: [...manifest.assets.critical, ...readyMediaFiles(manifest.media)],
  optional: [...manifest.assets.optional],
};

async function missing(files) {
  const results = await Promise.all(
    files.map(async (asset) => {
      try {
        await access(path.join(publicRoot, asset));
        return null;
      } catch {
        return asset;
      }
    }),
  );
  return results.filter(Boolean);
}

const [missingCritical, missingOptional] = await Promise.all([
  missing(ASSETS.critical),
  missing(ASSETS.optional),
]);

for (const asset of missingOptional) {
  console.warn(`[assets] optional asset missing: public/${asset}`);
}
for (const asset of missingCritical) {
  console.error(`[assets] critical asset missing: public/${asset}`);
}

if (missingCritical.length) {
  console.error(`[assets] validation failed: ${missingCritical.length} critical asset(s) missing`);
  process.exit(1);
}

console.log(`[assets] validation passed (${ASSETS.critical.length} critical asset(s) checked)`);
