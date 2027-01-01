import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { previewUrl } from '@showdeckjs/core';
import { loadContent } from '../../src/content.ts';
import { expect, expectAllFramesReady, expectReady, test } from '../fixtures.ts';

/** axe on the built site: every shell page and every preview. No serious or critical issues. */
const { manifest } = await loadContent(false);

async function expectNoSeriousViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map(
      (v) => `${v.id} (${String(v.impact)}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
    );
  expect(serious).toEqual([]);
}

test('axe: home page', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('[data-showdeck-recent]')).toBeVisible();
  await expectNoSeriousViolations(page);
});

test('axe: home page, dark theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('');
  await expectNoSeriousViolations(page);
});

for (const product of manifest.products) {
  test(`axe: product page ${product.id}`, async ({ page }) => {
    await page.goto(product.id);
    await expectAllFramesReady(page);
    await expectNoSeriousViolations(page);
  });
}

for (const key of Object.keys(manifest.components)) {
  test(`axe: docs page ${key}`, async ({ page }) => {
    await page.goto(key);
    await page.locator('iframe').first().waitFor({ state: 'attached' });
    await expectAllFramesReady(page);
    await expectNoSeriousViolations(page);
  });
}

test('axe: search dialog and live editor', async ({ page }) => {
  await page.goto('demo/button');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('ControlOrMeta+k');
  await page.getByRole('dialog', { name: 'Search' }).getByLabel('Search').fill('button');
  await expectNoSeriousViolations(page);
  await page.keyboard.press('Escape');
  const section = page.locator('[data-showdeck-example="demo/button/variants"]');
  await section.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(section.locator('.cm-content')).toBeVisible();
  await expectNoSeriousViolations(page);
});

for (const deck of Object.values(manifest.examples)) {
  for (const v of deck.variants) {
    test(`axe: preview ${v.key}`, async ({ page }) => {
      await page.goto(
        previewUrl('/docs/', {
          product: deck.product,
          component: deck.component,
          deck: deck.id,
          variant: v.kind,
        }),
      );
      await expectReady(page.mainFrame());
      await expectNoSeriousViolations(page);
    });
  }
}
