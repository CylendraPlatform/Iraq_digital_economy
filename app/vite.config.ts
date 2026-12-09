import path from 'path';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { inspectAttr } from 'kimi-plugin-inspect-react';
import { applySeoToHtml, getBuildSeo, type SiteMode } from './seo/buildSeo';
import { viteAuthPlugin } from './scripts/vite-auth-plugin';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(
  readFileSync(path.join(rootDir, 'src/config/content-manifest.json'), 'utf8'),
) as {
  siteModeDefault: SiteMode;
  seo: { title: string; description: string; ogImage: string };
};

function siteSeoPlugin(mode: string): Plugin {
  const env = loadEnv(mode, rootDir, '');
  const siteMode: SiteMode = 'ministry-proposal';
  const siteUrl = (env.VITE_SITE_URL || '').trim();
  const tags = getBuildSeo(siteMode, siteUrl, manifest.seo);

  return {
    name: 'site-seo-html',
    transformIndexHtml(html) {
      return applySeoToHtml(html, tags);
    },
  };
}

export default defineConfig(({ mode, command }) => {
  const loadedEnv = loadEnv(mode, rootDir, '');
  for (const [key, val] of Object.entries(loadedEnv)) {
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }

  return {
    base: '/',
    plugins: [
      viteAuthPlugin(),
      siteSeoPlugin(mode),
      ...(command === 'serve' ? [inspectAttr()] : []),
      react(),
    ],
    server: {
      host: true,
      port: 3000,
    },
    resolve: {
      alias: {
        '@': path.resolve(rootDir, './src'),
      },
    },
  };
});
