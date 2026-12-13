/**
 * A complete Showdeck plugin in one small file: it teaches Showdeck a new deck format, `.decks.svg`.
 * The "Writing a plugin" guide walks through it line by line.
 *
 * This file runs in Node, when the config loads. The renderer and the live transform it points to
 * run in the preview iframe.
 */
import { fileURLToPath } from 'node:url';
import type { ShowdeckPlugin } from 'showdeck/plugin';

const here = (file: string) => fileURLToPath(new URL(file, import.meta.url));

export function svg(): ShowdeckPlugin {
  return {
    name: 'svg',
    kinds: [
      {
        kind: 'svg', // used in variant keys and the preview URL (?v=svg)
        suffix: '.decks.svg', // the files this plugin owns
        label: 'SVG', // the framework tab
        language: 'html', // close enough for highlighting SVG markup
        renderer: here('./renderer.ts'),
        live: here('./live.ts'), // turns on the Edit button
        importQuery: 'raw', // Vite loads `Star.decks.svg?raw` as `{ default: '<svg…>' }`
        metaSidecar: true, // an .svg can't export `meta`: titles and controls go in decks.meta.ts
      },
    ],
  };
}

export default svg;
