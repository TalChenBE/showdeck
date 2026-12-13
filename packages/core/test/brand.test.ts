import { describe, expect, it } from 'vitest';
import { brandCss } from '../src/config/brand.ts';
import { contrast, parseHex } from '../src/config/brand.ts';

const read = (css: string, theme: 'light' | 'dark', token: string) => {
  const block = css.split(`:root[data-sd-theme='${theme}']`)[1]?.split('}')[0] ?? '';
  return new RegExp(`--sd-${token}: (#[\\da-f]{6});`).exec(block)?.[1];
};
const BG = { light: '#ffffff', dark: '#111317' };

describe('brandCss', () => {
  it('is empty without colors or a font', () => {
    expect(brandCss(undefined)).toBe('');
    expect(brandCss({ showTitle: true })).toBe('');
  });

  it('keeps an accent that already reads well, and picks the text color on it', () => {
    const css = brandCss({ showTitle: true, accent: { light: '#6d28d9', dark: '#6d28d9' } });
    expect(read(css, 'light', 'color-accent')).toBe('#6d28d9');
    expect(read(css, 'light', 'color-accent-text')).toBe('#ffffff');
  });

  it.each(['#ffd400', '#22c55e', '#1e1b4b', '#6d28d9', '#e11d48'])(
    'makes %s readable (4.5:1) as text in both themes, also on its tint',
    (accent) => {
      const css = brandCss({ showTitle: true, accent: { light: accent, dark: accent } });
      for (const theme of ['light', 'dark'] as const) {
        const text = parseHex(read(css, theme, 'color-accent') ?? '');
        expect(contrast(text, parseHex(BG[theme]))).toBeGreaterThanOrEqual(4.5);
        expect(
          contrast(text, parseHex(read(css, theme, 'color-accent-bg') ?? '')),
        ).toBeGreaterThanOrEqual(4.5);
        const onFill = parseHex(read(css, theme, 'color-accent-text') ?? '');
        expect(contrast(onFill, text)).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it('sets the font for both themes', () => {
    const css = brandCss({ showTitle: true, font: "'Inter', sans-serif" });
    expect(css).toContain(":root[data-sd-theme='light'] {\n  --sd-font-sans: 'Inter', sans-serif;");
    expect(css).toContain(":root[data-sd-theme='dark'] {\n  --sd-font-sans: 'Inter', sans-serif;");
  });
});
