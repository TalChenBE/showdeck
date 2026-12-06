import { previewUrl } from '@showdeck/core';
import { loadContent } from '../src/content.ts';
import { expect, expectAllFramesReady, expectReady, isBuild, test } from './fixtures.ts';

/** Generated from the manifest: adding a deck to the fixture adds a test here. */
const dev = await loadContent(true);
const prod = await loadContent(false);

for (const [key, deck] of Object.entries(dev.manifest.examples)) {
  for (const variant of deck.variants) {
    test(`preview ${variant.key} renders`, async ({ page, consoleErrors }, info) => {
      test.skip(isBuild(info.project.name) && !(key in prod.manifest.examples), 'draft');
      const [product, component, id] = key.split('/') as [string, string, string];
      await page.goto(previewUrl('/', { product, component, deck: id, variant: variant.kind }));
      await expectReady(page.mainFrame());
      expect(consoleErrors).toEqual([]);
    });
  }
}

for (const product of dev.manifest.products) {
  test(`product page ${product.id}`, async ({ page, consoleErrors }) => {
    await page.goto(`/${product.id}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(product.name);
    expect(consoleErrors).toEqual([]);
  });

  for (const componentKey of product.components) {
    const component = dev.manifest.components[componentKey];
    if (!component) continue;
    test(`docs page ${componentKey}: every preview is ready`, async ({ page, consoleErrors }) => {
      await page.goto(`/${componentKey}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const frames = await expectAllFramesReady(page);
      expect(frames).toBeGreaterThan(0);
      expect(consoleErrors).toEqual([]);
    });
  }
}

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

test('framework tabs switch the preview to that variant', async ({ page, consoleErrors }) => {
  await page.goto('/demo/toggle');
  const tabs = page.getByRole('tablist', { name: 'Framework' });
  for (const [label, kind] of [
    ['TypeScript', 'dom'],
    ['React', 'react'],
    ['HTML', 'html'],
  ] as const) {
    await tabs.getByRole('tab', { name: label }).click();
    await expect(tabs.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator(`iframe[src*="v=${kind}"]`)).toHaveCount(1);
    await expectAllFramesReady(page);
  }
  expect(consoleErrors).toEqual([]);
});
