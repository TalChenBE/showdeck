import type { BuiltinExampleKind, Direction } from '../content/types.ts';

/** The serializable part of the config, exposed to the browser as `virtual:showdeck/config`. */
export interface ClientConfig {
  title: string;
  base: string;
  products: { id: string; name: string; summary?: string }[];
  renderers: BuiltinExampleKind[];
  preview: {
    themes: string[];
    directions: Direction[];
    viewports: Record<string, number>;
  };
  /** Names usable in the live editor. */
  liveModules: string[];
  /** Whether `/dev` routes exist in this build. */
  devRoutes: boolean;
  /** `true` in `showdeck dev`. */
  dev: boolean;
}
