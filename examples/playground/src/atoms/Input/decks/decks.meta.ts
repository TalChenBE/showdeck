import type { DecksMeta } from 'showdeck';

export const decks = {
  States: { title: 'States', description: 'Default, filled, invalid and disabled.', order: 1 },
  Playground: {
    title: 'Playground',
    order: 2,
    controls: {
      placeholder: { type: 'text', default: 'Type something' },
      size: { type: 'radio', options: ['sm', 'md', 'lg'], default: 'md' },
      invalid: { type: 'boolean', default: false },
      disabled: { type: 'boolean', default: false },
    },
  },
} satisfies DecksMeta;
