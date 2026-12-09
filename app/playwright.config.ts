import { defineConfig, devices } from '@playwright/test';

const testPort = process.env.PLAYWRIGHT_PORT || '4173';
const testBaseUrl = `http://127.0.0.1:${testPort}`;

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  use: {
    baseURL: testBaseUrl,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      // PLAYWRIGHT_CHANNEL=msedge lets the suite run on an installed browser when Playwright's own is absent.
      use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
    },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${testPort}`,
    url: testBaseUrl,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      LAB_ACCESS_CODE: 'lab2026',
      ACCESS_SESSION_SECRET: 'local-playwright-test-secret-key-32bytes-min',
      VITE_DEV: 'true',
    },
  },
});
