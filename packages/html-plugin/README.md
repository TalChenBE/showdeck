# @showdeckjs/html-plugin

Showdeck framework plugin for decks without a framework: plain HTML and plain TypeScript. Use it
for Web Components, vanilla CSS libraries, or anything that renders into the DOM itself. No
React is loaded in these previews.

```ts
// showdeck.config.ts
import { defineConfig } from 'showdeck';
import { html } from '@showdeckjs/html-plugin';

export default defineConfig({
  plugins: [html()],
  products: [{ id: 'ds', title: 'Design system', content: 'src' }],
});
```

| Kind   | File           | Tab        | Code panel |
| ------ | -------------- | ---------- | ---------- |
| `html` | `*.decks.html` | HTML       | `html`     |
| `dom`  | `*.decks.ts`   | TypeScript | `ts`       |

Options: `html({ ts: false })` handles only `.decks.html`, leaving `.decks.ts` to another plugin.

## `.decks.html`

Markup, plus optional `<script type="module">` tags. Each script becomes its own module, so
relative imports resolve and hot-update normally. HTML can't export values, so `meta` and
`controls` live in a sidecar next to the deck: `Basic.decks.html` → `Basic.meta.ts`.

```html
<!-- Basic.decks.html -->
<my-button variant="primary">Save</my-button>
<script type="module">
  import '../my-button.ts';
</script>
```

```ts
// decks.meta.ts: titles and controls of every deck in this folder
import type { DecksMeta } from 'showdeck';

export const decks = {
  Basic: {
    title: 'Basic',
    controls: {
      variant: { type: 'select', options: ['primary', 'secondary'], bind: 'attr' },
    },
  },
} satisfies DecksMeta;
```

Controls apply to the **target**: the element with `data-showdeck-target`, else the first custom
element. `bind` is `prop` (default, a property), `attr` (an attribute; booleans toggle it) or
`slot` (text content of the default or a named slot).

## `.decks.ts`

A function that renders into the mount element and may return a cleanup (or a promise of one).
Its title and controls go in the folder's `decks.meta.ts`, as for html decks.

```ts
import type { DomDeckModule } from '@showdeckjs/html-plugin';
import { mountCounter } from '../counter.ts';

const deck: DomDeckModule['default'] = (mount, props) => {
  const counter = mountCounter(mount, props);
  return () => counter.destroy();
};
export default deck;

// Optional: apply new control values in place instead of re-running the deck.
export function update(props: Record<string, unknown>) {}
```

Without `update`, a controls change runs the cleanup and the deck again.

## Component API

The plugin reads the product's Custom Elements Manifest: `metadata.cem` in the config, or the
`customElements` field of the project's package.json. A component folder gets the custom element
declared in a module inside it. Attributes, public properties without an attribute, events,
slots, CSS parts and CSS custom properties feed `<PropsTable>`, auto controls and the events
panel.

`metadata.cemAnalyze: true` (or `{ globs: [...] }`) keeps the manifest current while
`showdeck dev` runs, with the project's own `@custom-elements-manifest/analyzer` in watch mode.

Events listed in the API or in `meta.events` are caught on the deck's mount element (in the
capture phase, so events that don't bubble are caught too) and shown in the events panel.

## Exports

| Export                                                           | Where it runs | What                                                               |
| ---------------------------------------------------------------- | ------------- | ------------------------------------------------------------------ |
| `html(options?)`, default export                                 | config (Node) | The plugin.                                                        |
| `HtmlDeckModule`, `DomDeckModule`, `DomDeckResult`               | types         | Deck module shapes.                                                |
| `splitHtmlDeck(source)`                                          | Node          | Splits a deck into markup and scripts (what the Vite plugin uses). |
| `extractCemApis(request)`, `apiFromDeclaration(decl)`            | Node          | The `api` hook, and the normalization of one CEM declaration.      |
| `@showdeckjs/html-plugin/target`: `findTarget`, `applyToElement` | browser       | Target lookup and control bindings, for custom renderers.          |
