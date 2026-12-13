// An .svg file can't export anything, so its titles and controls live here (the plugin sets
// `metaSidecar`). The controls are applied by the plugin's renderer: showdeck/svg-plugin/renderer.ts.
import type { DecksMeta } from 'showdeck';

export const decks = {
  '*': { layout: 'centered' },
  Spark: {
    title: 'Spark',
    description: 'For new things and highlights. Change its size and color.',
    order: 0,
    controls: {
      size: { type: 'number', default: 48, min: 16, max: 128, step: 8 },
      color: { type: 'color', default: '#6d28d9' },
      label: { type: 'text', default: '', label: 'Accessible name' },
    },
  },
  Deck: { title: 'Deck', description: 'Showdeck’s own mark.', order: 1 },
  Bolt: { title: 'Bolt', description: 'For speed and shortcuts.', order: 2 },
} satisfies DecksMeta;
