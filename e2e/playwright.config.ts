import { defineConfig, devices } from '@playwright/test';

/**
 * E2E tests run against fixtures/demo-library. The `webServer` entry (`showdeck dev` in the
 * fixture) is added in Phase 1, together with the first tests.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  use: {
    trace: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
