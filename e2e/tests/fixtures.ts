import { test as base, expect, type Frame, type Locator, type Page } from '@playwright/test';

/** Collects console errors and uncaught exceptions; each test asserts there were none. */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`${m.location().url}: ${m.text()}`);
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await use(errors);
  },
});
export { expect };

/** Projects are named `<fixture>-dev`, `<fixture>-build` or `<fixture>-hmr`. */
export const isBuild = (projectName: string) => projectName.endsWith('-build');

/** Waits until the preview document reports `ready` and its root has a height. */
export async function expectReady(frame: Frame): Promise<void> {
  await expect(frame.locator('html')).toHaveAttribute('data-showdeck-state', 'ready');
  const height = await frame.locator('#root').evaluate((el) => el.getBoundingClientRect().height);
  expect(height, `#root of ${frame.url()} has no height`).toBeGreaterThan(0);
}

/** Every preview iframe on the page, scrolled into view (they load lazily) and ready. */
export async function expectAllFramesReady(page: Page): Promise<number> {
  const iframes: Locator = page.locator('iframe');
  const count = await iframes.count();
  for (let i = 0; i < count; i++) {
    const iframe = iframes.nth(i);
    await iframe.scrollIntoViewIfNeeded();
    const frame = await iframe.elementHandle().then((h) => h.contentFrame());
    if (!frame) throw new Error(`iframe ${String(i)} has no content frame`);
    await expectReady(frame);
  }
  return count;
}

/**
 * Waits until no preview iframe changes height for a few frames. Previews report their size
 * after `ready`, so an element below one can still move right after the previews are ready.
 */
export async function waitForStableLayout(page: Page): Promise<void> {
  const heights = () =>
    page
      .locator('iframe')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height).join());
  let last = await heights();
  let stableFor = 0;
  while (stableFor < 3) {
    await page.waitForTimeout(100);
    const now = await heights();
    stableFor = now === last ? stableFor + 1 : 0;
    last = now;
  }
}
