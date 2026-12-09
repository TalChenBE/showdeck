import type { ControlsSchema, ExampleMeta } from 'showdeck';

export const meta = {
  title: 'Playground',
  description: 'Change the date, locale and label, and watch the events.',
  order: 2,
} satisfies ExampleMeta;

export const controls = {
  value: { type: 'date', default: '2026-12-06', label: 'Value' },
  locale: { type: 'select', options: ['en-US', 'en-GB', 'he-IL', 'de-DE'], default: 'en-US' },
  disabled: { type: 'boolean', default: false },
  label: { type: 'text', bind: 'slot', slot: 'label', default: 'Delivery date', label: 'Label' },
} satisfies ControlsSchema;
