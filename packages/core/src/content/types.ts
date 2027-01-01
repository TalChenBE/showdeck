/**
 * Content model: decks (examples), their metadata and controls, and the manifest the
 * Vite plugin builds from them. "Deck" and "example" mean the same thing.
 */

/** A deck kind, as registered by a framework plugin: `react`, `html`, `dom`. */
export type ExampleKind = string;

export type Direction = 'ltr' | 'rtl';

/**
 * Metadata exported from a deck (`export const meta`) or from its `*.meta.ts` sidecar.
 *
 * Must be a plain object literal: the plugin reads it without running the deck.
 */
/**
 * How a preview places the example: `padded` (default) adds space around it, `centered` puts it
 * in the middle of the frame, `fullscreen` gives it the whole frame with no space.
 */
export type PreviewLayout = 'centered' | 'padded' | 'fullscreen';

export interface ExampleMeta {
  /** Display title. Default: derived from the file name. */
  title?: string;
  description?: string;
  /** Sort order in the sidebar and on the page. Default: by file name. */
  order?: number;
  /** `true` = shown in dev only and removed from production builds. Default `false`. */
  draft?: boolean;
  /** Iframe height: `'auto'` (default) follows the content, a number is a fixed height in px. */
  height?: 'auto' | number;
  /** Placement in the preview frame. Default: `preview.layout`, else `padded`; the hero centers. */
  layout?: PreviewLayout;
  /** Extra event names to listen for in the events panel, on top of the ones in the manifest. */
  events?: readonly string[];
}

/**
 * `export const decks` in a folder's `decks.meta.ts`: each deck's metadata and controls, keyed by
 * deck id (`read-only`) or file name (`ReadOnly`). Keeps deck files to the code a user writes.
 * The `'*'` entry sets defaults for every deck in the folder: `layout`, `height` and `events`.
 */
export type DecksMeta = Record<string, ExampleMeta & { controls?: ControlsSchema }>;

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------

export type Control =
  | { type: 'boolean'; default?: boolean }
  | { type: 'text'; default?: string; multiline?: boolean }
  | { type: 'number'; default?: number; min?: number; max?: number; step?: number }
  | { type: 'select' | 'radio'; options: readonly (string | number)[]; default?: string | number }
  | { type: 'color'; default?: string }
  /** ISO date string in the schema. */
  | { type: 'date'; default?: string }
  | { type: 'json'; default?: unknown };

export type ControlType = Control['type'];

export type ControlBinding =
  /** React prop, or element property for Web Components. */
  | { bind?: 'prop' }
  /** Web Component attribute. Booleans are applied by presence. */
  | { bind: 'attr'; attr?: string }
  /** Text content of a named slot, or of the default slot when `slot` is omitted. */
  | { bind: 'slot'; slot?: string };

/**
 * Show a control only while another control (by name) has a value: equal to `eq`, different from
 * `neq`, or truthy (`truthy: true`) or falsy (`truthy: false`). A hidden control keeps its value.
 */
export type ControlCondition =
  | { control: string; eq: string | number | boolean }
  | { control: string; neq: string | number | boolean }
  | { control: string; truthy: boolean };

export interface ControlDisplay {
  label?: string;
  description?: string;
  /** Controls with the same `group` share a titled box in the panel. */
  group?: string;
  /** Show this control only when the condition holds. */
  if?: ControlCondition;
}

export type ControlDefinition = Control & ControlBinding & ControlDisplay;

export type ControlsSchema = Record<string, ControlDefinition>;

export type ControlValues = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Component API (normalized from Custom Elements Manifest / react-docgen-typescript)
// ---------------------------------------------------------------------------

export interface ApiMember {
  name: string;
  kind: 'prop' | 'attribute' | 'property';
  type: string;
  default?: string;
  description?: string;
  required?: boolean;
}

export interface ComponentApi {
  /** Web Components. */
  tagName?: string;
  /** React. */
  exportName?: string;
  members: ApiMember[];
  events: { name: string; type?: string; description?: string }[];
  slots: { name: string; description?: string }[];
  cssParts: { name: string; description?: string }[];
  cssProperties: { name: string; default?: string; description?: string }[];
}

// ---------------------------------------------------------------------------
// Manifest
// ---------------------------------------------------------------------------

export type ComponentStatus = 'stable' | 'beta' | 'experimental' | 'deprecated';

/** Frontmatter of a `*.docs.mdx` page. Unknown keys are kept. */
export interface DocsFrontmatter {
  title?: string;
  category?: string;
  status?: ComponentStatus;
  summary?: string;
  tags?: string[];
  /** npm package to install; overrides the product's `package`. */
  package?: string;
  /** Import statement(s) to show; default: generated from the package and the component's API. */
  import?: string;
  [key: string]: unknown;
}

/** One file of a deck: the deck as written for one kind. */
export interface VariantEntry {
  kind: ExampleKind;
  /** `<product>/<component>/<deck>:<kind>`. Key into the loaders and sources modules. */
  key: string;
  /** File path relative to the project root, with forward slashes. */
  file: string;
  /** Sidecar `*.meta.ts`, for html decks that have one. */
  metaFile?: string;
  meta: ExampleMeta;
  controls?: ControlsSchema;
}

/** A deck: every file with the same id in one component, grouped as variants. */
export interface DeckEntry {
  id: string;
  /** `<product>/<component>/<deck>`. */
  key: string;
  product: string;
  component: string;
  title: string;
  description?: string;
  order?: number;
  draft: boolean;
  height: 'auto' | number;
  /** Set when the deck (or its folder's `'*'` entry) chose one. */
  layout?: PreviewLayout;
  /** In plugin order (the framework-tab order). */
  variants: VariantEntry[];
}

export interface ComponentEntry {
  id: string;
  /** `<product>/<component>`. */
  key: string;
  product: string;
  title: string;
  /** Component folder relative to the project root. */
  dir: string;
  docsFile?: string;
  frontmatter: DocsFrontmatter;
  /** Deck keys, in display order. Look them up in `Manifest.examples`. */
  decks: string[];
}

export interface ProductEntry {
  id: string;
  name: string;
  summary?: string;
  package?: string;
  /** Component ids, sorted by title. */
  components: string[];
  /**
   * Set when the config lists `categories`: those, then the other categories in use, A to Z.
   * The sidebar then groups the components by category, in this order.
   */
  categories?: string[];
}

/**
 * A guide page: an MDX file matched by the `pages` glob, served at `/pages/<slug>`. Frontmatter:
 * `title`, `summary`, `section` (its group in the sidebar) and `order`.
 */
export interface PageEntry {
  /** Path below the glob's folder without `.mdx`, e.g. `plugins/writing`; `index` files drop it. */
  slug: string;
  /** `pages/<slug>`: key into the docs loaders. */
  key: string;
  title: string;
  summary?: string;
  section?: string;
  /** File path relative to the project root, with forward slashes. */
  file: string;
}

export interface Manifest {
  /** Guide pages, in sidebar order (sections in order of their first page). */
  pages: PageEntry[];
  products: ProductEntry[];
  /** Keyed by `<product>/<component>`. */
  components: Record<string, ComponentEntry>;
  /** Keyed by `<product>/<component>/<deck>`. */
  examples: Record<string, DeckEntry>;
}
