/**
 * Smoke test of `pnpm play` the way a person runs it: starts it, waits for the dev server, then
 * opens every playground page in Chromium and checks that previews render without errors. Then
 * the same for the production build. Used by CI on Windows. Usage: node scripts/smoke-play.ts
 */
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { serve } from './serve.ts';

const repo = resolve(import.meta.dirname, '../..');
async function checkPage(page: Page, base: string, path: string): Promise<void> {
  await page.goto(base + path);
  const h1 = await page.getByRole('heading', { level: 1 }).innerText({ timeout: 60_000 });
  if (path.startsWith('/valence/')) {
    // Every preview iframe renders something.
    await page.locator('iframe').first().waitFor({ state: 'attached', timeout: 60_000 });
    const count = await page.locator('iframe').count();
    for (let i = 0; i < count; i++) {
      const frame = page.locator('iframe').nth(i).contentFrame();
      await frame.locator('body *').first().waitFor({ timeout: 60_000 });
    }
    console.log(`  ${path}: "${h1}", ${String(count)} previews rendered`);
  } else {
    console.log(`  ${path}: "${h1}"`);
  }
}

async function checkPages(page: Page, base: string): Promise<void> {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && !/status of 404/.test(m.text())) errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  for (const path of [
    '/',
    '/pages/atomic-design',
    '/valence',
    '/valence/badge',
    '/valence/rating',
    '/valence/sign-in-form',
    '/valence/dashboard-page',
  ])
    await checkPage(page, base, path).catch(async (e: unknown) => {
      // What the person would see, to tell why from the CI log.
      const text = await page
        .locator('body')
        .innerText()
        .catch(() => '(no body)');
      throw new Error(
        `${path}: ${String(e)}\n--- page text ---\n${text}\n--- console errors ---\n${errors.join('\n')}`,
      );
    });
  await page.goto(`${base}/valence/badge`);
  const playground = page.locator('[data-showdeck-playground]');
  await playground.getByLabel('tone').selectOption('danger');
  await playground
    .locator('[data-showdeck-code^="generated"]')
    .getByText('<Badge tone="danger">Beta</Badge>')
    .waitFor({ timeout: 30_000 });
  console.log('  controls update the generated code');
  if (errors.length > 0) throw new Error(`Console errors:\n${errors.join('\n')}`);
}

const browser = await chromium.launch();
const failures: string[] = [];
const phase = async (name: string, run: () => Promise<void>) => {
  console.log(name);
  try {
    await run();
  } catch (e) {
    console.error(`FAILED: ${name}\n${e instanceof Error ? e.message : String(e)}`);
    failures.push(name);
  }
};

await phase('pnpm play', async () => {
  const dev = await serve('pnpm play', repo);
  try {
    await checkPages(await browser.newPage(), dev.url);
  } finally {
    dev.stop();
  }
});

await phase('build and preview', async () => {
  execSync('pnpm --filter @valence/ui build', { cwd: repo, stdio: 'inherit' });
  const preview = await serve('pnpm --filter @valence/ui preview --port 4199', repo);
  try {
    await checkPages(await browser.newPage(), preview.url);
  } finally {
    preview.stop();
  }
});

await browser.close();
if (failures.length > 0) {
  console.error(`smoke-play: failed (${failures.join(', ')})`);
  process.exit(1);
}
console.log('smoke-play: ok');
