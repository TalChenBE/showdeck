/**
 * Live editing of `.decks.html`: the same split as the build (`splitHtmlDeck`). Module scripts
 * are checked for syntax errors right away (positions are mapped back to the file) and run after
 * the markup is in place, like the deck itself.
 */
import { LiveSyntaxError, type LiveTransform } from '@showdeckjs/core/runtime';
import { splitHtmlDeck } from './html-deck.ts';
import type { HtmlDeckModule } from './types.ts';

const linesBefore = (source: string, index: number) =>
  source.slice(0, index).split('\n').length - 1;

const transform: LiveTransform = (code, tools) => {
  const { html, scripts } = splitHtmlDeck(code);
  let searchFrom = 0;
  const loaders = scripts.map((script) => {
    if ('src' in script) return () => tools.import(script.src);
    const at = code.indexOf(script.inline, searchFrom);
    searchFrom = at === -1 ? searchFrom : at + script.inline.length;
    let js: string;
    try {
      // Parsing as TypeScript (a superset) finds syntax errors now rather than at mount.
      js = tools.transpile(script.inline, { typescript: true });
    } catch (e) {
      if (e instanceof LiveSyntaxError && e.line !== undefined && at !== -1)
        throw new LiveSyntaxError(e.message, e.line + linesBefore(code, at), e.column);
      throw e;
    }
    return () => tools.evaluate(js);
  });
  const mod: HtmlDeckModule = { html, scripts: loaders };
  return Promise.resolve(mod);
};

export default transform;
