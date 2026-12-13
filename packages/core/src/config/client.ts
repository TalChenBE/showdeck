import type { Direction, PreviewLayout } from '../content/types.ts';

/** The serializable part of the config, exposed to the browser as `virtual:showdeck/config`. */
export interface ClientConfig {
  title: string;
  description?: string;
  /** "Edit this page" link; `{path}` is the docs file, relative to the project root. */
  editUrl?: string;
  base: string;
  products: { id: string; name: string; summary?: string }[];
  /** Every configured deck kind, in framework-tab order. */
  kinds: {
    kind: string;
    label: string;
    language: string;
    snippet?: 'html' | 'jsx' | 'dom';
    /** Whether the kind's plugin provides a live transform (the Edit button). */
    live?: boolean;
  }[];
  /** The framework tab selected by default. */
  defaultKind: string;
  preview: {
    themes: string[];
    directions: Direction[];
    viewports: Record<string, number>;
    backgrounds: Record<string, string>;
    layout: PreviewLayout;
  };
  /** Names usable in the live editor. */
  liveModules: string[];
  /** Whether `/dev` routes exist in this build. */
  devRoutes: boolean;
  /** `true` in `showdeck dev`. */
  dev: boolean;
}
