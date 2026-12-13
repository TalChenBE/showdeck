# Playground: Acme UI

A make-believe component library documented with Showdeck, for trying Showdeck out. No test
depends on it: change anything.

```bash
pnpm play          # from the repo root: builds the shell, then starts the dev server
```

| Component | Kind          | What it shows                                                         |
| --------- | ------------- | --------------------------------------------------------------------- |
| Badge     | React         | Examples, a playground with controls, do/don't, usage, props table    |
| Alert     | React         | A stateful example you can change live (press **Edit**)               |
| Rating    | Web Component | React, HTML and TypeScript tabs per example, controls, the API tables |

It was set up the way a new user would: `create-showdeck` added the config, scripts and
dependencies, then the sample was replaced with these components.

- Add a component: a folder in `src/components/` with the component, a `decks/` folder of
  examples and a `Name.docs.mdx` page.
- Titles, descriptions and controls of a folder's examples are in its `decks/decks.meta.ts`, so
  the example files hold only the code a user writes.
- After changing `acme-rating.ts`'s JSDoc, run `pnpm cem` to refresh `custom-elements.json` (the
  Rating API tables).
- Site settings are in `showdeck.config.ts`; the tokens (light and dark) in `src/theme.css`.
