import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const outDir = path.join(projectRoot, 'public/visuals/national-trust');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

async function capture() {
  const browser = await chromium.launch();

  // 1. Desktop Review (1440x900)
  const desktopPage = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await desktopPage.goto('http://localhost:5173/');
  await desktopPage.waitForTimeout(2000); // let intro finish

  await desktopPage.screenshot({
    path: path.join(outDir, 'review-hero-desktop-1440x900.png'),
    clip: { x: 0, y: 0, width: 1440, height: 900 },
  });

  const ecosystemSection = desktopPage.locator('#ecosystem');
  await ecosystemSection.scrollIntoViewIfNeeded();
  await desktopPage.waitForTimeout(1000);
  await desktopPage.screenshot({
    path: path.join(outDir, 'review-ecosystem-desktop-1440x900.png'),
  });

  // 2. Mobile Review (390x844)
  const mobilePage = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
  });
  await mobilePage.goto('http://localhost:5173/');
  await mobilePage.waitForTimeout(2000);

  await mobilePage.screenshot({
    path: path.join(outDir, 'review-hero-mobile-390x844.png'),
    clip: { x: 0, y: 0, width: 390, height: 844 },
  });

  const mobileEcosystem = mobilePage.locator('#ecosystem');
  await mobileEcosystem.scrollIntoViewIfNeeded();
  await mobilePage.waitForTimeout(1000);
  await mobilePage.screenshot({
    path: path.join(outDir, 'review-ecosystem-mobile-390x844.png'),
  });

  await browser.close();
  console.log('Screenshots captured successfully in public/visuals/national-trust/');
}

capture().catch((err) => {
  console.error(err);
  process.exit(1);
});
