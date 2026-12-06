# Showdeck: implementation plan (Phases 0 and 1)

Status: **approved** (Dec 6, 2026), with the adjustments below. Phase 0 done; Phase 1 next.

## Approved decisions

These override anything later in this document that disagrees.

| # | Decision |
| --- | --- |
| A | Iframes load `preview.html?p=<product>&c=<component>&d=<deck>` (plus `v`, `embed`, `theme`, `dir`). The live runner is `preview.html?live=1`. `/preview/…` is a **dev-only** alias. |
| B | The product is part of the routes: `/dev/:product/:component/:deck` and the `p` preview param. Ids only need to be unique within a product. |
| C | `meta` and `controls` are read statically. Anything that isn't a plain object literal fails with an error that names the file, the export and what to change. The rule is documented in the `core` README. |
| D | `live.modules` takes a list of names, **or** a map from name to browser specifier: `{ '@org/ds': '@org/ds/dist/index.js' }`. |
| E | All listed dependencies are approved. Globbing uses `tinyglobby` only (no `picomatch`): watcher events trigger a rescan. |
| F | A separate **`showdeck`** package holds the `showdeck dev \| build \| preview` CLI. It is the one package users install, and it re-exports `defineConfig`. `@showdeck/*` packages are internal. |
| — | Every default in 1.2 is accepted. The docs describe the preview iframe as **isolation**, never as a sandbox. |

Found during Phase 0:

- **Same-named `.ts`/`.tsx` variants are invisible to TypeScript.** When `Basic.decks.ts` and `Basic.decks.tsx` sit in one folder, `include` expansion keeps only the `.ts` file, so the React variant is never typechecked or linted. The fixture lists the file in `files` for now. Phase 1 adds a generated `.showdeck/tsconfig.decks.json` that lists every deck explicitly, so consumers don't have to.
- **The default UI reaches the shell through `virtual:showdeck/ui`** (it merges `ui-default` with the consumer's adapter), so `packages/app` never imports `@showdeck/ui-default`. ESLint enforces this.

### Single-React check (Phase 1 step 1, done early)

This was a spike in a scratch folder against the fixture, using Vite 8 + `@vitejs/plugin-react`, Chromium and the Toggle React deck (hooks) inside the fixture's `ReactWrapper` (context). **Passed**, with two changes to plan item 1.2 #13:

- **Root = consumer project works**, with the HTML coming from outside the root. In dev, middleware + `transformIndexHtml` serve it. In build, the plugin resolves `<root>/preview.html` (and `index.html`) to an id that doesn't exist on disk and returns the template from `load`. Vite emits a flat `dist/preview.html`. **No `.showdeck/` temp folder is needed.**
- **`resolve.dedupe: ['react', 'react-dom']` is required, and `@showdeck/renderers` takes React as a peer dependency.** When the renderer had its own physical React copy (19.2 vs the fixture's 19.3), the production build crashed with `Cannot read properties of null (reading 'useRef')`. With `dedupe` it worked: one React (the consumer's) in the bundle, hooks, context and `dir` all applied. Dev mode hid the problem because Vite's dependency optimizer maps a bare import to one prebundled copy whoever imports it. **The E2E suite must therefore also run against a production build.**

Toolchain versions are constrained by peer ranges: TypeScript 6.0 (typescript-eslint needs < 6.1), ESLint 9 (jsx-a11y doesn't support 10 yet), Vite 8, Vitest 5, and `@playwright/test` 1.63.0 to match the preinstalled browser.

This document has three parts:

1. [Spec review](#1-spec-review): ambiguities, gaps and risks in the spec, each with a proposed resolution. The ones marked **needs decision** change the design. The rest are defaults I will use unless told otherwise.
2. [Phase 0 plan](#2-phase-0-foundations): file by file.
3. [Phase 1 plan](#3-phase-1-discovery-and-static-rendering): file by file, plus the order of work and how each acceptance criterion is shown.

---

## 1. Spec review

### 1.1 Needs decision

These touch a key decision, a route or the public config. I won't pick an answer on my own.

#### A. Preview URLs don't work on a static host (D3, Routes, Build)

The spec makes the preview a **separate HTML entry** (`preview.html`) and also gives it the path route `/preview/:component/:example`. On a static host, the SPA's 404 fallback sends `/preview/button/basic` to `index.html` (the shell), not `preview.html`. That only works with per-host rewrite rules, and GitHub Pages and plain S3 don't support them.

**Proposal:** the iframe URL is `preview.html?c=<component>&e=<example>&v=<variant>&embed=1&theme=…&dir=…`, and the live runner is `preview.html?live=1`. This works on every static host and under any `base`. In dev, the plugin also serves `/preview/:component/:example` as a convenience alias, so people can still open readable URLs. D3 itself (iframes, one preview document) doesn't change.

#### B. Component ids collide across products

The routes `/dev/:component/:example` and `/preview/:component/:example` have no product segment, but two products can each have a `button`.

**Options:**
- (a) Component ids must be unique across all products. The plugin fails with a readable error that names both folders. Routes stay as in the spec.
- (b) Put the product in the dev and preview routes: `/dev/:product/:component/:example`, and `p=` in the preview query.

**Recommendation:** (b). It costs one route segment and never makes two teams rename a component.

#### C. Reading `meta` / `controls` at build time

The manifest has to include `meta` (title, order, `draft`) and `controls` from every deck. It is built in Node, and draft decks are removed in `build`. Evaluating `*.decks.tsx` in Node would also evaluate the component it imports. Web Components touch `HTMLElement` and `customElements` at import time, so that crashes in Node.

**Proposal:** extract `meta` and `controls` **statically** with the TypeScript compiler API. TypeScript is already required by react-docgen-typescript, so this adds no dependency. The constraint: both exports must be **literal objects** (`as const` and `satisfies` allowed, no spreads, calls or imported values). A non-literal export is a readable build error that names the file and the property. This applies to `*.meta.ts` sidecars too.

#### D. `live.modules` holds functions, but the config is loaded in Node

`live.modules: { react: () => import('react') }` can't be serialized into `virtual:showdeck/config`, and the import has to run in the browser bundle anyway.

**Proposal:** accept `live.modules: string[]` (`['react', '@org/design-system']`). The plugin generates the `() => import('…')` registry in a virtual module. The object form in the spec could also stay, with only its keys used, but then the functions look meaningful when they aren't. This is a Phase 3 feature, but the config schema is written in Phase 0, so I'd like to decide it now.

#### E. Dependencies the spec doesn't list (rule 5: ask before adding)

| Package | Why | Where |
| --- | --- | --- |
| `react-dom`, `react-router` (v7) | React needs `react-dom`. "React Router" is named, so this is just confirming the package | app, renderers |
| `@vitejs/plugin-react` | JSX and Fast Refresh for the shell and React decks | vite-plugin |
| `tinyglobby` + `picomatch` | Content globs and matching watcher events against them. Vite doesn't export a glob API | vite-plugin |
| `yaml` | MDX frontmatter for the manifest. The manifest is built without compiling MDX | vite-plugin |
| `remark-frontmatter`, `remark-mdx-frontmatter` | Strip frontmatter from the compiled MDX and export it | vite-plugin |
| `@mdx-js/react` | MDX component provider for `config.mdxComponents` overrides | app |
| `typescript` | Static `meta`/`controls` extraction (C), plus a peer of react-docgen-typescript | vite-plugin |
| `cac` | Argument parsing for the `showdeck` and `create-showdeck` CLIs. A ~10 KB package with no dependencies. I can hand-roll parsing instead if you prefer | app, create-showdeck |
| Dev only: `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `tsup` | Linting and building packages | root |

Phase 3 will also need the individual `@codemirror/*` packages (`state`, `view`, `commands`, `language`, `lang-javascript`, `lang-html`, `lint`). I assume "CodeMirror 6" covers them.

#### F. Home of the `showdeck` CLI

`showdeck dev | build | preview` has no package in the layout.

**Proposal:** `@showdeck/app` provides the `showdeck` bin. It already holds the two HTML entries and the shell, and it starts Vite programmatically with the plugin. `@showdeck/core` re-exports `defineConfig`, so consumers depend on `@showdeck/app` and nothing else. The alternative is a separate `showdeck` umbrella package, which makes `create-showdeck` output read better (`"showdeck": "^1"`).

### 1.2 Gaps I will fill with these defaults

**Content model**

1. **Which folder is the component folder.** Discovery is by suffix anywhere. The component folder is the deck's folder, or its parent when that folder is named `decks`. A `*.docs.mdx` file's component folder is the folder it sits in.
2. **What `content` matches.** `content` is a glob of search roots. The plugin adds `**/*.decks.{html,tsx,ts}` and `**/*.docs.mdx` to it. Globs are relative to the directory that contains `showdeck.config.ts`. `node_modules`, `dist` and dotfolders are always ignored.
3. **Id rules.** `DatePicker` becomes `date-picker`, and `date_picker` becomes `date-picker`. Two folders that map to the same id in one product cause an error. Deck id `Basic` becomes `basic`. Example key: `<product>/<component>/<example>` plus variant `html|react|dom`.
4. **Variant tab order and default.** Variants follow the `config.renderers` order. The first one present is the default.
5. **Meta across variants.** `meta` can differ per variant. The deck title and order come from the default variant.
6. **Components with no MDX** get a generated page that lists every deck, followed by `<PropsTable />`. **MDX with no decks** is allowed.
7. **`ExampleMeta.events`** is referenced in the Events panel section but missing from the type. I'll add it as `events?: string[]`.
8. **`<Hero example="…">` vs `<Example id="…">`.** I'll accept `id` on all blocks and keep `example` on `Hero` as an alias.

**Rendering**

9. **Inline `<script type="module">` in `.decks.html` can't resolve bare imports at runtime.** The browser doesn't know `@org/design-system`. The plugin compiles each `.decks.html` into a JS module: `{ html, scripts: [() => import('<file>?showdeck-script=0'), …] }`. Each inline script becomes a virtual module that Vite resolves, bundles and hot-reloads. The **copy panel still shows the raw file** (`?raw`), so D2 holds. The html renderer sets the markup and then runs the scripts in order.
10. **Renderers are stateful, but the interface has no constructor.** `update()` and `unmount()` take no element. The exported shape will be `createRenderer(): Renderer`, so one instance belongs to one mount. Otherwise `Renderer` stays as in the spec.
11. **What `update()` does in the `dom` adapter.** By default it runs the cleanup and then calls the default export again with the new props. A deck can export `update(props)` to handle it in place.
12. **HMR for Web Components.** A custom element can't be redefined, and Vite's fallback `full-reload` would reload the **shell** too, losing page state. The plugin's `handleHotUpdate` checks whether the changed module is only in the preview graph. If so, it sends a custom `showdeck:preview-reload` event, and only the preview iframes reload themselves. React decks keep Fast Refresh inside the iframe.
13. **Where the HTML entries live.** The Vite `root` is the **consumer project**, so `react` and the component packages resolve from the consumer and React isn't loaded twice. The shell and preview HTML come from `@showdeck/app`. In dev the plugin serves them through middleware plus `transformIndexHtml`. In build they are written to `<root>/.showdeck/` (gitignored) and used as Rollup inputs, and the output is flattened to `dist/index.html` and `dist/preview.html`. I'll spike this first in Phase 1 because it carries the most risk.
14. **Iframe loading.** Every `<Example>` iframe loads lazily (IntersectionObserver), not just the thumbnails. A long docs page would otherwise boot 10 or more preview documents at once.

**Config and API**

15. **Config fields used in the spec but missing from the example:** `devRoutesInProd?: boolean`, `mdxComponents?: string` (a path to a module), and `metadata.cemAnalyze?: boolean | { globs: string[] }` (CEM watch in dev). Product ids `dev`, `pages`, `preview` and `assets` are reserved, and the schema rejects them.
16. **Undefined types.** `NavItem`, `Column`, `IconName` and `PreviewEvent` will be defined in `core`. `IconName` is a closed union (`copy | check | code | edit | reset | share | sun | moon | ltr | rtl | external | search | close | menu`). The default adapter draws them as inline SVG, so no icon dependency is needed.
17. **`ShowdeckUI` is missing pieces the shell needs.** I'll add `Dialog` (search, Phase 4) and `CodeBlock` (the code panel). I'll add `type?: 'text' | 'color' | 'date'` to `TextField` for color and date controls. All of these are optional with `ui-default` fallbacks, so the interface stays additive.
18. **Two theme attributes.** `data-sd-theme` themes the shell, and `data-theme` on the preview `<html>` themes the components, as the spec says. The dev toolbar only changes the preview. A separate shell light/dark toggle sits in the header.

**Security, product layer and React controls**

19. **Security note.** `sandbox="allow-scripts allow-same-origin"` on a same-origin iframe gives no real isolation, because the frame can reach into its parent. That's acceptable under the spec's threat model (only the current user's own code runs, and shared links need **Run**), but it shouldn't be described as a sandbox anywhere in the docs.
20. **"Recently updated" dates.** File mtimes are meaningless in a CI checkout. I'll use the last git commit date per file when git is available and fall back to mtime.
21. **`slot` binding for React.** The default slot maps to `children`. A named slot maps to a prop with the same name.

### 1.3 The spec's open questions: what I'll assume until told otherwise

| Question | Working assumption |
| --- | --- |
| Hebrew or RTL shell | English strings only, but the shell is RTL-safe from day one: logical properties, and `dir` is respected in `ui-default`. All shell strings go through one `strings.ts` table, so i18n is cheap later |
| Hosting and `base` | Any static host. `base` is tested non-root in E2E (Phase 4) |
| Versioning | One site per release |
| Live modules | The fixture exposes `react` and the fixture's package entry |
| Vue/Lit tabs in v1 | No. The `dom` kind covers Lit |

---

## 2. Phase 0: Foundations

### Workspace and tooling

```
package.json                 # private root; scripts: lint, typecheck, test, e2e, build, dev (fixture)
pnpm-workspace.yaml          # packages/*, fixtures/*, e2e
tsconfig.base.json           # strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, ES2022, Bundler resolution
tsconfig.json                # project references to every package
eslint.config.js             # flat config: typescript-eslint strict, react-hooks, jsx-a11y;
                             # packages/app: no-restricted-imports for UI libs + direct ui-default imports
.prettierrc, .prettierignore
vitest.workspace.ts          # one project per package
.github/workflows/ci.yml     # pnpm install → lint → typecheck → test (e2e is added in Phase 1)
.gitignore                   # node_modules, dist, .showdeck, test-results, playwright-report
.nvmrc                       # 22
```

Each package has `package.json` (an `exports` map, `type: module`), `tsconfig.json`, `src/index.ts`, `README.md` and `tsup.config.ts` where it is published. In dev, packages are consumed from source through `exports` conditions (`"development": "./src/index.ts"`), so no watch build is needed.

### `packages/core`

```
src/index.ts
src/config/types.ts          # ShowdeckConfig, ProductConfig, PreviewConfig, LiveConfig, ResolvedConfig
src/config/schema.ts         # zod schema; reserved product ids; path fields; defaults
src/config/define.ts         # defineConfig (identity, typed)
src/config/validate.ts       # validateConfig(raw, file) → ResolvedConfig | throws ShowdeckConfigError with readable path-based messages
src/config/errors.ts         # format zod issues as "products[1].id: 'dev' is reserved (used by /dev routes)"
src/content/types.ts         # ExampleKind, ExampleMeta, ControlsSchema, Control, ControlBinding,
                             # Manifest, ProductEntry, ComponentEntry, ExampleEntry, VariantEntry, ComponentApi
src/content/ids.ts           # toKebab, componentIdFromPath, exampleIdFromFile, kindFromFile, isDeckFile
src/ui/types.ts              # ShowdeckUI, NavItem, Column, IconName
src/bridge/types.ts          # message union (spec table) + isShowdeckMessage guard
src/renderer/types.ts        # Renderer, RenderContext, PreviewEvent, RendererFactory
test/config.test.ts          # valid configs, every error path, readable messages (snapshot)
test/ids.test.ts             # id and kind rules, including edge cases (PascalCase, acronyms, nested decks/)
```

The id rules and bridge types land here in Phase 0 because both the plugin and the preview need them in Phase 1.

### `fixtures/demo-library`

```
package.json                 # name: @demo/library; deps on react; devDeps on @showdeck/*
showdeck.config.ts           # one product "demo", renderers html/react/dom, themes, directions
showdeck/preview-setup.ts    # registers demo-toggle + demo-date-input, loads tokens.css
showdeck/ReactWrapper.tsx    # minimal theme context wrapper (shows the wrappers feature works)
src/index.ts                 # package entry: exports Button, Card, and registers the elements
src/theme.css                # fixture's own [data-theme] light/dark variables
src/components/Button/Button.tsx, Button.css
src/components/Button/Button.docs.mdx
src/components/Button/decks/{Basic,Variants}.decks.tsx, Playground.decks.tsx
src/components/Card/Card.tsx, Card.docs.mdx, decks/Basic.decks.tsx
src/components/Toggle/demo-toggle.ts           # <demo-toggle checked disabled label>, emits "change", default slot
src/components/Toggle/Toggle.docs.mdx
src/components/Toggle/decks/Basic.decks.html, Basic.decks.tsx, Basic.decks.ts   # all three kinds = variants
src/components/DateInput/demo-date-input.ts    # attrs: value, min, max, locale, disabled; property: valueAsDate;
                                               # event: "date-change"; slot: "label"; css part: "input"
src/components/DateInput/DateInput.docs.mdx
src/components/DateInput/decks/Basic.decks.html, Range.decks.html, Range.meta.ts, Draft.decks.html (+ meta draft:true)
src/components/DateInput/decks/_fixtures.ts   # helper, never a deck (covers the ignore rule)
custom-elements.json         # generated by @custom-elements-manifest/analyzer, committed
scripts: "cem": "cem analyze --globs 'src/components/**/*.ts' --litelement=false"
```

### Phase 0 done when

`pnpm lint`, `pnpm typecheck` and `pnpm test` pass locally and in CI. The fixture typechecks.

---

## 3. Phase 1: Discovery and static rendering

### `packages/vite-plugin`

```
src/index.ts                 # showdeck(options?) → Plugin[] (core plugin + mdx + react)
src/load-config.ts           # find + load showdeck.config.ts via Vite's loadConfigFromFile, validate with core
src/discovery/scan.ts        # tinyglobby over products[].content; returns raw file list per product
src/discovery/build.ts       # files → Manifest (components, decks, variants, ordering, draft filter by mode)
src/discovery/frontmatter.ts # yaml frontmatter from *.docs.mdx without compiling MDX
src/discovery/static-meta.ts # TS AST extraction of `meta` / `controls` literals (decision C)
src/virtual/ids.ts           # virtual module ids + resolveId/load
src/virtual/config.ts        # virtual:showdeck/config
src/virtual/manifest.ts      # virtual:showdeck/manifest (JSON)
src/virtual/loaders.ts       # virtual:showdeck/loaders: `key: () => import('/abs/file')`, + mdx loaders
src/virtual/sources.ts       # virtual:showdeck/sources: `key: () => import('/abs/file?raw').then(m => m.default)`
src/virtual/api.ts           # virtual:showdeck/api (stub {} in Phase 1, filled in Phase 2)
src/html-deck.ts             # transform *.decks.html → { html, scripts[] } + ?showdeck-script=N virtual modules
src/entries.ts               # serve index.html / preview.html (dev middleware), emit as inputs (build), /preview alias
src/hmr.ts                   # watcher add/unlink/change → invalidate virtual modules + full shell refresh of manifest;
                             # component change only in preview graph → 'showdeck:preview-reload'
test/discovery.test.ts       # against fixtures/discovery/* small trees: suffix rule, decks/ parent rule, variants,
                             # helpers ignored, id collisions, draft filtering per mode
test/static-meta.test.ts     # literal shapes accepted; spreads/calls rejected with readable message
test/html-deck.test.ts       # markup/script split, script order, non-module scripts left alone
test/integration.test.ts     # createServer on the fixture: manifest contents; add a deck file → manifest updates
```

### `packages/renderers`

Sub-path exports, so a preview with only `html` decks never loads React.

```
src/index.ts                 # registry: kind → () => import('./<kind>')
src/html.ts                  # set markup, run scripts in order, resolve target (data-showdeck-target | first custom element)
src/react.tsx                # createRoot; optional wrapper component; update re-renders; unmount
src/dom.ts                   # call default(mount, props); keep cleanup; update = cleanup + rerun or mod.update
test/*.test.ts               # happy-dom: mount/update/unmount per kind, cleanup called, target resolution
```

Unit tests need a DOM, so I'd use `happy-dom` as a **dev** dependency for Vitest. That counts as a dependency the spec doesn't name, so I'm flagging it here.

### `packages/app`

```
html/index.html              # shell entry → /@showdeck/app/src/shell/main.tsx
html/preview.html            # preview entry → src/preview/main.ts (no React here)
src/shell/main.tsx           # data router, UIProvider ({...defaultUI, ...customUI}), MDXProvider
src/shell/routes.tsx         # /, /:product, /:product/:component, /pages/*, /dev, /dev/:product/:component/:deck
src/shell/ui-context.tsx     # useUI()
src/shell/pages/DevPage.tsx         # NavTree sidebar of every component/deck + canvas
src/shell/pages/ComponentPage.tsx   # lazy MDX loader or generated page
src/shell/pages/{Home,Product}Page.tsx  # minimal lists in Phase 1 (full product layer is Phase 4)
src/shell/mdx/Example.tsx    # lazy iframe + framework Tabs + code panel with Copy (sources loader)
src/shell/mdx/index.ts       # MDX component map (Example, Hero alias; others stubbed until their phase)
src/shell/preview-frame.tsx  # <PreviewFrame>: iframe URL builder (base-aware), bridge, auto height
src/shell/bridge.ts          # parent side: origin + source + frameId checks, typed send/subscribe
src/shell/strings.ts         # all user-visible shell strings
src/shell/styles/shell.css   # layout only, --sd-* tokens only, logical properties only
src/preview/main.ts          # run setup → read query → load module → pick renderer → wrap → mount → report
src/preview/bridge.ts        # child side: ready, resize (ResizeObserver on #root), error, set-env/set-props
src/preview/env.ts           # data-theme + dir on <html>; React wrapper resolution
```

### `packages/showdeck` (decision F)

```
bin/showdeck.js              # → dist/cli.js
src/cli.ts                   # cac: dev | build | preview; createServer / build / preview with the plugin, root = cwd
src/index.ts                 # re-exports defineConfig and the public types from @showdeck/core
```

### `packages/ui-default`

These are the Phase 1 components: `AppShell`, `NavTree` (roving tabindex, arrow keys, Home/End, type-ahead), `Tabs` (ARIA tabs pattern, automatic activation), `Link`, `Button`, `IconButton`, `Badge`, `Callout`, `CodeBlock` and `Card`. The rest of `ShowdeckUI` will be typed stubs that render a minimal native element, so the type is complete from the start. Styles are CSS modules, as the spec asks; Vite supports them with no extra dependency. It ships `tokens.css` with light and dark `--sd-*` sets. Tests use Vitest + happy-dom for keyboard behavior in `NavTree` and `Tabs`.

### `e2e`

```
playwright.config.ts         # webServer: `showdeck dev` in fixtures/demo-library; chromium
src/manifest.ts              # reads the manifest from the running server's virtual module endpoint
tests/every-example.spec.ts  # generated per variant: open preview URL, expect `ready`, no console errors,
                             # non-zero height; same for /dev route and docs page embed
tests/copy.spec.ts           # copy button → clipboard equals file bytes on disk
tests/hmr.spec.ts            # edit Button.tsx in a temp copy → open preview updates without shell reload
```

CI gets an `e2e` job that uses the Playwright container image.

### Order of work

1. Spike decision 1.2 #13 (HTML entries with root = consumer, served and built). If it fails, stop and report before building on top of it.
2. Discovery + manifest + virtual modules + tests.
3. Renderers + preview entry + bridge.
4. Shell `/dev`, then docs page with `<Example>`.
5. HMR (add/unlink, preview-only reload), then E2E.

### Phase 1 acceptance, and how each criterion is shown

| Criterion | Evidence |
| --- | --- |
| Every fixture example renders in dev mode and on its docs page | `every-example.spec.ts` (generated from the manifest) |
| Editing a fixture component hot-reloads open previews | `hmr.spec.ts`, which also checks that the shell did not reload |
| Copy copies the exact file contents | `copy.spec.ts` compares the clipboard to the file bytes |
| E2E "every example renders" passes | CI e2e job green |

At the end of the phase I'll stop and write a report: what was built, any deviations from the spec, and open questions.

### Phase 1 result: deviations from the plan

| Area | Plan / spec | What was built, and why |
| --- | --- | --- |
| Router | React Router (version open) | React Router 7: supports React 18.2+ and 19, as requested. |
| MDX | `@mdx-js/react` provider | Removed. MDX components are passed through the `components` prop, which avoids a second provider instance when the user's tree resolves another copy. `@types/mdx` added for types. |
| Virtual modules | one module for decks and docs | Split into `loaders`, `docs` and `sources`, so a deck edit does not reload docs pages and the code panel refreshes on its own. |
| Build output | `.showdeck/` build folder | Not needed: the documents are virtual Rollup inputs. `.showdeck/` only holds the generated decks tsconfig. |
| Fast Refresh | (not covered) | Decks are excluded from Fast Refresh: they export `meta`/`controls` next to the component, which makes Fast Refresh fall back to a full page reload. The loaders module accepts deck updates instead and remounts only that preview. |
| Same-named variants | "list them in `files`" | `showdeck tsconfig` writes `.showdeck/tsconfig.decks.json` listing every deck. |
| UI interface | spec list | `label` added to `NavTree` and `Tabs` (accessible names). Callback props are function-typed properties rather than methods (lint `unbound-method`). |
| Renderer interface | `mount / update / unmount` | Optional `setEnv(theme, dir)`: React wrappers need a re-render when the theme changes. |
| Dev server | documents served to `Accept: text/html` | `/`, `/index.html` and `/preview.html` are served to any client, so health checks (Playwright `webServer`, curl) see the site. |
| E2E copy test | compare the system clipboard | Records what the shell passes to `navigator.clipboard.writeText`: the system clipboard needs a focused document, which parallel headless workers don't reliably have. |
