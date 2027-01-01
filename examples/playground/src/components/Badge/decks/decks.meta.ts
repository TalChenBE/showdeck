import type { DecksMeta } from 'showdeck';

export const decks = {
  Tones: {
    title: 'Tones',
    description: 'Soft by default; solid for the one badge on the screen that must stand out.',
    order: 1,
  },
  Playground: {
    title: 'Playground',
    order: 2,
    controls: {
      children: { type: 'text', default: 'Beta', label: 'Text' },
      tone: {
        type: 'select',
        options: ['neutral', 'brand', 'info', 'success', 'warning', 'danger'],
        default: 'brand',
      },
      solid: { type: 'boolean', default: false },
      dot: { type: 'boolean', default: false },
    },
  },
} satisfies DecksMeta;
