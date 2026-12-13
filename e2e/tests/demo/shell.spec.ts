import { expect, test } from '../fixtures.ts';

test('the shell is styled: default tokens and component styles load', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/button');
  const style = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const main = document.querySelector('#sd-main');
    return {
      bg: root.getPropertyValue('--sd-color-bg').trim(),
      font: root.getPropertyValue('--sd-font-sans').trim(),
      shellFont: main ? getComputedStyle(main).fontFamily : '',
    };
  });
  expect(style.bg).not.toBe('');
  expect(style.font).not.toBe('');
  expect(style.shellFont).not.toMatch(/Times/);
  expect(consoleErrors).toEqual([]);
});

test('with one product, home is its gallery, with recently updated components', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/');
  await expect(page.locator('[data-showdeck-category]')).toHaveCount(3);
  await expect(page.locator('[data-showdeck-thumbnail="demo/toggle/basic"]')).toBeVisible();
  await expect(page.locator('[data-showdeck-recent] li')).toHaveCount(4);
  // The header has no link to the only product: home already is it.
  await expect(page.getByRole('banner').getByRole('link', { name: 'Demo Library' })).toHaveCount(
    1, // the brand link home
  );
  expect(consoleErrors).toEqual([]);
});

test('the product page groups components by category, with live thumbnails', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Actions', 'Inputs', 'Layout']);
  const inputs = page.locator('[data-showdeck-category="Inputs"]');
  await expect(inputs.getByRole('heading', { level: 3 })).toHaveText(['Date Input', 'Toggle']);
  const thumb = page.locator('[data-showdeck-thumbnail="demo/toggle/basic"]');
  await expect(thumb).toHaveAttribute('inert', '');
  await expect(thumb.frameLocator('iframe').locator('demo-toggle')).toBeVisible();
  await expect(page.locator('[data-showdeck-status="stable"]')).toHaveCount(2);
  expect(consoleErrors).toEqual([]);
});

test('product-layer MDX blocks render', async ({ page, consoleErrors }) => {
  await page.goto('/demo/button');
  await expect(page.locator('[data-showdeck-feature-grid] h3')).toHaveCount(3);
  await expect(page.locator('[data-showdeck-use-case]')).toContainText('Saving a form');
  await expect(page.locator('[data-showdeck-guidance="do"] iframe')).toBeAttached();
  await expect(page.locator('[data-showdeck-guidance="dont"]')).toContainText('use a link');
  await expect(page.locator('h2#do-and-don-t')).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('Ctrl+K and / open search; Enter opens the first result', async ({ page }) => {
  await page.goto('/demo/card');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('ControlOrMeta+k');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await dialog.getByLabel('Search').fill('toggle');
  await expect(dialog.getByRole('link').first()).toContainText('Toggle');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/demo\/toggle$/);
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Toggle');
  await page.keyboard.press('/');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('docs pages show install and import snippets', async ({ page, consoleErrors }) => {
  await page.goto('/demo/button');
  const button = page.locator('[data-showdeck-usage="demo/button"]');
  await expect(button.locator('[data-showdeck-code="install"]')).toContainText(
    'npm install @demo/library',
  );
  // A tab per package manager; the choice is remembered on the next page.
  await button.getByRole('tab', { name: 'pnpm' }).click();
  await expect(button.locator('[data-showdeck-code="install"]')).toContainText(
    'pnpm add @demo/library',
  );
  await page.reload();
  await expect(button.locator('[data-showdeck-code="install"]')).toContainText(
    'pnpm add @demo/library',
  );
  await expect(button.locator('[data-showdeck-code="import"]')).toContainText(
    "import { Button } from '@demo/library';",
  );
  // Frontmatter `import` replaces the generated one.
  await page.goto('/demo/date-input');
  await expect(
    page.locator('[data-showdeck-usage="demo/date-input"] [data-showdeck-code="import"]'),
  ).toContainText('// Registers <demo-date-input>.');
  expect(consoleErrors).toEqual([]);
});

test('previews follow the site theme; code panels are highlighted', async ({
  page,
  consoleErrors,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/demo/button');
  const hero = page.locator('iframe').first();
  await expect(hero).toBeAttached();
  const previewHtml = hero.contentFrame().locator('html');
  await expect(previewHtml).toHaveAttribute('data-theme', 'light');

  // The demo config lists `themes: ['light', 'dark']`, so a dark site shows dark previews,
  // switched in place.
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-sd-theme', 'dark');
  await expect(previewHtml).toHaveAttribute('data-theme', 'dark');
  // And back again.
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(previewHtml).toHaveAttribute('data-theme', 'light');

  const code = page.locator('[data-showdeck-code]').first();
  await expect(code.locator('pre span').first()).toBeVisible();
  await expect(code.getByRole('button', { name: 'Copy code' })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('on a phone the menu folds away and nothing scrolls sideways', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/button');
  await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden(); // wide screen
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/demo/button', '/demo/date-input', '/demo/toggle']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      `${path} is wider than the screen`,
    ).toBeLessThanOrEqual(390);
  }
  const nav = page.getByRole('navigation', { name: 'Components' });
  const menu = page.getByRole('button', { name: 'Menu' });
  await expect(nav).toBeHidden();
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await nav.getByRole('treeitem', { name: 'Card' }).click();
  await expect(page).toHaveURL(/\/demo\/card$/);
  await expect(nav).toBeHidden();
  expect(consoleErrors).toEqual([]);
});

test('the hero centers its example; other examples keep the default padding', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/button');
  const hero = page.locator('iframe').first();
  await expect(hero).toHaveAttribute('src', /layout=centered/);
  const frame = hero.contentFrame();
  await expect(frame.locator('html')).toHaveAttribute('data-sd-layout', 'centered');
  const { root, view } = await frame.locator('html').evaluate(() => ({
    root: document.getElementById('root')?.getBoundingClientRect().toJSON() as DOMRect,
    view: { width: innerWidth, height: innerHeight },
  }));
  // The content box sits in the middle of the frame, both ways.
  expect(Math.abs(root.x + root.width / 2 - view.width / 2)).toBeLessThan(2);
  expect(Math.abs(root.y + root.height / 2 - view.height / 2)).toBeLessThan(2);
  const example = page.locator('[data-showdeck-example="demo/button/variants"] iframe');
  await expect(example).not.toHaveAttribute('src', /layout=/);
  expect(consoleErrors).toEqual([]);
});

test('brand: logo, favicon and accent color', async ({ page, consoleErrors }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/demo/button');
  const home = page.getByRole('link', { name: 'Demo Library' }).first();
  // Small images are inlined by Vite as data URLs; bigger ones get a hashed file.
  await expect(home.locator('img')).toHaveAttribute('src', /^data:image\/svg|logo/);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /^data:image\/svg|logo/);
  const accent = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--sd-color-accent').trim(),
  );
  expect(accent).toBe('#0f766e');
  // The selected page in the sidebar uses the brand color.
  const selected = page.locator('[role="treeitem"][aria-selected="true"] > div');
  await expect(selected).toHaveCSS('color', 'rgb(15, 118, 110)');
  expect(consoleErrors).toEqual([]);
});

test('"On this page" lists the headings, follows the scroll and hides on small screens', async ({
  page,
  consoleErrors,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/demo/button');
  const toc = page.getByRole('navigation', { name: 'On this page' });
  await expect(toc.getByRole('link', { name: 'API' })).toBeVisible();
  expect(await toc.getByRole('link').count()).toBeGreaterThan(2);
  await toc.getByRole('link', { name: 'API' }).click();
  await expect(page).toHaveURL(/#api$/);
  await expect(page.locator('h2#api')).toBeInViewport();
  await expect(toc.getByRole('link', { name: 'API' })).toHaveAttribute('aria-current', 'location');
  await page.setViewportSize({ width: 1000, height: 900 });
  await expect(toc).toBeHidden();
  expect(consoleErrors).toEqual([]);
});

test('long code folds behind a "Show all" button', async ({ page, consoleErrors }) => {
  await page.goto('/demo/toggle');
  await page.getByRole('tab', { name: 'React' }).first().click();
  const code = page.locator('[data-showdeck-code]').filter({ hasText: 'useState' }).first();
  const more = code.getByRole('button', { name: /^Show all \d+ lines$/ });
  await expect(more).toBeVisible();
  const folded = (await code.boundingBox())?.height ?? 0;
  await more.click();
  await expect(code.getByRole('button', { name: 'Show less' })).toBeVisible();
  expect((await code.boundingBox())?.height ?? 0).toBeGreaterThan(folded);
  // Short code has no button.
  await page.goto('/demo/button');
  await expect(page.getByRole('button', { name: /^Show all/ })).toHaveCount(0);
  expect(consoleErrors).toEqual([]);
});

test('a page ends with "Edit this page" and links to the previous and next components', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/card');
  const footer = page.locator('[data-showdeck-page-footer]');
  await expect(footer.getByRole('link', { name: 'Edit this page' })).toHaveAttribute(
    'href',
    /^https:\/\/example\.com\/demo-library\/edit\/src\/components\/Card\/.+\.docs\.mdx$/,
  );
  const pager = footer.getByRole('navigation', { name: 'Previous and next' });
  const links = pager.getByRole('link');
  await expect(links).toHaveCount(2);
  const next = pager.locator('[data-rel="next"]');
  const title = await next.locator('span').last().textContent();
  await page.evaluate(() => {
    scrollTo(0, document.documentElement.scrollHeight);
  });
  await next.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title ?? '');
  // A new page starts at the top.
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  expect(consoleErrors).toEqual([]);
});

test('control labels are readable; empty defaults show a dash', async ({ page, consoleErrors }) => {
  await page.goto('/demo/button');
  const controls = page.locator('[data-showdeck-controls]').first();
  // `variant` and `disabled` are the prop names; the labels read as words.
  await expect(controls.getByText('Variant', { exact: true })).toBeVisible();
  await expect(controls.getByText('Disabled', { exact: true })).toBeVisible();
  await expect(page.locator('[data-showdeck-api] td', { hasText: /^—$/ }).first()).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('the example toolbar sets theme, direction, background and width for one preview', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/button');
  // The hero has none.
  await expect(
    page.locator('[data-showdeck-example]').first().locator('[data-showdeck-preview-toolbar]'),
  ).toHaveCount(0);
  const example = page.locator('[data-showdeck-example="demo/button/variants"]');
  const bar = example.getByRole('toolbar', { name: 'Preview settings' });
  const frame = example.locator('iframe');
  const html = frame.contentFrame().locator('html');
  await expect(html).toHaveAttribute('data-theme', 'light');

  await bar.getByRole('button', { name: 'Preview theme: light' }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await bar.getByRole('button', { name: 'Preview direction: LTR' }).click();
  await expect(html).toHaveAttribute('dir', 'rtl');
  await bar.getByRole('button', { name: 'Preview background: default' }).click();
  await expect(html).toHaveAttribute('style', /background: rgb\(233, 236, 239\) !important/);
  await bar.getByRole('button', { name: 'Preview width: Full width' }).click();
  await expect(bar.getByRole('button', { name: 'Preview width: mobile (375px)' })).toBeVisible();
  expect((await frame.boundingBox())?.width).toBeLessThanOrEqual(375);
  // Other examples keep the page's settings.
  await expect(
    page.locator('[data-showdeck-playground] iframe').contentFrame().locator('html'),
  ).toHaveAttribute('data-theme', 'light');

  const popup = page.waitForEvent('popup');
  await bar.getByRole('button', { name: 'Open this example in a new tab' }).click();
  const tab = await popup;
  await expect(tab).toHaveURL(/preview\.html\?p=demo&c=button&d=variants&v=\w+&theme=dark&dir=rtl/);
  await expect(tab.locator('demo-button, button').first()).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('content blocks: callout, palette, token table, steps, tabs and keys', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/card');
  await expect(page.locator('[data-showdeck-callout="tip"]')).toContainText('One file');
  await expect(page.locator('[data-showdeck-palette] li')).toHaveCount(4);
  await expect(page.locator('[data-showdeck-token-table]')).toContainText('--demo-radius');
  await expect(page.locator('[data-showdeck-steps] > li')).toHaveCount(2);
  const tabs = page.locator('[data-showdeck-tabs]');
  await expect(tabs.getByRole('tabpanel')).toContainText('Import @demo/library/theme.css');
  await tabs.getByRole('tab', { name: 'Sass' }).click();
  await expect(tabs.getByRole('tabpanel')).toContainText("@use '@demo/library/theme.css';");
  await expect(page.locator('kbd kbd')).toHaveText(['Ctrl', 'K']);
  expect(consoleErrors).toEqual([]);
});

test('keyboard shortcuts: ? lists them, [ and ] move between components, t switches theme', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/button');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Button');
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(dialog.locator('[data-showdeck-shortcuts] dt')).toHaveCount(4);
  await page.keyboard.press('t'); // the dialog has the keys: no theme change
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  const html = page.locator('html');
  const before = await html.getAttribute('data-sd-theme');
  await page.keyboard.press('t');
  await expect(html).not.toHaveAttribute('data-sd-theme', before ?? '');
  await page.keyboard.press(']');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Card');
  await page.keyboard.press('[');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Button');
  expect(consoleErrors).toEqual([]);
});
