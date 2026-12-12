# create-showdeck

Adds Showdeck to an existing package or monorepo.

```sh
pnpm create showdeck            # in the package (or monorepo root)
npm create showdeck -- ./my-lib --framework react
```

| Option                    | Default                                                                     |
| ------------------------- | --------------------------------------------------------------------------- |
| `[dir]`                   | The current folder.                                                         |
| `--framework react\|html` | Detected: `react` when React is a dependency, else `html`. Repeat for both. |
| `--version <range>`       | `^0.1.0`, for `showdeck` and the plugins.                                   |

What it does, never overwriting a file:

1. **Detects the layout.** A `pnpm-workspace.yaml` or `workspaces` in package.json means a
   monorepo: one product per workspace package with a `src` folder (`<pkg>/src/components/**`),
   and the config goes at the root. Otherwise one product, `src/components/**`.
2. Writes `showdeck.config.ts` with the framework plugin(s), in Prettier's single-quote style. The
   site is named after the package, scope included (`@acme/ui` → `Acme UI`; a monorepo root's
   `-monorepo` is dropped), products after their package (`ui-kit` → `UI Kit`).
3. Writes a sample component, `Hello`, into the first product: a React component with a deck,
   or a custom element with an html deck and `showdeck/preview-setup.ts` that registers it; the
   deck's title and controls in `decks/decks.meta.ts`. Each with a docs page.
4. Adds `docs:dev`, `docs:build` and `docs:preview` scripts and the devDependencies (existing
   ones are kept), and `.showdeck` to `.gitignore` when there is one.

Then install and run `docs:dev`.

## API

```ts
import { scaffold } from 'create-showdeck';

const result = scaffold({ dir: '/path/to/pkg', frameworks: ['react'], version: '^0.1.0' });
// { layout, frameworks, products, written, skipped, scripts }
```

`workspaceGlobs(dir)`, `workspacePackages(dir, globs)`, `detectFrameworks(packageJsons)` and
`productId(name, fallback)` are exported for tools that need the same detection.
