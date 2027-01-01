# @showdeckjs/core

Public types, the config schema and pure helpers. Has no runtime dependency except `zod`, and
runs in Node and in the browser. Users import these through the `showdeck` package.

## Config

```ts
import { defineConfig, validateConfig, ShowdeckConfigError } from '@showdeckjs/core';
```

| Export                                                      | What it does                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defineConfig(config)`                                      | Typed identity helper for `showdeck.config.ts`.                                                                                                                                                                                                               |
| `validateConfig(raw, { root, configFile? })`                | Validates a raw config with zod and returns a `ResolvedConfig`: defaults applied, `content` always a list, paths absolute with forward slashes, `base` wrapped in `/…/`, `live.modules` normalized to a `name → specifier` map. Throws `ShowdeckConfigError`. |
| `ShowdeckConfigError`                                       | `message` is ready to print, one line per problem. `issues` holds the lines.                                                                                                                                                                                  |
| `resolvePath(root, path)`                                   | POSIX join and normalize, without `node:path`.                                                                                                                                                                                                                |
| `RESERVED_PRODUCT_IDS`                                      | `dev`, `pages`, `preview`, `assets`: these would clash with shell routes.                                                                                                                                                                                     |
| `DEFAULT_THEMES`, `DEFAULT_DIRECTIONS`, `DEFAULT_VIEWPORTS` | The defaults `validateConfig` applies.                                                                                                                                                                                                                        |

Example error:

```
Invalid Showdeck config (/repo/showdeck.config.ts):
  - products[0].id: "dev" is reserved because it is used by a Showdeck route. Reserved ids: dev, pages, preview, assets
  - plugin: unknown option. Did you mean "plugins"?
  - plugins[1].kinds[0].suffix: ".decks.ts" files are claimed by both plugin "html" and plugin "solid"
```

`plugins` must list at least one plugin, and each kind and suffix may be registered once.
`defaultKind` and the keys of `preview.wrappers` must be kinds of a configured plugin. The old
`renderers` option fails with a pointer to `plugins`.

### Paths in the config

- Paths are relative to the folder that contains `showdeck.config.ts`.
- `content` and `pages` are globs. Each `content` glob names folders to search; decks and docs
  pages are found anywhere below them.
- `preview.setup`, `preview.wrappers.*`, `ui`, `tokens` and `mdxComponents` are module references.
  A value starting with `.` or `/` is a file path. Anything else is a package specifier and is
  kept as is (`ui: '@org/showdeck-adapter'`).

### `live.modules`

A list of bare module names the live editor may import, or a map from the name used in code to
the specifier loaded in the browser:

```ts
live: { modules: ['react', '@org/design-system'] }
live: { modules: { react: 'react', '@org/ds': '@org/ds/dist/index.js' } }
```

## Preview URLs

```ts
previewUrl('/docs/', { product: 'ds', component: 'button', deck: 'basic', variant: 'react' });
// '/docs/preview.html?p=ds&c=button&d=basic&v=react'
parsePreviewParams('?p=ds&c=button&d=basic'); // { product, component, deck } or undefined
```

Optional params: `variant` (`v`), `frameId` (`f`), `embed`, `theme`, `dir`, `live` (the live
runner: waits for `run-code`).

## Validating deck metadata

`validateExampleMeta(value)` and `validateControls(value)` check what static reading produced.
Both return `{ ok: true, value }` or `{ ok: false, issues }` (one readable line per problem).

## Framework plugins

A framework plugin tells Showdeck which deck files it handles, how to render them in a preview,
and which Vite plugins it needs. `@showdeckjs/html-plugin` and `@showdeckjs/react-plugin` are written
against this interface and nothing else. **Experimental until Phase 4:** later phases add
optional members (controls, API tables, live editing), so plugins written now keep working.

```ts
import { fileURLToPath } from 'node:url';
import type { ShowdeckPlugin } from 'showdeck/plugin'; // or '@showdeckjs/core'
import solidVite from 'vite-plugin-solid';

export function solid(): ShowdeckPlugin {
  return {
    name: 'solid',
    kinds: [
      {
        kind: 'solid', // in variant keys and ?v=
        suffix: '.decks.jsx', // must be ".decks.<ext>"
        label: 'Solid', // framework tab
        language: 'tsx', // code panel
        renderer: fileURLToPath(new URL('./renderer.ts', import.meta.url)),
      },
    ],
    vite: () => solidVite(),
    optimizeDeps: ['solid-js', 'solid-js/web'],
  };
}
```

| `ShowdeckPlugin` member |                                                                             |
| ----------------------- | --------------------------------------------------------------------------- |
| `name`                  | Shown in errors.                                                            |
| `kinds`                 | The deck kinds, in tab order.                                               |
| `vite()`                | Vite plugins the framework needs. Called once per server or build, in Node. |
| `optimizeDeps`          | Bare imports to prebundle for previews.                                     |
| `api(request)`          | Extracts component APIs (below). Optional.                                  |
| `liveModules`           | Bare imports the live editor always allows for this framework. Optional.    |

| `DeckKind` member   |                                                                                                                                                                |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kind`              | Kebab-case id, unique across plugins.                                                                                                                          |
| `suffix`            | `.decks.<ext>`, unique across plugins.                                                                                                                         |
| `label`, `language` | Tab label, code-panel language.                                                                                                                                |
| `renderer`          | Module whose default export is a `RendererFactory` (below). Runs in the preview iframe only. An absolute path (as above) or a package specifier; not relative. |
| `metaSidecar`       | `meta` and `controls` come from `X.meta.ts` instead of the deck (formats that can't export values, like HTML).                                                 |
| `importQuery`       | Query added when the deck is imported, for a format the plugin's own Vite plugin turns into JS (the html plugin uses `showdeck-deck&lang.js`).                 |
| `snippet`           | `'html'`, `'jsx'` or `'dom'` (plain TypeScript): the generator for this kind's code in a playground. Kinds without one show the HTML code.                     |
| `live`              | Module whose default export is a `LiveTransform` (below): enables the Edit button. Same path rules as `renderer`.                                              |

The renderer gets the deck module as Vite loaded it, and one renderer instance per mount:

```ts
import type { RendererFactory } from 'showdeck/runtime'; // or '@showdeckjs/core/runtime'

const create: RendererFactory<{ default: (props: object) => Node }> = (options) => {
  let el: HTMLElement | undefined;
  return {
    kind: 'solid',
    mount(target, mod, ctx) {
      el = target; /* render mod.default(ctx.props) into target */
    },
    update(props) {
      /* new control values */
    },
    setEnv(env) {
      /* theme or dir changed; optional */
    },
    unmount() {
      el?.replaceChildren();
    },
  };
};
export default create;
```

`ctx.bindings` says how each control value applies (`prop`, `attr`, `slot`; see `withDefaultBindings`).
`ctx.events` lists event names for the events panel: forward them with `ctx.emit`.
`forwardDomEvents(el, ctx.events, ctx.emit)` covers DOM events; `on*` names are function props
(`isHandlerProp`). `toCloneable` makes a detail safe for `postMessage`.

`options.wrapper` is the default export of `preview.wrappers[kind]`, when the user configured one.
Previews and the site run in different documents with different Reacts (the site's is prebuilt).
Plugins that transform React code should leave modules with the `SHELL_QUERY` query
(`?showdeck-shell`) out of Fast Refresh.

### Live transforms

```ts
type LiveTransform = (code: string, tools: LiveTools) => Promise<unknown>;
```

Runs in the live runner (a preview document) with the edited source. Return the module your
renderer expects, as if Vite had loaded the deck. `tools.transpile(code, { typescript, jsx })`
strips types and compiles JSX (automatic runtime), `tools.evaluate(js)` runs JavaScript as an ES
module and returns its exports, `tools.import(specifier)` loads one allowed import. Imports the
editor does not allow throw `LiveImportError`; throw `LiveSyntaxError(message, line, column)`
for errors with a position in the edited code, so the editor can mark it.

```ts
const transform: LiveTransform = (code, t) => t.evaluate(t.transpile(code, { typescript: true }));
export default transform;
```

### Component APIs

```ts
api(request: ApiRequest): ApiResult | Promise<ApiResult>
```

Called in Node once per product, and again in dev when a source file changes. `request` has the
project `root`, the `product` config (with `metadata.cem` and `metadata.tsconfig`), `command`, and
`components`: each with its `key`, `id`, absolute `dir` and `files` (its own scripts, outside
`decks/`). Return `ComponentApi` objects keyed by component key; leave out components you know
nothing about. When several plugins describe a component, the first in `plugins` order wins.

```ts
interface ComponentApi {
  tagName?: string; // Web Components
  exportName?: string; // React
  members: {
    name: string;
    kind: 'prop' | 'attribute' | 'property';
    type: string;
    default?: string;
    description?: string;
    required?: boolean;
  }[];
  events: { name: string; type?: string; description?: string }[];
  slots: { name: string; description?: string }[]; // '' is the default slot
  cssParts: { name: string; description?: string }[];
  cssProperties: { name: string; default?: string; description?: string }[];
}
```

`type` is TypeScript-like text (`'a' | 'b'`, `boolean`); `autoControls` reads it.

## Controls

Pure functions, shared by the site and the previews:

| Export                                                                                 |                                                                                                                                                                          |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `toDom(tagName, values, schema, defaults?)`                                            | The same element in plain TypeScript: `document.createElement`, properties, attributes, slots, `append`.                                                                 |
| `toHtml(tagName, values, schema, defaults?)`                                           | `<demo-date-input locale="he-IL" disabled></demo-date-input>`; property-bound values as a module script that sets them.                                                  |
| `toJsx(componentName, values, schema, defaults?)`                                      | `<Button variant="ghost" disabled>Save</Button>`; long tags break over lines.                                                                                            |
| `autoControls(api)`                                                                    | A schema from an API: React props (booleans, strings, numbers, literal unions; `children: ReactNode` as text), Web Component attributes, primitive properties and slots. |
| `withDefaultBindings(schema, api)`                                                     | Fills in `bind`: `attr` when the API lists that attribute.                                                                                                               |
| `defaultValues(schema)`, `changedValues(values, schema, defaults?)`, `sameValue(a, b)` | Defaults; the values to write out.                                                                                                                                       |
| `componentDefaults(schema, api)`                                                       | The component's own defaults (from its API) for the controlled props and attributes.                                                                                     |
| `eventNames(api, extra)`                                                               | API events plus `on*` function props plus `extra` (`meta.events`).                                                                                                       |

Both generators escape what they write, and their output is stable for snapshot tests. Given
`defaults` (from `componentDefaults`), they leave out only what the component does anyway: a value
equal to the component's documented default, or `false` when it documents none. So the code gives
what the preview shows, even when a control starts at a value other than the component's default.
Without `defaults`, values equal to their control's default are left out.

## Decks and the id rules

A **deck** is one example file, `*.decks.<ext>`. Discovery is by suffix only, and the
configured plugins say which suffixes exist:

| File           | Kind    | Plugin                     |
| -------------- | ------- | -------------------------- |
| `*.decks.html` | `html`  | `@showdeckjs/html-plugin`  |
| `*.decks.ts`   | `dom`   | `@showdeckjs/html-plugin`  |
| `*.decks.tsx`  | `react` | `@showdeckjs/react-plugin` |

Every other file (helpers, `_fixtures.ts`, `*.meta.ts`, `decks.meta.ts`, `*.d.ts`) is ignored.

- **Component folder:** the deck's folder, or its parent when the deck's folder is named `decks`.
  A `*.docs.mdx` file belongs to the folder it sits in.
- **Component id:** the component folder's name in kebab case (`DatePicker` → `date-picker`).
  Ids are unique within a product, not across products.
- **Deck id:** the file name without `.decks.<ext>`, in kebab case (`WithIcon.decks.tsx` → `with-icon`).
- **Variants:** files with the same deck id and different kinds are one deck, shown as tabs in
  plugin order.
- **Keys:** `<product>/<component>` for components, `<product>/<component>/<deck>` for decks,
  `<deck key>:<kind>` for variants.

Helpers: `isDeckFile`, `isDocsFile`, `deckSuffixOf`, `kindFromFile(path, kinds)`, `deckIdFromFile`, `deckNameFromFile`,
`metaSidecarFor`, `componentDirOfDeck`, `componentDirOfDocs`, `componentIdFromDir`, `toKebab`,
`titleFromName`, `componentKey`, `deckKey`, `variantKey`, `toPosix`.

### `decks.meta.ts`, and plain object literals

The site shows a deck file as it is, so keep a deck's title, description and controls out of it:
put them in the folder's `decks.meta.ts`, one entry per deck, keyed by deck id or file name.

```ts
// decks/decks.meta.ts
import type { DecksMeta } from 'showdeck';

export const decks = {
  Playground: {
    title: 'Playground',
    order: 0,
    controls: {
      variant: { type: 'select', options: ['primary', 'ghost'], default: 'primary' },
    },
  },
} satisfies DecksMeta;
```

Showdeck reads this file **without running it** (running decks in Node would also run the
components, and Web Components touch browser-only APIs at import time), so it must be written as
literal objects:

```ts
// OK
export const decks = { Playground: { title: 'Playground', order: 0 } } satisfies DecksMeta;

// Not OK: spreads, function calls, and values imported from other files
export const decks = { Playground: { ...baseMeta, title: 'Playground' } };
export const decks = makeDecks();
export const decks = { Playground: { controls: { size: { type: 'select', options: SIZES } } } };
```

Allowed inside the literal: strings, numbers, booleans, `null`, arrays and nested objects of
those, plus `as const`, `satisfies` and type annotations. A file that breaks the rule fails the
build with an error that names the file, the entry and the property to change.

Two other places are still read, with the same rule: `export const meta` / `export const controls`
in the deck itself (they then show in its code), and a sidecar next to it (`Range.decks.html` →
`Range.meta.ts`). Precedence, for `meta` and `controls` separately: the deck's own exports, its
sidecar, then `decks.meta.ts`.

### TypeScript and same-named variants

When `Basic.decks.ts` and `Basic.decks.tsx` sit in the same folder, TypeScript's `include`
expansion keeps only the `.ts` file, so the `.tsx` variant is never typechecked. List such files
in `files` in your tsconfig, or run `showdeck tsconfig`, which generates
`.showdeck/tsconfig.decks.json` listing every deck.

## Site data and search

`virtual:showdeck/site` (built by the Vite plugin) is a `SiteData`: `updated` (component key →
ISO date of its newest file) and `search`, a serialized minisearch index of `SearchEntry`
documents (components and docs headings). Load it with `MiniSearch.loadJSON(search,
SEARCH_OPTIONS)`. `slugify(text)` makes heading ids (letters of any script are kept);
`docsHeadings(mdx)` lists a page's `##`/`###` headings outside code fences.

## Other types

- **Content:** `ExampleMeta`, `ControlsSchema`, `Control`, `ControlBinding`, `ControlDefinition`,
  `Manifest`, `ProductEntry`, `ComponentEntry`, `DeckEntry`, `VariantEntry`, `DocsFrontmatter`,
  `ComponentApi`.
- **UI adapter:** `ShowdeckUI` (spec interface, plus `CodeBlock`, `Dialog` and
  `TextField.type`), `ShowdeckUIAdapter` (`Partial<ShowdeckUI>`), `NavItem`, `Column`,
  `IconName`, `Tone`.
- **Renderers:** `Renderer`, `RendererFactory` (one renderer instance per mount),
  `RenderContext`, `PreviewEvent`, `PreviewWrapperProps`.
- **Bridge:** the `ParentMessage` / `PreviewMessage` unions, `envelope(frameId, message)`, and
  the guards `isParentMessage` / `isPreviewMessage`. Receivers must check `event.origin` too.
