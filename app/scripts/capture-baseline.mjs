import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const outDir = path.join(projectRoot, 'public/visuals/baseline');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

async function captureBaseline() {
  const browser = await chromium.launch();

  // Desktop
  const desktopPage = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await desktopPage.goto('http://localhost:3000/');
  await desktopPage.waitForTimeout(1500);
  await desktopPage.screenshot({
    path: path.join(outDir, 'hero-desktop-baseline.png'),
    clip: { x: 0, y: 0, width: 1440, height: 900 },
  });

  // Mobile
  const mobilePage = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
  });
  await mobilePage.goto('http://localhost:3000/');
  await mobilePage.waitForTimeout(1500);
  await mobilePage.screenshot({
    path: path.join(outDir, 'hero-mobile-baseline.png'),
    clip: { x: 0, y: 0, width: 390, height: 844 },
  });

  await browser.close();
  console.log('Baseline screenshots saved.');
}

captureBaseline().catch((err) => {
  console.error(err);
  process.exit(1);
});
