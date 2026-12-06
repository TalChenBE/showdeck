# @showdeck/app

Internal. The two documents the site is made of. The Vite plugin serves them; nothing imports
this package directly.

## `index.html`: the shell

A React app (React Router 7, so React 18.2+ and 19 both work). It renders the products page,
component docs pages (MDX), and the `/dev` pages, all through `useUI()`. Links inside MDX and
the nav are client-side.

Each example is an `<iframe>` that loads `preview.html`. The iframe is used for **isolation**,
not security: a deck's global CSS, custom elements and React root cannot leak into the page or
into another example. Iframes load lazily when near the viewport and size themselves from the
preview's `resize` messages.

## `preview.html`: the preview document

Reads `p`, `c`, `d`, `v`, `theme`, `dir` (and `f`, the frame id) from the query string, runs
`preview.setup`, loads the deck through `virtual:showdeck/loaders` and mounts it with the
renderer for its kind.

`<html data-showdeck-state>` is `loading`, then `ready` or `error`. Tests and tools can wait on it.

It talks to the parent with `postMessage` (types in `@showdeck/core`, every message carries
`source: 'showdeck'`, a version and the frame id; both sides check `event.origin`):

| Direction        | Messages                                                                           |
| ---------------- | ---------------------------------------------------------------------------------- |
| preview → parent | `ready`, `resize { height }`, `event { name, detail }`, `error { message, phase }` |
| parent → preview | `set-props`, `set-env { theme, dir }`, `run-code` (Phase 4)                        |

Opened directly (no parent), the preview works on its own, which is how `/preview/…` URLs work.
