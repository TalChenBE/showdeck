# Showdeck's own site

The Showdeck website, built with Showdeck: a landing page, guides on using, customizing and
extending Showdeck, and **Spark UI**, a tiny sample library that gives every feature something
real to show. Run it from the repository root:

```sh
pnpm site
```

| What                | Where                                                                        |
| ------------------- | ---------------------------------------------------------------------------- |
| The config          | `showdeck.config.ts`                                                         |
| The landing page    | `showdeck/home/`: the `HomePage` slot of the UI adapter in `showdeck/ui.tsx` |
| Header link, footer | `showdeck/ui.tsx`: the `HeaderActions` and `Footer` slots                    |
| The guides          | `guides/*.mdx`, matched by the `pages` option                                |
| A custom plugin     | `showdeck/svg-plugin/`: renders `.decks.svg` files                           |
| Spark UI            | `src/components/`: a React button, a Web Component, SVG icons                |

`pnpm --filter @spark/ui test` renders every example and checks it with axe. The e2e project
`site` builds the site under `/showdeck/` and checks the landing page, every guide and the plugin.
