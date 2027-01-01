import type { DecksMeta } from 'showdeck';

export const decks = {
  Gallery: {
    title: 'Every icon',
    description: 'The whole set. Arrows flip in right-to-left pages: switch the direction to see.',
    order: 1,
  },
  Playground: {
    title: 'Playground',
    order: 2,
    controls: {
      name: {
        type: 'select',
        options: [
          'arrow-right',
          'bell',
          'chart',
          'check',
          'home',
          'info',
          'lock',
          'mail',
          'menu',
          'plus',
          'search',
          'settings',
          'sparkle',
          'star',
          'user',
          'users',
          'warning',
          'x',
        ],
        default: 'star',
      },
      size: { type: 'number', min: 12, max: 64, step: 4, default: 32 },
      label: { type: 'text', label: 'Label (for screen readers)' },
    },
  },
} satisfies DecksMeta;
