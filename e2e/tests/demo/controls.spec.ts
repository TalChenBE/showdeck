import type { Frame, Locator, Page } from '@playwright/test';
import { expect, expectReady, test } from '../fixtures.ts';

async function playground(
  page: Page,
  deckKey: string,
): Promise<{ section: Locator; frame: Frame }> {
  const section = page.locator(`[data-showdeck-playground="${deckKey}"]`);
  // Previews load once near the viewport: bring the section there before waiting for its iframe.
  await section.scrollIntoViewIfNeeded();
  const iframe = section.locator('iframe');
  await iframe.scrollIntoViewIfNeeded();
  const frame = await iframe.elementHandle().then((h) => h.contentFrame());
  if (!frame) throw new Error(`no preview frame for ${deckKey}`);
  await expectReady(frame);
  // Marks the document: a reload would lose it.
  await frame.evaluate(() => {
    (window as unknown as { __kept?: boolean }).__kept = true;
  });
  return { section, frame };
}

const notReloaded = (frame: Frame) =>
  frame.evaluate(() => (window as unknown as { __kept?: boolean }).__kept === true);

test('React controls update the preview in place and regenerate the code', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/button');
  const { section, frame } = await playground(page, 'demo/button/playground');
  const controls = section.locator('[data-showdeck-controls]');
  const button = frame.locator('button.demo-button');
  await expect(button).toHaveText('Click me');

  // Grouped: variant and size under Appearance; size shows only for filled buttons (`if`).
  const appearance = controls.getByRole('group', { name: 'Appearance' });
  await expect(appearance.getByLabel('Size')).toBeVisible();
  await expect(controls.getByRole('group', { name: 'State' }).getByLabel('Disabled')).toBeVisible();
  await controls.getByLabel('variant').selectOption('ghost');
  await expect(button).toHaveClass(/demo-button--ghost/);
  await expect(appearance.getByLabel('Size')).toHaveCount(0);
  await controls.getByLabel('disabled').check();
  await expect(button).toBeDisabled();
  await controls.getByLabel('Label').fill('Save');
  await expect(button).toHaveText('Save');
  expect(await notReloaded(frame)).toBe(true);

  await expect(section.locator('[data-showdeck-code="generated:react"]')).toContainText(
    '<Button variant="ghost" disabled>Save</Button>',
  );

  await controls.getByRole('button', { name: 'Reset controls' }).click();
  await expect(button).toHaveText('Click me');
  await expect(button).toBeEnabled();
  expect(consoleErrors).toEqual([]);
});

test('Web Component controls set attributes and slots; events reach the panel', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/date-input');
  const { section, frame } = await playground(page, 'demo/date-input/playground');
  const controls = section.locator('[data-showdeck-controls]');
  const el = frame.locator('demo-date-input');

  await controls.getByLabel('locale').selectOption('he-IL');
  await expect(el).toHaveAttribute('locale', 'he-IL');
  await controls.getByLabel('Label').fill('Pickup');
  await expect(el.locator('[slot="label"]')).toHaveText('Pickup');
  expect(await notReloaded(frame)).toBe(true);
  await expect(section.locator('[data-showdeck-code="generated:html"]')).toContainText(
    '<demo-date-input value="2026-12-06" locale="he-IL">',
  );

  await el.locator('input').fill('2026-12-24');
  const events = section.locator('[data-showdeck-events]');
  await expect(events.locator('[data-event="date-change"]').first()).toBeVisible();
  await events.locator('[data-event="date-change"] summary').first().click();
  await expect(events.locator('[data-event="date-change"]').first()).toContainText('2026-12-24');
  expect(consoleErrors).toEqual([]);
});

test('<Playground auto /> builds controls from the Custom Elements Manifest', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/demo/toggle');
  const { section, frame } = await playground(page, 'demo/toggle/basic');
  const controls = section.locator('[data-showdeck-controls]');
  await expect(controls.locator('[data-control]')).toHaveCount(3); // checked, disabled, default slot
  await controls.getByLabel('disabled').check();
  await expect(frame.locator('demo-toggle')).toHaveAttribute('disabled', '');
  await controls.getByLabel('Default slot').fill('Dark mode');
  await expect(frame.locator('demo-toggle')).toHaveText('Dark mode');
  await expect(section.locator('[data-showdeck-code="generated:html"]')).toContainText(
    '<demo-toggle disabled>Dark mode</demo-toggle>',
  );

  await controls.getByLabel('disabled').uncheck();
  await frame.locator('demo-toggle').locator('button').click();
  await expect(section.locator('[data-showdeck-events] [data-event="change"]')).toHaveCount(1);

  // One row of tabs: it switches the preview and the generated code together.
  await expect(section.getByRole('tablist')).toHaveCount(1);
  const tabs = section.getByRole('tablist', { name: 'Framework' });
  await tabs.getByRole('tab', { name: 'TypeScript' }).click();
  await expect(section.locator('[data-showdeck-code="generated:dom"]')).toContainText(
    "const el = document.createElement('demo-toggle');",
  );
  await tabs.getByRole('tab', { name: 'React' }).click();
  await expect(section.locator('[data-showdeck-code="generated:react"]')).toBeVisible();
  await expect(section.locator('[data-showdeck-code^="generated:"]')).toHaveCount(1);
  expect(consoleErrors).toEqual([]);
});

const apis: Record<string, string[]> = {
  button: ['variant', 'onClick'],
  card: ['title', 'elevated'],
  'date-input': ['locale', 'valueAsDate', 'date-change', 'label', 'formatted'],
  toggle: ['checked', 'change', '--demo-color-brand'],
};

for (const [component, names] of Object.entries(apis)) {
  test(`<PropsTable> lists the API of ${component}`, async ({ page, consoleErrors }) => {
    await page.goto(`/demo/${component}`);
    const api = page.locator('[data-showdeck-api]');
    for (const name of names)
      await expect(api.getByText(name, { exact: true }).first()).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
}

test('dev mode shows the controls next to the canvas', async ({ page, consoleErrors }, info) => {
  test.skip(info.project.name.endsWith('-build'), '/dev is not in production builds');
  await page.goto('/dev/demo/button/playground');
  const iframe = page.locator('iframe');
  const frame = await iframe.elementHandle().then((h) => h.contentFrame());
  if (!frame) throw new Error('no frame');
  await expectReady(frame);
  await page.getByLabel('size').selectOption('lg');
  await expect(frame.locator('button.demo-button')).toHaveClass(/demo-button--lg/);
  expect(consoleErrors).toEqual([]);
});
