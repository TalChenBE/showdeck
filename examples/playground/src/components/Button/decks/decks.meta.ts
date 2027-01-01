import type { DecksMeta } from 'showdeck';

export const decks = {
  Variants: {
    title: 'Variants',
    description: 'Primary for the main action, secondary next to it, ghost for quiet ones.',
    order: 1,
  },
  Sizes: { title: 'Sizes', order: 2 },
  Loading: {
    title: 'Loading',
    description: 'Click it. The button keeps its width while it works, so nothing jumps.',
    order: 3,
  },
  Playground: {
    title: 'Playground',
    order: 4,
    controls: {
      children: { type: 'text', default: 'Continue', label: 'Text' },
      variant: {
        type: 'radio',
        options: ['primary', 'secondary', 'ghost', 'danger'],
        default: 'primary',
      },
      size: { type: 'radio', options: ['sm', 'md', 'lg'], default: 'md' },
      icon: {
        type: 'select',
        options: ['plus', 'check', 'search', 'sparkle', 'mail'],
        group: 'Icons',
      },
      iconEnd: {
        type: 'select',
        options: ['arrow-right'],
        group: 'Icons',
        label: 'Icon at the end',
      },
      loading: { type: 'boolean', default: false, group: 'State' },
      disabled: { type: 'boolean', default: false, group: 'State' },
      block: { type: 'boolean', default: false, group: 'State', label: 'Full width' },
    },
  },
} satisfies DecksMeta;
