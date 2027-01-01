/**
 * `@showdeckjs/react-plugin`: `.decks.tsx` files default-export a React component. Works with
 * React 18.2+ and 19; previews use the project's own React.
 *
 * This file runs in Node (the config). The renderer runs in the preview document.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import viteReact from '@vitejs/plugin-react';
import { SHELL_QUERY, type ShowdeckPlugin } from '@showdeckjs/core';

import { extractReactApis } from './docgen.ts';

export type { ReactDeckModule } from './types.ts';
export { extractReactApis } from './docgen.ts';

/**
 * A module next to this one, for the preview document: the compiled `.js` in the published
 * package (dist/), the TypeScript source in this repo (src/).
 */
function sibling(file: string): string {
  const js = fileURLToPath(new URL(file.replace(/\.tsx?$/, '.js'), import.meta.url));
  return existsSync(js) ? js : fileURLToPath(new URL(file, import.meta.url));
}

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
        renderer: sibling('./renderer.tsx'),
        live: sibling('./live.ts'),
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
