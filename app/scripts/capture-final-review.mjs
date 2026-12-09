import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const outDir = path.join(projectRoot, 'public/visuals/review');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

async function captureReview() {
  const browser = await chromium.launch();

  // 1. Desktop Review (1440x900)
  const desktopPage = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await desktopPage.goto('http://localhost:3000/');
  await desktopPage.waitForTimeout(1500);

  // Desktop Hero comparison screenshot
  await desktopPage.screenshot({
    path: path.join(outDir, 'hero-desktop-after.png'),
    clip: { x: 0, y: 0, width: 1440, height: 900 },
  });

  // Desktop Intro Video section
  const introSectionDesktop = desktopPage.locator('#intro-video');
  await introSectionDesktop.scrollIntoViewIfNeeded();
  await desktopPage.waitForTimeout(500);
  await introSectionDesktop.screenshot({
    path: path.join(outDir, 'intro-video-desktop.png'),
  });

  // Full page desktop
  await desktopPage.screenshot({
    path: path.join(outDir, 'landing-page-desktop.png'),
    fullPage: true,
  });

  // 2. Mobile Review (390x844)
  const mobilePage = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
  });
  await mobilePage.goto('http://localhost:3000/');
  await mobilePage.waitForTimeout(1500);

  // Mobile Hero comparison screenshot
  await mobilePage.screenshot({
    path: path.join(outDir, 'hero-mobile-after.png'),
    clip: { x: 0, y: 0, width: 390, height: 844 },
  });

  // Mobile Intro Video section
  const introSectionMobile = mobilePage.locator('#intro-video');
  await introSectionMobile.scrollIntoViewIfNeeded();
  await mobilePage.waitForTimeout(500);
  await introSectionMobile.screenshot({
    path: path.join(outDir, 'intro-video-mobile-390px.png'),
  });

  // Full page mobile
  await mobilePage.screenshot({
    path: path.join(outDir, 'landing-page-mobile-390px.png'),
    fullPage: true,
  });

  await browser.close();
  console.log('Review screenshots captured successfully in public/visuals/review/');
}

captureReview().catch((err) => {
  console.error(err);
  process.exit(1);
});
