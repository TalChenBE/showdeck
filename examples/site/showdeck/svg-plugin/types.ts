/** What the renderer gets for a `.decks.svg` file: Vite's `?raw` module, or the live transform's. */
export interface SvgDeckModule {
  default: string;
}

/** The controls an icon deck may have (see src/components/Icon/decks/decks.meta.ts). */
export interface SvgProps {
  size?: number;
  color?: string;
  label?: string;
}
