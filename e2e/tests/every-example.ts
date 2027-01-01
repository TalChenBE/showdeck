import { previewUrl } from '@showdeckjs/core';
import { loadContent, type FixtureName } from '../src/content.ts';
import { expect, expectAllFramesReady, expectReady, isBuild, test } from './fixtures.ts';

/**
 * Tests generated from a fixture's manifest: adding a deck adds a test. Every variant's preview,
 * every product page and every docs page, in dev and in the build (drafts skipped there).
 */
export async function describeEveryExample(fixture: FixtureName): Promise<void> {
  const dev = await loadContent(true, fixture);
  const prod = await loadContent(false, fixture);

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
}
