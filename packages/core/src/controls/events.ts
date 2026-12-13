import type { PreviewEvent } from '../renderer/types.ts';
import { toCloneable } from './cloneable.ts';

/** `onClick`-style names are React props; the rest are DOM event names. */
export const isHandlerProp = (name: string) => /^on[A-Z]/.test(name);

/**
 * Forwards DOM events from inside `el` to the events panel. Listens in the capture phase, so
 * events that don't bubble are caught too, and elements a deck re-renders stay covered.
 * Returns a function that stops listening.
 */
export function forwardDomEvents(
  el: HTMLElement,
  names: readonly string[] | undefined,
  emit: (event: PreviewEvent) => void,
): () => void {
  const domNames = (names ?? []).filter((n) => !isHandlerProp(n));
  const listener = (e: Event) => {
    const event: PreviewEvent = { name: e.type, time: Date.now() };
    if (e instanceof CustomEvent && e.detail !== undefined && e.detail !== null)
      event.detail = toCloneable(e.detail);
    emit(event);
  };
  for (const name of domNames) el.addEventListener(name, listener, true);
  return () => {
    for (const name of domNames) el.removeEventListener(name, listener, true);
  };
}
