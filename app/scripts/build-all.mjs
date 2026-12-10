import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const protectedDir = path.join(distDir, 'protected');
const protectedImagesDir = path.join(protectedDir, 'images');

console.log('[build-all] 🚀 Starting 3-tier isolated physical bundle builds...');

// 1. Build Public Entry (dist/) + Public Lab Gate (dist/lab/gate.html)
console.log('\n[build-all] [1/3] Building Public Entry and Lab Gate (dist/)...');
execSync('npx vite build --config vite.config.public.ts', { stdio: 'inherit', cwd: rootDir });

// Ensure dist/lab/index.html is the public lab gate
const distLabGate = path.join(distDir, 'lab/gate.html');
const distLabIndex = path.join(distDir, 'lab/index.html');
if (fs.existsSync(distLabGate)) {
  fs.copyFileSync(distLabGate, distLabIndex);
}

// Ensure protected directories exist
if (!fs.existsSync(protectedDir)) {
  fs.mkdirSync(protectedDir, { recursive: true });
}
if (!fs.existsSync(protectedImagesDir)) {
  fs.mkdirSync(protectedImagesDir, { recursive: true });
}

// 2. Build Protected Proposal Entry (dist/protected/proposal/)
console.log('\n[build-all] [2/3] Building Protected Proposal Bundle (dist/protected/proposal/)...');
execSync('npx vite build --config vite.config.proposal.ts', { stdio: 'inherit', cwd: rootDir });

const proposalSubHtml = path.join(protectedDir, 'proposal/proposal/index.html');
const proposalTargetHtml = path.join(protectedDir, 'proposal/index.html');
if (fs.existsSync(proposalSubHtml) && !fs.existsSync(proposalTargetHtml)) {
  fs.copyFileSync(proposalSubHtml, proposalTargetHtml);
}

// 3. Build Protected Lab Entry (dist/protected/lab/)
console.log('\n[build-all] [3/3] Building Protected Lab Bundle (dist/protected/lab/)...');
execSync('npx vite build --config vite.config.lab.ts', { stdio: 'inherit', cwd: rootDir });

const labSubHtml = path.join(protectedDir, 'lab/lab/index.html');
const labTargetHtml = path.join(protectedDir, 'lab/index.html');
if (fs.existsSync(labSubHtml) && !fs.existsSync(labTargetHtml)) {
  fs.copyFileSync(labSubHtml, labTargetHtml);
}

// 4. Classify & Protect Sensitive Images
const sensitiveImages = [
  'design-customer-app.jpg',
  'design-finance-portal.jpg',
  'hero-bg.jpg',
  'hero-phone.png',
  'podcast-cover.jpg',
  'trust-hub-poster.jpg',
  'trust-hub.jpg',
  'ui-admin-console.jpg',
  'ui-api-docs.jpg',
  'ui-bank-portal.jpg',
  'ui-customer-app.jpg',
  'ui-merchant-dashboard.jpg',
  'ui-trust-hub.jpg',
];

const distImagesDir = path.join(distDir, 'images');
for (const img of sensitiveImages) {
  const publicImgPath = path.join(distImagesDir, img);
  const protectedImgPath = path.join(protectedImagesDir, img);
  if (fs.existsSync(publicImgPath)) {
    fs.copyFileSync(publicImgPath, protectedImgPath);
    fs.unlinkSync(publicImgPath); // Remove from public dist/images/
  }
}

// 5. Copy sensitive assets into dist/protected/ for strict gatekeeper serving
const publicDir = path.join(rootDir, 'public');
// Media directories plus every root-level PDF are treated as sensitive (served only via the auth guard).
const rootPdfs = fs.existsSync(publicDir)
  ? fs.readdirSync(publicDir).filter((name) => name.toLowerCase().endsWith('.pdf'))
  : [];
for (const item of ['slides', 'audio', 'video', 'visuals', 'documentations', ...rootPdfs]) {
  const srcPath = path.join(publicDir, item);
  const destPath = path.join(protectedDir, item);
  if (fs.existsSync(srcPath)) {
    if (fs.lstatSync(srcPath).isDirectory()) {
      fs.cpSync(srcPath, destPath, { recursive: true });
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }

  // Remove from public root in dist/
  const distPublicItem = path.join(distDir, item);
  if (fs.existsSync(distPublicItem)) {
    fs.rmSync(distPublicItem, { recursive: true, force: true });
  }
}

// 6. Ensure dist/_redirects exists with correct function routing
const redirectsContent = `/api/auth/login    /.netlify/functions/auth-login    200!
/api/auth/session  /.netlify/functions/auth-session  200!
/api/auth/logout   /.netlify/functions/auth-logout   200!
/*                 /index.html                       200
`;
fs.writeFileSync(path.join(distDir, '_redirects'), redirectsContent, 'utf8');

console.log('\n[build-all] ✅ 3-Tier Build complete with full physical bundle & sensitive asset isolation.');

