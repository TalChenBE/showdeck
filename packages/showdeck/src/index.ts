/**
 * The public entry point. Users install `showdeck` only; the `@showdeckjs/*` packages are internal.
 */
export { defineConfig } from '@showdeckjs/core';
export type {
  ShowdeckConfig,
  ProductConfig,
  SidebarEntry,
  PreviewConfig,
  BrandConfig,
  LiveConfig,
  ExampleMeta,
  DecksMeta,
  PreviewLayout,
  ControlsSchema,
  ControlDefinition,
  Control,
  ControlBinding,
  ShowdeckUI,
  ShowdeckUIAdapter,
  SiteBlocks,
  SlotProps,
  PreviewWrapperProps,
} from '@showdeckjs/core';
