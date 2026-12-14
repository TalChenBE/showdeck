import type { DecksMeta } from 'showdeck';

export const decks = {
  '*': { layout: 'padded' },
  Basic: {
    title: 'Sign in',
    description: 'Press "Sign in" with empty fields, then fill them in.',
  },
  ServerError: {
    title: 'Server error',
    description: 'The Alert molecule shows what the server said.',
    order: 1,
  },
  Playground: {
    title: 'Playground',
    order: 2,
    events: ['onSubmit'],
    controls: {
      title: { type: 'text', default: 'Welcome back' },
      error: { type: 'text', label: 'Server error' },
      loading: { type: 'boolean', default: false },
    },
  },
} satisfies DecksMeta;
