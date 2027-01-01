# Showdeck

One tool to build components and to show them off. Developers work against the same example files
(**decks**) that the public showcase displays. Frameworks are plugins: `@showdeckjs/html-plugin`
(Web Components, plain HTML and TypeScript) and `@showdeckjs/react-plugin` (React 18 and 19).

See `PLAN.md` for the implementation plan and the decisions taken on top of the design spec.

## Status

| Phase | Scope                                              | Status |
| ----- | -------------------------------------------------- | ------ |
| 0     | Workspace, tooling, fixture library, config schema | done   |
| 1     | Discovery, previews, dev mode, docs pages          | done   |
| 1.5   | Framework plugins, prebuilt shell                  | done   |
| 2     | Controls and API tables                            | done   |
| 3     | Live editing                                       | done   |
| 4     | Product layer, search, production build            | done   |
| 5     | `create-showdeck`, adapter guide                   | done   |
| 6     | npm packages, releases, docs on GitHub Pages       | done   |

## Layout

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
fixtures/
  demo-library/      # 2 React + 2 Web Components, the main test bed
  react18/           # a React 18 project (the shell stays on React 19)
  html-only/         # Web Components only, no React installed
examples/
  playground/        # a make-believe library to try things on: `pnpm play`
  site/              # Showdeck's own website, built with Showdeck: `pnpm site`
e2e/                 # Playwright tests against the fixtures, in dev and build
```

## Development

Requires Node 22.12+ and pnpm 10. (Node 22.12-22.17 runs the TypeScript sources with `--experimental-strip-types`, which `.npmrc` and the CLIs pass for you.)

```sh
pnpm install
pnpm lint        # eslint, prettier, logical-CSS check
pnpm typecheck
pnpm test        # builds the shell, then vitest
pnpm e2e         # builds the shell, then playwright
```

Packages are consumed from source (`exports` point at `src/*.ts`), with one exception: the shell
is prebuilt with its own React (`pnpm build:shell`, or `pnpm --filter @showdeckjs/app dev` to
rebuild on change). `pnpm test` and `pnpm e2e` build it first; to run a fixture's `showdeck dev`
by hand, run `pnpm build:shell` once.

## Publishing

npm users get compiled packages. `pnpm build` builds the shell, then each published package into
its `dist/` (JavaScript and `.d.ts`); `publishConfig.exports` points npm at `dist/`, while the
repo keeps using `src/`. To check the packages the way users get them:

```sh
pnpm build
cd e2e && node scripts/pack-test.ts   # packs, installs in a fresh project, opens every page
```

Releases use [Changesets](https://github.com/changesets/changesets). All published packages share
one version.

1. With your change, run `pnpm changeset`, pick the bump (patch, minor, major) and describe the
   change for users. Commit the file it writes in `.changeset/`.
2. When that reaches `main`, the Release workflow opens a "Version packages" pull request that
   bumps the versions and writes the changelogs.
3. Merging that pull request publishes to npm. The workflow needs an `NPM_TOKEN` repository
   secret.

## Docs site

The Pages workflow builds Showdeck's own site (`examples/site`) and the Valence playground
(`examples/playground`, under `/playground/`) on every push to `main`, and publishes them to
GitHub Pages.

## License

[MIT](LICENSE)
