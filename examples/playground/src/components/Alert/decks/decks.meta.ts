import type { DecksMeta } from 'showdeck';

export const decks = {
  Tones: {
    title: 'Tones',
    description: 'Each tone brings its own icon, so meaning never rests on color alone.',
    order: 1,
  },
  Dismissible: {
    title: 'Dismissible',
    description: 'A state that lives in the example. Press Edit and change it live.',
    order: 2,
  },
  Playground: {
    title: 'Playground',
    order: 3,
    controls: {
      tone: { type: 'radio', options: ['info', 'success', 'warning', 'danger'], default: 'info' },
      title: { type: 'text', default: 'Heads up' },
      children: { type: 'text', default: 'Something you should know.', label: 'Text' },
    },
  },
} satisfies DecksMeta;
