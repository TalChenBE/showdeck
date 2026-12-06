/**
 * The Showdeck Vite plugin. The Vite root is the consumer project; the shell and preview HTML come
 * from @showdeck/app and are served (dev) or emitted (build) without touching the project.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mdx from '@mdx-js/rollup';
import react from '@vitejs/plugin-react';
import remarkFrontmatter from 'remark-frontmatter';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import { searchForWorkspaceRoot, type Plugin, type PluginOption, type ViteDevServer } from 'vite';
import { isDeckFile, isDocsFile, toPosix, type ResolvedConfig } from '@showdeck/core';
import { buildManifest, type ManifestResult } from './discovery/build.ts';
import { writeDecksTsconfig } from './decks-tsconfig.ts';
import {
  cleanId,
  htmlDeckModule,
  htmlDeckScript,
  htmlScriptIndex,
  isHtmlDeckModuleId,
} from './html-deck.ts';
import {
  DECK_UPDATED_EVENT,
  PREVIEW_RELOAD_EVENT,
  partitionUpdate,
  type PreviewReloadPayload,
} from './hmr.ts';
import { loadShowdeckConfig } from './load-config.ts';
import { showdeckPaths } from './paths.ts';
import { MANIFEST_DEPENDENT, VIRTUAL, generate, resolvedId, virtualNameOf } from './virtual.ts';

export { buildManifest, buildManifestFromFiles, ShowdeckContentError } from './discovery/build.ts';
export type { ManifestResult, ManifestFiles, BuildManifestOptions } from './discovery/build.ts';
export { readStaticExports, StaticMetaError } from './discovery/static-meta.ts';
export { scanContent } from './discovery/scan.ts';
export { loadShowdeckConfig, findConfigFile, CONFIG_FILES } from './load-config.ts';
export { splitHtmlDeck } from './html-deck.ts';
export { writeDecksTsconfig } from './decks-tsconfig.ts';
export { DECK_UPDATED_EVENT, PREVIEW_RELOAD_EVENT, VIRTUAL };
export type { PreviewReloadPayload };

export interface ShowdeckPluginOptions {
  /** Path to the config file, relative to the Vite root. Default: `showdeck.config.{ts,mts,js,mjs}`. */
  configFile?: string;
}

const SHELL_URL = '/@showdeck/shell';
const PREVIEW_URL = '/@showdeck/preview';
const PREVIEW_ALIAS = /^\/preview\/([^/?#]+)\/([^/?#]+)\/([^/?#]+)\/?$/;

export function showdeck(options: ShowdeckPluginOptions = {}): PluginOption[] {
  const paths = showdeckPaths();
  let root = '';
  let config!: ResolvedConfig;
  let configDeps: string[] = [];
  let dev = false;
  let state: ManifestResult | undefined;
  let contentError: Error | undefined;
  let fingerprint = '';
  let server: ViteDevServer | undefined;

  const htmlEntry = (name: 'index' | 'preview') => `${root}/${name}.html`;

  function template(name: 'index' | 'preview'): string {
    const html = readFileSync(name === 'index' ? paths.indexHtml : paths.previewHtml, 'utf8');
    return html.replaceAll(
      '%SHOWDECK_TITLE%',
      config.title.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;')),
    );
  }

  /** Rebuilds the manifest. Returns true when it (or its error state) changed. */
  async function refresh(): Promise<boolean> {
    const before = fingerprint;
    try {
      state = await buildManifest(config, { includeDrafts: dev });
      contentError = undefined;
      fingerprint = JSON.stringify([
        state.manifest,
        [...state.files.variants],
        [...state.files.docs],
      ]);
      writeDecksTsconfig(config.root, state.files.variants.values());
    } catch (e) {
      contentError = e as Error;
      fingerprint = `error:${contentError.message}`;
      if (!dev) throw e;
      server?.config.logger.error(contentError.message, { timestamp: true });
    }
    return before !== fingerprint;
  }

  const isOwnModule = (mod: { id: string | null; file: string | null }) =>
    (mod.id?.startsWith('\0') ?? false) ||
    [paths.app, paths.renderers, paths.uiDefault, paths.core].some((dir) =>
      mod.file?.startsWith(`${dir}/`),
    );

  const core: Plugin = {
    name: 'showdeck',
    enforce: 'pre',

    async config(user, env) {
      root = toPosix(resolve(user.root ?? process.cwd()));
      dev = env.command === 'serve' && env.isPreview !== true;
      const loaded = await loadShowdeckConfig(root, options.configFile);
      config = loaded.config;
      configDeps = loaded.dependencies;
      return {
        appType: env.isPreview ? 'spa' : 'custom',
        base: config.base,
        resolve: { dedupe: ['react', 'react-dom'] },
        server: {
          fs: {
            allow: [
              searchForWorkspaceRoot(root),
              root,
              config.root,
              paths.app,
              paths.uiDefault,
              paths.renderers,
              paths.core,
            ],
          },
        },
        optimizeDeps: {
          entries: [
            paths.shellEntry,
            paths.previewEntry,
            ...config.products.flatMap((p) =>
              p.content.map((g) => `${g.replace(/\/+$/, '')}/**/*.decks.{ts,tsx}`),
            ),
            ...(config.preview.setup?.startsWith('/') ? [config.preview.setup] : []),
            ...(config.preview.wrappers.react?.startsWith('/')
              ? [config.preview.wrappers.react]
              : []),
          ],
          include: [
            'react',
            'react-dom',
            'react-dom/client',
            'react/jsx-runtime',
            'react/jsx-dev-runtime',
          ],
        },
        build: {
          rolldownOptions: { input: { index: htmlEntry('index'), preview: htmlEntry('preview') } },
        },
      };
    },

    async buildStart() {
      if (!state && !contentError) await refresh();
    },

    resolveId(id) {
      if (id === SHELL_URL) return paths.shellEntry;
      if (id === PREVIEW_URL) return paths.previewEntry;
      for (const [name, bare] of Object.entries(VIRTUAL)) {
        if (id === bare) return resolvedId(name as keyof typeof VIRTUAL);
      }
      if (id === htmlEntry('index') || id === htmlEntry('preview')) return id;
      return undefined;
    },

    load(id) {
      const name = virtualNameOf(id);
      if (name) {
        if (contentError && (MANIFEST_DEPENDENT as string[]).includes(name)) throw contentError;
        if (!state) throw new Error('Showdeck manifest is not ready');
        return generate(name, { config, manifest: state.manifest, files: state.files, paths, dev });
      }
      if (id === htmlEntry('index')) return template('index');
      if (id === htmlEntry('preview')) return template('preview');
      if (isHtmlDeckModuleId(id)) {
        const file = cleanId(id);
        this.addWatchFile(file);
        return htmlDeckModule(readFileSync(file, 'utf8'), file);
      }
      const script = htmlScriptIndex(id);
      if (script !== undefined) {
        const file = cleanId(id);
        this.addWatchFile(file);
        return htmlDeckScript(readFileSync(file, 'utf8'), script, file);
      }
      return undefined;
    },

    configureServer(s) {
      server = s;
      return () => {
        s.middlewares.use((req, res, next) => {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            next();
            return;
          }
          const url = new URL(req.url ?? '/', 'http://localhost');
          const alias = PREVIEW_ALIAS.exec(url.pathname);
          if (alias) {
            // Dev-only convenience alias: /preview/:product/:component/:deck → preview.html?p&c&d
            const q = new URLSearchParams(url.search);
            q.set('p', decodeURIComponent(alias[1] ?? ''));
            q.set('c', decodeURIComponent(alias[2] ?? ''));
            q.set('d', decodeURIComponent(alias[3] ?? ''));
            res.statusCode = 302;
            res.setHeader('Location', `${config.base}preview.html?${q.toString()}`);
            res.end();
            return;
          }
          // Routes are served to browsers (Accept: text/html); the two documents to anything,
          // so health checks and curl see the site.
          const isDocument = ['/', '/index.html', '/preview.html'].includes(url.pathname);
          if (!isDocument && !req.headers.accept?.includes('text/html')) {
            next();
            return;
          }
          const name = url.pathname === '/preview.html' ? 'preview' : 'index';
          s.transformIndexHtml(`/${name}.html`, template(name), req.originalUrl)
            .then((html) => {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'text/html');
              res.setHeader('Cache-Control', 'no-cache');
              res.end(html);
            })
            .catch(next);
        });
      };
    },

    async hotUpdate({ file, modules, type }) {
      if (this.environment.name !== 'client') return undefined;
      const f = toPosix(file);
      if (configDeps.includes(f)) {
        await server?.restart();
        return [];
      }
      const isContent =
        isDeckFile(f) ||
        isDocsFile(f) ||
        f.endsWith('.meta.ts') ||
        (state?.files.watched.has(f) ?? false);
      if (isContent && (await refresh())) {
        const graph = this.environment.moduleGraph;
        for (const name of MANIFEST_DEPENDENT) {
          const mod = graph.getModuleById(resolvedId(name));
          if (mod) graph.invalidateModule(mod);
        }
        this.environment.hot.send({ type: 'full-reload' });
        return [];
      }
      if (type !== 'update') return undefined;
      const debug = process.env['SHOWDECK_DEBUG_HMR']
        ? (msg: string) => {
            server?.config.logger.info(`[showdeck hmr] ${msg}`, { timestamp: true });
          }
        : undefined;
      const part = partitionUpdate(
        modules,
        { shell: paths.shellEntry, preview: paths.previewEntry },
        isOwnModule,
        debug,
      );
      debug?.(
        `${f}: vite=[${part.vite.map((m) => m.url).join(', ')}] previews=[${part.previewUrls.join(', ')}]`,
      );
      if (part.previewUrls.length > 0) {
        const data: PreviewReloadPayload = { urls: part.previewUrls };
        this.environment.hot.send({ type: 'custom', event: PREVIEW_RELOAD_EVENT, data });
      }
      return part.vite;
    },
  };

  return [
    core,
    {
      enforce: 'pre',
      // No providerImportSource: the shell passes MDX components through the `components` prop.
      ...mdx({ remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter] }),
    },
    react({
      include: /\.(mdx|js|jsx|ts|tsx)$/,
      // Decks export `meta`/`controls` next to the component, which Fast Refresh rejects. Their
      // previews reload instead (see hmr.ts); components the decks import keep Fast Refresh.
      refreshExclude: [/\/node_modules\//, /\.decks\.tsx$/],
    }),
  ];
}

export default showdeck;
