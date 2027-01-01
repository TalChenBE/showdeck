import type { DecksMeta } from 'showdeck';

export const decks = {
  '*': { layout: 'fullscreen' },
  Basic: { title: 'Signed in' },
  SignedOut: {
    title: 'Signed out',
    description: 'No user: a "Sign in" button takes the place of the bell and avatar.',
    order: 1,
  },
} satisfies DecksMeta;
