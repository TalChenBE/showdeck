# @showdeckjs/react-plugin

Showdeck framework plugin for React decks (`*.decks.tsx`). One package for React 18.2+ and 19:
previews use **your project's** React, whatever its version. The Showdeck site itself runs on
its own prebuilt React 19 and never shares it with your code (see "Two Reacts" in the
`showdeck` README).

```ts
// showdeck.config.ts
import { defineConfig } from 'showdeck';
import { react } from '@showdeckjs/react-plugin';

export default defineConfig({
  plugins: [react()],
  products: [{ id: 'ds', title: 'Design system', content: 'src' }],
  preview: { wrappers: { react: './showdeck/Providers.tsx' } }, // optional
});
```

Peer dependencies: `react` and `react-dom` `^18.2.0 || ^19.0.0`, `vite`.

## Decks

```tsx
// Basic.decks.tsx
import { Button } from '../Button.tsx';

export default function Basic(props: { label: string }) {
  return <Button>{props.label}</Button>;
}
```

```ts
// decks.meta.ts: titles and controls of every deck in this folder
import type { DecksMeta } from 'showdeck';

export const decks = {
  Basic: { title: 'Basic', controls: { label: { type: 'text', default: 'Save' } } },
} satisfies DecksMeta;
```

Control values arrive as props. The deck file is what the site shows, so it holds only the code a
user would write. Decks are left out of Fast Refresh: editing one remounts its previews.
Components the decks import keep Fast Refresh.

## Controls, API and events

Control values arrive as props. A `slot` binding maps the default slot to `children` and a named
slot to the prop of that name (`toReactProps`).

The plugin extracts the props of the React component in each component folder with
react-docgen-typescript and the product's `metadata.tsconfig` (else the project's tsconfig.json):
the component named after the folder, else the only one. Props inherited from `node_modules`
types (DOM attributes) are left out. The result feeds `<PropsTable>` and auto controls.

`on*` function props in the API (and in `meta.events`) are passed to the deck as functions that
report their calls to the events panel; a deck that spreads its props onto the component gets
them for free. Other event names are caught as DOM events.

## Wrapper

`preview.wrappers.react` names a module whose default export wraps every React deck, e.g. your
theme provider. It gets `{ theme, dir, children }` (`PreviewWrapperProps` from
`@showdeckjs/core`) and re-renders when the theme or direction changes.

## What it adds to Vite

- `@vitejs/plugin-react`, with Fast Refresh off for decks, `node_modules` and site-side modules.
- `resolve.dedupe` for `react` and `react-dom`, so the renderer, decks and your design system
  share one copy.
- React's entries in `optimizeDeps`.

The preview's `<html>` gets `data-showdeck-react="<version>"`, handy for tests.

`ReactDeckModule` is the type of a deck module.
