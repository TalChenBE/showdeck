// Config
export { defineConfig } from './config/define.ts';
export {
  validateConfig,
  resolvePath,
  DEFAULT_RENDERERS,
  DEFAULT_THEMES,
  DEFAULT_DIRECTIONS,
  DEFAULT_VIEWPORTS,
} from './config/validate.ts';
export type { ValidateOptions } from './config/validate.ts';
export { RESERVED_PRODUCT_IDS } from './config/schema.ts';
export { ShowdeckConfigError } from './config/errors.ts';
export type {
  ShowdeckConfig,
  ProductConfig,
  ProductMetadataConfig,
  PreviewConfig,
  LiveConfig,
  ResolvedConfig,
  ResolvedProductConfig,
} from './config/types.ts';

// Content model
export type {
  BuiltinExampleKind,
  ExampleKind,
  Direction,
  ExampleMeta,
  Control,
  ControlType,
  ControlBinding,
  ControlDisplay,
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
  Manifest,
} from './content/types.ts';
export {
  DECKS_FOLDER,
  toPosix,
  toKebab,
  isDeckFile,
  isDocsFile,
  kindFromFile,
  deckIdFromFile,
  deckNameFromFile,
  metaSidecarFor,
  componentDirOfDeck,
  componentDirOfDocs,
  componentIdFromDir,
  titleFromName,
  componentKey,
  deckKey,
  variantKey,
} from './content/ids.ts';

// UI adapter
export type { ShowdeckUI, ShowdeckUIAdapter, IconName, NavItem, Column, Tone } from './ui/types.ts';

// Renderers
export type {
  Renderer,
  RendererFactory,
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
