/**
 * Component APIs: asks each framework plugin's `api` hook, per product, and merges the results
 * (the first plugin in config order wins for a component). Backs `virtual:showdeck/api`.
 */
import { glob } from 'tinyglobby';
import {
  toPosix,
  type ApiComponent,
  type ApiResult,
  type Manifest,
  type ResolvedConfig,
} from '@showdeckjs/core';

const SOURCES = '**/*.{ts,tsx,js,jsx,mts,mjs}';
const IGNORE = [
  '**/node_modules/**',
  '**/decks/**',
  '**/*.decks.*',
  '**/*.meta.ts',
  '**/*.d.ts',
  '**/*.{test,spec,stories}.*',
  '**/_*',
];

/** The component's own source files, without those of components nested in its folder. */
export async function componentFiles(
  root: string,
  dir: string,
  nested: readonly string[],
): Promise<string[]> {
  const files = await glob(SOURCES, { cwd: `${root}/${dir}`, absolute: true, ignore: IGNORE });
  const nestedAbs = nested.map((d) => `${root}/${d}/`);
  return files
    .map(toPosix)
    .filter((f) => !nestedAbs.some((n) => f.startsWith(n)))
    .sort();
}

export async function extractApis(
  config: ResolvedConfig,
  manifest: Manifest,
  command: 'serve' | 'build',
  warn: (message: string) => void,
): Promise<ApiResult> {
  const hooks = config.plugins.filter((p) => p.api);
  if (hooks.length === 0) return {};
  const result: ApiResult = {};
  const all = Object.values(manifest.components);
  for (const product of config.products) {
    const entries = all.filter((c) => c.product === product.id);
    const components: ApiComponent[] = await Promise.all(
      entries.map(async (c) => ({
        key: c.key,
        id: c.id,
        dir: `${config.root}/${c.dir}`,
        files: await componentFiles(
          config.root,
          c.dir,
          all.filter((o) => o !== c && o.dir.startsWith(`${c.dir}/`)).map((o) => o.dir),
        ),
      })),
    );
    for (const plugin of hooks) {
      try {
        const apis = await plugin.api?.({ root: config.root, product, components, command });
        for (const [key, api] of Object.entries(apis ?? {})) result[key] ??= api;
      } catch (e) {
        warn(
          `Showdeck: plugin "${plugin.name}" could not extract component APIs for product "${product.id}": ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    }
  }
  return result;
}
