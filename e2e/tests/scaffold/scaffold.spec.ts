import { expect, expectAllFramesReady, test } from '../fixtures.ts';

/** The site `create-showdeck` produced in an empty Vite + React package (scripts/scaffold-e2e.ts). */
test('the scaffolded site lists the sample component and renders its example', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('My App docs');
  await page.getByRole('link', { name: 'My App', exact: true }).last().click();
  await page.getByRole('link', { name: 'Hello', exact: true }).last().click();
  await expect(page).toHaveURL(/\/my-app\/hello$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello');
  await page.locator('iframe').first().waitFor({ state: 'attached' });
  expect(await expectAllFramesReady(page)).toBeGreaterThan(0);

  // The playground's control changes the preview.
  const playground = page.locator('[data-showdeck-playground="my-app/hello/basic"]');
  await playground.scrollIntoViewIfNeeded();
  const frame = playground.frameLocator('iframe');
  await expect(frame.locator('p')).toHaveText('Hello, world!');
  await playground.getByLabel('name').fill('Showdeck');
  await expect(frame.locator('p')).toHaveText('Hello, Showdeck!');
  await expect(page.locator('[data-showdeck-api]')).toContainText('loud');
  expect(consoleErrors).toEqual([]);
});
