import type { DecksMeta } from 'showdeck';

export const decks = {
  Row: {
    title: 'A row of stats',
    description: 'Fewer errors is good news, so `upIsBad` turns the drop green.',
    order: 1,
    layout: 'padded',
  },
  Playground: {
    title: 'Playground',
    order: 2,
    controls: {
      label: { type: 'text', default: 'Uptime' },
      value: { type: 'text', default: '99.98%' },
      change: { type: 'number', default: 0.4, step: 0.1 },
      upIsBad: { type: 'boolean', default: false, label: 'Up is bad' },
      icon: { type: 'select', options: ['chart', 'users', 'user', 'bell', 'warning', 'sparkle'] },
    },
  },
} satisfies DecksMeta;
