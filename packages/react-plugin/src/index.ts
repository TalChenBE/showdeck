/**
 * `@showdeck/react-plugin`: `.decks.tsx` files default-export a React component. Works with
 * React 18.2+ and 19; previews use the project's own React.
 *
 * This file runs in Node (the config). The renderer runs in the preview document.
 */
import { fileURLToPath } from 'node:url';
import viteReact from '@vitejs/plugin-react';
import { SHELL_QUERY, type ShowdeckPlugin } from '@showdeck/core';

import { extractReactApis } from './docgen.ts';

export type { ReactDeckModule } from './types.ts';
export { extractReactApis } from './docgen.ts';

export function react(): ShowdeckPlugin {
  return {
    name: 'react',
    kinds: [
      {
        kind: 'react',
        suffix: '.decks.tsx',
        label: 'React',
        language: 'tsx',
        snippet: 'jsx',
        renderer: fileURLToPath(new URL('./renderer.tsx', import.meta.url)),
        live: fileURLToPath(new URL('./live.ts', import.meta.url)),
      },
    ],
    vite: () => [
      {
        name: 'showdeck:react-dedupe',
        // One React in the previews, the project's: this renderer, decks and the design system
        // must not each resolve their own copy.
        config: () => ({ resolve: { dedupe: ['react', 'react-dom'] } }),
      },
      viteReact({
        // Decks export `meta`/`controls` next to the component, which Fast Refresh rejects: their
        // previews remount instead. Shell-side modules run on the shell's production React.
        refreshExclude: [/\/node_modules\//, /\.decks\.tsx$/, new RegExp(`[?&]${SHELL_QUERY}`)],
      }),
    ],
    api: extractReactApis,
    liveModules: ['react', 'react/jsx-runtime'],
    optimizeDeps: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
    ],
  };
}

export default react;
