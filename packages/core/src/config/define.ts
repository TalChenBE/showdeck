import type { ShowdeckConfig } from './types.ts';

/** Typed helper for `showdeck.config.ts`. Returns the config unchanged. */
export function defineConfig(config: ShowdeckConfig): ShowdeckConfig {
  return config;
}
