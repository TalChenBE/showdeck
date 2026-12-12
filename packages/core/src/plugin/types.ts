/**
 * Framework plugins. Experimental until Phase 4: later phases add optional members (controls,
 * API extraction, live editing), so plugins written now keep working.
 */
import type { PluginOption } from 'vite';
import type { ResolvedProductConfig } from '../config/types.ts';
import type { ComponentApi } from '../content/types.ts';

/** One kind of deck file a plugin handles, e.g. `.decks.tsx` → React. */
export interface DeckKind {
  /** Kebab-case id, unique across plugins. Used in variant keys and the `v` preview param. */
  kind: string;
  /** File suffix, `.decks.<ext>`: `.decks.tsx`. Unique across plugins. */
  suffix: string;
  /** Framework tab label: `React`. */
  label: string;
  /** Syntax-highlighting hint for the code panel: `tsx`. */
  language: string;
  /**
   * Module that default-exports this kind's `RendererFactory`. Runs in the preview document
   * only. An absolute file path (recommended: `fileURLToPath(new URL('./renderer.ts',
   * import.meta.url))`) or a package specifier the user's project can resolve.
   */
  renderer: string;
  /**
   * `meta` and `controls` live in a sidecar module (`Basic.decks.html` → `Basic.meta.ts`)
   * instead of the deck file. For deck formats that can't export values.
   */
  metaSidecar?: boolean;
  /**
   * Query appended when a deck of this kind is imported, e.g. `showdeck-deck&lang.js`. The
   * plugin's own Vite plugin turns `file?<query>` into the module its renderer expects.
   */
  importQuery?: string;
  /**
   * Which built-in snippet generator writes this kind's code in the playground's code panel:
   * `html` (`toHtml`, for markup), `jsx` (`toJsx`) or `dom` (`toDom`, plain TypeScript). Kinds
   * without one show the HTML code, when the deck has an HTML variant.
   */
  snippet?: 'html' | 'jsx' | 'dom';
  /**
   * Module that default-exports this kind's `LiveTransform`: edited source in, the deck module
   * the renderer expects out. Runs in the live runner (the preview document). Kinds without one
   * can't be edited live. Same rules as `renderer`.
   */
  live?: string;
}

/** One component whose API a plugin may extract. */
export interface ApiComponent {
  /** `<product>/<component>`: the key of the result. */
  key: string;
  id: string;
  /** Absolute component folder. */
  dir: string;
  /**
   * Absolute paths of the component's own source files: scripts in its folder, outside `decks/`,
   * excluding decks, `*.meta.ts`, tests, stories and declaration files.
   */
  files: string[];
}

export interface ApiRequest {
  /** Absolute project root. */
  root: string;
  product: ResolvedProductConfig;
  components: ApiComponent[];
  command: 'serve' | 'build';
}

/** Component key → its API. Components the plugin knows nothing about are left out. */
export type ApiResult = Record<string, ComponentApi>;

export interface ShowdeckPlugin {
  /** Shown in errors: `react`, `html`. */
  name: string;
  /** The deck kinds this plugin handles, in framework-tab order. */
  kinds: DeckKind[];
  /**
   * Vite plugins the framework needs, e.g. `@vitejs/plugin-react`. Called once per server or
   * build, in Node. Use Vite's `apply` or `config(_, env)` to act on serve or build only.
   */
  vite?: () => PluginOption;
  /** Bare imports to prebundle for previews, e.g. `['react', 'react-dom/client']`. */
  optimizeDeps?: string[];
  /**
   * Extracts component APIs (props, attributes, events, slots…) for `<PropsTable>`, auto-generated
   * controls and the events panel. Called per product in Node, again when a file it may depend on
   * changes; cache what is expensive. When several plugins describe one component, the first in
   * `plugins` order wins.
   */
  api?: (request: ApiRequest) => ApiResult | Promise<ApiResult>;
  /**
   * Bare imports always available in the live editor for this framework, on top of the
   * config's `live.modules`, e.g. `['react', 'react/jsx-runtime']`.
   */
  liveModules?: string[];
}

/** The kinds of all plugins, in config order, with the plugin that registered each. */
export type KindRegistry = readonly (DeckKind & { plugin: string })[];

/**
 * Query the Vite plugin adds to modules that run in the shell document (MDX imports, the `ui`
 * adapter). They resolve React to the shell's own copy. Plugins that transform React code should
 * leave such modules out of Fast Refresh: the shell's React is a production build.
 */
export const SHELL_QUERY = 'showdeck-shell';
