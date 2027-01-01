import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadConfigFromFile } from 'vite';
import { toPosix, validateConfig, type ResolvedConfig } from '@showdeckjs/core';

export const CONFIG_FILES = [
  'showdeck.config.ts',
  'showdeck.config.mts',
  'showdeck.config.js',
  'showdeck.config.mjs',
];

export function findConfigFile(root: string): string | undefined {
  for (const name of CONFIG_FILES) {
    const file = resolve(root, name);
    if (existsSync(file)) return file;
  }
  return undefined;
}

export interface LoadedConfig {
  config: ResolvedConfig;
  /** Files the config imports; a change requires a restart. */
  dependencies: string[];
}

/** Loads, validates and resolves `showdeck.config.*` in `root` (or the given file). */
export async function loadShowdeckConfig(root: string, configFile?: string): Promise<LoadedConfig> {
  const file = configFile ? resolve(root, configFile) : findConfigFile(root);
  if (!file || !existsSync(file)) {
    throw new Error(
      configFile
        ? `Showdeck config not found: ${configFile}`
        : `No Showdeck config found in ${root}. Create showdeck.config.ts (see the showdeck README).`,
    );
  }
  const loaded = await loadConfigFromFile(
    { command: 'serve', mode: 'development' },
    file,
    root,
    'silent',
  );
  if (!loaded) throw new Error(`Could not load ${file}`);
  const config = validateConfig(loaded.config, {
    root: toPosix(resolve(file, '..')),
    configFile: toPosix(file),
  });
  return { config, dependencies: loaded.dependencies.map((d) => toPosix(resolve(root, d))) };
}
