import { relative } from 'node:path';
import { glob } from 'tinyglobby';
import { isDeckFile, isDocsFile, toPosix, type ResolvedConfig } from '@showdeckjs/core';

export interface ScannedProduct {
  id: string;
  /** Absolute paths, forward slashes, sorted. */
  decks: string[];
  docs: string[];
}

const IGNORE = ['**/node_modules/**', '**/dist/**', '**/.*/**'];

/** Finds every deck and docs page below each product's content globs. */
export async function scanContent(config: ResolvedConfig): Promise<ScannedProduct[]> {
  return Promise.all(
    config.products.map(async (product) => {
      const patterns = product.content.flatMap((g) => {
        const rel = toPosix(relative(config.root, g)) || '.';
        const base = rel.replace(/\/+$/, '');
        // Every `*.decks.*`: decks no plugin handles are reported, not silently skipped.
        return [`${base}/**/*.decks.*`, `${base}/**/*.docs.mdx`];
      });
      const files = await glob(patterns, {
        cwd: config.root,
        absolute: true,
        ignore: IGNORE,
        onlyFiles: true,
        expandDirectories: false,
      });
      const abs = [...new Set(files.map(toPosix))].sort();
      return { id: product.id, decks: abs.filter(isDeckFile), docs: abs.filter(isDocsFile) };
    }),
  );
}
