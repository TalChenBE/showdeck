/**
 * Framework plugins. Experimental until Phase 4: later phases add optional members (controls,
 * API extraction, live editing), so plugins written now keep working.
 */
import type { PluginOption } from 'vite';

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
}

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
}

/** The kinds of all plugins, in config order, with the plugin that registered each. */
export type KindRegistry = readonly (DeckKind & { plugin: string })[];

/**
 * Query the Vite plugin adds to modules that run in the shell document (MDX imports, the `ui`
 * adapter). They resolve React to the shell's own copy. Plugins that transform React code should
 * leave such modules out of Fast Refresh: the shell's React is a production build.
 */
export const SHELL_QUERY = 'showdeck-shell';
