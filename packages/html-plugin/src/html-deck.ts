/**
 * `.decks.html` files become JS modules for the preview:
 *
 *   export const html = '<markup without module scripts>';
 *   export const scripts = [() => import('<deck>?showdeck-script=0&lang.js'), ...];
 *
 * Each inline `<script type="module">` becomes its own module, so Vite resolves its bare and
 * relative imports (relative to the deck) and hot-reloads them. `<script type="module" src>` becomes
 * an import of that file. Classic scripts stay in the markup and the html renderer runs them.
 * The copyable source is still the raw file (`?raw`), unchanged.
 */

/** Query that turns an html deck into its JS module form. `lang.js` makes Vite treat it as JS. */
export const HTML_DECK_QUERY = 'showdeck-deck&lang.js';
const SCRIPT_QUERY = /[?&]showdeck-script=(\d+)/;

const MODULE_SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const TYPE_MODULE = /\btype\s*=\s*(["']?)module\1/i;
const SRC_ATTR = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;

export interface SplitHtmlDeck {
  html: string;
  scripts: ({ inline: string } | { src: string })[];
}

export function splitHtmlDeck(source: string): SplitHtmlDeck {
  const scripts: SplitHtmlDeck['scripts'] = [];
  const html = source.replace(MODULE_SCRIPT, (whole, attrs: string, body: string) => {
    if (!TYPE_MODULE.test(attrs)) return whole;
    const src = SRC_ATTR.exec(attrs);
    const value = src?.[1] ?? src?.[2] ?? src?.[3];
    scripts.push(value ? { src: value } : { inline: body });
    return '';
  });
  return { html: html.replace(/\n{3,}/g, '\n\n').trim(), scripts };
}

export function isHtmlDeckModuleId(id: string): boolean {
  return id.includes('.decks.html?') && id.includes('showdeck-deck');
}

/** The inline script index of an id like `/x/Range.decks.html?showdeck-script=0&lang.js`. */
export function htmlScriptIndex(id: string): number | undefined {
  if (!id.includes('.decks.html?')) return undefined;
  const m = SCRIPT_QUERY.exec(id);
  return m ? Number(m[1]) : undefined;
}

export function cleanId(id: string): string {
  const q = id.indexOf('?');
  return q === -1 ? id : id.slice(0, q);
}

/** The JS module for an html deck. `file` is the absolute deck path. */
export function htmlDeckModule(source: string, file: string): string {
  const { html, scripts } = splitHtmlDeck(source);
  const loaders = scripts.map((s, i) => {
    const target = 'src' in s ? s.src : `${file}?showdeck-script=${String(i)}&lang.js`;
    return `  () => import(${JSON.stringify(target)}),`;
  });
  return `export const html = ${JSON.stringify(html)};\nexport const scripts = [\n${loaders.join('\n')}\n];\nexport default { html, scripts };\n`;
}

/** The body of inline script `index` of an html deck. */
export function htmlDeckScript(source: string, index: number, file: string): string {
  const script = splitHtmlDeck(source).scripts[index];
  if (!script || !('inline' in script)) {
    throw new Error(`${file}: no inline module script #${String(index)}`);
  }
  return script.inline;
}
