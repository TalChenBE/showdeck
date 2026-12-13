import { defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test';

/**
 * Each fixture in fixtures/ is served two ways, each its own project:
 * - `<fixture>-dev`: `showdeck dev` (drafts and /dev routes on)
 * - `<fixture>-build`: `showdeck build` then `showdeck preview` (the static site)
 * `demo-library-hmr` edits fixture files, so it runs after `demo-library-dev` has finished.
 */
const desktop = devices['Desktop Chrome'];
type Project = NonNullable<PlaywrightTestConfig['projects']>[number];
type WebServer = Extract<NonNullable<PlaywrightTestConfig['webServer']>, unknown[]>[number];

const fixtures = [
  { name: 'demo-library', port: 5190, testDir: './tests/demo', testIgnore: /hmr\.spec\.ts/ },
  { name: 'react18', port: 5192, testDir: './tests/frameworks', testMatch: /react18\.spec\.ts/ },
  {
    name: 'html-only',
    port: 5194,
    testDir: './tests/frameworks',
    testMatch: /html-only\.spec\.ts/,
  },
] as const;

const url = (port: number) => `http://localhost:${String(port)}`;
const projects: Project[] = [];
const webServer: WebServer[] = [];

for (const f of fixtures) {
  const select = 'testMatch' in f ? { testMatch: f.testMatch } : { testIgnore: f.testIgnore };
  projects.push(
    {
      name: `${f.name}-dev`,
      testDir: f.testDir,
      ...select,
      use: { ...desktop, baseURL: url(f.port) },
    },
    {
      name: `${f.name}-build`,
      testDir: f.testDir,
      ...select,
      use: { ...desktop, baseURL: url(f.port + 1) },
    },
  );
  const cwd = `../fixtures/${f.name}`;
  webServer.push(
    {
      command: `pnpm exec showdeck dev --port ${String(f.port)} --strictPort`,
      cwd,
      url: `${url(f.port)}/`,
      reuseExistingServer: !process.env['CI'],
      timeout: 60_000,
    },
    {
      command: `pnpm exec showdeck build --outDir dist-e2e && pnpm exec showdeck preview --outDir dist-e2e --port ${String(f.port + 1)} --strictPort`,
      cwd,
      url: `${url(f.port + 1)}/`,
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
  );
}

projects.push({
  name: 'demo-library-hmr',
  testDir: './tests/demo',
  testMatch: /hmr\.spec\.ts/,
  dependencies: ['demo-library-dev'],
  use: { ...desktop, baseURL: url(5190) },
});

// The demo library built under a non-root base, served by a plain static server.
const BASE_PORT = 5196;
projects.push({
  name: 'demo-library-base',
  testDir: './tests/base',
  use: { ...desktop, baseURL: `${url(BASE_PORT)}/docs/` },
});
webServer.push({
  command: `pnpm exec showdeck build --base /docs/ --outDir dist-e2e-base && node ../../e2e/scripts/static-server.ts dist-e2e-base /docs/ ${String(BASE_PORT)}`,
  cwd: '../fixtures/demo-library',
  url: `${url(BASE_PORT)}/docs/`,
  reuseExistingServer: !process.env['CI'],
  timeout: 120_000,
});

// create-showdeck in an empty Vite package, then built and served (Phase 5).
const SCAFFOLD_PORT = 5198;
projects.push({
  name: 'scaffold',
  testDir: './tests/scaffold',
  use: { ...desktop, baseURL: url(SCAFFOLD_PORT) },
});
webServer.push({
  command: `node scripts/scaffold-e2e.ts ${String(SCAFFOLD_PORT)}`,
  url: `${url(SCAFFOLD_PORT)}/`,
  reuseExistingServer: !process.env['CI'],
  timeout: 120_000,
});

// Showdeck's own site (examples/site), built under a base the way GitHub Pages serves it.
const SITE_PORT = 5200;
projects.push({
  name: 'site',
  testDir: './tests/site',
  use: { ...desktop, baseURL: `${url(SITE_PORT)}/showdeck/` },
});
webServer.push({
  command: `pnpm exec showdeck build --base /showdeck/ --outDir dist-e2e && node ../../e2e/scripts/static-server.ts dist-e2e /showdeck/ ${String(SITE_PORT)}`,
  cwd: '../examples/site',
  url: `${url(SITE_PORT)}/showdeck/`,
  reuseExistingServer: !process.env['CI'],
  timeout: 120_000,
});

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  use: { trace: 'off' },
  projects,
  webServer,
});
