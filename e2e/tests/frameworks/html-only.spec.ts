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

test('a custom UI adapter replaces Button and Tabs in the shell, and nothing else', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/wc/greeting');
  const tabs = page.getByRole('tablist', { name: 'Framework' });
  await expect(tabs).toHaveAttribute('data-acme-tabs');
  await expect(tabs).toHaveCSS('display', 'flex');
  // Keyboard still works: the adapter keeps the tab pattern.
  await tabs.getByRole('tab', { name: 'TypeScript' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'HTML' })).toHaveAttribute('aria-selected', 'true');
  const edit = page.getByRole('button', { name: 'Edit', exact: true });
  await expect(edit).toHaveAttribute('data-acme-button');
  await expect(edit).toHaveCSS('border-top-color', 'rgb(109, 40, 217)');
  // Components the adapter leaves out are the default ones.
  await expect(page.getByRole('button', { name: 'Copy code' })).not.toHaveAttribute(
    'data-acme-button',
  );
  expect(consoleErrors).toEqual([]);
});

test('layout slots: header action, footer and a custom home page', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/');
  await expect(page.locator('[data-acme-home] h1')).toHaveText('Acme Web Components');
  await expect(page.getByRole('banner').locator('[data-acme-header-action]')).toHaveText(
    'Changelog',
  );
  await expect(page.locator('[data-showdeck-footer] [data-acme-footer]')).toBeVisible();
  await page.locator('[data-acme-home]').getByRole('link', { name: 'component list' }).click();
  await expect(page).toHaveURL(/\/wc$/);
  await expect(page.locator('[data-acme-footer]')).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
