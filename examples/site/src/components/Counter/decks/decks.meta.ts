import type { DecksMeta } from 'showdeck';

export const decks = {
  '*': { layout: 'centered', events: ['change'] },
  Basic: {
    title: 'Basic',
    description: 'One deck, three tabs: the same counter in HTML, React and plain TypeScript.',
    order: 1,
  },
  Playground: {
    title: 'Playground',
    description: 'Click − and + and watch the change event in the Events panel.',
    order: 0,
    controls: {
      value: { type: 'number', default: 1, min: 0, max: 100, bind: 'attr' },
      step: { type: 'number', default: 1, min: 1, max: 10, bind: 'attr' },
      min: { type: 'number', default: 0, bind: 'attr', group: 'Limits' },
      max: { type: 'number', default: 10, bind: 'attr', group: 'Limits' },
      label: { type: 'text', default: 'Tickets', bind: 'slot', label: 'Label' },
    },
  },
} satisfies DecksMeta;
