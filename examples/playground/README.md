# Playground: Valence

Valence is a make-believe design system built the **atomic design** way, documented with
Showdeck. Use it to try Showdeck out. Change anything: no test depends on its content.

```bash
pnpm play          # from the repo root: builds the shell, then starts the dev server
```

## What's inside

| Stage       | Folder             | Parts                                                                               |
| ----------- | ------------------ | ----------------------------------------------------------------------------------- |
| Foundations | `src/foundations/` | Color, Typography, Spacing and shape, Elevation and motion                          |
| Atoms       | `src/atoms/`       | Avatar, Badge, Button, Icon, Input, Label, Rating (Web Component), Skeleton, Switch |
| Molecules   | `src/molecules/`   | Alert, Form field, Persona, Search field, Stat                                      |
| Organisms   | `src/organisms/`   | Header, Pricing card, Side navigation, Sign-in form, Team table                     |
| Templates   | `src/templates/`   | Auth template, Dashboard template                                                   |
| Pages       | `src/pages/`       | Dashboard page, Pricing page, Sign-in page (examples, not exports)                  |

Plus a landing page with a live "zoom out" from token to page (`showdeck/home/`), and guides on
atomic design, tokens, accessibility and contributing (`guides/`).

## How it's wired

- **Tokens** are in `src/tokens.ts`. `src/theme.ts` writes them as CSS variables; the Foundations
  docs import the same file for their tables.
- **Stages** come from each docs page's `category`. The product's `categories` in
  `showdeck.config.ts` sets their order in the sidebar.
- **Examples** are the `decks/` folders. Titles, descriptions and controls are in each folder's
  `decks/decks.meta.ts`, so the example files hold only the code a user writes.
- After changing `vl-rating.ts`'s JSDoc, run `pnpm cem` to refresh `custom-elements.json` (the
  Rating API tables).
- `showdeck test` renders every example in light and dark and runs an axe check on each.
