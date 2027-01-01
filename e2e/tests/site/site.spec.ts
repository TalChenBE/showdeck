import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../fixtures.ts';

/** Like GitHub Pages, the static server answers deep links with 404.html (status 404). */
const real = (errors: string[]) => errors.filter((e) => !e.includes('status of 404'));

test('the landing page: hero, live preview, real code and working links', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('./');
  const landing = page.locator('[data-landing]');
  await expect(landing.getByRole('heading', { level: 1 })).toContainText('shown as they are');

  // The live preview renders the Button deck from the sample library.
  const frame = page.frameLocator('iframe[title^="Live preview"]');
  await expect(frame.getByRole('button', { name: 'Get started' })).toBeVisible();

  // The code shows the real files, drawn by the site's own code block (blocks.Code).
  await expect(landing.getByText("from 'showdeck/plugin'")).toBeVisible();
  await expect(landing.getByText('Playground.decks.tsx', { exact: true })).toBeVisible();
  await expect(landing.getByRole('button', { name: /^Show all \d+ lines$/ }).first()).toBeVisible();

  // The slots: a GitHub link in the header and the footer.
  await expect(page.getByRole('link', { name: 'Showdeck on GitHub' })).toBeVisible();
  await expect(page.locator('[data-site-footer]')).toBeVisible();

  // Relative links work under the base.
  await landing.getByRole('link', { name: 'Get started' }).first().click();
  await expect(page).toHaveURL(/\/showdeck\/pages\/getting-started$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Quick start' })).toBeVisible();
  expect(real(consoleErrors)).toEqual([]);
});

test('the landing page works when reached from another page', async ({ page, consoleErrors }) => {
  // Going home in the app leaves the address as /showdeck, with no trailing slash: URLs in the
  // page have to start with the base, not be relative to the address.
  await page.goto('pages/getting-started');
  await page.getByRole('banner').getByRole('link', { name: 'Showdeck', exact: true }).click();
  await expect(page.locator('[data-landing]')).toBeVisible();

  const frame = page.frameLocator('iframe[title^="Live preview"]');
  await expect(frame.getByRole('button', { name: 'Get started' })).toBeVisible();

  await page.locator('[data-landing]').getByRole('link', { name: 'See a component page' }).click();
  await expect(page).toHaveURL(/\/showdeck\/spark\/button$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible();
  expect(real(consoleErrors)).toEqual([]);
});

test('every guide renders, in sidebar sections, with no errors', async ({
  page,
  request,
  consoleErrors,
}) => {
  const index = await (await request.get('llms.txt')).text();
  const guides = [...index.matchAll(/\]\(pages\/([\w-]+)\.md\)/g)].map((m) => m[1] ?? '');
  expect(guides.length).toBeGreaterThanOrEqual(15);
  for (const slug of guides) {
    await page.goto(`./pages/${slug}`);
    await expect(page.locator(`[data-showdeck-guide="${slug}"] h1`)).toBeVisible();
    await expect(page.getByText(/could not load|failed to load/i)).toHaveCount(0);
  }
  // Markdown tables (GitHub-flavored) render as tables.
  await page.goto('./pages/configuration');
  const table = page.getByRole('region', { name: 'Table' }).first();
  await expect(table.getByRole('columnheader', { name: 'Option' })).toBeVisible();
  await expect(table.getByRole('cell', { name: 'editUrl' })).toBeVisible();
  const tree = page.getByRole('tree', { name: 'Site' });
  // The order comes from the `sidebar` list in the config.
  const labels = await tree
    .getByRole('treeitem')
    .evaluateAll((items) =>
      items
        .filter((el) => el.getAttribute('aria-level') === '1')
        .map((el) => el.firstChild?.textContent?.trim() ?? ''),
    );
  expect(labels.slice(0, 9)).toEqual([
    'Introduction',
    'Quick start',
    'Why Showdeck',
    'Write docs',
    'Make it yours',
    'Extend',
    'Ship',
    'FAQ',
    'Spark UI',
  ]);
  expect(real(consoleErrors)).toEqual([]);
});

test('the custom SVG plugin renders icons and applies controls', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('./spark/icon');
  const playground = page.locator('[data-showdeck-playground]').first();
  const svg = playground.locator('iframe').first().contentFrame().locator('svg');
  await expect(svg).toHaveAttribute('width', '48');
  await playground.getByRole('spinbutton', { name: 'Size' }).fill('96');
  await expect(svg).toHaveAttribute('width', '96');
  expect(real(consoleErrors)).toEqual([]);
});

for (const theme of ['light', 'dark']) {
  test(`axe: the landing page and a guide, ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => {
      localStorage.setItem('showdeck:shell-theme', t);
    }, theme);
    for (const path of ['./', './pages/plugins']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      expect(serious).toEqual([]);
    }
  });
}

test('the live preview on the landing page follows the site theme', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('showdeck:shell-theme', 'dark');
  });
  await page.goto('./');
  const frame = page.locator('iframe[title^="Live preview"]').contentFrame();
  await expect(frame.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('t');
  await expect(frame.locator('html')).toHaveAttribute('data-theme', 'light');
});
