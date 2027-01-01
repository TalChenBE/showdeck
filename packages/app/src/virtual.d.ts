/// <reference types="vite/client" />
/* eslint-disable @typescript-eslint/consistent-type-imports -- a top-level import would turn these declarations into augmentations */

declare module 'virtual:showdeck/config' {
  const config: import('@showdeckjs/core').ClientConfig;
  export default config;
}
declare module 'virtual:showdeck/manifest' {
  const manifest: import('@showdeckjs/core').Manifest;
  export default manifest;
}
declare module 'virtual:showdeck/loaders' {
  export const decks: Record<string, () => Promise<unknown>>;
}
declare module 'virtual:showdeck/docs' {
  export interface DocsModule {
    default: import('react').ComponentType<{
      components?: Record<string, import('react').ComponentType<never> | string>;
    }>;
    frontmatter?: Record<string, unknown>;
  }
  export const docs: Record<string, () => Promise<DocsModule>>;
}
declare module 'virtual:showdeck/sources' {
  export const sources: Record<string, () => Promise<string>>;
}
declare module 'virtual:showdeck/api' {
  const api: Record<string, import('@showdeckjs/core').ComponentApi>;
  export default api;
}
declare module 'virtual:showdeck/ui' {
  const ui: import('@showdeckjs/core').ShowdeckUI;
  export default ui;
  /** brand config: image URLs resolved by Vite. */
  export const brand: { showTitle: boolean; logo?: string; logoDark?: string; favicon?: string };
}
declare module 'virtual:showdeck/mdx-components' {
  const components: Record<string, import('react').ComponentType<never>>;
  export default components;
}
declare module 'virtual:showdeck/preview-setup' {}
declare module 'virtual:showdeck/wrappers' {
  /** Kind → the default export of its wrapper module. */
  export const wrappers: Record<string, () => Promise<unknown>>;
}
declare module 'virtual:showdeck/renderers' {
  /** Kind → its plugin's renderer factory. */
  export const renderers: Record<string, () => Promise<import('@showdeckjs/core').RendererFactory>>;
}
declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}
declare module 'virtual:showdeck/live' {
  type Loader = () => Promise<unknown>;
  /** Bare specifiers the live editor allows. */
  export const modules: Record<string, Loader>;
  /** Variant key → the relative imports its deck has, resolved. */
  export const relative: Record<string, Record<string, Loader>>;
  /** Kind → its plugin's live transform. */
  export const transforms: Record<string, () => Promise<import('@showdeckjs/core').LiveTransform>>;
}
declare module 'virtual:showdeck/site' {
  const site: import('@showdeckjs/core').SiteData;
  export default site;
}
