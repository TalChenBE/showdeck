/**
 * `@showdeckjs/html-plugin`: decks without a framework.
 *
 * - `.decks.html`: markup plus optional module scripts. `meta` and `controls` go in a sidecar
 *   (`Basic.decks.html` → `Basic.meta.ts`).
 * - `.decks.ts`: a function that renders into a mount element and may return a cleanup.
 *
 * This file runs in Node (the config). The renderers run in the preview document.
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import type { DeckKind, ShowdeckPlugin } from '@showdeckjs/core';
import { extractCemApis, startCemAnalyzer } from './cem.ts';
import {
  HTML_DECK_QUERY,
  cleanId,
  htmlDeckModule,
  htmlDeckScript,
  htmlScriptIndex,
  isHtmlDeckModuleId,
} from './html-deck.ts';

export type { HtmlDeckModule, DomDeckModule, DomDeckResult } from './types.ts';
export { splitHtmlDeck, type SplitHtmlDeck } from './html-deck.ts';
export { apiFromDeclaration, extractCemApis, type CustomElementsManifest } from './cem.ts';

export interface HtmlPluginOptions {
  /** Also handle `.decks.ts` (the "TypeScript" tab). Default `true`. */
  ts?: boolean;
}

/**
 * A module next to this one, for the preview document: the compiled `.js` in the published
 * package (dist/), the TypeScript source in this repo (src/).
 */
function sibling(file: string): string {
  const js = fileURLToPath(new URL(file.replace(/\.tsx?$/, '.js'), import.meta.url));
  return existsSync(js) ? js : fileURLToPath(new URL(file, import.meta.url));
}

/** Turns `X.decks.html?showdeck-deck` and its `?showdeck-script=N` ids into JS modules. */
function htmlDecks(): Plugin {
  return {
    name: 'showdeck:html-decks',
    enforce: 'pre',
    load(id) {
      if (isHtmlDeckModuleId(id)) {
        const file = cleanId(id);
        this.addWatchFile(file);
        return htmlDeckModule(readFileSync(file, 'utf8'), file);
      }
      const script = htmlScriptIndex(id);
      if (script !== undefined) {
        const file = cleanId(id);
        this.addWatchFile(file);
        return htmlDeckScript(readFileSync(file, 'utf8'), script, file);
      }
      return undefined;
    },
  };
}

export function html(options: HtmlPluginOptions = {}): ShowdeckPlugin {
  const kinds: DeckKind[] = [
    {
      kind: 'html',
      suffix: '.decks.html',
      label: 'HTML',
      language: 'html',
      renderer: sibling('./renderer-html.ts'),
      live: sibling('./live-html.ts'),
      metaSidecar: true,
      importQuery: HTML_DECK_QUERY,
      snippet: 'html',
    },
  ];
  if (options.ts !== false) {
    kinds.push({
      kind: 'dom',
      suffix: '.decks.ts',
      label: 'TypeScript',
      language: 'ts',
      renderer: sibling('./renderer-dom.ts'),
      live: sibling('./live-dom.ts'),
      snippet: 'dom',
    });
  }
  return {
    name: 'html',
    kinds,
    vite: () => htmlDecks(),
    api(request) {
      startCemAnalyzer(request, (msg) => {
        console.warn(msg);
      });
      return extractCemApis(request);
    },
  };
}

export default html;
