import type { DecksMeta } from 'showdeck';

export const decks = {
  List: { title: 'In a list', order: 1 },
  Playground: {
    title: 'Playground',
    order: 2,
    controls: {
      name: { type: 'text', default: 'Linus Pauling' },
      detail: { type: 'text', default: 'Chemistry · Caltech' },
      size: { type: 'radio', options: ['sm', 'md', 'lg'], default: 'md' },
      status: { type: 'select', options: ['online', 'away', 'offline'] },
      badge: { type: 'text', group: 'Badge' },
      badgeTone: {
        type: 'select',
        options: ['neutral', 'brand', 'info', 'success', 'warning', 'danger'],
        default: 'brand',
        group: 'Badge',
        label: 'Tone',
        if: { control: 'badge', truthy: true },
      },
    },
  },
} satisfies DecksMeta;
