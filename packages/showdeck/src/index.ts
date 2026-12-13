/**
 * The public entry point. Users install `showdeck` only; the `@showdeck/*` packages are internal.
 */
export { defineConfig } from '@showdeck/core';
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
} from '@showdeck/core';
