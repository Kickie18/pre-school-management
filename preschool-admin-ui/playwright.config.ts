import { defineConfig, devices } from '@playwright/test';

/**
 * E2E config: drives the installed Microsoft Edge browser (channel 'msedge') instead of a
 * downloaded Chromium build, since corporate network/TLS policies can block the Playwright
 * browser CDN. Run `npx playwright install chromium` once normal internet access is available
 * to switch back to a downloaded Chromium if preferred.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:4200',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'edge',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
  ],
});
