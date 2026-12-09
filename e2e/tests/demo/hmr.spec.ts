import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Frame, Page } from '@playwright/test';
import { FIXTURE } from '../../src/content.ts';
import { expect, expectAllFramesReady, test } from '../fixtures.ts';

/** Dev only. Each test edits a fixture file and restores it afterwards. */
test.describe.configure({ mode: 'serial' });

const components = resolve(FIXTURE, 'src/components');
const restore: (() => void)[] = [];
test.afterEach(async () => {
  for (const r of restore.splice(0)) r();
  // Let the watcher settle before the next test.
  await new Promise((r) => setTimeout(r, 1000));
});

function edit(file: string, from: string, to: string): void {
  const original = readFileSync(file, 'utf8');
  if (!original.includes(from)) throw new Error(`${file} does not contain ${from}`);
  restore.push(() => {
    writeFileSync(file, original);
  });
  writeFileSync(file, original.replace(from, to));
}

/** The content frame of the first preview iframe, looked up afresh (reloads replace it). */
async function firstPreview(page: Page): Promise<Frame> {
  const handle = await page.locator('iframe').first().elementHandle();
  const frame = await handle.contentFrame();
  if (!frame) throw new Error('no preview frame');
  return frame;
}

const flag = (name: string) => (window as unknown as Record<string, unknown>)[name] === true;

/**
 * Marks the shell and the first preview, then checks the marks survive a quiet period: the file
 * restored by the previous test can still reload the preview (every preview loads the library's
 * elements through preview-setup).
 */
async function markShellAndPreview(page: Page): Promise<void> {
  await expect
    .poll(
      async () => {
        await page.evaluate(() => {
          (window as unknown as Record<string, unknown>)['__shell'] = true;
        });
        const frame = await firstPreview(page);
        const marked = await frame.evaluate(flag, '__mark').catch(() => false);
        if (!marked)
          await frame
            .evaluate(() => {
              (window as unknown as Record<string, unknown>)['__mark'] = true;
            })
            .catch(() => undefined);
        await page.waitForTimeout(1500);
        return marked && (await frame.evaluate(flag, '__mark').catch(() => false));
      },
      { timeout: 15_000, intervals: [0] },
    )
    .toBe(true);
}

const shellKept = (page: Page) => page.evaluate(flag, '__shell');

test('editing a Web Component reloads its preview and keeps the shell', async ({ page }) => {
  await page.goto('/demo/toggle');
  await expectAllFramesReady(page);
  await markShellAndPreview(page);
  edit(resolve(components, 'Toggle/demo-toggle.ts'), 'part="track"', 'part="track" data-hmr');
  await expect
    .poll(async () =>
      (await firstPreview(page))
        .evaluate(
          () => !!document.querySelector('demo-toggle')?.shadowRoot?.querySelector('[data-hmr]'),
        )
        .catch(() => false),
    )
    .toBe(true);
  // A Web Component cannot be redefined: the preview reloads, the shell does not.
  expect(await (await firstPreview(page)).evaluate(flag, '__mark')).toBe(false);
  expect(await shellKept(page)).toBe(true);
});

test('editing a React component updates its preview in place', async ({ page }) => {
  await page.goto('/demo/button');
  await expectAllFramesReady(page);
  await markShellAndPreview(page);
  const frame = await firstPreview(page);
  edit(
    resolve(components, 'Button/Button.tsx'),
    'className={`demo-button',
    'data-hmr="yes"\n      className={`demo-button',
  );
  await expect.poll(() => frame.evaluate(() => !!document.querySelector('[data-hmr]'))).toBe(true);
  // Fast Refresh: the same document, no reload.
  expect(await frame.evaluate(flag, '__mark')).toBe(true);
  expect(await shellKept(page)).toBe(true);
});
