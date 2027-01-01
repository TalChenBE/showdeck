# Playground: Valence

Valence is a make-believe design system built the **atomic design** way, documented with
Showdeck. Use it to try Showdeck out. Change anything: no test depends on its content.

```bash
pnpm play          # from the repo root: builds the shell, then starts the dev server
```

## What's inside

```text
src/
  components/      one flat folder per component: Button/, FormField/, Header/ ...
  tokens/          tokens.ts (the values), theme.ts and theme.css (CSS variables)
  index.ts         the public API: everything a user imports from '@valence/ui'
docs/
  foundations/     Color, Typography, Spacing and shape, Elevation and motion (docs only)
  pages/           Dashboard, Pricing and Sign-in pages (examples, not exports)
guides/            atomic design, tokens, accessibility, contributing, building with AI
showdeck/          the site: landing page, preview setup, logo
```

Components sit in one flat folder, like Primer, Carbon and MUI do. Their stage (atom, molecule,
organism, template) is the docs page's `category`, not a folder, so a component that grows from
a molecule to an organism doesn't move.

| Stage       | Parts                                                                               |
| ----------- | ----------------------------------------------------------------------------------- |
| Foundations | Color, Typography, Spacing and shape, Elevation and motion                          |
| Atoms       | Avatar, Badge, Button, Icon, Input, Label, Rating (Web Component), Skeleton, Switch |
| Molecules   | Alert, Form field, Persona, Search field, Stat                                      |
| Organisms   | Header, Pricing card, Side navigation, Sign-in form, Team table                     |
| Templates   | Auth template, Dashboard template                                                   |
| Pages       | Dashboard page, Pricing page, Sign-in page                                          |

The landing page (`showdeck/home/`) has a live "zoom out" from token to page.

## How it's wired

- **Tokens** are in `src/tokens/tokens.ts`. `src/tokens/theme.ts` writes them as CSS variables; the Foundations
  docs import the same file for their tables.
- **Stages** come from each docs page's `category`. The product's `categories` in
  `showdeck.config.ts` sets their order in the sidebar.
- **Examples** are the `decks/` folders. Titles, descriptions and controls are in each folder's
  `decks/decks.meta.ts`, so the example files hold only the code a user writes.
- After changing `vl-rating.ts`'s JSDoc, run `pnpm cem` to refresh `custom-elements.json` (the
  Rating API tables).
- `showdeck test` renders every example in light and dark and runs an axe check on each.
