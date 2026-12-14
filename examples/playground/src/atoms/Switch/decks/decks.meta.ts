import type { DecksMeta } from 'showdeck';

export const decks = {
  Settings: {
    title: 'Controlled',
    description: 'One switch drives another. Press Edit and change the logic live.',
    order: 1,
  },
  Playground: {
    title: 'Playground',
    order: 2,
    events: ['onChange'],
    controls: {
      label: { type: 'text', default: 'Dark mode' },
      defaultChecked: { type: 'boolean', default: false, label: 'On at first' },
      disabled: { type: 'boolean', default: false },
      hideLabel: { type: 'boolean', default: false },
    },
  },
} satisfies DecksMeta;
