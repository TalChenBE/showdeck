# @showdeck/vite-plugin

Internal. The Vite plugin behind the `showdeck` CLI. The Vite root is the user's project; the
shell and the preview document come from `@showdeck/app`.

```ts
import { showdeck } from '@showdeck/vite-plugin';
const plugins = showdeck({ configFile: 'showdeck.config.ts' }); // returns several plugins
```

`showdeck()` returns the Showdeck core plugin, `@mdx-js/rollup` and `@vitejs/plugin-react`.

## What it does

- **Config.** Loads and validates `showdeck.config.*` (`loadShowdeckConfig`). An edit to the
  config or a file it imports restarts the server.
- **Discovery.** Globs each product's `content` with tinyglobby (`scanContent`), reads deck
  `meta`/`controls` and docs frontmatter statically, and builds the `Manifest`
  (`buildManifest`). Problems in several files are reported together as one
  `ShowdeckContentError`. Static reading is done on the TypeScript AST (`readStaticExports`);
  a non-literal export throws `StaticMetaError` naming the file, export and property.
- **Virtual modules** (`VIRTUAL`): `config` (the `ClientConfig`), `manifest`, `loaders`
  (variant key → `() => import(deck)`), `docs` (component key → `() => import(mdx)`), `sources`
  (variant key → `() => import(deck?raw)`), `ui`, `mdx-components`, `preview-setup`,
  `wrappers`, `api` (empty until Phase 3).
- **HTML decks.** `X.decks.html` is imported as a JS module `{ html, scripts }`
  (`splitHtmlDeck`). Each `<script type="module">` becomes its own module, so its relative
  imports resolve and hot-update normally.
- **Documents.** Dev: `index.html` for every route, `preview.html` for previews, plus the
  `/preview/:p/:c/:d` alias. Build: both are virtual Rollup inputs and land flat in `outDir`.
- **React.** Dedupes `react` and `react-dom` so the shell, the user's components and React decks
  share one copy (React 18.2+ or 19).

## HMR

`hotUpdate` sorts each change:

| Changed module is…                                    | Result                                                                                        |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| reached by the shell, CSS, or a Fast Refresh boundary | normal Vite HMR                                                                               |
| a deck                                                | the loaders module re-imports it; that preview remounts                                       |
| only reached by previews (e.g. a Web Component)       | `showdeck:preview-reload` with the changed URLs; only previews that loaded one of them reload |
| a deck or docs page added/removed, or `meta` changed  | manifest rebuilt, shell reloads                                                               |

Decks are excluded from Fast Refresh because they export `meta` and `controls` next to the
component. `SHOWDECK_DEBUG_HMR=1` logs every decision.

## Other exports

`writeDecksTsconfig(root, deckFiles)` (used by `showdeck tsconfig`), `findConfigFile`,
`CONFIG_FILES`, `buildManifestFromFiles` (pure, for tests), `DECK_UPDATED_EVENT`,
`PREVIEW_RELOAD_EVENT`.
