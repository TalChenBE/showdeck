# @showdeckjs/app

Internal. The two documents the site is made of. The Vite plugin serves them; nothing imports
this package directly.

## The prebuilt shell

The shell is built ahead of time (`pnpm build:shell`, or `pnpm --filter @showdeckjs/app dev` to
watch) into `dist/shell`, with its own production React 19, so the user's React version never
matters to it:

| File                                                                                      | What                                                                 |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `shell.js`, `shell.css`                                                                   | The app and its styles.                                              |
| `ui-default.js`                                                                           | `@showdeckjs/ui-default`, for `virtual:showdeck/ui`.                 |
| `react.js`, `react-dom.js`, `react-dom-client.js`, `jsx-runtime.js`, `jsx-dev-runtime.js` | React 19 as ES modules, for shell-side user code (UI adapters, MDX). |

`virtual:showdeck/*` imports stay external and are served by the Vite plugin. `dist/` is not
committed; the root `test` and `e2e` scripts build it first.

## `index.html`: the shell

A React 19 app (React Router 7). It renders the products page,
component docs pages (MDX), and the `/dev` pages, all through `useUI()`. Links inside MDX and
the nav are client-side.

Each example is an `<iframe>` that loads `preview.html`. The iframe is used for **isolation**,
not security: a deck's global CSS, custom elements and React root cannot leak into the page or
into another example. Iframes load lazily when near the viewport and size themselves from the
preview's `resize` messages.

Phase 2 blocks: `<Playground>` (preview, controls panel, generated code tabs, events panel),
`<PropsTable>` (API tables from `virtual:showdeck/api`). The `/dev` canvas shows a deck's controls
and events too. Control values go to the preview with `set-props`; the preview reports
`event` messages back.

## `preview.html`: the preview document

Plain TypeScript, no React of its own. Reads `p`, `c`, `d`, `v`, `theme`, `dir` (and `f`, the
frame id) from the query string, runs `preview.setup`, loads the deck through
`virtual:showdeck/loaders` and mounts it with the renderer its framework plugin provides
(`virtual:showdeck/renderers`), wrapped in `preview.wrappers[kind]` when configured. It passes
the renderer the deck's bindings (explicit controls over generated ones, with default bindings
from the API) and the event names to forward.

`<html data-showdeck-state>` is `loading`, then `ready` or `error`. Tests and tools can wait on it.

It talks to the parent with `postMessage` (types in `@showdeckjs/core`, every message carries
`source: 'showdeck'`, a version and the frame id; both sides check `event.origin`):

| Direction        | Messages                                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------------------- |
| preview → parent | `ready`, `rendered`, `resize { height }`, `event { name, detail }`, `error { message, phase, line?, column? }` |
| parent → preview | `set-props`, `set-env { theme, dir }`, `run-code { kind, code }`                                               |

With `live=1` the preview is the live editor's runner: after `ready` it waits for `run-code`,
turns the code into a deck module with the kind's live transform, mounts it and sends
`rendered`. One run per document: the shell loads a new iframe for every run
(`shell/live/LiveRunner.tsx`), keeping the previous one on screen until the new one renders.

Opened directly (no parent), the preview works on its own, which is how `/preview/…` URLs work.
