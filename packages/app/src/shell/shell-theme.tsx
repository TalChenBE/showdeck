/**
 * The site's light/dark theme, and the preview theme that follows it. The two stay separate
 * concerns (the site's look vs the components'), but a preview takes the site's theme when the
 * config lists a preview theme of the same name (`preview.themes: ['light', 'dark']`), so a dark
 * site shows dark previews. The dev toolbar can still pick any preview theme.
 */
import { createContext, useContext, useEffect, useState } from 'react';
import { config } from './data.ts';

export type ShellTheme = 'light' | 'dark';

const THEME_KEY = 'showdeck:shell-theme';

/** The site's theme as stored, else the system's. */
export function initialTheme(): ShellTheme {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** The site's theme: stored per browser, set on `<html data-sd-theme>`. */
export function useShellThemeState() {
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => {
    document.documentElement.dataset['sdTheme'] = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);
  return [theme, setTheme] as const;
}

export const ShellThemeContext = createContext<ShellTheme | undefined>(undefined);

/** The preview theme matching the site's theme, or `undefined` (the first preview theme). */
export function previewThemeFor(shell: ShellTheme | undefined): string | undefined {
  return shell !== undefined && config.preview.themes.includes(shell) ? shell : undefined;
}

/** The preview theme that follows the site's theme. */
export function useFollowedPreviewTheme(): string | undefined {
  return previewThemeFor(useContext(ShellThemeContext));
}
