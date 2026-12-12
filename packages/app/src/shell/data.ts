import config from 'virtual:showdeck/config';
import manifest from 'virtual:showdeck/manifest';
import { sources as initialSources } from 'virtual:showdeck/sources';
import initialApis from 'virtual:showdeck/api';
import { useSyncExternalStore } from 'react';
import type { ComponentApi, ComponentEntry, DeckEntry, VariantEntry } from '@showdeck/core';

export { config, manifest };

/** Tab label and code language of a deck kind, as its plugin registered them. */
export function kindInfo(kind: string): {
  label: string;
  language: string;
  snippet?: 'html' | 'jsx' | 'dom';
  /** The kind's plugin supports live editing. */
  live: boolean;
} {
  const k = config.kinds.find((x) => x.kind === kind);
  return {
    label: k?.label ?? kind,
    language: k?.language ?? kind,
    live: k?.live === true,
    ...(k?.snippet ? { snippet: k.snippet } : {}),
  };
}

/** The variant to show: the requested kind, else `config.defaultKind`, else the first tab. */
export function pickVariant(deck: DeckEntry, requested?: string | null): VariantEntry | undefined {
  return (
    deck.variants.find((v) => v.kind === requested) ??
    deck.variants.find((v) => v.kind === config.defaultKind) ??
    deck.variants[0]
  );
}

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

let apis = initialApis;
const apiListeners = new Set<() => void>();
// The api module self-accepts in dev: an edited component updates open API tables.
window.addEventListener('showdeck:api', (e) => {
  apis = (e as CustomEvent<typeof initialApis>).detail;
  for (const l of apiListeners) l();
});
const subscribeApis = (listener: () => void) => {
  apiListeners.add(listener);
  return () => {
    apiListeners.delete(listener);
  };
};

/** The component's API (props, attributes, events…), when a plugin could extract one. */
export function useApi(componentKey: string): ComponentApi | undefined {
  return useSyncExternalStore(subscribeApis, () => apis[componentKey]);
}
