import type { DecksMeta } from 'showdeck';

export const decks = {
  Validation: {
    title: 'Validation',
    description: 'Type a valid email: the error turns back into the hint as you type.',
    order: 1,
  },
  Playground: {
    title: 'Playground',
    order: 2,
    controls: {
      label: { type: 'text', default: 'Project name' },
      placeholder: { type: 'text', default: 'e.g. Moonshot' },
      hint: { type: 'text', default: 'You can change it later.' },
      error: { type: 'text', label: 'Error' },
      required: { type: 'boolean', default: false },
      disabled: { type: 'boolean', default: false },
    },
  },
} satisfies DecksMeta;
