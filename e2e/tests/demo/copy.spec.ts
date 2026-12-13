import { readFileSync } from 'node:fs';
import { loadContent } from '../../src/content.ts';
import { expect, expectAllFramesReady, test, waitForStableLayout } from '../fixtures.ts';

const { files } = await loadContent(true);

for (const variantKey of ['demo/date-input/range:html', 'demo/button/variants:react']) {
  test(`copy button copies the bytes of ${variantKey}`, async ({ page, consoleErrors }) => {
    // Record what the shell writes: the system clipboard is shared and needs focus, which
    // parallel headless workers do not reliably have.
    await page.addInitScript(() => {
      const w = window as unknown as { __copied?: string };
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: (text: string) => {
            w.__copied = text;
            return Promise.resolve();
          },
        },
      });
    });
    const [deckKey] = variantKey.split(':') as [string];
    const componentKey = deckKey.split('/').slice(0, 2).join('/');
    await page.goto(`/${componentKey}`);
    // Previews size themselves once ready; clicking earlier can hit a button that is moving.
    await expectAllFramesReady(page);
    await waitForStableLayout(page);
    const panel = page.locator(`[data-showdeck-code="${variantKey}"]`);
    await panel.getByRole('button', { name: 'Copy code' }).click();
    await expect(panel.getByRole('status')).toHaveText('Copied');
    const file = files.get(variantKey);
    if (!file) throw new Error(`no file for ${variantKey}`);
    const copied = await page.evaluate(() => (window as unknown as { __copied?: string }).__copied);
    expect(copied).toBe(readFileSync(file, 'utf8'));
    expect(consoleErrors).toEqual([]);
  });
}

test('llms.txt lists the pages; each page is Markdown with its decks byte for byte', async ({
  page,
  request,
  consoleErrors,
}) => {
  const index = await request.get('llms.txt');
  expect(index.ok()).toBe(true);
  const text = await index.text();
  expect(text).toContain('# Demo Library');
  expect(text).toContain('- [Button](demo/button.md): ');

  const md = await (await request.get('demo/button.md')).text();
  expect(md.startsWith('# Button\n')).toBe(true);
  expect(md).toContain('npm install @demo/library');
  expect(md).toContain('## When to use');
  const file = files.get('demo/button/variants:react');
  if (!file) throw new Error('no file for demo/button/variants:react');
  expect(md).toContain(`\`\`\`tsx title="Variants.decks.tsx"\n${readFileSync(file, 'utf8')}`);
  expect((await request.get('llms-full.txt')).ok()).toBe(true);

  // "Copy page as Markdown" copies the same file.
  await page.addInitScript(() => {
    const w = window as unknown as { __copied?: string };
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (t: string) => {
          w.__copied = t;
          return Promise.resolve();
        },
      },
    });
  });
  await page.goto('/demo/button');
  const copy = page.locator('[data-showdeck-copy-page]');
  await copy.getByRole('button', { name: 'Copy page as Markdown' }).click();
  await expect(copy.getByRole('status')).toHaveText('Copied');
  expect(await page.evaluate(() => (window as unknown as { __copied?: string }).__copied)).toBe(md);
  expect(consoleErrors).toEqual([]);
});
