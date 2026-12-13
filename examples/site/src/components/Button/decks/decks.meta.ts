// Titles, descriptions and controls live here, so each deck file holds only the code a user
// would write: that file is exactly what the site shows and copies.
import type { DecksMeta } from 'showdeck';

export const decks = {
  '*': { layout: 'centered' },
  Variants: {
    title: 'Variants',
    description: 'One primary action per view; secondary and ghost for the rest.',
    order: 1,
  },
  Sizes: { title: 'Sizes', order: 2 },
  Loading: {
    title: 'Loading',
    description: 'Click it: the button shows a spinner and ignores clicks until the work is done.',
    order: 3,
  },
  Playground: {
    title: 'Playground',
    description: 'Change the controls; the code below is written from them.',
    order: 0,
    events: ['onClick'],
    controls: {
      variant: {
        type: 'radio',
        options: ['primary', 'secondary', 'ghost'],
        default: 'primary',
        group: 'Appearance',
      },
      size: {
        type: 'select',
        options: ['small', 'medium', 'large'],
        default: 'medium',
        group: 'Appearance',
      },
      loading: { type: 'boolean', default: false, group: 'State' },
      disabled: { type: 'boolean', default: false, group: 'State' },
      children: { type: 'text', default: 'Get started', label: 'Label' },
    },
  },
} satisfies DecksMeta;
