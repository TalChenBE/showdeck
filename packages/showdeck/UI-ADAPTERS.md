# Bringing your design system into Showdeck

The Showdeck site (navigation, docs pages, controls, search) draws every piece of UI through one
object, the **UI adapter**. The default adapter is neutral on purpose. Replace any part of it
with your own components, and map the site's colors and fonts to your tokens, without touching
Showdeck itself.

There are two levers, and most teams use both:

| Lever   | Config option | Changes                                                       |
| ------- | ------------- | ------------------------------------------------------------- |
| Tokens  | `tokens`      | Colors, fonts, sizes, radii of everything, via CSS variables. |
| Adapter | `ui`          | Which React component renders a button, tabs, a table, …      |

## 1. Map the tokens

The site's CSS reads only `--sd-*` custom properties. Point them at yours in a CSS file:

```css
/* showdeck/tokens.css */
[data-sd-theme] {
  --sd-font-sans: var(--acme-font-body);
  --sd-font-mono: var(--acme-font-code);
  --sd-radius-md: var(--acme-radius-2);
}
[data-sd-theme='light'] {
  --sd-color-accent: var(--acme-purple-600);
  --sd-color-accent-text: #fff;
  --sd-color-focus: var(--acme-purple-400);
}
[data-sd-theme='dark'] {
  --sd-color-accent: var(--acme-purple-300);
  --sd-color-accent-text: var(--acme-gray-950);
}
```

```ts
// showdeck.config.ts
export default defineConfig({
  // …
  tokens: './showdeck/tokens.css',
});
```

The site switches light and dark with `data-sd-theme` on `<html>`, so define both sets (or let
the dark one fall back to your own dark-mode variables). The tokens:

- **Colors:** `bg`, `surface`, `surface-raised`, `text`, `muted`, `border`, `accent`,
  `accent-text`, `accent-bg` (a tint, behind the selected page), `focus`, `code-bg`, and `info`, `success`, `warning`, `danger`, `neutral` with a
  `-bg` variant each (all as `--sd-color-…`).
- **Type:** `--sd-font-sans`, `--sd-font-mono`, `--sd-font-size-xs` … `-2xl`, `--sd-line-height`.
- **Space and shape:** `--sd-space-1` … `-8`, `--sd-radius-sm|md|lg`, `--sd-shadow-sm|md`,
  `--sd-sidebar-width`.

Tokens are often enough. Previews are separate documents: your components there get your
styles from `preview.setup`, not from these tokens.

## 2. Replace components

```ts
// showdeck.config.ts
export default defineConfig({
  // …
  ui: './showdeck/ui.tsx',
});
```

The module default-exports a `ShowdeckUIAdapter`, a partial `ShowdeckUI`: whatever you leave out
stays the default.

```tsx
// showdeck/ui.tsx
import type { ShowdeckUIAdapter } from 'showdeck';
import { Button, Tabs, Tab } from '@acme/react';

const ui: ShowdeckUIAdapter = {
  Button: ({ variant = 'secondary', onClick, children }) => (
    <Button appearance={variant === 'ghost' ? 'subtle' : variant} onClick={onClick}>
      {children}
    </Button>
  ),
  Tabs: ({ items, value, onChange, label }) => (
    <Tabs aria-label={label} selected={value} onSelect={onChange}>
      {items.map((item) => (
        <Tab key={item.id} id={item.id}>
          {item.label}
        </Tab>
      ))}
    </Tabs>
  ),
};

export default ui;
```

A complete, tested example is `fixtures/html-only/showdeck/ui.tsx` in the Showdeck repository: a
Web Components project (no React installed, only `@types/react`) whose adapter replaces `Button`
and `Tabs`.

### Where the adapter runs

In the site, on the **site's own React 19**, not your project's. This matters in three ways:

- Your project can be on React 18 (or have no React): the adapter still works. A component
  library you import into the adapter renders on React 19, so it must support it.
- Install `@types/react` for type checking if your project has no React.
- Packages the adapter imports must ship ES modules (`showdeck dev` names a CommonJS one).

### The contract

Each component gets the props below (types in `ShowdeckUI` from `showdeck`). Keep the
accessibility behavior: the site's keyboard and screen reader support depends on it, and the
axe checks in your CI will catch most regressions.

| Component                                      | Props                                                                | Must keep                                                                                                                                                                                                                                                |
| ---------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppShell`                                     | `header`, `sidebar?`, `path?`, `children`                            | Landmarks (`header`, `nav`, `main`), a skip link to `main`. On narrow screens, fold the sidebar behind a Menu button (`aria-expanded`, `aria-controls`) and close it when `path` changes.                                                                |
| `Card`                                         | `title?`, `href?`, `children?`                                       | `title` as a heading; with `href`, the title is the link (children may hold previews: keep them out of the link).                                                                                                                                        |
| `NavTree`                                      | `items`, `activeId?`, `onSelect`, `label?`                           | `aria-label={label}`, `aria-current="page"` on the active item, items with `href` as links.                                                                                                                                                              |
| `Tabs`                                         | `items`, `value`, `onChange`, `label?`                               | `role="tablist"` named by `label`, `role="tab"` with `aria-selected`, arrow keys (reading direction).                                                                                                                                                    |
| `Link`                                         | `href`, `children`                                                   | A plain `<a href>`: the site turns clicks into client-side navigation.                                                                                                                                                                                   |
| `Button`                                       | `variant?` (`primary`, `secondary`, `ghost`), `onClick?`, `children` | A `<button type="button">`.                                                                                                                                                                                                                              |
| `IconButton`                                   | `icon`, `label`, `onClick?`                                          | `aria-label={label}`. `icon` is one of `IconName`.                                                                                                                                                                                                       |
| `Switch`, `Select`, `TextField`, `NumberField` | `value`/`checked`, `onChange`, `label`, …                            | A visible label tied to the input (`getByLabel(label)` must find it).                                                                                                                                                                                    |
| `Badge`                                        | `tone`, `children`                                                   | Text that reads on its own (not color only).                                                                                                                                                                                                             |
| `Table`                                        | `columns`, `rows`, `label?`                                          | A real `<table>` with header cells; `label` as its caption.                                                                                                                                                                                              |
| `Callout`                                      | `tone`, `children`                                                   | `role="alert"` for `danger` is fine; don't steal focus.                                                                                                                                                                                                  |
| `Tooltip`                                      | `content`, `children`                                                | Shown on focus as well as hover.                                                                                                                                                                                                                         |
| `CodeBlock`                                    | `code`, `language?`, `label?`, `title?`, `actions?`, `children?`     | Monospace, scrollable, `label` as its accessible name. Show `title` as a heading and render `actions` (the Copy button) in a header. `children` is `code` already highlighted: render it in place of `code` to get syntax colors (`--sd-code-*` tokens). |
| `Dialog`                                       | `open`, `onClose`, `label`, `children`                               | Modal: focus moves in and is trapped, Escape calls `onClose`, focus returns after.                                                                                                                                                                       |

Use logical CSS (`margin-inline-start`, `inset-inline-end`) so the site works right to left.

### Layout slots

Three optional members add to or replace parts of the page frame. The default adapter has none.

| Slot            | Where it goes                                                    |
| --------------- | ---------------------------------------------------------------- |
| `HeaderActions` | In the header, before search: a GitHub link, a version menu.     |
| `Footer`        | Below the content of every page.                                 |
| `HomePage`      | Replaces the home page's content; the header and the frame stay. |

```tsx
const ui: ShowdeckUIAdapter = {
  HeaderActions: () => <a href="https://github.com/acme/ui">GitHub</a>,
  Footer: () => <p>© Acme. Released under the MIT license.</p>,
};
```

Each slot gets `blocks`, the site's own blocks, so a custom page looks like the rest of the site:
`blocks.Code` draws code as docs pages do (highlighting, file name, Copy, folding), and
`blocks.Example` shows a deck like `<Example>` in MDX.

```tsx
import type { SlotProps } from 'showdeck';
import source from '../src/Button.tsx?raw';

export function HomePage({ blocks }: SlotProps) {
  return (
    <main>
      <h1>Acme UI</h1>
      <blocks.Example product="acme" component="button" id="basic" />
      <blocks.Code code={source} language="tsx" title="Button.tsx" />
    </main>
  );
}
```

## 3. Replace MDX blocks (optional)

Docs pages use blocks built on the adapter: `Hero`, `Example`, `Playground`, `PropsTable`,
`StatusBadge`, `UseCase`, `DoDont` (`Do`, `Dont`), `FeatureGrid` (`Feature`), `Code`, the content
blocks, plus `a`, `pre`, `table`, `h2`, `h3`. To swap one, or add your own tags, export a map:

```ts
// showdeck.config.ts
mdxComponents: './showdeck/mdx.tsx',
```

```tsx
// showdeck/mdx.tsx
import { Banner } from '@acme/react';

export default {
  // <Note> in any docs page
  Note: ({ children }: { children: React.ReactNode }) => <Banner kind="info">{children}</Banner>,
};
```

## Checklist

- [ ] `tokens` maps colors, fonts and radii, for light and dark.
- [ ] Adapter components keep the contract above.
- [ ] `showdeck build` and your axe checks pass.
- [ ] The site reads well with `dir="rtl"` if your users need it.
