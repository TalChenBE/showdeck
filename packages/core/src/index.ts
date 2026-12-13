// Config
export { defineConfig } from './config/define.ts';
export {
  validateConfig,
  resolvePath,
  DEFAULT_THEMES,
  DEFAULT_DIRECTIONS,
  DEFAULT_VIEWPORTS,
} from './config/validate.ts';
export type { ValidateOptions } from './config/validate.ts';
export { RESERVED_PRODUCT_IDS } from './config/schema.ts';
export { ShowdeckConfigError, suggest } from './config/errors.ts';
export { brandCss, PRESETS } from './config/brand.ts';
export type { BrandPreset } from './config/brand.ts';
export type {
  ShowdeckConfig,
  ProductConfig,
  ProductMetadataConfig,
  PreviewConfig,
  BrandConfig,
  ResolvedBrand,
  LiveConfig,
  ResolvedConfig,
  ResolvedProductConfig,
  SidebarEntry,
} from './config/types.ts';
export type { ClientConfig } from './config/client.ts';

// Framework plugins
export type {
  DeckKind,
  KindRegistry,
  ShowdeckPlugin,
  ApiComponent,
  ApiRequest,
  ApiResult,
} from './plugin/types.ts';

// Live editing
export type { LiveTools, LiveTransform } from './live/types.ts';
export { LiveSyntaxError, LiveImportError } from './live/types.ts';

// Controls
export {
  defaultValues,
  withDefaultBindings,
  sameValue,
  changedValues,
  componentDefaults,
  humanize,
  controlVisible,
} from './controls/values.ts';
export { toDom, toHtml, toJsx } from './controls/codegen.ts';
export { autoControls, eventNames, controlShapeOf, splitUnion } from './controls/auto.ts';
export { toCloneable } from './controls/cloneable.ts';
export { forwardDomEvents, isHandlerProp } from './controls/events.ts';
export { SHELL_QUERY } from './plugin/types.ts';
export { validateExampleMeta, validateControls } from './content/validate.ts';
export type { ValidationResult } from './content/validate.ts';
export { previewUrl, parsePreviewParams, PREVIEW_DOCUMENT } from './preview-url.ts';
export type { PreviewParams } from './preview-url.ts';

// Content model
export type {
  ExampleKind,
  Direction,
  PreviewLayout,
  ExampleMeta,
  DecksMeta,
  Control,
  ControlType,
  ControlBinding,
  ControlDisplay,
  ControlCondition,
  ControlDefinition,
  ControlsSchema,
  ControlValues,
  ApiMember,
  ComponentApi,
  ComponentStatus,
  DocsFrontmatter,
  VariantEntry,
  DeckEntry,
  ComponentEntry,
  ProductEntry,
  PageEntry,
  Manifest,
} from './content/types.ts';
export {
  DECKS_FOLDER,
  toPosix,
  toKebab,
  isDeckFile,
  isDocsFile,
  kindFromFile,
  deckSuffixOf,
  deckIdFromFile,
  deckNameFromFile,
  metaSidecarFor,
  folderMetaFor,
  FOLDER_META_FILE,
  componentDirOfDeck,
  componentDirOfDocs,
  componentIdFromDir,
  titleFromName,
  componentKey,
  deckKey,
  variantKey,
} from './content/ids.ts';

// UI adapter
export type {
  ShowdeckUI,
  ShowdeckUIAdapter,
  SiteBlocks,
  SlotProps,
  IconName,
  NavItem,
  Column,
  Tone,
} from './ui/types.ts';

// Renderers
export type {
  Renderer,
  RendererFactory,
  RendererOptions,
  RenderContext,
  PreviewEvent,
  PreviewWrapperProps,
} from './renderer/types.ts';

// Bridge
export {
  BRIDGE_SOURCE,
  BRIDGE_VERSION,
  envelope,
  isParentMessage,
  isPreviewMessage,
} from './bridge/types.ts';
export type {
  Envelope,
  ErrorPhase,
  ParentMessage,
  PreviewMessage,
  BridgeMessage,
  BridgeMessageType,
  WithEnvelope,
} from './bridge/types.ts';
export { SEARCH_OPTIONS, slugify, docsHeadings } from './site/types.ts';
export type { SearchEntry, SiteData } from './site/types.ts';
export { usageOf, installCommand, PACKAGE_MANAGERS } from './content/usage.ts';
export type { Usage, PackageManager } from './content/usage.ts';
