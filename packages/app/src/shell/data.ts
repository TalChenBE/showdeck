import config from 'virtual:showdeck/config';
import manifest from 'virtual:showdeck/manifest';
import { sources as initialSources } from 'virtual:showdeck/sources';
import type { ComponentEntry, DeckEntry } from '@showdeck/core';

export { config, manifest };

/** Path inside the app → URL including the deploy base. */
export function href(path: string): string {
  return `${config.base}${path.replace(/^\/+/, '')}`;
}

/** React Router basename: the base without its trailing slash ('' for '/'). */
export const basename = config.base === '/' ? '/' : config.base.replace(/\/$/, '');

export function getComponent(product: string, component: string): ComponentEntry | undefined {
  return manifest.components[`${product}/${component}`];
}

export function decksOf(component: ComponentEntry): DeckEntry[] {
  return component.decks
    .map((k) => manifest.examples[k])
    .filter((d): d is DeckEntry => d !== undefined);
}

export function componentsOf(product: string): ComponentEntry[] {
  const p = manifest.products.find((x) => x.id === product);
  return (p?.components ?? [])
    .map((id) => getComponent(product, id))
    .filter((c): c is ComponentEntry => c !== undefined);
}

let sources = initialSources;
const listeners = new Set<() => void>();
// The sources module self-accepts in dev: an edited deck updates open code panels.
window.addEventListener('showdeck:sources', (e) => {
  sources = (e as CustomEvent<typeof initialSources>).detail;
  for (const l of listeners) l();
});

export function loadSource(key: string): Promise<string> {
  const load = sources[key];
  return load ? load() : Promise.reject(new Error(`No source for "${key}"`));
}

export function onSourcesChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
