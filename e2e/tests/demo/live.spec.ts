import type { Locator, Page } from '@playwright/test';
import { expect, expectReady, test } from '../fixtures.ts';

/** The Example section of a deck, in edit mode. */
async function edit(page: Page, deckKey: string): Promise<Locator> {
  const section = page.locator(`[data-showdeck-example="${deckKey}"]`);
  await section.scrollIntoViewIfNeeded();
  await section.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(section.locator('.cm-content')).toBeVisible();
  return section;
}

/** The live preview on screen (not the one loading behind it). */
const shown = (section: Locator) =>
  section.frameLocator('[data-showdeck-live-runner] iframe:not([aria-hidden])');

async function setCode(page: Page, section: Locator, code: string): Promise<void> {
  await section.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(code);
}

const REACT_DECK = (label: string) => `import { Button } from '../Button';

export default function Variants() {
  return <Button variant="primary">${label}</Button>;
}
`;

const HTML_DECK = (
  label: string,
) => `<demo-date-input id="from" value="2026-12-01"><span slot="label">${label}</span></demo-date-input>
<demo-date-input id="to" value="2026-12-14"><span slot="label">To</span></demo-date-input>
<p id="summary"></p>
<script type="module">
  import { describeRange } from './_fixtures.ts';
  const from = document.getElementById('from');
  const to = document.getElementById('to');
  document.getElementById('summary').textContent = describeRange(from.value, to.value);
</script>
`;

test('editing a React example re-renders it within a second', async ({ page, consoleErrors }) => {
  await page.goto('/demo/button');
  const section = await edit(page, 'demo/button/variants');
  await expect(shown(section).locator('#root')).toContainText('Primary');

  await setCode(page, section, REACT_DECK('Edited live'));
  await expect(shown(section).locator('#root')).toHaveText('Edited live', { timeout: 1000 });
  expect(consoleErrors).toEqual([]);
});

test('a syntax error is marked in the editor and keeps the last render', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/button');
  const section = await edit(page, 'demo/button/variants');
  await setCode(page, section, REACT_DECK('Last good'));
  await expect(shown(section).locator('#root')).toHaveText('Last good');

  await setCode(page, section, REACT_DECK('Broken').replace('</Button>;', '</Button>;\n  {'));
  const overlay = section.locator('[data-showdeck-live-error]');
  await expect(overlay).toContainText('Error on line');
  await expect(section.locator('.cm-lint-marker-error')).toHaveCount(1);
  await expect(shown(section).locator('#root')).toHaveText('Last good');

  // Fixing the code clears the error.
  await setCode(page, section, REACT_DECK('Fixed'));
  await expect(shown(section).locator('#root')).toHaveText('Fixed');
  await expect(overlay).toHaveCount(0);
  await expect(section.locator('.cm-lint-marker-error')).toHaveCount(0);
  expect(consoleErrors).toEqual([]);
});

test('an import the editor does not provide is reported', async ({ page }) => {
  await page.goto('/demo/button');
  const section = await edit(page, 'demo/button/variants');
  await setCode(page, section, `import x from 'left-pad';\nexport default () => x;\n`);
  await expect(section.locator('[data-showdeck-live-error]')).toContainText(
    '"left-pad" is not available in the live editor',
  );
});

test('HTML examples run their scripts and relative imports on every edit', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/date-input');
  const section = await edit(page, 'demo/date-input/range');
  const frame = shown(section);
  await expect(frame.locator('#summary')).not.toBeEmpty();

  await setCode(page, section, HTML_DECK('Start'));
  await expect(frame.locator('[slot="label"]').first()).toHaveText('Start', { timeout: 1000 });
  await expect(frame.locator('#summary')).not.toBeEmpty();
  // A second run defines the custom elements again: each run gets a fresh document.
  await setCode(page, section, HTML_DECK('Begin'));
  await expect(frame.locator('[slot="label"]').first()).toHaveText('Begin');
  await expect(section.locator('[data-showdeck-live-error]')).toHaveCount(0);
  expect(consoleErrors).toEqual([]);
});

test('a share link restores the edited code, and runs it only on request', async ({
  page,
  context,
  consoleErrors,
}) => {
  await page.goto('/demo/button');
  const section = await edit(page, 'demo/button/variants');
  await setCode(page, section, REACT_DECK('Shared'));
  await expect(shown(section).locator('#root')).toHaveText('Shared');
  await section.getByRole('button', { name: 'Share' }).click();
  await expect(page).toHaveURL(/#live=/);

  const other = await context.newPage();
  await other.goto(page.url());
  const target = other.locator('[data-showdeck-example="demo/button/variants"]');
  const guard = target.locator('[data-showdeck-share-guard]');
  await expect(guard).toBeVisible();
  // Not run yet: the static preview shows the deck as written.
  await expect(target.locator('[data-showdeck-live-runner]')).toHaveCount(0);
  await guard.getByRole('button', { name: 'Run shared code' }).click();
  await expect(shown(target).locator('#root')).toHaveText('Shared');
  await expect(target.locator('.cm-content')).toContainText('Shared');
  await expect(guard).toHaveCount(0);
  expect(consoleErrors).toEqual([]);
});

test('Reset goes back to the deck source; Done leaves edit mode', async ({ page }) => {
  await page.goto('/demo/button');
  const section = await edit(page, 'demo/button/variants');
  await setCode(page, section, REACT_DECK('Changed'));
  await expect(shown(section).locator('#root')).toHaveText('Changed');
  await section.getByRole('button', { name: 'Reset' }).click();
  await expect(shown(section).locator('#root')).toContainText('Primary');
  await section.getByRole('button', { name: 'Done' }).click();
  await expect(section.locator('.cm-content')).toHaveCount(0);
  await expect(section.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
});

test('the dev toolbar changes theme and direction in place, and the viewport width', async ({
  page,
  baseURL,
  consoleErrors,
}) => {
  test.skip(baseURL?.endsWith('5191') ?? false, '/dev is not in production builds');
  await page.goto('/dev/demo/button/variants');
  const iframe = page.locator('[data-showdeck-frame] iframe');
  const frame = await iframe.elementHandle().then((h) => h.contentFrame());
  if (!frame) throw new Error('no preview frame');
  await expectReady(frame);
  await frame.evaluate(() => {
    (window as unknown as { __kept?: boolean }).__kept = true;
  });
  const toolbar = page.getByRole('toolbar', { name: 'Preview settings' });

  await toolbar.getByLabel('Theme').selectOption('dark');
  await expect(frame.locator('html')).toHaveAttribute('data-theme', 'dark');
  await toolbar.getByLabel('Direction').selectOption('rtl');
  await expect(frame.locator('html')).toHaveAttribute('dir', 'rtl');
  expect(await frame.evaluate(() => (window as unknown as { __kept?: boolean }).__kept)).toBe(true);

  await toolbar.getByLabel('Viewport').selectOption('mobile');
  await expect
    .poll(() => page.locator('[data-showdeck-frame]').evaluate((el) => el.clientWidth))
    .toBeLessThanOrEqual(375);
  expect(consoleErrors).toEqual([]);
});
