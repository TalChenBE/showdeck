# Showdeck

One tool to build components and to show them off. Developers work against the same example files
(**decks**) that the public showcase displays. Web Components and React are both first class.

See `PLAN.md` for the implementation plan and the decisions taken on top of the design spec.

## Status

| Phase | Scope                                              | Status |
| ----- | -------------------------------------------------- | ------ |
| 0     | Workspace, tooling, fixture library, config schema | done   |
| 1     | Discovery, previews, dev mode, docs pages          | next   |
| 2     | Controls and API tables                            |        |
| 3     | Live editing                                       |        |
| 4     | Product layer, search, production build            |        |
| 5     | `create-showdeck`, adapter guide                   |        |

## Layout

```
packages/
  showdeck/          # the package users install: CLI + defineConfig
  core/              # types, config schema, id rules, bridge types
  vite-plugin/       # discovery, virtual modules, MDX, metadata
  renderers/         # html, react and dom adapters
  app/               # React site shell + preview document
  ui-default/        # default UI adapter
  live/              # live editor
  create-showdeck/   # scaffolding CLI
fixtures/demo-library/  # 2 React + 2 Web Components, the test bed
e2e/                    # Playwright tests against the fixture
```

## Development

Requires Node 22.12+ and pnpm 10.

```sh
pnpm install
pnpm lint        # eslint, prettier, logical-CSS check
pnpm typecheck
pnpm test        # vitest
pnpm e2e         # playwright
```

Packages are consumed from source (`exports` point at `src/*.ts`), so there is no build step in
development. Publishable builds come with packaging in Phase 5.
