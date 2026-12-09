import type { ComponentType } from 'react';

/** A `.decks.tsx` module. */
export interface ReactDeckModule {
  default: ComponentType<Record<string, unknown>>;
}
