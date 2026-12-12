import { previewUrl } from '@showdeck/core';
import { describeEveryExample } from '../every-example.ts';
import { expect, expectAllFramesReady, isBuild, test } from '../fixtures.ts';

await describeEveryExample('demo-library');

test('dev route renders a deck, and is absent from the build', async ({
  page,
  consoleErrors,
}, info) => {
  await page.goto('/dev/demo/button/basic');
  if (isBuild(info.project.name)) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  } else {
    expect(await expectAllFramesReady(page)).toBe(1);
  }
  expect(consoleErrors).toEqual([]);
});

test('drafts render in dev and are left out of the build', async ({ page }, info) => {
  await page.goto(previewUrl('/', { product: 'demo', component: 'date-input', deck: 'draft' }));
  await expect(page.locator('html')).toHaveAttribute(
    'data-showdeck-state',
    isBuild(info.project.name) ? 'error' : 'ready',
  );
});

test('framework tabs switch every example to that variant', async ({ page, consoleErrors }) => {
  await page.goto('/demo/toggle');
  const examples = page.getByRole('region', { name: 'Basic' });
  // The hero shows no code, so it has no tabs: it follows the framework picked elsewhere.
  const hero = examples.nth(0);
  const example = examples.nth(1);
  await expect(hero.getByRole('tablist')).toHaveCount(0);
  const tabs = example.getByRole('tablist', { name: 'Framework' });
  for (const [label, kind] of [
    ['TypeScript', 'dom'],
    ['React', 'react'],
    ['HTML', 'html'],
  ] as const) {
    await tabs.getByRole('tab', { name: label }).click();
    await expect(tabs.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
    await expect(example.locator(`iframe[src*="v=${kind}"]`)).toHaveCount(1);
    await expect(hero.locator(`iframe[src*="v=${kind}"]`)).toHaveCount(1);
    await expectAllFramesReady(page);
  }
  // The choice is remembered.
  await tabs.getByRole('tab', { name: 'React' }).click();
  await page.reload();
  await expect(hero.locator('iframe[src*="v=react"]')).toHaveCount(1);
  await expect(tabs.getByRole('tab', { name: 'React' })).toHaveAttribute('aria-selected', 'true');
  expect(consoleErrors).toEqual([]);
});
