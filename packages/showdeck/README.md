# showdeck

The package you install, plus one plugin per framework your decks use. It contains the CLI,
`defineConfig` and the public types. Other `@showdeckjs/*` packages are internal and may change
without notice.

```sh
pnpm add -D showdeck @showdeckjs/html-plugin    # Web Components, plain HTML and TypeScript decks
pnpm add -D @showdeckjs/react-plugin            # React decks (React 18.2+ or 19)
```

Requires Node 22.12 or newer. The site itself ships with its own React, so your project needs
React only for React decks, and any version the React plugin supports works.

## Framework plugins

| Plugin                     | Deck files    | Tab        |
| -------------------------- | ------------- | ---------- |
| `@showdeckjs/html-plugin`  | `.decks.html` | HTML       |
|                            | `.decks.ts`   | TypeScript |
| `@showdeckjs/react-plugin` | `.decks.tsx`  | React      |

The order of `plugins` is the order of the framework tabs, and the first tab is the default.
`defaultKind` overrides the default (`'html'`, `'dom'` or `'react'`); `<Example variant="…">`
overrides it for one example. Deck files no plugin handles are reported in the terminal.
Writing a plugin for another framework: see [`@showdeckjs/core`](https://github.com/TalChenBE/showdeck/blob/main/packages/core/README.md#framework-plugins),
and the step-by-step guide in `examples/site/guides/plugins.mdx`. Plugins import their types from
`showdeck/plugin` (the Node side) and `showdeck/runtime` (renderers and live transforms, which run
in previews).

## Config

```ts
// showdeck.config.ts
import html from '@showdeckjs/html-plugin';
import react from '@showdeckjs/react-plugin';
import { defineConfig } from 'showdeck';

export default defineConfig({
  title: 'Foundation UI',
  description: 'Components and patterns for every product team.', // home page pitch
  editUrl: 'https://github.com/acme/ui/edit/main/{path}', // "Edit this page"; {path} = docs file
  pages: 'guides/**/*.mdx', // guide pages, served at /pages/<slug>
  sidebar: ['index', { section: 'Customize', pages: ['theming'] }], // their order
  dir: 'ltr', // or 'rtl': direction of the site itself; previews use preview.directions
  lang: 'en',
  plugins: [react(), html()], // React tab first
  products: [
    {
      id: 'ds',
      name: 'Design System',
      content: 'src/components/**',
      categories: ['Atoms', 'Molecules', 'Organisms'], // sidebar groups, by docs `category`
    },
  ],
  preview: {
    setup: './showdeck/preview-setup.ts', // runs once in every preview, e.g. registers elements
    wrappers: { react: './showdeck/ReactWrapper.tsx' }, // per deck kind: wraps every React deck
    themes: ['light', 'dark'],
  },
});
```

The full option reference, the id rules and the static `meta` rule are in
[`@showdeckjs/core`](https://github.com/TalChenBE/showdeck/blob/main/packages/core/README.md).

## Decks

A deck is one example file, found by suffix anywhere under a product's `content` folders:

```
src/components/Toggle/
  demo-toggle.ts
  Toggle.docs.mdx          → the docs page
  decks/
    Basic.decks.html       → deck "basic", HTML variant
    Basic.decks.tsx        → deck "basic", React variant
    Basic.decks.ts         → deck "basic", TypeScript (DOM) variant
```

```tsx
// Basic.decks.tsx: default-export a component
import { Button } from '@acme/ui';
export default function Basic() {
  return <Button>Save changes</Button>;
}
```

```ts
// Basic.decks.ts: default-export a function that renders into `mount`; return a cleanup
export default function render(mount: HTMLElement) {
  const el = document.createElement('demo-toggle');
  mount.append(el);
  return () => el.remove();
}
```

```html
<!-- Basic.decks.html: markup plus optional module scripts, which can import relative files -->
<demo-toggle checked>Email notifications</demo-toggle>
<script type="module">
  import './_fixtures.ts';
</script>
```

The variants of one deck are **framework tabs**: write how a user consumes your library in a
plain HTML page, in a React app and in plain TypeScript, and readers pick theirs.
Tabs appear where code is shown; previews without code (the hero, Do/Don't) show the default
framework, or the one named in `variant`.

### Titles, descriptions and controls: `decks.meta.ts`

The site shows a deck's file as it is, so keep deck files to the code a user would write and put
the rest in **one `decks.meta.ts` per folder**, keyed by deck (file name or id):

```ts
// decks/decks.meta.ts
import type { DecksMeta } from 'showdeck';

export const decks = {
  Basic: { title: 'Basic', description: 'Shown checked.' },
  Playground: {
    title: 'Playground',
    order: 0,
    controls: { checked: { type: 'boolean', default: true } },
  },
} satisfies DecksMeta;
```

One entry serves every variant of the deck. A deck can also export `meta` and `controls` itself
(TSX/TS), or use a sidecar `Basic.meta.ts`; the deck's own exports win, then the sidecar, then
`decks.meta.ts`. Without any, the title comes from the file name. A key that names no deck is an
error, so a typo doesn't go unnoticed.

**Layout.** `layout` places the example in its frame: `padded` (the default) adds space around
it, `centered` puts it in the middle, `fullscreen` gives it the whole frame (pages, app shells).
The hero at the top of a docs page is centered unless the deck says otherwise. Set a default for
the whole site with `preview.layout`, or for one folder with a `'*'` entry, which takes
`layout`, `height` and `events` and applies to every deck there:

```ts
export const decks = {
  '*': { layout: 'centered' },
  Page: { title: 'Full page', layout: 'fullscreen' },
} satisfies DecksMeta;
```

Each preview renders in its own iframe. The iframe gives **isolation**: global CSS,
custom-element registries and React roots of one example cannot affect another or the docs
page. It is not a security sandbox: previews run on the same origin as the site.

## Docs pages

`<Name>.docs.mdx` next to the component. Frontmatter: `title`, `summary`, `status`
(`stable | beta | experimental | deprecated`), `category`, `tags`, `order`, `package`, `import`.
Available tags:

| Tag                                           | Renders                                                                                                                                       |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `<Hero id="basic" />`                         | Large preview without code, for the top of the page.                                                                                          |
| `<Example id="variants" />`                   | Preview with title, description, framework tabs and code.                                                                                     |
| `<Example id="x" component="card" />`         | A deck of another component (`product` works too).                                                                                            |
| `<Example id="x" variant="react" hideCode />` | Start on a variant; hide the code panel.                                                                                                      |
| `<Playground id="playground" />`              | Preview with a controls panel, generated code and an events panel.                                                                            |
| `<Playground id="basic" auto />`              | Controls built from the component's API when the deck exports none.                                                                           |
| `<PropsTable />`                              | The component's API: props or attributes and properties, events, slots, CSS parts and custom properties. `component="x"` shows another one's. |

Product-layer blocks:

| Tag                                                         | Renders                                                                                                    |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `<StatusBadge />`                                           | The page's `status` (or `status="beta"`).                                                                  |
| `<Usage />`                                                 | Install and import snippets with Copy buttons (see below).                                                 |
| `<UseCase title="Saving a form">…</UseCase>`                | A titled card: when and why to use the component.                                                          |
| `<DoDont><Do example="basic">…</Do><Dont>…</Dont></DoDont>` | Guidance side by side; `example` shows a deck of this component. Short form: `<DoDont do="…" dont="…" />`. |
| `<FeatureGrid><Feature title="…">…</Feature></FeatureGrid>` | A grid of feature cards (or `items={[{ title, description }]}`).                                           |

Content blocks, for guides and token pages:

| Tag                                                           | Renders                                                                    |
| ------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `<Callout type="tip" title="…">…</Callout>`                   | A note box; `type` is `note`, `info`, `tip`, `warning` or `danger`.        |
| `<Tabs><Tab label="npm">…</Tab><Tab label="…">…</Tab></Tabs>` | Tabbed content.                                                            |
| `<Steps><Step title="Install">…</Step></Steps>`               | Numbered steps.                                                            |
| `<Kbd>Ctrl+K</Kbd>`                                           | Key caps.                                                                  |
| `<ColorPalette colors={{ brand: '#0b6bcb' }} title="…" />`    | Color swatches with names and values.                                      |
| `<TokenTable tokens={{ '--space-1': '4px' }} kind="space" />` | Name, value and a preview (`color`, `space`, `radius`, `shadow`, `font`).  |
| `<Code code={source} language="tsx" title="Button.tsx" />`    | Code from a variable, e.g. a file imported with `?raw`, styled like decks. |

`tokens` and `colors` also take a list: `[{ name, value, description }]`.

Markdown is GitHub-flavored: tables, task lists, strikethrough and autolinks work. Wide tables
scroll on their own.

`<Usage />` needs a package: set `package` on the product in the config (`package: '@acme/ui'`),
or per component in the docs frontmatter. The import is generated (`import { Button } from
'@acme/ui';` for a React component, `import '@acme/ui';` for Web Components) unless the
frontmatter sets `import`, which may span lines:

```yaml
package: '@acme/dates'
import: |
  import '@acme/dates/define';
```

A component without a docs page shows it above its API table.

The install snippet has a tab per package manager (npm, pnpm, yarn, bun); the reader's choice is
remembered.

`##` and `###` headings get ids (`## When to use` → `#when-to-use`), which search results link
to. On wide screens an **On this page** list beside the page links to them (examples, the
playground and the API section too) and marks the one being read. Code longer than 16 lines folds,
with a "Show all" button; Copy always copies the whole file. Any block can be replaced through
`mdxComponents`.

A component without a docs page gets a generated one that lists its decks, then its API.

### Guide pages

Pages that belong to no component (getting started, theming, migration notes) are MDX files
matched by the `pages` glob. Each is served at `/pages/<path>`, the file's path below the glob's
folder without `.mdx` (`guides/advanced/theming.mdx` → `/pages/advanced/theming`; an `index.mdx`
takes its folder's address, and the top one is `/pages/index`).

```mdx
---
title: Theming # default: the file name, written out
summary: Change colors with CSS custom properties.
---
```

`sidebar` sets their order and sections in one list, top to bottom: page slugs, and
`{ section, pages }` groups. Pages it leaves out follow the listed ones, or go where `'...'` is in
the list. A slug that names no page is an error with a suggestion.

```ts
sidebar: [
  'index',
  'getting-started',
  { section: 'Customize', pages: ['theming', 'advanced/tokens'] },
  '...',
  'faq',
],
```

Without `sidebar`, pages sort by title; frontmatter `section` (a sidebar group, after the pages
without one) and `order` (a number, smaller first) adjust that.

The sidebar lists the guides above the products, the header gets a **Guides** link, and guides
have the same on-this-page list, previous/next links, edit link, search entries, Markdown copy
and llms.txt section as component pages. Every MDX block below works in them.

### Home, product pages and search

Every component page ends with links to the previous and next component, and with **Edit this
page** when `editUrl` is set. Control labels are written out from prop names (`readOnly` → "Read
only") unless a control sets `label`.

The home page shows `title`, `description`, a card per product (summary, component count, how
many are stable; with one product, its component gallery instead) and the five most recently
changed components (hidden when every date is the same). A component's date is the last
git commit that touched its folder (uncommitted changes count by their save time; outside git,
file times are used). In CI, check out the full history (`fetch-depth: 0` with
`actions/checkout`): a shallow clone gives every component the same date, and the build warns. A product page groups its components by `category` (uncategorized last, under
"Other"); each card has a live thumbnail of the component's first deck, its status and summary.

**Search** opens with `/`, Ctrl+K (⌘K) or the header button. It finds components (title,
summary, tags, category, headings, deck titles) and docs headings. The index is built at build
time with minisearch; in dev it is rebuilt when docs change.

**For AI tools:** the site serves `llms.txt` (a link per component page), `llms-full.txt` (every
page in one file) and `<product>/<component>.md` for each page: its summary, install command,
docs and every deck file byte for byte. **Copy page as Markdown** on each page copies that file.

**Keyboard:** `/` or Ctrl+K searches, `[` and `]` go to the previous and next component, `t`
switches light and dark, and `?` lists these keys.

### Controls

A deck's `controls` go in its `decks.meta.ts` entry (or its own export, or its `X.meta.ts`):

```ts
export const controls = {
  variant: { type: 'select', options: ['primary', 'ghost'], default: 'primary' },
  disabled: { type: 'boolean', default: false },
  children: { type: 'text', default: 'Click me', label: 'Label' },
} satisfies ControlsSchema;
```

Types: `boolean`, `text`, `number`, `select`, `radio`, `color`, `date` (ISO string), `json`.
The label defaults to the name written out (`readOnly` → "Read only"). Controls with the same
`group` share a titled box. `if` shows a control only while another one has a value:

```ts
href: { type: 'text', if: { control: 'as', eq: 'link' } }, // also { neq } and { truthy: true }
```

A hidden control keeps its value. Each control also sets how its value is applied (`bind`):

| `bind`                     | React deck                                   | Web Component (html and TypeScript decks)                        |
| -------------------------- | -------------------------------------------- | ---------------------------------------------------------------- |
| `prop`                     | a prop                                       | a property of the target element (dates become `Date`)           |
| `attr` (`attr` renames it) | a prop of the attribute's name               | an attribute; booleans by presence                               |
| `slot` (`slot` names it)   | `children`, or the prop named after the slot | the text of the default slot, or of the child with `slot="name"` |

Without `bind`, a control is an attribute when the component's API lists an attribute with that
name, otherwise a prop. The **target** of an html deck is the element with
`data-showdeck-target`, else the first custom element. Changing a control updates the preview in
place, without reloading it.

The code under a playground is generated from the current values, one tab per framework that has
a generator (HTML markup and JSX). A value is left out only when the component does the same
without it (its documented default), so pasting the code gives what the preview shows.

### API and events

`<PropsTable>`, `auto` controls and the events panel use the component's API, which the framework
plugins extract: `@showdeckjs/html-plugin` reads the Custom Elements Manifest (`metadata.cem`, or
`customElements` in package.json), `@showdeckjs/react-plugin` reads the props of the `.tsx`
component in the folder with react-docgen-typescript (`metadata.tsconfig`). In dev the tables
update when a component changes.

The events panel lists the last 50 events with their time and `detail`: the component's events
from its API, its `on*` function props, and names listed in `meta.events`.

### Live editing

Every `<Example>` whose framework supports it has an **Edit** button. It opens the deck's source
in an editor and re-renders the example as you type (300 ms after the last key). Each run gets a
fresh isolated preview document, so code that defines custom elements or sets globals can run
again. If the code does not compile or throws, the error is shown over the preview and marked in
the editor, and the last good render stays on screen.

- **Reset** goes back to the deck's source; **Copy** copies the edited code; **Done** closes the
  editor.
- **Share** puts the edited code in the address (`#live=…`) and copies the link. Someone who opens
  it sees the example as written, plus a notice: the shared code runs only when they click
  **Run shared code**.
- Edited code may import the packages in `live.modules`, the framework's own (`react` and
  `react/jsx-runtime` for React decks), and the relative imports the deck already has
  (`../Button`, `./_fixtures.ts`). Anything else is reported with the list of what is available.

```ts
live: {
  modules: ['@org/design-system'];
}
// or, when the browser entry differs: { '@org/ds': '@org/ds/dist/index.js' }; './src/index.ts' also works
```

Live editing is a convenience, not a security boundary: shared code runs with the site's origin
in the preview iframe, which is why it waits for **Run**.

### Preview toolbar

Previews follow the site's light/dark switch when `preview.themes` lists a theme of the same
name (`['light', 'dark']`); otherwise they use the first theme. Every example and playground
(not the hero) has a small toolbar that changes just that preview: theme (`preview.themes`),
direction (`preview.directions`), background (`preview.backgrounds`), viewport width
(`preview.viewports`), and a button that opens the example alone in a new tab. `/dev` pages
have the same settings as menus. Theme, direction and background change in place, without
reloading the preview.

```ts
preview: {
  backgrounds: {
    gray: '#e9ecef',
    checkered: 'repeating-conic-gradient(#d0d4d9 0 25%, #fff 0 50%) 0 0 / 16px 16px',
  },
},
```

A background is any CSS `background` value; it covers the example's own page background.

## Brand

A logo, an accent color, a font and a favicon are usually all a site needs to look like yours:

```ts
export default defineConfig({
  title: 'Acme UI',
  brand: {
    logo: './showdeck/logo.svg', // logoDark for the dark theme; showTitle: false if it has the name
    favicon: './showdeck/logo.svg',
    accent: '#6d28d9', // or { light: '#6d28d9', dark: '#a78bfa' }
    font: "'Inter', system-ui, sans-serif", // load it in your tokens CSS, or use an installed one
    preset: 'neutral', // or 'soft', 'sharp'
  },
  // …
});
```

The accent colors buttons, links, tabs, focus rings and the selected page. A single color is
adjusted per site theme, darker or lighter, until text in it reads at 4.5:1, so any brand color
stays accessible.

A **preset** changes the whole look in one word; `accent` and `font` apply on top:

| Preset    | Look                                                    |
| --------- | ------------------------------------------------------- |
| `default` | Cool grays, blue accent, medium corners.                |
| `neutral` | Zinc grays, near-black accent, tight corners: quiet.    |
| `soft`    | Round corners, soft shadows, tinted surfaces: friendly. |
| `sharp`   | Square corners, firm borders: technical.                |

Brand values win over the `tokens` file's plain `:root` rules; to change one of them there, use
`:root[data-sd-theme='light']` (and `'dark'`). For more than these, map the tokens below.

## Your design system in the site

Map the site's `--sd-*` tokens to yours with `tokens`, and replace any of its components (button,
tabs, tables, dialog, …) with your library's through a `ui` adapter. See
[UI-ADAPTERS.md](https://github.com/TalChenBE/showdeck/blob/main/packages/showdeck/UI-ADAPTERS.md).

## Two Reacts: the site's and yours

The site (navigation, docs pages) is prebuilt with its own React 19. Previews run in iframes on
your project's React, through the React plugin. So a React 18 project gets a React 19 site and
React 18 previews, and a Web Components project needs no React at all.

Code of yours that runs **in the site** uses the site's React: docs pages (`*.docs.mdx` and what
they import), the `ui` adapter and `mdxComponents`. A component file imported there and by a deck
renders on each side's React. Packages imported there must ship ES modules: in `showdeck dev`, a
CommonJS-only package fails with a message naming it (the build works either way). Import such a
package from decks instead.

Changes to `plugins` need a restart of `showdeck dev`; other config changes restart it for you.

## CLI

| Command             | What it does                                                                          |
| ------------------- | ------------------------------------------------------------------------------------- |
| `showdeck dev`      | Dev server with HMR. `--port` (5173), `--host`, `--open`, `--strictPort`.             |
| `showdeck build`    | Static site in `dist/` (`--outDir`, `--base`). Drafts and `/dev` routes are left out. |
| `showdeck preview`  | Serves the built site. `--port` (4173), `--outDir`, `--host`, `--strictPort`.         |
| `showdeck tsconfig` | Writes `.showdeck/tsconfig.decks.json`, which lists every deck (see below).           |
| `showdeck test`     | Renders every deck in a headless browser and checks it with axe (see below).          |

Every command accepts `--config <file>`, `--root <dir>` and `--base <path>` (overrides `base`).

### Testing every deck

`showdeck test` opens each deck variant, in each preview theme, in headless Chromium. A deck
fails when it throws, logs an error, does not render within `--timeout` (15000 ms), or has axe
issues of `--a11y` impact or worse (`minor`, `moderate`, `serious` (default), `critical`, or
`off`). It exits with 1 on any failure, so it fits CI. It needs two dev dependencies:

```sh
npm install -D playwright axe-core
npx playwright install chromium
```

### Typechecking decks

TypeScript drops `Basic.decks.tsx` from `include` when `Basic.decks.ts` sits next to it, so
same-named variants are silently not typechecked. `showdeck tsconfig` writes a config that
extends your `tsconfig.json` and lists every deck explicitly:

```json
{ "scripts": { "typecheck": "showdeck tsconfig && tsc -p .showdeck/tsconfig.decks.json" } }
```

Add `.showdeck` to `.gitignore`.

## Routes

| URL                                  | Page                                                    |
| ------------------------------------ | ------------------------------------------------------- |
| `/`                                  | Products                                                |
| `/:product`                          | Components of a product                                 |
| `/pages/*`                           | Guide pages (`pages` glob)                              |
| `/:product/:component`               | Docs page                                               |
| `/dev/:product/:component/:deck`     | One deck, full size (dev only unless `devRoutesInProd`) |
| `preview.html?p=…&c=…&d=…&v=…`       | The preview document that iframes load                  |
| `/preview/:product/:component/:deck` | Dev alias that redirects to `preview.html`              |

All routes respect `base`.

### Deploying

`dist/` is a static folder: host it anywhere.

- **GitHub Pages, GitLab Pages:** upload `dist/`. Set `base` (or `showdeck build --base
/my-repo/`) when the site lives under a path, as project pages do. Deep links work out of
  the box: the build writes `404.html`, a copy of the site that these hosts serve for unknown
  paths, and the site routes from there.
- **Your own machine:** `showdeck preview`, or any static server pointed at `dist/`. Opening
  `index.html` straight from disk (`file://`) does not work: browsers don't load modules from
  files.
- **Other servers** (nginx, S3, Netlify): send unknown paths to `index.html` (or `404.html`).

One build is one site: publish a build per release if you want docs per version.
