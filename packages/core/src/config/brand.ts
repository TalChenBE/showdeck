/**
 * `brand.accent` and `brand.font` as CSS: the `--sd-*` tokens for the light and dark site themes.
 * The accent is nudged darker (light theme) or lighter (dark theme) until text in that color
 * reads at 4.5:1 on the page and on the accent tint, so any brand color stays accessible.
 */
import type { ResolvedBrand } from './types.ts';

type Rgb = [number, number, number];

const LIGHT_BG: Rgb = [0xff, 0xff, 0xff];
const DARK_BG: Rgb = [0x11, 0x13, 0x17];
const DARK_TEXT: Rgb = [0x0d, 0x11, 0x17];
const WHITE: Rgb = [0xff, 0xff, 0xff];

export const HEX_COLOR = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

export function parseHex(hex: string): Rgb {
  const h = hex.slice(1);
  const full = h.length === 3 ? h.replace(/./g, (c) => c + c) : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
}

export function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** `a` moved toward `b` by `t` (0–1). */
function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [0, 1, 2].map((i) => (a[i] as number) + ((b[i] as number) - (a[i] as number)) * t) as Rgb;
}

/** The accent as text, a tint behind it, and the text color on a solid accent fill. */
function themeColors(accent: Rgb, bg: Rgb, toward: Rgb, tintAmount: number) {
  const tint = (c: Rgb) => mix(bg, c, tintAmount);
  let text = accent;
  for (
    let t = 0.05;
    t <= 1 && Math.min(contrast(text, bg), contrast(text, tint(text))) < 4.5;
    t += 0.05
  )
    text = mix(accent, toward, t);
  const fill = text;
  const onFill = contrast(WHITE, fill) >= contrast(DARK_TEXT, fill) ? WHITE : DARK_TEXT;
  return { text: toHex(text), tint: toHex(tint(text)), onFill: toHex(onFill) };
}

/** CSS for `<style>` in the site's `<head>`; empty when the brand sets no colors or font. */
export function brandCss(brand: ResolvedBrand | undefined): string {
  if (!brand) return '';
  const blocks: string[] = [];
  const font = brand.font ? `  --sd-font-sans: ${brand.font};\n` : '';
  const theme = (selector: string, accent: string | undefined, dark: boolean) => {
    let vars = font;
    if (accent) {
      const c = dark
        ? themeColors(parseHex(accent), DARK_BG, WHITE, 0.22)
        : themeColors(parseHex(accent), LIGHT_BG, [0, 0, 0], 0.1);
      vars +=
        `  --sd-color-accent: ${c.text};\n  --sd-color-accent-text: ${c.onFill};\n` +
        `  --sd-color-accent-bg: ${c.tint};\n  --sd-color-focus: ${c.text};\n` +
        `  --sd-code-function: ${c.text};\n`;
    }
    if (vars) blocks.push(`${selector} {\n${vars}}`);
  };
  theme(`:root[data-sd-theme='light']`, brand.accent?.light, false);
  theme(`:root[data-sd-theme='dark']`, brand.accent?.dark, true);
  return blocks.join('\n');
}
