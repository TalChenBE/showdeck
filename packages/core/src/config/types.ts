import type { Direction, PreviewLayout } from '../content/types.ts';
import type { KindRegistry, ShowdeckPlugin } from '../plugin/types.ts';

/** One line of `sidebar`: a guide page's slug, or a titled section with its pages' slugs. */
export type SidebarEntry = string | { section: string; pages: string[] };

export interface ProductMetadataConfig {
  /** Path to the product's `custom-elements.json`. */
  cem?: string;
  /**
   * Run `@custom-elements-manifest/analyzer` in watch mode during `showdeck dev`.
   * `true` uses the analyzer's defaults; pass `globs` to choose the source files.
   */
  cemAnalyze?: boolean | { globs: string[] };
  /** tsconfig used by react-docgen-typescript for this product's React components. */
  tsconfig?: string;
}

export interface ProductConfig {
  /** Kebab-case id, used in URLs. `dev`, `pages`, `preview` and `assets` are reserved. */
  id: string;
  name: string;
  summary?: string;
  /** npm package the product's components are installed from; docs pages show install and import. */
  package?: string;
  /**
   * Glob(s) of folders to search, relative to the config file. Decks (`*.decks.<ext>`, for the
   * extensions the configured plugins handle) and docs pages (`*.docs.mdx`) are discovered anywhere below them.
   */
  content: string | string[];
  metadata?: ProductMetadataConfig;
  /**
   * Groups the components in the sidebar by their docs page's `category`, in this order, e.g.
   * `['Atoms', 'Molecules', 'Organisms']`. Categories not listed follow, A to Z; components
   * without one come last. Without it, the sidebar lists components A to Z.
   */
  categories?: string[];
}

export interface PreviewConfig {
  /** Module run once in every preview iframe: register elements, load fonts and CSS. */
  setup?: string;
  /**
   * Wrapper per deck kind, passed to that kind's renderer, e.g.
   * `{ react: './showdeck/ReactWrapper.tsx' }`. Keys must be kinds of configured plugins.
   */
  wrappers?: Record<string, string>;
  /** Preview theme names. The first is the default. Default `['light']`. */
  themes?: string[];
  /** Default `['ltr', 'rtl']`. The first is the default. */
  directions?: Direction[];
  /** Named viewport widths in px for the dev toolbar. */
  viewports?: Record<string, number>;
  /**
   * Named backgrounds the example toolbar can put behind a preview, e.g.
   * `{ white: '#fff', gray: '#f1f3f5', checkered: 'repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 0 / 16px 16px' }`.
   * Any CSS `background` value. Default: none (the preview's own background).
   */
  backgrounds?: Record<string, string>;
  /** Default placement of examples in their frame. Default `padded`; the hero always centers. */
  layout?: PreviewLayout;
}

/** The site's look in a few values. For anything more, map the `--sd-*` tokens with `tokens`. */
export interface BrandConfig {
  /** Image shown in the header (SVG or PNG), relative to the config file. */
  logo?: string;
  /** Logo for the dark site theme. Default: `logo`. */
  logoDark?: string;
  /** Show the title next to the logo. Default `true`; turn off when the logo includes the name. */
  showTitle?: boolean;
  /**
   * A whole look in one word: `neutral` (zinc grays, near-black accent), `soft` (round corners,
   * soft shadows) or `sharp` (square corners, firm borders). Default `default`. `accent` and
   * `font` apply on top.
   */
  preset?: 'default' | 'neutral' | 'soft' | 'sharp';
  /**
   * Accent color as hex: buttons, links, the selected page, focus rings. One color is adjusted
   * per site theme for readable contrast; `{ light, dark }` sets each.
   */
  accent?: string | { light: string; dark: string };
  /**
   * `font-family` of the site's text, e.g. `"'Inter', system-ui, sans-serif"`. Load the font in
   * your `tokens` CSS (`@import` or `@font-face`), or rely on an installed one.
   */
  font?: string;
  /** Tab icon (SVG, PNG or ICO), relative to the config file. */
  favicon?: string;
}

export interface ResolvedBrand {
  /** Absolute paths. */
  logo?: string;
  logoDark?: string;
  showTitle: boolean;
  preset?: 'default' | 'neutral' | 'soft' | 'sharp';
  accent?: { light: string; dark: string };
  font?: string;
  favicon?: string;
}

export interface LiveConfig {
  /**
   * Bare imports available in the live editor. Either a list of module names, or a map from the
   * name used in code to the specifier to load in the browser, for packages whose browser entry
   * differs: `{ '@org/ds': '@org/ds/dist/index.js' }`.
   */
  modules?: string[] | Record<string, string>;
}

/** What `showdeck.config.ts` default-exports. Paths are relative to the config file. */
export interface ShowdeckConfig {
  title: string;
  /** One-line pitch under the title on the home page. */
  description?: string;
  /**
   * Adds an "Edit this page" link to docs pages. `{path}` becomes the docs file's path relative to
   * the project root, e.g. `https://github.com/acme/ui/edit/main/{path}`.
   */
  editUrl?: string;
  /** Logo, accent color, font and favicon. */
  brand?: BrandConfig;
  /** Direction of the site itself (navigation, docs pages). Default `ltr`. Previews: `preview.directions`. */
  dir?: Direction;
  /** Language of the site, for `<html lang>`. Default `en`. */
  lang?: string;
  /** Deploy base path. Default `/`. */
  base?: string;
  products: ProductConfig[];
  /**
   * Framework plugins, e.g. `[react(), html()]` from `@showdeckjs/react-plugin` and
   * `@showdeckjs/html-plugin`. At least one. Their order is the framework-tab order.
   */
  plugins: ShowdeckPlugin[];
  /** The framework tab selected by default. Default: the first kind of the first plugin. */
  defaultKind?: string;
  preview?: PreviewConfig;
  live?: LiveConfig;
  /** Module whose default export is a (partial) `ShowdeckUI`. Default: `@showdeckjs/ui-default`. */
  ui?: string;
  /** CSS file that overrides `--sd-*` tokens. */
  tokens?: string;
  /** Glob of guide pages (MDX), served at `/pages/<slug>`. */
  pages?: string;
  /**
   * The order of the guide pages in the sidebar, top to bottom: page slugs, and sections with
   * their pages. Pages left out follow, by their frontmatter `order` and title.
   *
   * ```ts
   * sidebar: ['index', 'getting-started', { section: 'Customize', pages: ['theming', 'ui'] }]
   * ```
   */
  sidebar?: SidebarEntry[];
  /** Module whose default export maps MDX component names to overrides. */
  mdxComponents?: string;
  /** Keep the `/dev` routes in production builds. Default `false`. */
  devRoutesInProd?: boolean;
}

/** A product after validation: content is always a list, paths are absolute. */
export interface ResolvedProductConfig {
  id: string;
  name: string;
  summary?: string;
  package?: string;
  /** Absolute globs, forward slashes. */
  content: string[];
  categories?: string[];
  metadata: {
    cem?: string;
    cemAnalyze: false | { globs: string[] };
    tsconfig?: string;
  };
}

/** The config after validation: defaults applied, paths absolute (forward slashes). */
export interface ResolvedConfig {
  /** Absolute path of the folder that contains the config file. */
  root: string;
  /** Absolute path of the config file, or `undefined` for an inline config. */
  configFile?: string;
  title: string;
  description?: string;
  editUrl?: string;
  brand?: ResolvedBrand;
  dir: Direction;
  lang: string;
  /** Always starts and ends with `/`. */
  base: string;
  products: ResolvedProductConfig[];
  plugins: ShowdeckPlugin[];
  /** Every plugin's kinds, in tab order. */
  kinds: KindRegistry;
  defaultKind: string;
  preview: {
    setup?: string;
    /** Kind → module reference (absolute path or package specifier). */
    wrappers: Record<string, string>;
    themes: string[];
    directions: Direction[];
    viewports: Record<string, number>;
    backgrounds: Record<string, string>;
    layout: PreviewLayout;
  };
  live: {
    /** Name used in code → specifier loaded in the browser. */
    modules: Record<string, string>;
  };
  ui?: string;
  tokens?: string;
  pages?: string;
  sidebar?: SidebarEntry[];
  mdxComponents?: string;
  devRoutesInProd: boolean;
}
