// Titles, descriptions and controls of this folder's examples, so the example files hold only
// the code a user would write (that code is what the site shows).
import type { DecksMeta } from 'showdeck';

export const decks = {
  Playground: {
    title: 'Playground',
    description: 'Pick a tone and a style.',
    order: 0,
    controls: {
      tone: {
        type: 'select',
        options: ['neutral', 'info', 'success', 'warning', 'danger'],
        default: 'info',
      },
      solid: { type: 'boolean', default: false },
      children: { type: 'text', default: 'New', label: 'Text' },
    },
  },
  Tones: {
    title: 'All tones',
    description: 'Outline by default; solid for the one badge that must stand out.',
    order: 1,
  },
} satisfies DecksMeta;
