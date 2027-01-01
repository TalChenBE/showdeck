/**
 * Syntax highlighting for code panels. The highlighter (Lezer grammars) loads on first use, so
 * pages without code don't pay for it; until then, and for languages it doesn't know, code shows
 * as plain text.
 */
import type * as HighlightModule from '@showdeckjs/live/highlight';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import s from './shell.module.css';

type Highlight = typeof HighlightModule;

let loaded: Highlight | undefined;
let loading: Promise<Highlight> | undefined;
const listeners = new Set<() => void>();

function load(): Promise<Highlight> {
  loading ??= import('@showdeckjs/live/highlight').then((m) => {
    loaded = m;
    for (const listener of listeners) listener();
    return m;
  });
  return loading;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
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
  // An external store, so a panel that rendered just before the highlighter arrived still
  // re-renders once it has (a plain effect can miss that window and stay uncolored).
  const highlighter = useSyncExternalStore(subscribe, () => loaded);
  useEffect(() => {
    if (supported) void load();
  }, [supported]);
  if (!supported || !highlighter) return undefined;
  return highlighter.highlightCode(code, language).map((token, i) =>
    token.style ? (
      <span key={i} className={s[`tok-${token.style}`]}>
        {token.text}
      </span>
    ) : (
      token.text
    ),
  );
}
