/**
 * Valence's design tokens: the one source of truth for color, type, space, shape and motion.
 * `theme.ts` turns them into CSS custom properties; the Foundations docs read them to draw their
 * tables. Three tiers:
 * 1. primitives: the raw palette and scales (`--vl-indigo-500`). Components never use them.
 * 2. semantic: what a value is for (`--vl-color-brand`), one set per theme.
 * 3. component: a few per component, inside its CSS (`--vl-button-radius`), set from tier 2.
 */

/** The raw palette. Named by hue and lightness, never by use. */
export const palette = {
  indigo: {
    50: '#eef2ff',
    100: '#e0e7ff',
    200: '#c7d2fe',
    300: '#a5b4fc',
    400: '#818cf8',
    500: '#6366f1',
    600: '#4f46e5',
    700: '#4338ca',
    800: '#3730a3',
    900: '#312e81',
  },
  rose: {
    50: '#fff1f2',
    100: '#ffe4e6',
    200: '#fecdd3',
    300: '#fda4af',
    400: '#fb7185',
    500: '#f43f5e',
    600: '#e11d48',
    700: '#be123c',
    800: '#9f1239',
    900: '#881337',
  },
  slate: {
    0: '#ffffff',
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
    950: '#0a0f1e',
  },
  green: { 100: '#dcfce7', 400: '#4ade80', 600: '#16a34a', 700: '#15803d', 900: '#14532d' },
  amber: { 100: '#fef3c7', 400: '#fbbf24', 600: '#d97706', 700: '#b45309', 900: '#78350f' },
  red: { 100: '#fee2e2', 400: '#f87171', 600: '#dc2626', 700: '#b91c1c', 900: '#7f1d1d' },
  sky: { 100: '#e0f2fe', 400: '#38bdf8', 600: '#0284c7', 700: '#0369a1', 900: '#0c4a6e' },
} as const;

/** Spacing steps: multiples of 4px. */
export const space = {
  '--vl-space-0': '0',
  '--vl-space-1': '0.25rem',
  '--vl-space-2': '0.5rem',
  '--vl-space-3': '0.75rem',
  '--vl-space-4': '1rem',
  '--vl-space-5': '1.25rem',
  '--vl-space-6': '1.5rem',
  '--vl-space-8': '2rem',
  '--vl-space-10': '2.5rem',
  '--vl-space-12': '3rem',
  '--vl-space-16': '4rem',
} as const;

export const radius = {
  '--vl-radius-sm': '0.375rem',
  '--vl-radius-md': '0.625rem',
  '--vl-radius-lg': '1rem',
  '--vl-radius-xl': '1.5rem',
  '--vl-radius-full': '999px',
} as const;

/** A modular type scale (ratio 1.2), in rem. */
export const typography = {
  '--vl-font-sans':
    "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
  '--vl-font-mono': "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
  '--vl-text-xs': '0.75rem',
  '--vl-text-sm': '0.875rem',
  '--vl-text-md': '1rem',
  '--vl-text-lg': '1.2rem',
  '--vl-text-xl': '1.44rem',
  '--vl-text-2xl': '1.728rem',
  '--vl-text-3xl': '2.074rem',
  '--vl-text-4xl': '2.488rem',
  '--vl-weight-regular': '400',
  '--vl-weight-medium': '500',
  '--vl-weight-semibold': '600',
  '--vl-weight-bold': '700',
  '--vl-leading-tight': '1.2',
  '--vl-leading-normal': '1.5',
} as const;

export const motion = {
  '--vl-duration-fast': '120ms',
  '--vl-duration-normal': '200ms',
  '--vl-duration-slow': '320ms',
  '--vl-ease-out': 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  '--vl-ease-spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
} as const;

const p = palette;

/** Tier 2, light theme: every color a component may use. */
export const light = {
  '--vl-color-bg': p.slate[0],
  '--vl-color-surface': p.slate[50],
  '--vl-color-surface-sunken': p.slate[100],
  '--vl-color-surface-raised': p.slate[0],
  '--vl-color-border': p.slate[200],
  '--vl-color-border-strong': p.slate[300],
  '--vl-color-text': p.slate[900],
  '--vl-color-text-muted': p.slate[600],
  '--vl-color-text-subtle': p.slate[500],
  '--vl-color-brand': p.indigo[600],
  '--vl-color-brand-hover': p.indigo[700],
  '--vl-color-brand-soft': p.indigo[50],
  '--vl-color-brand-text': p.indigo[700],
  '--vl-color-on-brand': p.slate[0],
  '--vl-color-accent': p.rose[600],
  '--vl-color-focus': p.indigo[500],
  '--vl-color-info': p.sky[700],
  '--vl-color-info-soft': p.sky[100],
  '--vl-color-success': p.green[700],
  '--vl-color-success-soft': p.green[100],
  '--vl-color-warning': p.amber[700],
  '--vl-color-warning-soft': p.amber[100],
  '--vl-color-danger': p.red[700],
  '--vl-color-danger-soft': p.red[100],
  '--vl-color-star': p.amber[400],
  '--vl-shadow-sm': '0 1px 2px rgb(15 23 42 / 0.06), 0 1px 3px rgb(15 23 42 / 0.08)',
  '--vl-shadow-md': '0 4px 8px -2px rgb(15 23 42 / 0.08), 0 2px 4px -2px rgb(15 23 42 / 0.06)',
  '--vl-shadow-lg': '0 16px 32px -8px rgb(15 23 42 / 0.16), 0 4px 8px -4px rgb(15 23 42 / 0.08)',
} as const;

/** Tier 2, dark theme: the same names, so components never know which theme is on. */
export const dark: Record<keyof typeof light, string> = {
  '--vl-color-bg': p.slate[950],
  '--vl-color-surface': p.slate[900],
  '--vl-color-surface-sunken': '#070b16',
  '--vl-color-surface-raised': p.slate[800],
  '--vl-color-border': p.slate[800],
  '--vl-color-border-strong': p.slate[700],
  '--vl-color-text': p.slate[50],
  '--vl-color-text-muted': p.slate[400],
  '--vl-color-text-subtle': '#8b9ab0',
  '--vl-color-brand': p.indigo[400],
  '--vl-color-brand-hover': p.indigo[300],
  '--vl-color-brand-soft': 'rgb(99 102 241 / 0.16)',
  '--vl-color-brand-text': p.indigo[300],
  '--vl-color-on-brand': p.slate[950],
  '--vl-color-accent': p.rose[400],
  '--vl-color-focus': p.indigo[300],
  '--vl-color-info': p.sky[400],
  '--vl-color-info-soft': 'rgb(56 189 248 / 0.14)',
  '--vl-color-success': p.green[400],
  '--vl-color-success-soft': 'rgb(74 222 128 / 0.14)',
  '--vl-color-warning': p.amber[400],
  '--vl-color-warning-soft': 'rgb(251 191 36 / 0.14)',
  '--vl-color-danger': '#fca5a5',
  '--vl-color-danger-soft': 'rgb(248 113 113 / 0.14)',
  '--vl-color-star': p.amber[400],
  '--vl-shadow-sm': '0 1px 2px rgb(0 0 0 / 0.4)',
  '--vl-shadow-md': '0 4px 12px -2px rgb(0 0 0 / 0.5)',
  '--vl-shadow-lg': '0 20px 40px -8px rgb(0 0 0 / 0.6)',
};

/** The palette as `--vl-<hue>-<step>` custom properties. */
export const primitives: Record<string, string> = Object.fromEntries(
  Object.entries(palette).flatMap(([hue, steps]) =>
    Object.entries(steps).map(([step, value]) => [`--vl-${hue}-${step}`, value]),
  ),
);

/** Picks the tokens whose name starts with a prefix, e.g. the semantic colors. */
export function pick(tokens: Record<string, string>, prefix: string): Record<string, string> {
  return Object.fromEntries(Object.entries(tokens).filter(([name]) => name.startsWith(prefix)));
}
