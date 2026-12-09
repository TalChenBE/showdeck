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
