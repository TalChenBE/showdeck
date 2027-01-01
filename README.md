<div align="center">

<img src=".github/assets/logo.svg" alt="" width="88" height="88" />

# Showdeck

### Your components, shown as they are.

Showdeck turns the example files you already write into a fast, searchable docs site:<br />
live previews, playgrounds, framework tabs and guides. **No stories to maintain.**

[![npm](https://img.shields.io/npm/v/showdeck?color=7c3aed&label=npm)](https://www.npmjs.com/package/showdeck)
[![CI](https://github.com/TalChenBE/showdeck/actions/workflows/ci.yml/badge.svg)](https://github.com/TalChenBE/showdeck/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-7c3aed)](LICENSE)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)

🌐 **[talchenbe.github.io/showdeck](https://talchenbe.github.io/showdeck/)**

[**Website**](https://talchenbe.github.io/showdeck/) ·
[**Quick start**](https://talchenbe.github.io/showdeck/pages/getting-started) ·
[**Live demo**](https://talchenbe.github.io/showdeck/playground/) ·
[**npm**](https://www.npmjs.com/package/showdeck)

<br />

<a href="https://talchenbe.github.io/showdeck/"><img src=".github/assets/site-home.png" alt="The Showdeck docs site: a hero with a live button preview above the example file that renders it" width="880" /></a>

</div>

<br />

## Install

Add Showdeck to the package (or monorepo) that holds your components:

```sh
npm create showdeck
npm install
npm run docs:dev
```

That's it. `create-showdeck` detects React and monorepos, writes `showdeck.config.ts`, the scripts
and a sample component, and never overwrites a file. It works the same with `pnpm create showdeck`
and `yarn create showdeck`.

<details>
<summary><b>Prefer to set it up by hand?</b></summary>

<br />

```sh
npm install -D showdeck @showdeckjs/react-plugin   # React examples
npm install -D @showdeckjs/html-plugin              # HTML, TypeScript and Web Components
```

```ts
// showdeck.config.ts
import react from '@showdeckjs/react-plugin';
import { defineConfig } from 'showdeck';

export default defineConfig({
  title: 'Acme UI',
  plugins: [react()],
  products: [{ id: 'acme', name: 'Acme UI', content: 'src/components/**' }],
});
```

Then run `npx showdeck dev`. Needs **Node 22.12+** and **Vite 8**.

</details>

## How it works

**1. Write an example**, the way a user of your component would. That's a _deck_:

```tsx
// src/components/Button/decks/Variants.decks.tsx
import { Button } from '../Button';

export default function Variants() {
  return (
    <>
      <Button>Save changes</Button>
      <Button variant="secondary">Cancel</Button>
    </>
  );
}
```

**2. Describe it next to it**, if you like: titles, order and controls live in `decks.meta.ts`, so
the example file stays clean.

```ts
// src/components/Button/decks/decks.meta.ts
import type { DecksMeta } from 'showdeck';

export const decks = {
  Variants: { title: 'Variants', order: 1 },
  Playground: {
    controls: {
      variant: { type: 'radio', options: ['primary', 'secondary', 'ghost'], default: 'primary' },
      loading: { type: 'boolean', default: false },
    },
  },
} satisfies DecksMeta;
```

**3. Get a page.** Every component gets one, with the live preview, the exact code, a props table
read from your types, and a playground. Add an `.mdx` file when you want to write more.

<div align="center">
<img src=".github/assets/component-page.png" alt="A component page for Button: a live preview, usage cards, variants and the on-this-page navigation" width="880" />
</div>

## Features

<table>
  <tr>
    <td width="33%" valign="top">
      <h4>📄 The code is the file</h4>
      What the site shows and copies is your example file, byte for byte. If the example works, the
      code readers copy works.
    </td>
    <td width="33%" valign="top">
      <h4>🎛️ Playgrounds</h4>
      Typed controls (text, number, select, radio, boolean, color, date, JSON) with groups and conditions,
      plus an events panel.
    </td>
    <td width="33%" valign="top">
      <h4>✍️ Live editing</h4>
      Readers edit any example in the browser and see it run. Share the result as a link.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>🧩 Every framework</h4>
      React 18 and 19, Web Components, plain HTML and TypeScript, side by side as tabs. Other
      frameworks are a plugin away.
    </td>
    <td valign="top">
      <h4>⚛️ Your React stays yours</h4>
      The site brings its own React. Your project can be on React 18, 19, or none, and Showdeck
      never forces an upgrade.
    </td>
    <td valign="top">
      <h4>📚 Docs and guides</h4>
      MDX pages with tabs, steps, callouts, props and token tables. Full-text search is built in.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>♿ Accessible, and checked</h4>
      The site is tested with axe, and <code>showdeck test</code> checks every one of your examples
      too.
    </td>
    <td valign="top">
      <h4>🤖 Ready for AI tools</h4>
      Every page is also Markdown, with an <code>llms.txt</code> index, so coding assistants can
      read your design system.
    </td>
    <td valign="top">
      <h4>🎨 Your brand</h4>
      Logo, accent color, font and theme presets, light and dark. Accent colors are adjusted to
      reach 4.5:1 contrast.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>⚡ Built on Vite</h4>
      Instant updates while you work. A plain Vite plugin underneath, so your aliases and setup
      just work.
    </td>
    <td valign="top">
      <h4>📦 Static output</h4>
      <code>showdeck build</code> writes a static site. Host it anywhere: GitHub Pages, Netlify, a
      bucket.
    </td>
    <td valign="top">
      <h4>🔌 Open ends</h4>
      One config file. Anything more is a plugin, a UI adapter or an MDX component, using the same
      interfaces as the built-in parts.
    </td>
  </tr>
</table>

## Dev mode

Every example, on its own, with theme, direction, viewport and background switches, and its
controls. It's where you build the component, and it's the same file the docs show.

<div align="center">
<img src=".github/assets/dev-mode.png" alt="Dev mode in dark theme: the Button playground with theme, direction and viewport switches above its controls" width="880" />
</div>

## See it live

- 🌐 **[Showdeck docs](https://talchenbe.github.io/showdeck/)**: the Showdeck website, built with
  Showdeck.
- ⚛️ **[Valence](https://talchenbe.github.io/showdeck/playground/)**: a demo design system built
  the atomic way, with foundations, 9 atoms, 5 molecules, 5 organisms and whole pages.

## Commands

| Command            | What it does                                                      |
| ------------------ | ----------------------------------------------------------------- |
| `showdeck dev`     | Starts the docs site and dev mode, with instant updates.          |
| `showdeck build`   | Builds the static site (`--base /docs/` to host it below a path). |
| `showdeck preview` | Serves the built site to check it before you deploy.              |
| `showdeck test`    | Opens every example in a browser and checks it with axe.          |

## Packages

You install `showdeck` and one plugin per kind of example. The rest comes along.

| Package                                             | What it is                                                        |
| --------------------------------------------------- | ----------------------------------------------------------------- |
| [`showdeck`](packages/showdeck)                     | The CLI and `defineConfig`. The one you install.                  |
| [`create-showdeck`](packages/create-showdeck)       | Adds Showdeck to a project: `npm create showdeck`.                |
| [`@showdeckjs/react-plugin`](packages/react-plugin) | React 18 and 19 examples (`.decks.tsx`).                          |
| [`@showdeckjs/html-plugin`](packages/html-plugin)   | HTML, TypeScript and Web Components (`.decks.html`, `.decks.ts`). |
| `@showdeckjs/core`, `vite-plugin`, `app`, `live`    | Internal parts, installed for you.                                |

## Contributing

Showdeck is a pnpm workspace. You need Node 22.12+ and pnpm 10.

```sh
pnpm install
pnpm play        # the Valence demo, to try things on
pnpm site        # the Showdeck website
pnpm lint        # eslint, prettier, logical-CSS check
pnpm typecheck
pnpm test        # unit tests (builds the shell first)
pnpm e2e         # Playwright tests against the fixtures
```

<details>
<summary><b>Repository layout</b></summary>

```
packages/
  showdeck/          # the package users install: CLI + defineConfig
  core/              # types, config schema, id rules, bridge types
  vite-plugin/       # discovery, virtual modules, MDX, metadata
  html-plugin/       # framework plugin: .decks.html and .decks.ts
  react-plugin/      # framework plugin: .decks.tsx (React 18.2+ and 19)
  app/               # site shell (prebuilt, own React) + preview document
  ui-default/        # default UI adapter
  live/              # live editor
  create-showdeck/   # scaffolding CLI
fixtures/            # demo-library, react18, html-only: the e2e test beds
examples/
  playground/        # Valence, the demo design system: `pnpm play`
  site/              # Showdeck's own website: `pnpm site`
e2e/                 # Playwright tests, in dev and build
```

Packages run from source in the repo (`exports` point at `src/*.ts`). The one exception is the
shell, prebuilt with its own React: `pnpm build:shell`, or `pnpm --filter @showdeckjs/app dev` to
rebuild on change.

</details>

<details>
<summary><b>Releasing</b></summary>

npm users get compiled packages: `pnpm build` writes each one's `dist/`, and
`publishConfig.exports` points npm at it. To check them the way users get them:

```sh
pnpm build
cd e2e && node scripts/pack-test.ts   # packs, installs in a fresh project, opens every page
```

Releases use [Changesets](https://github.com/changesets/changesets), and all packages share one
version.

1. With your change, run `pnpm changeset`, pick the bump and describe it for users.
2. On `main`, the Release workflow opens a "Version packages" pull request with the new versions
   and changelogs.
3. Merging it publishes to npm.

Publishing uses npm [trusted publishing](https://docs.npmjs.com/trusted-publishers): there is no npm
token. Each package on npmjs.com trusts this repository's `release.yml` workflow, and every
version gets a provenance statement. A new package has to be published once by hand before it can
be set up that way.

The Pages workflow publishes the Showdeck website and the Valence demo on every push to `main`.

</details>

## License

[MIT](LICENSE) © TalChenBE
