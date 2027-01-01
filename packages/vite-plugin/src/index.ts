/**
 * The Showdeck Vite plugin. The Vite root is the consumer project; the shell and preview HTML come
 * from @showdeckjs/app and are served (dev) or emitted (build) without touching the project.
 *
 * Framework-free: deck kinds, renderers and framework Vite plugins come from the configured
 * Showdeck plugins (`config.plugins`). The shell is prebuilt with its own React (see
 * shell-side.ts); previews use the project's.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { dirname } from 'node:path';
import mdx from '@mdx-js/rollup';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import {
  createIdResolver,
  searchForWorkspaceRoot,
  type Plugin,
  type PluginOption,
  type ResolvedConfig as ViteResolvedConfig,
  type ViteDevServer,
} from 'vite';
import {
  isDeckFile,
  brandCss,
  isDocsFile,
  toPosix,
  type ApiResult,
  type ResolvedConfig,
} from '@showdeckjs/core';
import { buildManifest, type ManifestResult } from './discovery/build.ts';
import { extractApis } from './api.ts';
import { writeDecksTsconfig } from './decks-tsconfig.ts';
import {
  DECK_UPDATED_EVENT,
  PREVIEW_RELOAD_EVENT,
  partitionUpdate,
  type PreviewReloadPayload,
} from './hmr.ts';
import { loadShowdeckConfig } from './load-config.ts';
import { createEvaluator } from './llms-eval.ts';
import { llmsFiles } from './llms.ts';
import { liveModule } from './live.ts';
import { siteData } from './site.ts';
import { dateSource } from './git-dates.ts';
import { assertShellBuilt, showdeckPaths } from './paths.ts';
import { routeHtmlFiles } from './routes.ts';
import {
  cleanId,
  hasShellQuery,
  isBareImport,
  looksLikeCommonJs,
  withShellQuery,
} from './shell-side.ts';
import {
  MANIFEST_DEPENDENT,
  SHELL_ONLY,
  apiModule,
  VIRTUAL,
  generate,
  resolvedId,
  virtualNameOf,
} from './virtual.ts';

export { buildManifest, buildManifestFromFiles, ShowdeckContentError } from './discovery/build.ts';
export type { ManifestResult, ManifestFiles, BuildManifestOptions } from './discovery/build.ts';
export { readStaticExports, StaticMetaError } from './discovery/static-meta.ts';
export { scanContent } from './discovery/scan.ts';
export { loadShowdeckConfig, findConfigFile, CONFIG_FILES } from './load-config.ts';
export { writeDecksTsconfig } from './decks-tsconfig.ts';
export { DECK_UPDATED_EVENT, PREVIEW_RELOAD_EVENT, VIRTUAL };
export { API_EVENT } from './virtual.ts';
export { extractApis, componentFiles } from './api.ts';
export type { PreviewReloadPayload };

export interface ShowdeckPluginOptions {
  /** Path to the config file, relative to `root`. Default: `showdeck.config.{ts,mts,js,mjs}`. */
  configFile?: string;
  /** The project root; must match Vite's `root`. Default: the current directory. */
  root?: string;
  /** Overrides the config's `base` (e.g. `showdeck build --base /docs/`). */
  base?: string;
}

function withBase(config: ResolvedConfig, base: string | undefined): ResolvedConfig {
  if (!base) return config;
  const b = `/${base.replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/');
  return { ...config, base: b };
}

/** kB. Above the shell's largest chunk, so only the user's own big chunks warn. */
const SHELL_CHUNK_LIMIT_KB = 1024;
const SHELL_URL = '/@showdeck/shell';
const SHELL_CSS_URL = '/@showdeck/shell.css';
/** Deck suffixes whose files are JavaScript, scanned by the dependency optimizer. */
const SCRIPT_SUFFIX = /\.(?:[cm]?[jt]sx?)$/;
const PREVIEW_URL = '/@showdeck/preview';
const PREVIEW_ALIAS = /^\/preview\/([^/?#]+)\/([^/?#]+)\/([^/?#]+)\/?$/;

/**
 * Async because the config decides which framework plugins (and so which Vite plugins) run.
 * Vite accepts a promise in `plugins`.
 */
export async function showdeck(options: ShowdeckPluginOptions = {}): Promise<PluginOption[]> {
  const paths = showdeckPaths();
  assertShellBuilt(paths);
  const root = toPosix(resolve(options.root ?? process.cwd()));
  const initial = await loadShowdeckConfig(root, options.configFile);
  let config: ResolvedConfig = withBase(initial.config, options.base);
  let configDeps: string[] = initial.dependencies;
  let firstConfig = true;
  /** Resolves bare imports past the dependency optimizer (see resolveShellSide). */
  let idResolver: ReturnType<typeof createIdResolver> | undefined;
  const warned = new Set<string>();
  let dev = false;
  let state: ManifestResult | undefined;
  let contentError: Error | undefined;
  let fingerprint = '';
  let server: ViteDevServer | undefined;
  let apis: Promise<ApiResult> | undefined;
  let apiJson = '';
  let apiTimer: ReturnType<typeof setTimeout> | undefined;
  let llmsEvaluatorCache: ReturnType<typeof createEvaluator> | undefined;

  const warn = (msg: string) => {
    if (server) server.config.logger.warn(msg, { timestamp: true });
    else console.warn(msg);
  };

  function getApis(): Promise<ApiResult> {
    if (!state) return Promise.resolve({});
    apis ??= extractApis(config, state.manifest, dev ? 'serve' : 'build', warn).then((a) => {
      apiJson = JSON.stringify(a);
      return a;
    });
    return apis;
  }

  /** A source file changed: re-extract, and hot-update the api module if anything differs. */
  function scheduleApiRefresh(): void {
    clearTimeout(apiTimer);
    apiTimer = setTimeout(() => {
      const before = apiJson;
      apis = undefined;
      void getApis().then(() => {
        if (apiJson === before || !server) return;
        const mod = server.moduleGraph.getModuleById(resolvedId('api'));
        if (mod) void server.reloadModule(mod);
      });
    }, 150);
  }

  const htmlEntry = (name: 'index' | 'preview') => `${root}/${name}.html`;

  function template(name: 'index' | 'preview'): string {
    let html = readFileSync(name === 'index' ? paths.indexHtml : paths.previewHtml, 'utf8');
    // Dev serves the prebuilt stylesheet as a file; the build resolves the URL (resolveId).
    // `/@fs/` + the absolute path: `/@fs/home/x` on POSIX, `/@fs/C:/x` on Windows.
    if (dev) html = html.replace(SHELL_CSS_URL, `/@fs/${paths.shellCss.replace(/^\//, '')}`);
    // The site's language and direction; previews set their own (preview.directions).
    if (name === 'index')
      html = html.replace(
        '<html lang="en">',
        `<html lang="${config.lang.replace(/[^\w-]/g, '')}" dir="${config.dir}">`,
      );
    // brand.accent and brand.font: :root[…] selectors win over the default tokens wherever the
    // build puts their stylesheet.
    const brandStyle = name === 'index' ? brandCss(config.brand) : '';
    if (brandStyle)
      html = html.replace(
        '</head>',
        `    <style data-showdeck-brand>\n${brandStyle}\n</style>\n  </head>`,
      );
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
      for (const [suffix, list] of state.unhandled) {
        if (warned.has(suffix)) continue;
        warned.add(suffix);
        const msg = `Showdeck: ${String(list.length)} "${suffix}" file(s) found, but no configured plugin handles "${suffix}" (e.g. ${list[0] ?? ''}). Add the framework's plugin to "plugins" in the config.`;
        if (server) server.config.logger.warn(msg, { timestamp: true });
        else console.warn(msg);
      }
    } catch (e) {
      contentError = e as Error;
      fingerprint = `error:${contentError.message}`;
      if (!dev) throw e;
      server?.config.logger.error(contentError.message, { timestamp: true });
    }
    if (before !== fingerprint) apis = undefined;
    return before !== fingerprint;
  }

  const rendererDirs = () => config.kinds.map((k) => toPosix(dirname(k.renderer)));

  const isOwnModule = (mod: { id: string | null; file: string | null }) =>
    (mod.id?.startsWith('\0') ?? false) ||
    [paths.app, paths.core, ...rendererDirs()].some((dir) => mod.file?.startsWith(`${dir}/`));

  /** Shell-side importers: the shell-only virtual modules, MDX pages and `?showdeck-shell` ids. */
  const isShellSide = (importer: string) => {
    if (importer.startsWith(`${paths.shellDist}/`)) return false; // the prebuilt shell itself
    const name = virtualNameOf(importer);
    if (name) return SHELL_ONLY.includes(name);
    return hasShellQuery(importer) || cleanId(importer).endsWith('.mdx');
  };

  type Resolved = { id: string; external?: boolean | 'absolute' | 'relative' } | null;

  /** Resolves an import made by a shell-side module. */
  async function resolveShellSide(
    env: Parameters<ReturnType<typeof createIdResolver>>[0],
    resolveDefault: (source: string, importer: string) => Promise<Resolved>,
    source: string,
    importer: string,
  ): Promise<string | Resolved | undefined> {
    const react = paths.shellReact[source];
    if (react) return react;
    if (source.startsWith('\0') || source.startsWith('/@') || source.startsWith('virtual:'))
      return undefined;
    let id: string | undefined;
    if (isBareImport(source) && idResolver) {
      // The dependency optimizer bundles packages with the project's React; resolve the
      // package's own files instead.
      id = await idResolver(env, source, cleanId(importer)).catch(() => undefined);
    }
    if (id === undefined) {
      const r = await resolveDefault(source, importer);
      if (!r || r.external || r.id.startsWith('\0')) return r;
      id = r.id;
    }
    // Docs pages only ever run in the shell; @mdx-js/rollup wants a clean extension.
    if (cleanId(id).endsWith('.mdx')) return id;
    return withShellQuery(id);
  }

  const core: Plugin = {
    name: 'showdeck',
    enforce: 'pre',

    async config(user, env) {
      const viteRoot = toPosix(resolve(user.root ?? process.cwd()));
      if (viteRoot !== root) {
        throw new Error(
          `Showdeck: Vite's root (${viteRoot}) differs from the plugin's (${root}). Pass the same folder: showdeck({ root }).`,
        );
      }
      dev = env.command === 'serve' && env.isPreview !== true;
      if (!firstConfig) {
        // A restart (the config changed). The framework plugins were fixed when the server was
        // created, so a changed plugin list needs a new `showdeck dev`.
        const loaded = await loadShowdeckConfig(root, options.configFile);
        const before = config.kinds.map((k) => k.kind).join();
        config = withBase(loaded.config, options.base);
        configDeps = loaded.dependencies;
        if (config.kinds.map((k) => k.kind).join() !== before)
          console.warn('Showdeck: "plugins" changed. Restart showdeck to apply it.');
      }
      firstConfig = false;
      const scriptDecks = config.kinds
        .filter((k) => !k.importQuery && SCRIPT_SUFFIX.test(k.suffix))
        .map((k) => k.suffix.slice(1));
      // Absolute paths: `/x` on POSIX, `C:/x` on Windows.
      const absRef = (ref: string | undefined) =>
        ref !== undefined && /^(\/|[a-zA-Z]:\/)/.test(ref) ? [ref] : [];
      return {
        appType: env.isPreview ? 'spa' : 'custom',
        base: config.base,
        server: {
          fs: {
            allow: [
              searchForWorkspaceRoot(root),
              root,
              config.root,
              paths.app,
              paths.core,
              ...rendererDirs(),
            ],
          },
        },
        optimizeDeps: {
          // The preview's graph only: the shell is prebuilt and has no bare imports.
          entries: [
            paths.previewEntry,
            ...config.products.flatMap((p) =>
              scriptDecks.length === 0
                ? []
                : p.content.map((g) => `${g.replace(/\/+$/, '')}/**/*.{${scriptDecks.join(',')}}`),
            ),
            ...absRef(config.preview.setup),
            ...Object.values(config.preview.wrappers).flatMap(absRef),
          ],
          include: [...new Set(config.plugins.flatMap((p) => p.optimizeDeps ?? []))],
        },
        build: {
          rolldownOptions: { input: { index: htmlEntry('index'), preview: htmlEntry('preview') } },
          // The prebuilt shell is one ~520 kB chunk by design: don't warn about it on every build.
          chunkSizeWarningLimit: user.build?.chunkSizeWarningLimit ?? SHELL_CHUNK_LIMIT_KB,
        },
      };
    },

    configResolved(resolved: ViteResolvedConfig) {
      // `scan: true` skips the optimized-dependency lookup.
      idResolver = createIdResolver(resolved, { scan: true });
    },

    async buildStart() {
      if (!state && !contentError) await refresh();
    },

    async resolveId(id, importer) {
      if (id === SHELL_URL) return paths.shellEntry;
      if (id === SHELL_CSS_URL) return paths.shellCss;
      if (id === PREVIEW_URL) return paths.previewEntry;
      for (const [name, bare] of Object.entries(VIRTUAL)) {
        if (id === bare) return resolvedId(name as keyof typeof VIRTUAL);
      }
      if (id === htmlEntry('index') || id === htmlEntry('preview')) return id;
      if (importer && isShellSide(importer)) {
        return resolveShellSide(
          this.environment,
          (source, from) => this.resolve(source, from, { skipSelf: true }),
          id,
          importer,
        );
      }
      return undefined;
    },

    transform(code, id) {
      if (dev && hasShellQuery(id) && id.includes('/node_modules/') && looksLikeCommonJs(code)) {
        const pkg = /\/node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(cleanId(id))?.[1] ?? cleanId(id);
        this.error(
          `Showdeck: "${pkg}" is CommonJS, and the shell (a docs page, the ui adapter or mdxComponents) imports it. Shell-side packages must ship ES modules in dev. Import it from a deck instead, or use the package's ESM build.`,
        );
      }
      return undefined;
    },

    async load(id) {
      const name = virtualNameOf(id);
      if (name) {
        if (contentError && (MANIFEST_DEPENDENT as string[]).includes(name)) throw contentError;
        if (!state) throw new Error('Showdeck manifest is not ready');
        if (name === 'api') return apiModule(await getApis());
        if (name === 'site') {
          const dates = await dateSource(config.root);
          if (dates.warning && !warned.has('shallow')) {
            warned.add('shallow');
            this.warn(dates.warning);
          }
          const site = await siteData(state.manifest, state.files, dates);
          return `export default ${JSON.stringify(site)};\n`;
        }
        if (name === 'live')
          return liveModule(config, state.files.variants, async (spec, importer) => {
            const r = await this.resolve(spec, importer, { skipSelf: true });
            return r && !r.external ? r.id : undefined;
          });
        return generate(name, { config, manifest: state.manifest, files: state.files, paths, dev });
      }
      if (id === htmlEntry('index')) return template('index');
      if (id === htmlEntry('preview')) return template('preview');
      return undefined;
    },

    async writeBundle(output) {
      // Static hosts (GitHub Pages, GitLab Pages) answer unknown paths with 404.html: a copy of
      // the shell lets deep links like /docs/ds/button load and route on the client.
      if (dev || !output.dir || !state) return;
      const index = join(output.dir, 'index.html');
      if (!existsSync(index)) return;
      copyFileSync(index, join(output.dir, '404.html'));
      // A copy per page too, so pages answer 200 and several sites can share a host. The shell's
      // URLs start with the base, so a copy works in any folder; with a relative base they don't.
      if (config.base.startsWith('/')) {
        for (const route of routeHtmlFiles(state.manifest)) {
          const file = join(output.dir, route);
          if (existsSync(file)) continue;
          mkdirSync(dirname(file), { recursive: true });
          copyFileSync(index, file);
        }
      }
      // Markdown for AI tools: llms.txt, llms-full.txt and one .md per component page.
      const extras = { apis: await getApis(), evaluator: createEvaluator(config.root, warn) };
      for (const [path, text] of await llmsFiles(
        state.manifest,
        state.files,
        config,
        undefined,
        extras,
      )) {
        const file = join(output.dir, path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, text);
      }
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
          if (
            state &&
            (url.pathname.endsWith('.md') || /^\/llms(-full)?\.txt$/.test(url.pathname))
          ) {
            const path = decodeURIComponent(url.pathname.slice(1));
            const { manifest, files } = state;
            getApis()
              .then((apis) =>
                llmsFiles(manifest, files, config, undefined, {
                  apis,
                  evaluator: (llmsEvaluatorCache ??= createEvaluator(config.root, warn)),
                }),
              )
              .then((all) => {
                const text = all.get(path);
                if (text === undefined) {
                  next();
                  return;
                }
                res.statusCode = 200;
                res.setHeader(
                  'Content-Type',
                  `${path.endsWith('.md') ? 'text/markdown' : 'text/plain'}; charset=utf-8`,
                );
                res.end(text);
              })
              .catch(next);
            return;
          }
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
        f.endsWith('.mdx') || // guide pages, new ones included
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
      if (isContent) {
        // Headings or dates changed: the next page load gets a fresh search index.
        const site = this.environment.moduleGraph.getModuleById(resolvedId('site'));
        if (site) this.environment.moduleGraph.invalidateModule(site);
      }
      if (
        /\.(?:[cm]?[jt]sx?|json)$/.test(f) &&
        f.startsWith(`${config.root}/`) &&
        !f.includes('/node_modules/')
      )
        scheduleApiRefresh();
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
      // The JSX runtime import resolves to the shell's React (MDX pages are shell-side).
      ...mdx({ remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter, remarkGfm] }),
    },
    ...config.plugins.map((p) => p.vite?.()),
  ];
}

export default showdeck;
