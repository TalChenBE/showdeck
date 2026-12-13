# @demo/library

A stand-in component library that Showdeck is tested against. It is not published.

| Component           | Kind          | Covers                                                                                      |
| ------------------- | ------------- | ------------------------------------------------------------------------------------------- |
| `Button`            | React         | props from a string-literal union, boolean, children, `onClick`                             |
| `Card`              | React         | composition, optional props                                                                 |
| `<demo-toggle>`     | Web Component | boolean attributes, `change` event, default slot, CSS part                                  |
| `<demo-date-input>` | Web Component | string attributes, the `valueAsDate` property, `date-change` event, `label` slot, CSS parts |

Each component folder follows the Showdeck convention: the component, a `*.docs.mdx` page and a
`decks/` folder. `Toggle` has the same deck in all three kinds (`.decks.html`, `.decks.tsx`,
`.decks.ts`). `DateInput` has a draft deck, an html deck with a `*.meta.ts` sidecar, and a helper
file (`_fixtures.ts`) that is not a deck.

`custom-elements.json` is generated with `pnpm cem` and committed.
