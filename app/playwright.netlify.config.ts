import { defineConfig } from '@playwright/test';
import { NETLIFY_DEV_PORT, NETLIFY_DEV_URL } from './tests-netlify/fixtures';

/**
 * Netlify runtime integration suite.
 *
 * The suite in ./tests runs against `vite preview`, where scripts/vite-auth-plugin.ts
 * re-implements the authentication layer in Node middleware. That proves the
 * application behaves correctly, but it proves nothing about the Netlify
 * deployment: it never loads netlify.toml, never bundles a Netlify Function and
 * never runs the auth-guard Edge Function. A production deploy missing all three
 * still passed that suite.
 *
 * This config runs the same kind of assertions against the real local Netlify
 * runtime instead — Netlify's proxy, the redirect rules from netlify.toml, the
 * bundled Node Functions and the Deno Edge Function.
 */
export default defineConfig({
  testDir: './tests-netlify',
  timeout: 60_000,
  // The runtime is shared process state (rate limiter, single dev server), so
  // these run serially.
  workers: 1,
  fullyParallel: false,
  use: {
    baseURL: NETLIFY_DEV_URL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'netlify-runtime',
    },
  ],
  webServer: {
    command: `npm run build && node scripts/start-netlify-test-server.mjs ${NETLIFY_DEV_PORT}`,
    url: NETLIFY_DEV_URL,
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
