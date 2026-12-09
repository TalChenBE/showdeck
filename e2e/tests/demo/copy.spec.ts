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
