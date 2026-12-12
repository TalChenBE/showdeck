// Titles, descriptions and controls of this folder's examples, so the example files hold only
// the code a user would write (that code is what the site shows).
import type { DecksMeta } from 'showdeck';

export const decks = {
  Range: {
    title: 'Date range',
    description: 'Two fields that keep the end date after the start date.',
    order: 1,
    events: ['date-change'],
  },
  Playground: {
    title: 'Playground',
    description: 'Change the date, locale and label, and watch the events.',
    order: 2,
    controls: {
      value: { type: 'date', default: '2026-12-06', label: 'Value' },
      locale: { type: 'select', options: ['en-US', 'en-GB', 'he-IL', 'de-DE'], default: 'en-US' },
      disabled: { type: 'boolean', default: false },
      label: {
        type: 'text',
        bind: 'slot',
        slot: 'label',
        default: 'Delivery date',
        label: 'Label',
      },
    },
  },
  Draft: {
    title: 'Hebrew locale (work in progress)',
    draft: true,
  },
} satisfies DecksMeta;
