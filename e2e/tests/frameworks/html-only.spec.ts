import { describeEveryExample } from '../every-example.ts';
import { expect, expectAllFramesReady, test } from '../fixtures.ts';

/** fixtures/html-only: Web Components, the html plugin only, no React installed. */
await describeEveryExample('html-only');

test('previews load no React, and defaultKind picks the first tab shown', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/wc/greeting');
  await expectAllFramesReady(page);
  const tabs = page.getByRole('tablist', { name: 'Framework' });
  await expect(tabs.getByRole('tab', { name: 'TypeScript' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  const frame = await page
    .locator('iframe')
    .first()
    .elementHandle()
    .then((h) => h.contentFrame());
  if (!frame) throw new Error('no preview frame');
  await expect(frame.locator('hello-greeting')).toHaveText('Hello, TypeScript!');
  const scripts = await frame.evaluate(() =>
    performance.getEntriesByType('resource').map((e) => e.name),
  );
  expect(scripts.filter((url) => /react/i.test(url))).toEqual([]);
  // The shell has its own React all the same.
  await expect(page.locator('html')).toHaveAttribute('data-showdeck-react', /^19\./);
  expect(consoleErrors).toEqual([]);
});
