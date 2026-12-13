// Titles, descriptions and controls of this folder's examples, so the example files hold only
// the code a user would write (that code is what the site shows).
import type { DecksMeta } from 'showdeck';

export const decks = {
  Playground: {
    title: 'Playground',
    description: 'Try every variant and size.',
    order: 0,
    controls: {
      variant: {
        type: 'select',
        options: ['primary', 'secondary', 'ghost'],
        default: 'primary',
        group: 'Appearance',
      },
      // A demo of `if`: the size control shows for filled buttons only.
      size: {
        type: 'radio',
        options: ['sm', 'md', 'lg'],
        default: 'md',
        group: 'Appearance',
        if: { control: 'variant', neq: 'ghost' },
      },
      disabled: { type: 'boolean', default: false, group: 'State' },
      children: { type: 'text', default: 'Click me', label: 'Label' },
    },
  },
  Variants: {
    title: 'All variants',
    description: 'Primary for the main action, secondary for the rest, ghost for low emphasis.',
    order: 2,
  },
} satisfies DecksMeta;
