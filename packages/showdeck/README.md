# showdeck

The package you install, plus one plugin per framework your decks use. It contains the CLI,
`defineConfig` and the public types. Other `@showdeck/*` packages are internal and may change
without notice.

```sh
pnpm add -D showdeck @showdeck/html-plugin    # Web Components, plain HTML and TypeScript decks
pnpm add -D @showdeck/react-plugin            # React decks (React 18.2+ or 19)
```

Requires Node 22.18 or newer. The site itself ships with its own React, so your project needs
React only for React decks, and any version the React plugin supports works.

## Framework plugins

| Plugin                   | Deck files    | Tab        |
| ------------------------ | ------------- | ---------- |
| `@showdeck/html-plugin`  | `.decks.html` | HTML       |
|                          | `.decks.ts`   | TypeScript |
| `@showdeck/react-plugin` | `.decks.tsx`  | React      |

The order of `plugins` is the order of the framework tabs, and the first tab is the default.
`defaultKind` overrides the default (`'html'`, `'dom'` or `'react'`); `<Example variant="…">`
overrides it for one example. Deck files no plugin handles are reported in the terminal.
Writing a plugin for another framework: see [`@showdeck/core`](../core/README.md#framework-plugins).

## Config

```ts
// showdeck.config.ts
import html from '@showdeck/html-plugin';
import react from '@showdeck/react-plugin';
import { defineConfig } from 'showdeck';

export default defineConfig({
  title: 'Foundation UI',
  plugins: [react(), html()], // React tab first
  products: [{ id: 'ds', name: 'Design System', content: 'src/components/**' }],
  preview: {
    setup: './showdeck/preview-setup.ts', // runs once in every preview, e.g. registers elements
    wrappers: { react: './showdeck/ReactWrapper.tsx' }, // per deck kind: wraps every React deck
    themes: ['light', 'dark'],
  },
});
```

The full option reference, the id rules and the static `meta` rule are in
[`@showdeck/core`](../core/README.md).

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
import type { ExampleMeta } from 'showdeck';
export const meta = { title: 'Basic', description: 'Shown checked.' } satisfies ExampleMeta;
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

An HTML deck's `meta` goes in a sidecar: `Basic.decks.html` → `Basic.meta.ts`.

Each preview renders in its own iframe. The iframe gives **isolation**: global CSS,
custom-element registries and React roots of one example cannot affect another or the docs
page. It is not a security sandbox: previews run on the same origin as the site.

## Docs pages

`<Name>.docs.mdx` next to the component. Frontmatter: `title`, `summary`, `status`
(`stable | beta | experimental | deprecated`), `category`, `tags`, `order`. Available tags:

| Tag                                           | Renders                                                      |
| --------------------------------------------- | ------------------------------------------------------------ |
| `<Hero id="basic" />`                         | Large preview without code, for the top of the page.         |
| `<Example id="variants" />`                   | Preview with title, description, framework tabs and code.    |
| `<Example id="x" component="card" />`         | A deck of another component (`product` works too).           |
| `<Example id="x" variant="react" hideCode />` | Start on a variant; hide the code panel.                     |
| `<Playground id="playground" />`              | Phase 1: same as `Example`. Phase 2 adds the controls panel. |
| `<PropsTable />`                              | Phase 1: a placeholder in dev, nothing in the build.         |

A component without a docs page gets a generated one that lists its decks.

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

| Command             | What it does                                                                  |
| ------------------- | ----------------------------------------------------------------------------- |
| `showdeck dev`      | Dev server with HMR. `--port` (5173), `--host`, `--open`, `--strictPort`.     |
| `showdeck build`    | Static site in `dist/` (`--outDir`). Drafts and `/dev` routes are left out.   |
| `showdeck preview`  | Serves the built site. `--port` (4173), `--outDir`, `--host`, `--strictPort`. |
| `showdeck tsconfig` | Writes `.showdeck/tsconfig.decks.json`, which lists every deck (see below).   |

Every command accepts `--config <file>` and `--root <dir>`.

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
| `/:product/:component`               | Docs page                                               |
| `/dev/:product/:component/:deck`     | One deck, full size (dev only unless `devRoutesInProd`) |
| `preview.html?p=…&c=…&d=…&v=…`       | The preview document that iframes load                  |
| `/preview/:product/:component/:deck` | Dev alias that redirects to `preview.html`              |

All routes respect `base`.
