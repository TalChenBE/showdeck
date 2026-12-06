# @showdeck/core

Public types, the config schema and pure helpers. Has no runtime dependency except `zod`, and
runs in Node and in the browser. Users import these through the `showdeck` package.

## Config

```ts
import { defineConfig, validateConfig, ShowdeckConfigError } from '@showdeck/core';
```

| Export                                                                           | What it does                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defineConfig(config)`                                                           | Typed identity helper for `showdeck.config.ts`.                                                                                                                                                                                                               |
| `validateConfig(raw, { root, configFile? })`                                     | Validates a raw config with zod and returns a `ResolvedConfig`: defaults applied, `content` always a list, paths absolute with forward slashes, `base` wrapped in `/…/`, `live.modules` normalized to a `name → specifier` map. Throws `ShowdeckConfigError`. |
| `ShowdeckConfigError`                                                            | `message` is ready to print, one line per problem. `issues` holds the lines.                                                                                                                                                                                  |
| `resolvePath(root, path)`                                                        | POSIX join and normalize, without `node:path`.                                                                                                                                                                                                                |
| `RESERVED_PRODUCT_IDS`                                                           | `dev`, `pages`, `preview`, `assets`: these would clash with shell routes.                                                                                                                                                                                     |
| `DEFAULT_RENDERERS`, `DEFAULT_THEMES`, `DEFAULT_DIRECTIONS`, `DEFAULT_VIEWPORTS` | The defaults `validateConfig` applies.                                                                                                                                                                                                                        |

Example error:

```
Invalid Showdeck config (/repo/showdeck.config.ts):
  - products[0].id: "dev" is reserved because it is used by a Showdeck route. Reserved ids: dev, pages, preview, assets
  - renderer: unknown option. Did you mean "renderers"?
```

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

Optional params: `variant` (`v`), `frameId` (`f`), `embed`, `theme`, `dir`.

## Validating deck metadata

`validateExampleMeta(value)` and `validateControls(value)` check what static reading produced.
Both return `{ ok: true, value }` or `{ ok: false, issues }` (one readable line per problem).

## Decks and the id rules

A **deck** is one example file. Discovery is by suffix only:

| File           | Kind    |
| -------------- | ------- |
| `*.decks.html` | `html`  |
| `*.decks.tsx`  | `react` |
| `*.decks.ts`   | `dom`   |

Every other file (helpers, `_fixtures.ts`, `*.meta.ts`, `*.d.ts`) is ignored.

- **Component folder:** the deck's folder, or its parent when the deck's folder is named `decks`.
  A `*.docs.mdx` file belongs to the folder it sits in.
- **Component id:** the component folder's name in kebab case (`DatePicker` → `date-picker`).
  Ids are unique within a product, not across products.
- **Deck id:** the file name without `.decks.<ext>`, in kebab case (`WithIcon.decks.tsx` → `with-icon`).
- **Variants:** files with the same deck id and different kinds are one deck, shown as tabs in
  `config.renderers` order.
- **Keys:** `<product>/<component>` for components, `<product>/<component>/<deck>` for decks,
  `<deck key>:<kind>` for variants.

Helpers: `isDeckFile`, `isDocsFile`, `kindFromFile`, `deckIdFromFile`, `deckNameFromFile`,
`metaSidecarFor`, `componentDirOfDeck`, `componentDirOfDocs`, `componentIdFromDir`, `toKebab`,
`titleFromName`, `componentKey`, `deckKey`, `variantKey`, `toPosix`.

### `meta` and `controls` must be plain object literals

Showdeck reads `export const meta` and `export const controls` **without running the deck**.
Running it in Node would also run the component, and Web Components touch browser-only APIs at
import time. So both exports must be written as literal objects:

```ts
// OK
export const meta = { title: 'Playground', order: 0, draft: false } satisfies ExampleMeta;
export const controls: ControlsSchema = {
  variant: { type: 'select', options: ['primary', 'ghost'] as const, default: 'primary' },
};

// Not OK: spreads, function calls, and values imported from other files
export const meta = { ...baseMeta, title: 'Playground' };
export const controls = makeControls();
export const controls = { size: { type: 'select', options: SIZES } };
```

Allowed inside the literal: strings, numbers, booleans, `null`, arrays and nested objects of
those, plus `as const`, `satisfies` and type annotations. A deck that breaks the rule fails the
build with an error that names the file, the export and the property to change. For `.decks.html`
decks, put the same exports in a sidecar file next to it: `Range.decks.html` → `Range.meta.ts`.

### TypeScript and same-named variants

When `Basic.decks.ts` and `Basic.decks.tsx` sit in the same folder, TypeScript's `include`
expansion keeps only the `.ts` file, so the `.tsx` variant is never typechecked. List such files
in `files` in your tsconfig, or run `showdeck tsconfig`, which generates
`.showdeck/tsconfig.decks.json` listing every deck.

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
