/**
 * `virtual:showdeck/live`: what the live editor's runner may import, and each kind's transform.
 * Only the runner (`preview.html?live=1`) imports it, so ordinary previews never load it.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ResolvedConfig } from '@showdeckjs/core';

const str = (v: string) => JSON.stringify(v);

/**
 * Relative specifiers a deck uses: `import … from './x'`, `import './x'`, `import('./x')`,
 * `export … from './x'` and `<script src="./x">`. A plain scan, so it works for every kind.
 */
export function relativeSpecifiers(source: string): string[] {
  const found = new Set<string>();
  const pattern = /(?:\bfrom\s*|\bimport\s*\(?\s*|\bsrc\s*=\s*)(["'])(\.\.?\/[^"'\n]+)\1/g;
  for (const m of source.matchAll(pattern)) if (m[2]) found.add(m[2]);
  return [...found];
}

/** Name used in code → what to import, with relative specifiers made absolute (config root). */
export function liveModules(config: ResolvedConfig): Record<string, string> {
  const modules: Record<string, string> = {};
  for (const plugin of config.plugins)
    for (const name of plugin.liveModules ?? []) modules[name] = name;
  for (const [name, spec] of Object.entries(config.live.modules))
    modules[name] = spec.startsWith('.') ? path.resolve(config.root, spec) : spec;
  return modules;
}

export type Resolve = (specifier: string, importer: string) => Promise<string | undefined>;

export async function liveModule(
  config: ResolvedConfig,
  variants: ReadonlyMap<string, string>,
  resolve: Resolve,
): Promise<string> {
  const modules = Object.entries(liveModules(config)).map(
    ([name, spec]) => `  ${str(name)}: () => import(${str(spec)}),`,
  );
  const relative: string[] = [];
  for (const [key, file] of variants) {
    let source: string;
    try {
      source = await readFile(file, 'utf8');
    } catch {
      continue;
    }
    const entries: string[] = [];
    for (const spec of relativeSpecifiers(source)) {
      const id = await resolve(spec, file);
      if (id) entries.push(`    ${str(spec)}: () => import(${str(id)}),`);
    }
    if (entries.length > 0) relative.push(`  ${str(key)}: {\n${entries.join('\n')}\n  },`);
  }
  const transforms = config.kinds.flatMap((k) =>
    k.live ? [`  ${str(k.kind)}: () => import(${str(k.live)}).then((m) => m.default),`] : [],
  );
  return (
    `export const modules = {\n${modules.join('\n')}\n};\n` +
    `export const relative = {\n${relative.join('\n')}\n};\n` +
    `export const transforms = {\n${transforms.join('\n')}\n};\n`
  );
}
