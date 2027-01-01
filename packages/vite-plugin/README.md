# @showdeckjs/vite-plugin

Internal. The Vite plugin behind the `showdeck` CLI. The Vite root is the user's project; the
shell and the preview document come from `@showdeckjs/app`.

```ts
import { showdeck } from '@showdeckjs/vite-plugin';
const plugins = await showdeck({ root, configFile: 'showdeck.config.ts' }); // several plugins
```

`showdeck()` is async: it loads the config first, because the framework plugins it lists decide
which Vite plugins run. It returns the Showdeck core plugin, `@mdx-js/rollup`, and every
configured framework plugin's `vite()` plugins, in config order. `root` is required and must
match Vite's `root`. A change to `plugins` in the config needs a restart (a warning says so);
other config edits restart the server on their own.

## What it does

- **Config.** Loads and validates `showdeck.config.*` (`loadShowdeckConfig`). An edit to the
  config or a file it imports restarts the server.
- **Discovery.** Globs each product's `content` with tinyglobby (`scanContent`), reads deck
  `meta`/`controls` and docs frontmatter statically, and builds the `Manifest`
  (`buildManifest`). Files named `*.decks.<ext>` that no configured plugin handles are reported
  as warnings (`ManifestResult.unhandled`), not errors. Problems in several files are reported together as one
  `ShowdeckContentError`. Static reading is done on the TypeScript AST (`readStaticExports`);
  a non-literal export throws `StaticMetaError` naming the file, export and property.
- **Virtual modules** (`VIRTUAL`): `config` (the `ClientConfig`), `manifest`, `loaders`
  (variant key → `() => import(deck)`), `renderers` (kind → `() => import(renderer)`), `docs` (component key → `() => import(mdx)`), `sources`
  (variant key → `() => import(deck?raw)`), `ui`, `mdx-components`, `preview-setup`,
  `wrappers` (kind → wrapper), `api` (empty until Phase 3). A deck is imported with its kind's
  `importQuery`, so a plugin can turn non-JS decks into modules (the html plugin does).
- **Shell-side modules.** The site is prebuilt (`@showdeckjs/app`, its own React 19). User code it
  imports (a `config.ui` adapter, MDX docs and what they import) is _shell-side_: React imports
  there resolve to the prebuilt React, bare imports skip the deps optimizer, and the module id
  gets `?showdeck-shell` so it never shares an instance with the preview's copy. In dev, a
  CommonJS package imported shell-side fails with an error naming it: shell-side packages must
  be ES modules. Previews resolve everything normally, on the project's own React.
- **Documents.** Dev: `index.html` for every route, `preview.html` for previews, plus the
  `/preview/:p/:c/:d` alias. Build: both are virtual Rollup inputs and land flat in `outDir`.

## Component APIs

`virtual:showdeck/api` maps component keys to `ComponentApi`. It calls every plugin's `api` hook
per product (`extractApis`), with each component's own source files (`componentFiles`), and
merges the results, first plugin first. In dev a change to a script or JSON file re-runs the
extraction after a short pause; when the result differs, the module hot-updates and dispatches
`showdeck:api` (`API_EVENT`) on `window`, so open API tables update without a reload.

## Live editing

`virtual:showdeck/live` is imported only by the live runner. It exports `modules` (allowed bare
imports: the plugins' `liveModules`, then `live.modules`; relative specifiers resolve against the
config folder), `relative` (per variant key, the deck's own relative imports resolved with
`this.resolve`; found by a plain scan for `from`, `import(`, side-effect imports and `src=`), and
`transforms` (kind → the plugin's live transform). Every entry is a lazy `import()`.

## HMR

`hotUpdate` sorts each change:

| Changed module is…                                    | Result                                                                                        |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| reached by the shell, CSS, or a Fast Refresh boundary | normal Vite HMR                                                                               |
| a deck                                                | the loaders module re-imports it; that preview remounts                                       |
| only reached by previews (e.g. a Web Component)       | `showdeck:preview-reload` with the changed URLs; only previews that loaded one of them reload |
| a deck or docs page added/removed, or `meta` changed  | manifest rebuilt, shell reloads                                                               |

Shell-side modules run on a production React with no Fast Refresh, so editing one reloads the
site. `SHOWDECK_DEBUG_HMR=1` logs every decision.

## Other exports

`writeDecksTsconfig(root, deckFiles)` (used by `showdeck tsconfig`), `findConfigFile`,
`CONFIG_FILES`, `buildManifestFromFiles` (pure, for tests), `DECK_UPDATED_EVENT`,
`PREVIEW_RELOAD_EVENT`.
