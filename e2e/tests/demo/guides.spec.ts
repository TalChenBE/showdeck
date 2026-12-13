import { expect, test } from '../fixtures.ts';

test('guide pages: header link, sidebar sections, prev/next, search and Markdown', async ({
  page,
  request,
  consoleErrors,
}) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Guides' }).first().click();
  await expect(page).toHaveURL(/\/pages\/index$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Getting started' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'First component' })).toBeVisible();

  // Guides first (sections as groups), then the products.
  const tree = page.getByRole('tree', { name: 'Site' });
  await expect(tree.getByRole('treeitem', { name: 'Advanced' })).toBeVisible();
  await expect(tree.getByRole('treeitem', { name: 'Theming' })).toBeVisible();
  await expect(tree.getByRole('treeitem', { name: 'Demo Library' })).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Previous and next' })
    .getByRole('link', { name: /Theming/ })
    .click();
  await expect(page).toHaveURL(/\/pages\/advanced\/theming$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Theming' })).toBeVisible();
  // GitHub-flavored Markdown: a table.
  await expect(page.getByRole('cell', { name: '--demo-brand' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit this page' })).toHaveAttribute(
    'href',
    'https://example.com/demo-library/edit/guides/advanced/theming.mdx',
  );

  const index = await (await request.get('llms.txt')).text();
  expect(index).toContain('## Guides');
  expect(index).toContain('- [Theming](pages/advanced/theming.md)');
  const md = await (await request.get('pages/advanced/theming.md')).text();
  expect(md.startsWith('# Theming\n')).toBe(true);
  expect(md).toContain('## Tokens');

  await page.goto('./pages/nope');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/not found/i);
  expect(consoleErrors).toEqual([]);
});
