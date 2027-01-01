/**
 * `showdeck/plugin`: what a framework plugin is written against, for its Node side (the function
 * that goes in `plugins`). The code that runs in previews imports from `showdeck/runtime`.
 */
export { SHELL_QUERY } from '@showdeckjs/core';
export type {
  ShowdeckPlugin,
  DeckKind,
  ApiRequest,
  ApiComponent,
  ApiResult,
  ComponentApi,
  ExampleKind,
} from '@showdeckjs/core';
