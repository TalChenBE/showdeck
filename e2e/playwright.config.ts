import { defineConfig, devices } from '@playwright/test';

/**
 * E2E tests run against fixtures/demo-library, served two ways:
 * - `dev`: `showdeck dev` (drafts and /dev routes on)
 * - `build`: `showdeck build` then `showdeck preview` (the static site)
 * `dev-hmr` edits fixture files, so it runs after `dev` has finished.
 */
const DEV_PORT = 5190;
const BUILD_PORT = 5191;
const fixture = '../fixtures/demo-library';
const desktop = devices['Desktop Chrome'];

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  use: { trace: 'off' },
  projects: [
    {
      name: 'dev',
      testIgnore: /hmr\.spec\.ts/,
      use: { ...desktop, baseURL: `http://localhost:${String(DEV_PORT)}` },
    },
    {
      name: 'build',
      testIgnore: /hmr\.spec\.ts/,
      use: { ...desktop, baseURL: `http://localhost:${String(BUILD_PORT)}` },
    },
    {
      name: 'dev-hmr',
      testMatch: /hmr\.spec\.ts/,
      dependencies: ['dev'],
      use: { ...desktop, baseURL: `http://localhost:${String(DEV_PORT)}` },
    },
  ],
  webServer: [
    {
      command: `pnpm exec showdeck dev --port ${String(DEV_PORT)} --strictPort`,
      cwd: fixture,
      url: `http://localhost:${String(DEV_PORT)}/`,
      reuseExistingServer: !process.env['CI'],
      timeout: 60_000,
    },
    {
      command: `pnpm exec showdeck build --outDir dist-e2e && pnpm exec showdeck preview --outDir dist-e2e --port ${String(BUILD_PORT)} --strictPort`,
      cwd: fixture,
      url: `http://localhost:${String(BUILD_PORT)}/`,
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
  ],
});
