# @showdeck/html-plugin

Showdeck framework plugin for decks without a framework: plain HTML and plain TypeScript. Use it
for Web Components, vanilla CSS libraries, or anything that renders into the DOM itself. No
React is loaded in these previews.

```ts
// showdeck.config.ts
import { defineConfig } from 'showdeck';
import { html } from '@showdeck/html-plugin';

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
// Basic.meta.ts
import type { DeckMeta, ControlsSchema } from 'showdeck';
export const meta: DeckMeta = { title: 'Basic' };
export const controls: ControlsSchema = {
  variant: { type: 'select', options: ['primary', 'secondary'], bind: 'attr' },
};
```

Controls apply to the **target**: the element with `data-showdeck-target`, else the first custom
element. `bind` is `prop` (default, a property), `attr` (an attribute; booleans toggle it) or
`slot` (text content of the default or a named slot).

## `.decks.ts`

A function that renders into the mount element and may return a cleanup (or a promise of one).
`meta` and `controls` are exported from the deck itself.

```ts
import type { DomDeckModule } from '@showdeck/html-plugin';
import { mountCounter } from '../counter.ts';

export const meta = { title: 'Basic' };

const deck: DomDeckModule['default'] = (mount, props) => {
  const counter = mountCounter(mount, props);
  return () => counter.destroy();
};
export default deck;

// Optional: apply new control values in place instead of re-running the deck.
export function update(props: Record<string, unknown>) {}
```

Without `update`, a controls change runs the cleanup and the deck again.

## Exports

| Export                                                         | Where it runs | What                                                               |
| -------------------------------------------------------------- | ------------- | ------------------------------------------------------------------ |
| `html(options?)`, default export                               | config (Node) | The plugin.                                                        |
| `HtmlDeckModule`, `DomDeckModule`, `DomDeckResult`             | types         | Deck module shapes.                                                |
| `splitHtmlDeck(source)`                                        | Node          | Splits a deck into markup and scripts (what the Vite plugin uses). |
| `@showdeck/html-plugin/target`: `findTarget`, `applyToElement` | browser       | Target lookup and control bindings, for custom renderers.          |
