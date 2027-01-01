/** Virtual module ids and the code generated for each. */
import {
  kindFromFile,
  type ApiResult,
  type ClientConfig,
  type Manifest,
  type ResolvedConfig,
} from '@showdeckjs/core';
import { DECK_UPDATED_EVENT } from './hmr.ts';
import type { ManifestFiles } from './discovery/build.ts';
import type { ShowdeckPaths } from './paths.ts';
import { liveModules } from './live.ts';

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
  renderers: 'virtual:showdeck/renderers',
  live: 'virtual:showdeck/live',
  site: 'virtual:showdeck/site',
} as const;

export type VirtualName = keyof typeof VIRTUAL;

/** Modules imported only by the shell document: what they import runs on the shell's React. */
export const SHELL_ONLY: readonly VirtualName[] = ['ui', 'mdxComponents', 'docs', 'site'];

/** Modules whose content depends on the manifest. */
export const MANIFEST_DEPENDENT: readonly VirtualName[] = [
  'manifest',
  'loaders',
  'docs',
  'sources',
  'api',
  'live',
  'site',
];

/** Event the api module dispatches on `window` when it hot-updates (detail: the new APIs). */
export const API_EVENT = 'showdeck:api';

/** `virtual:showdeck/api`. Self-accepting: an API change updates open pages in place. */
export function apiModule(apis: ApiResult): string {
  return (
    `export default ${json(apis)};\n` +
    `if (import.meta.hot) {\n  import.meta.hot.accept((mod) => {\n    if (mod) window.dispatchEvent(new CustomEvent(${str(API_EVENT)}, { detail: mod.default }));\n  });\n}\n`
  );
}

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
    ...(config.description ? { description: config.description } : {}),
    ...(config.editUrl ? { editUrl: config.editUrl } : {}),
    base: config.base,
    products: config.products.map((p) =>
      p.summary === undefined
        ? { id: p.id, name: p.name }
        : { id: p.id, name: p.name, summary: p.summary },
    ),
    kinds: config.kinds.map(({ kind, label, language, snippet, live }) => {
      const k: ClientConfig['kinds'][number] = { kind, label, language };
      if (snippet) k.snippet = snippet;
      if (live) k.live = true;
      return k;
    }),
    defaultKind: config.defaultKind,
    preview: {
      themes: config.preview.themes,
      directions: config.preview.directions,
      viewports: config.preview.viewports,
      backgrounds: config.preview.backgrounds,
      layout: config.preview.layout,
    },
    liveModules: Object.keys(liveModules(config)),
    devRoutes: dev || config.devRoutesInProd,
    dev,
  };
}

function deckImportPath(config: ResolvedConfig, file: string): string {
  const kind = kindFromFile(file, config.kinds);
  return kind?.importQuery ? `${file}?${kind.importQuery}` : file;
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
        ([key, file]) => `  ${str(key)}: () => import(${str(deckImportPath(config, file))}),`,
      );
      // Accepting the decks stops an update (e.g. a React deck that fails Fast Refresh because it
      // also exports \`meta\`) from reloading every page; the preview that shows it reloads itself.
      const deps = entries.map(([, file]) => str(deckImportPath(config, file)));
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
      throw new Error('virtual:showdeck/api is generated by apiModule()');
    case 'live':
      throw new Error('virtual:showdeck/live is generated by liveModule()');
    case 'site':
      throw new Error('virtual:showdeck/site is generated by siteData()');
    case 'ui': {
      // The default UI and its tokens are part of the prebuilt shell (shell.js / shell.css).
      const lines = [`import defaultUI from ${str(paths.uiDefault)};`];
      if (config.ui) lines.push(`import customUI from ${str(config.ui)};`);
      if (config.tokens) lines.push(`import ${str(config.tokens)};`);
      // Brand images go through Vite as assets: served in dev, hashed and copied in the build.
      const brand = config.brand;
      const images = { logo: brand?.logo, logoDark: brand?.logoDark, favicon: brand?.favicon };
      for (const [name, file] of Object.entries(images))
        if (file) lines.push(`import ${name} from ${str(`${file}?url`)};`);
      lines.push(
        `export const brand = { showTitle: ${String(brand?.showTitle ?? true)}${Object.entries(
          images,
        )
          .filter(([, file]) => file)
          .map(([name]) => `, ${name}`)
          .join('')} };`,
      );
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
      const lines = Object.entries(config.preview.wrappers).map(
        ([kind, ref]) => `  ${str(kind)}: () => import(${str(ref)}).then((m) => m.default),`,
      );
      return `export const wrappers = {\n${lines.join('\n')}\n};\n`;
    }
    case 'renderers': {
      // One chunk per kind: an html preview never downloads React.
      const lines = config.kinds.map(
        (k) => `  ${str(k.kind)}: () => import(${str(k.renderer)}).then((m) => m.default),`,
      );
      return `export const renderers = {\n${lines.join('\n')}\n};\n`;
    }
  }
}
