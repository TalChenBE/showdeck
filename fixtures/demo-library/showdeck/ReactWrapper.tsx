import { createContext } from 'react';
import type { PreviewWrapperProps } from 'showdeck';

/** Stand-in for a design system's ThemeProvider: exposes the preview theme to React decks. */
export const ThemeContext = createContext('light');

export default function ReactWrapper({ theme, dir, children }: PreviewWrapperProps) {
  return (
    <ThemeContext value={theme}>
      <div dir={dir}>{children}</div>
    </ThemeContext>
  );
}
