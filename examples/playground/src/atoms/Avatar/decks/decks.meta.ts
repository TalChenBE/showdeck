import type { DecksMeta } from 'showdeck';

export const decks = {
  Group: {
    title: 'Sizes and presence',
    description: 'Each name always gets the same color, so people are easy to find in a list.',
    order: 1,
  },
  Playground: {
    title: 'Playground',
    order: 2,
    controls: {
      name: { type: 'text', default: 'Grace Hopper' },
      size: { type: 'radio', options: ['sm', 'md', 'lg', 'xl'], default: 'lg' },
      status: { type: 'select', options: ['online', 'away', 'offline'] },
    },
  },
} satisfies DecksMeta;
