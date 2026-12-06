import type { ComponentType } from 'react';

/** The module an html deck compiles to (see the Vite plugin's html-deck transform). */
export interface HtmlDeckModule {
  html: string;
  /** Inline and `src` module scripts, in document order. */
  scripts: (() => Promise<unknown>)[];
}

/** A `.decks.tsx` module. */
export interface ReactDeckModule {
  default: ComponentType<Record<string, unknown>>;
}

/** What a DOM deck returns: nothing, or a cleanup function (possibly async). */
export type DomDeckResult = undefined | (() => void);

/** A `.decks.ts` module. */
export interface DomDeckModule {
  default: (
    mount: HTMLElement,
    props: Record<string, unknown>,
  ) => DomDeckResult | Promise<DomDeckResult>;
  /** Optional: apply new control values in place instead of re-running the deck. */
  update?: (props: Record<string, unknown>) => void;
}
