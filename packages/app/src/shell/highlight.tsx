/**
 * Syntax highlighting for code panels. The highlighter (Lezer grammars) loads on first use, so
 * pages without code don't pay for it; until then, and for languages it doesn't know, code shows
 * as plain text.
 */
import type * as HighlightModule from '@showdeck/live/highlight';
import { useEffect, useState, type ReactNode } from 'react';
import s from './shell.module.css';

type Highlight = typeof HighlightModule;

let loaded: Highlight | undefined;
let loading: Promise<Highlight> | undefined;

function load(): Promise<Highlight> {
  loading ??= import('@showdeck/live/highlight').then((m) => (loaded = m));
  return loading;
}

const known = new Set([
  'tsx',
  'ts',
  'typescript',
  'jsx',
  'js',
  'javascript',
  'mjs',
  'json',
  'html',
]);

/** `code` as colored spans, or `undefined` while the highlighter loads or for unknown languages. */
export function useHighlighted(code: string, language: string | undefined): ReactNode {
  const supported = language !== undefined && known.has(language);
  const [, setReady] = useState(loaded !== undefined);
  useEffect(() => {
    if (!supported || loaded) return;
    let live = true;
    void load().then(() => {
      if (live) setReady(true);
    });
    return () => {
      live = false;
    };
  }, [supported]);
  if (!supported || !loaded) return undefined;
  return loaded.highlightCode(code, language).map((token, i) =>
    token.style ? (
      <span key={i} className={s[`tok-${token.style}`]}>
        {token.text}
      </span>
    ) : (
      token.text
    ),
  );
}
