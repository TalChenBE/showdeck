import type { DecksMeta } from 'showdeck';

export const decks = {
  '*': { layout: 'padded' },
  Scale: { title: 'Spacing scale' },
  Radius: { title: 'Corner radius', order: 1 },
} satisfies DecksMeta;
