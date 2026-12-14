/**
 * Writes the tokens into the page as CSS custom properties, once. Import it before any component
 * (`import '@valence/ui'` does). The light theme is the default; `data-theme="dark"` on any
 * ancestor switches every component below it.
 */
import { dark, light, motion, primitives, radius, space, typography } from './tokens.ts';
import './theme.css';

const block = (tokens: Record<string, string>) =>
  Object.entries(tokens)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n');

export const themeCss = `:root {
${block({ ...primitives, ...space, ...radius, ...typography, ...motion })}
}
:root, [data-theme='light'] {
${block(light)}
  color-scheme: light;
}
[data-theme='dark'] {
${block(dark)}
  color-scheme: dark;
}`;

if (typeof document !== 'undefined' && !document.getElementById('vl-tokens')) {
  const style = document.createElement('style');
  style.id = 'vl-tokens';
  style.textContent = themeCss;
  document.head.prepend(style);
}
