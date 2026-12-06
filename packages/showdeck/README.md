# showdeck

The one package you install. It provides:

- `defineConfig` and the public types for `showdeck.config.ts` and decks
- the `showdeck` CLI: `showdeck dev`, `showdeck build`, `showdeck preview` (Phase 1)

```ts
// showdeck.config.ts
import { defineConfig } from 'showdeck';

export default defineConfig({
  title: 'Foundation UI',
  products: [{ id: 'design-system', name: 'Design System', content: 'src/components/**' }],
});
```

```ts
// decks/Playground.decks.tsx
import type { ExampleMeta, ControlsSchema } from 'showdeck';
```

The `@showdeck/*` packages are internal implementation details.
