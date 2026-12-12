/**
 * The framework the reader last picked in a tab (`react`, `html`, ...), remembered per browser.
 * Every example follows it, so picking React once shows React everywhere, including previews
 * that show no code and therefore have no tabs (the hero, Do/Don't, `hideCode`).
 */
import { useSyncExternalStore } from 'react';

const KEY = 'showdeck:framework';
const listeners = new Set<() => void>();

function read(): string | undefined {
  try {
    return localStorage.getItem(KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

let chosen = read();

export function chooseFramework(kind: string): void {
  chosen = kind;
  try {
    localStorage.setItem(KEY, kind);
  } catch {
    // Storage may be unavailable (private mode); the choice still holds for this visit.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The framework the reader chose, if any. */
export function useChosenFramework(): string | undefined {
  return useSyncExternalStore(subscribe, () => chosen);
}

/** The reader's choice when the deck has it, else the author's (`variant` prop), else the default. */
export function preferredKind(
  variants: readonly { kind: string }[],
  chosenKind: string | undefined,
  authored: string | undefined,
): string | undefined {
  return chosenKind !== undefined && variants.some((v) => v.kind === chosenKind)
    ? chosenKind
    : authored;
}
