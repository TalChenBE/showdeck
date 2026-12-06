/** Virtual module ids and the code generated for each. */
import type { ClientConfig, Manifest, ResolvedConfig } from '@showdeck/core';
import { HTML_DECK_QUERY } from './html-deck.ts';
import { DECK_UPDATED_EVENT } from './hmr.ts';
import type { ManifestFiles } from './discovery/build.ts';
import type { ShowdeckPaths } from './paths.ts';

export const VIRTUAL = {
  config: 'virtual:showdeck/config',
  manifest: 'virtual:showdeck/manifest',
  loaders: 'virtual:showdeck/loaders',
  docs: 'virtual:showdeck/docs',
  sources: 'virtual:showdeck/sources',
  api: 'virtual:showdeck/api',
  ui: 'virtual:showdeck/ui',
  mdxComponents: 'virtual:showdeck/mdx-components',
  previewSetup: 'virtual:showdeck/preview-setup',
  wrappers: 'virtual:showdeck/wrappers',
} as const;

export type VirtualName = keyof typeof VIRTUAL;

/** Modules whose content depends on the manifest. */
export const MANIFEST_DEPENDENT: readonly VirtualName[] = [
  'manifest',
  'loaders',
  'docs',
  'sources',
];

export const RESOLVED_PREFIX = '\0';

export function resolvedId(name: VirtualName): string {
  return RESOLVED_PREFIX + VIRTUAL[name];
}

export function virtualNameOf(id: string): VirtualName | undefined {
  if (!id.startsWith(RESOLVED_PREFIX)) return undefined;
  const bare = id.slice(RESOLVED_PREFIX.length);
  return (Object.keys(VIRTUAL) as VirtualName[]).find((k) => VIRTUAL[k] === bare);
}

const json = (v: unknown) => JSON.stringify(v, null, 2);
const str = (v: string) => JSON.stringify(v);

export interface CodegenContext {
  config: ResolvedConfig;
  manifest: Manifest;
  files: ManifestFiles;
  paths: ShowdeckPaths;
  dev: boolean;
}

export function clientConfig({
  config,
  dev,
}: Pick<CodegenContext, 'config' | 'dev'>): ClientConfig {
  return {
    title: config.title,
    base: config.base,
    products: config.products.map((p) =>
      p.summary === undefined
        ? { id: p.id, name: p.name }
        : { id: p.id, name: p.name, summary: p.summary },
    ),
    renderers: config.renderers,
    preview: {
      themes: config.preview.themes,
      directions: config.preview.directions,
      viewports: config.preview.viewports,
    },
    liveModules: Object.keys(config.live.modules),
    devRoutes: dev || config.devRoutesInProd,
    dev,
  };
}

function deckImportPath(file: string): string {
  return file.endsWith('.decks.html') ? `${file}?${HTML_DECK_QUERY}` : file;
}

export function generate(name: VirtualName, ctx: CodegenContext): string {
  const { config, manifest, files, paths } = ctx;
  switch (name) {
    case 'config':
      return `export default ${json(clientConfig(ctx))};\n`;
    case 'manifest':
      return `export default ${json(manifest)};\n`;
    case 'loaders': {
      const entries = [...files.variants];
      const lines = entries.map(
        ([key, file]) => `  ${str(key)}: () => import(${str(deckImportPath(file))}),`,
      );
      // Accepting the decks stops an update (e.g. a React deck that fails Fast Refresh because it
      // also exports \`meta\`) from reloading every page; the preview that shows it reloads itself.
      const deps = entries.map(([, file]) => str(deckImportPath(file)));
      const keys = entries.map(([key]) => str(key));
      return (
        `export const decks = {\n${lines.join('\n')}\n};\n` +
        (entries.length > 0
          ? `if (import.meta.hot) {\n  const keys = [${keys.join(', ')}];\n  import.meta.hot.accept([${deps.join(', ')}], (mods) => {\n    const changed = keys.filter((_, i) => mods[i] !== undefined);\n    window.dispatchEvent(new CustomEvent(${str(DECK_UPDATED_EVENT)}, { detail: changed }));\n  });\n}\n`
          : '')
      );
    }
    case 'docs': {
      const lines = [...files.docs].map(
        ([key, file]) => `  ${str(key)}: () => import(${str(file)}),`,
      );
      return `export const docs = {\n${lines.join('\n')}\n};\n`;
    }
    case 'sources': {
      const lines = [...files.variants].map(
        ([key, file]) =>
          `  ${str(key)}: () => import(${str(`${file}?raw`)}).then((m) => m.default),`,
      );
      // Self-accepting: an edited deck updates code panels without reloading the shell.
      return (
        `export const sources = {\n${lines.join('\n')}\n};\n` +
        `if (import.meta.hot) {\n  import.meta.hot.accept((mod) => {\n    if (mod) window.dispatchEvent(new CustomEvent('showdeck:sources', { detail: mod.sources }));\n  });\n}\n`
      );
    }
    case 'api':
      return `export default {};\n`;
    case 'ui': {
      const lines = [
        `import defaultUI from ${str(paths.uiDefaultEntry)};`,
        `import ${str(paths.uiDefaultTokens)};`,
      ];
      if (config.ui) lines.push(`import customUI from ${str(config.ui)};`);
      if (config.tokens) lines.push(`import ${str(config.tokens)};`);
      lines.push(
        config.ui ? 'export default { ...defaultUI, ...customUI };' : 'export default defaultUI;',
      );
      return `${lines.join('\n')}\n`;
    }
    case 'mdxComponents':
      return config.mdxComponents
        ? `export { default } from ${str(config.mdxComponents)};\n`
        : 'export default {};\n';
    case 'previewSetup':
      return config.preview.setup ? `import ${str(config.preview.setup)};\n` : 'export {};\n';
    case 'wrappers': {
      const react = config.preview.wrappers.react;
      return `export const wrappers = {\n${react ? `  react: () => import(${str(react)}).then((m) => m.default),\n` : ''}};\n`;
    }
  }
}
