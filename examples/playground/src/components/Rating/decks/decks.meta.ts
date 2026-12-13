import type { DecksMeta } from 'showdeck';

export const decks = {
  ReadOnly: {
    title: 'Read-only',
    description: 'For showing a score, not asking for one.',
    order: 1,
  },
  Playground: {
    title: 'Playground',
    description: 'Click a star and watch the change event in the Events panel.',
    order: 2,
    controls: {
      value: { type: 'number', default: 3, min: 0, max: 10 },
      max: { type: 'number', default: 5, min: 1, max: 10 },
      readonly: { type: 'boolean', default: false },
      label: { type: 'text', bind: 'slot', default: 'How was your order?', label: 'Label' },
    },
  },
} satisfies DecksMeta;
