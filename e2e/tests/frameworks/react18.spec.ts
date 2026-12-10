import { describeEveryExample } from '../every-example.ts';
import { expect, expectAllFramesReady, test } from '../fixtures.ts';

/** fixtures/react18: a React 18 project. The shell runs its own React 19. */
await describeEveryExample('react18');

test('the shell runs React 19 and the previews the project’s React 18', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/r18/counter');
  await expectAllFramesReady(page);
  await expect(page.locator('html')).toHaveAttribute('data-showdeck-react', /^19\./);
  for (const handle of await page.locator('iframe').elementHandles()) {
    const frame = await handle.contentFrame();
    if (!frame) throw new Error('no preview frame');
    await expect(frame.locator('html')).toHaveAttribute('data-showdeck-react', /^18\./);
    await expect(frame.locator('[data-react]')).toHaveAttribute('data-react', /^18\./);
  }
  expect(consoleErrors).toEqual([]);
});

test('a ui adapter with hooks runs on the shell’s React, and shares a component with decks', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/r18/counter');
  const badge = page.locator('[data-custom-badge]');
  await expect(badge).toHaveAttribute('data-custom-badge', /^19\./);
  // The same Counter file renders in the shell (React 19) and in previews (React 18).
  const counter = badge.getByRole('button');
  await expect(counter).toHaveAttribute('data-react', /^19\./);
  await counter.click();
  await expect(counter).toHaveText('Count: 2');
  expect(consoleErrors).toEqual([]);
});

test('a right-to-left site: dir and lang on <html>, sidebar on the right', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/r18/counter');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('dir', 'rtl');
  await expect(html).toHaveAttribute('lang', 'he');
  const nav = await page.getByRole('navigation').first().boundingBox();
  const main = await page.getByRole('main').boundingBox();
  if (!nav || !main) throw new Error('no layout');
  expect(nav.x).toBeGreaterThan(main.x);
  expect(consoleErrors).toEqual([]);
});
