# @showdeck/react-plugin

Showdeck framework plugin for React decks (`*.decks.tsx`). One package for React 18.2+ and 19:
previews use **your project's** React, whatever its version. The Showdeck site itself runs on
its own prebuilt React 19 and never shares it with your code (see "Two Reacts" in the
`showdeck` README).

```ts
// showdeck.config.ts
import { defineConfig } from 'showdeck';
import { react } from '@showdeck/react-plugin';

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

export const meta = { title: 'Basic' };
export const controls = { label: { type: 'text', default: 'Save' } };

export default function Basic(props: { label: string }) {
  return <Button>{props.label}</Button>;
}
```

Control values arrive as props. `meta` and `controls` must be plain literals (they are read
statically). Because decks export them next to the component, decks are left out of Fast
Refresh: editing one remounts its previews. Components the decks import keep Fast Refresh.

## Wrapper

`preview.wrappers.react` names a module whose default export wraps every React deck, e.g. your
theme provider. It gets `{ theme, dir, children }` (`PreviewWrapperProps` from
`@showdeck/core`) and re-renders when the theme or direction changes.

## What it adds to Vite

- `@vitejs/plugin-react`, with Fast Refresh off for decks, `node_modules` and site-side modules.
- `resolve.dedupe` for `react` and `react-dom`, so the renderer, decks and your design system
  share one copy.
- React's entries in `optimizeDeps`.

The preview's `<html>` gets `data-showdeck-react="<version>"`, handy for tests.

`ReactDeckModule` is the type of a deck module.
