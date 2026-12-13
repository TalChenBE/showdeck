import { describe, expect, it } from 'vitest';
import { brandCss } from '../src/config/brand.ts';
import { contrast, parseHex, PRESETS } from '../src/config/brand.ts';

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

describe('brand presets', () => {
  it('writes the preset tokens for each theme, then the accent', () => {
    const css = brandCss({ showTitle: true, preset: 'neutral' });
    expect(css).toContain(":root[data-sd-theme='light'] {\n  --sd-radius-sm: 4px;");
    expect(css).toContain('--sd-color-bg: #09090b;');
    // The preset's own accent: near-black in light, near-white in dark.
    expect(css).toContain('--sd-color-accent: #18181b;');
    expect(css).toContain('--sd-color-accent: #fafafa;');
    // A brand accent replaces it.
    expect(
      brandCss({
        showTitle: true,
        preset: 'neutral',
        accent: { light: '#0f766e', dark: '#0f766e' },
      }),
    ).not.toContain('#18181b;\n  --sd-color-accent-text');
    expect(brandCss({ showTitle: true, preset: 'default' })).toBe('');
  });

  it('keeps text and muted text readable on every preset background', () => {
    const base = {
      light: { text: '#1a1d21', muted: '#5c6470', bg: '#ffffff', surface: '#f6f7f9' },
      dark: { text: '#e7e9ec', muted: '#a0a7b1', bg: '#111317', surface: '#181b20' },
    };
    for (const [name, preset] of Object.entries(PRESETS)) {
      for (const mode of ['light', 'dark'] as const) {
        const t: Record<string, string> = preset[mode];
        const get = (k: string, d: string) => parseHex(t[`--sd-color-${k}`] ?? d);
        const b = base[mode];
        for (const fg of [get('text', b.text), get('muted', b.muted)])
          for (const bg of [get('bg', b.bg), get('surface', b.surface)])
            expect(contrast(fg, bg), `${name} ${mode}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
