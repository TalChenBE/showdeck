import { previewUrl } from '@showdeck/core';
import { loadContent } from '../../src/content.ts';
import { expect, expectAllFramesReady, expectReady, test } from '../fixtures.ts';

/**
 * `showdeck build --base /docs/`, served by a plain static server. Paths in goto() are relative
 * (no leading slash), so they resolve under the base.
 */
const { manifest } = await loadContent(false);
const dev = await loadContent(true);

test.beforeEach(({ page }) => {
  // Everything the site loads must come from under the base.
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.hostname === 'localhost' && !url.pathname.startsWith('/docs/'))
      throw new Error(`request outside the base: ${url.pathname}`);
  });
});

test('home, product and component pages work under the base', async ({ page, consoleErrors }) => {
  await page.goto('');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demo Library');
  await page.getByRole('link', { name: 'Demo Library' }).last().click();
  await expect(page).toHaveURL(/\/docs\/demo$/);
  await page.getByRole('link', { name: 'Button', exact: true }).last().click();
  await expect(page).toHaveURL(/\/docs\/demo\/button$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Button');
  expect(consoleErrors).toEqual([]);
});

for (const key of Object.keys(manifest.components)) {
  test(`deep link to ${key}: every preview renders`, async ({ page, consoleErrors }) => {
    await page.goto(key);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.locator('iframe').first().waitFor({ state: 'attached' });
    expect(await expectAllFramesReady(page)).toBeGreaterThan(0);
    expect(consoleErrors).toEqual([]);
  });
}

test('every preview URL renders under the base', async ({ page, consoleErrors }) => {
  for (const deck of Object.values(manifest.examples)) {
    for (const v of deck.variants) {
      const url = previewUrl('/docs/', {
        product: deck.product,
        component: deck.component,
        deck: deck.id,
        variant: v.kind,
      });
      await page.goto(url);
      await expectReady(page.mainFrame());
    }
  }
  expect(consoleErrors).toEqual([]);
});

test('/dev routes and draft decks are not in the build', async ({ page }) => {
  await page.goto('dev');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  const drafts = Object.values(dev.manifest.examples).filter((d) => d.draft);
  expect(drafts.length).toBeGreaterThan(0);
  for (const d of drafts) {
    expect(manifest.examples[d.key]).toBeUndefined();
    await page.goto(
      previewUrl('/docs/', { product: d.product, component: d.component, deck: d.id }),
    );
    await expect(page.locator('html')).toHaveAttribute('data-showdeck-state', 'error');
  }
});

test('search finds a heading and opens it', async ({ page, consoleErrors }) => {
  await page.goto('');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('/');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await dialog.getByLabel('Search').fill('do and');
  await dialog
    .getByRole('link', { name: /Do and don't/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/docs\/demo\/button#do-and-don-t$/);
  await expect(page.locator('#do-and-don-t')).toBeInViewport();
  expect(consoleErrors).toEqual([]);
});

test('live editing works under the base', async ({ page, consoleErrors }) => {
  await page.goto('demo/button');
  const section = page.locator('[data-showdeck-example="demo/button/variants"]');
  await section.getByRole('button', { name: 'Edit', exact: true }).click();
  await section.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(
    "import { Button } from '../Button';\nexport default () => <Button>Based</Button>;\n",
  );
  await expect(
    section.frameLocator('[data-showdeck-live-runner] iframe:not([aria-hidden])').locator('#root'),
  ).toHaveText('Based');
  expect(consoleErrors).toEqual([]);
});
