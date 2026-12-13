import type { DecksMeta } from 'showdeck';

export const decks = {
  Playground: {
    title: 'Playground',
    description: 'Change the tone and the text.',
    order: 0,
    controls: {
      tone: { type: 'radio', options: ['info', 'success', 'warning', 'danger'], default: 'info' },
      title: { type: 'text', default: 'Heads up' },
      children: { type: 'text', default: 'Something you should know.', label: 'Text' },
    },
  },
  Dismissible: {
    title: 'Dismissible',
    description:
      'Pass onDismiss and the alert gets a close button. Press Edit and change the text.',
    order: 1,
  },
} satisfies DecksMeta;
