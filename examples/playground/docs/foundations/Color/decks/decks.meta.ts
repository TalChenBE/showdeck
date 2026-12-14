import type { DecksMeta } from 'showdeck';

export const decks = {
  '*': { layout: 'padded' },
  Palette: { title: 'Palette', description: 'Tier 1: the raw colors. Hover a step for its token.' },
  Semantic: {
    title: 'Semantic colors',
    description: 'Tier 2: colors by role. Switch the theme: the names stay, the values change.',
    order: 1,
  },
} satisfies DecksMeta;
