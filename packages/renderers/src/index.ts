/**
 * Renderer adapters, chosen by deck kind. Each kind loads lazily, so a preview of an html deck
 * never downloads React.
 */
import type { RendererFactory } from '@showdeck/core';

export type { HtmlDeckModule, ReactDeckModule, DomDeckModule } from './types.ts';
export { findTarget, applyToElement } from './target.ts';

const registry: Record<string, () => Promise<RendererFactory<never>>> = {
  html: () => import('./html.ts').then((m) => m.createHtmlRenderer as RendererFactory<never>),
  react: () => import('./react.tsx').then((m) => m.createReactRenderer as RendererFactory<never>),
  dom: () => import('./dom.ts').then((m) => m.createDomRenderer as RendererFactory<never>),
};

export function isKnownKind(kind: string): boolean {
  return kind in registry;
}

/** Loads the renderer factory for a deck kind. */
export async function loadRenderer<M = unknown>(kind: string): Promise<RendererFactory<M>> {
  const load = registry[kind];
  if (!load)
    throw new Error(
      `No renderer for deck kind "${kind}". Known kinds: ${Object.keys(registry).join(', ')}`,
    );
  const factory: RendererFactory<never> = await load();
  return factory;
}
