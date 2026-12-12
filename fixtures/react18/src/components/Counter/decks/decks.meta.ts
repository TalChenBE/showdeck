// Titles, descriptions and controls of this folder's examples, so the example files hold only
// the code a user would write (that code is what the site shows).
import type { DecksMeta } from 'showdeck';

export const decks = {
  Basic: { title: 'Basic', description: 'Starts at zero.' },
  Start: { title: 'Custom start' },
} satisfies DecksMeta;
