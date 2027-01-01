import type { Direction } from '../content/types.ts';
import type { DeckKind, ShowdeckPlugin } from '../plugin/types.ts';
import { toPosix } from '../content/ids.ts';
import { ShowdeckConfigError, formatIssues } from './errors.ts';
import {
  type ParsedConfig,
  configSchema,
  liveSchema,
  metadataSchema,
  previewSchema,
  productSchema,
} from './schema.ts';
import type { ResolvedBrand, ResolvedConfig, ResolvedProductConfig } from './types.ts';

export const DEFAULT_THEMES: readonly string[] = ['light'];
export const DEFAULT_DIRECTIONS: readonly Direction[] = ['ltr', 'rtl'];
export const DEFAULT_VIEWPORTS: Readonly<Record<string, number>> = {
  mobile: 375,
  tablet: 768,
  desktop: 1280,
};

/** Allowed keys at a given path, for "did you mean" hints. */
function knownKeysAt(path: readonly PropertyKey[]): readonly string[] {
  const p = path.filter((s) => typeof s !== 'number').join('.');
  switch (p) {
    case '':
      return Object.keys(configSchema.shape);
    case 'products':
      return Object.keys(productSchema.shape);
    case 'products.metadata':
      return Object.keys(metadataSchema.shape);
    case 'preview':
      return Object.keys(previewSchema.shape);
    case 'live':
      return Object.keys(liveSchema.shape);
    default:
      return [];
  }
}

function isAbsolute(p: string): boolean {
  return p.startsWith('/') || /^[a-zA-Z]:\//.test(p);
}

/** Joins and normalizes POSIX-style paths without depending on node:path. */
export function resolvePath(root: string, p: string): string {
  const path = toPosix(p);
  const joined = isAbsolute(path) ? path : `${toPosix(root).replace(/\/+$/, '')}/${path}`;
  const drive = /^[a-zA-Z]:/.exec(joined)?.[0] ?? '';
  const out: string[] = [];
  for (const seg of joined.slice(drive.length).split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') out.pop();
    else out.push(seg);
  }
  return `${drive}/${out.join('/')}`;
}

/**
 * A module reference in the config: a path when it starts with `.` or `/`
 * (resolved against the config folder), otherwise a package specifier kept as is.
 */
function resolveModuleRef(root: string, ref: string): string {
  return ref.startsWith('.') || isAbsolute(toPosix(ref)) ? resolvePath(root, ref) : ref;
}

function normalizeBase(base: string | undefined): string {
  if (!base) return '/';
  return base.endsWith('/') ? base : `${base}/`;
}

function normalizeModules(
  modules: string[] | Record<string, string> | undefined,
): Record<string, string> {
  if (!modules) return {};
  if (Array.isArray(modules)) return Object.fromEntries(modules.map((m) => [m, m]));
  return { ...modules };
}

export interface ValidateOptions {
  /** Folder that relative paths resolve against: the config file's folder. */
  root: string;
  /** Shown in error messages. */
  configFile?: string;
}

/**
 * Validates a raw config (the default export of `showdeck.config.ts`) and resolves it.
 * Throws `ShowdeckConfigError` with one readable line per problem.
 */
export function validateConfig(raw: unknown, options: ValidateOptions): ResolvedConfig {
  if (typeof raw === 'object' && raw !== null && 'renderers' in raw) {
    throw new ShowdeckConfigError(
      [
        'renderers: replaced by "plugins". Install a plugin per framework and list it, e.g. plugins: [react(), html()] with react from @showdeckjs/react-plugin and html from @showdeckjs/html-plugin',
      ],
      options.configFile,
    );
  }
  const rawPlugins: unknown =
    typeof raw === 'object' && raw !== null && 'plugins' in raw ? raw.plugins : [];
  if (Array.isArray(rawPlugins)) {
    const factories = rawPlugins.flatMap((p, i) => (typeof p === 'function' ? [i] : []));
    if (factories.length > 0)
      throw new ShowdeckConfigError(
        factories.map(
          (i) =>
            `plugins[${String(i)}]: not a Showdeck plugin. Call the plugin factory: plugins: [react()], not [react]`,
        ),
        options.configFile,
      );
  }
  const result = configSchema.safeParse(raw);
  if (!result.success) {
    throw new ShowdeckConfigError(
      formatIssues(result.error.issues, knownKeysAt),
      options.configFile,
    );
  }
  // Zod strips members it doesn't know; keep the user's own plugin objects.
  const plugins = (raw as { plugins: ShowdeckPlugin[] }).plugins;
  return resolveConfig(result.data, plugins, options);
}

function resolveConfig(
  config: ParsedConfig,
  plugins: ShowdeckPlugin[],
  { root, configFile }: ValidateOptions,
): ResolvedConfig {
  const absRoot = resolvePath('/', root);
  const products: ResolvedProductConfig[] = config.products.map((p) => {
    const content = (Array.isArray(p.content) ? p.content : [p.content]).map((g) =>
      resolvePath(absRoot, g),
    );
    const cemAnalyze = p.metadata?.cemAnalyze;
    const product: ResolvedProductConfig = {
      id: p.id,
      name: p.name,
      content,
      metadata: {
        cemAnalyze:
          cemAnalyze === true
            ? { globs: [] }
            : cemAnalyze === false || cemAnalyze === undefined
              ? false
              : cemAnalyze,
      },
    };
    if (p.summary !== undefined) product.summary = p.summary;
    if (p.package !== undefined) product.package = p.package;
    if (p.categories) product.categories = p.categories;
    if (p.metadata?.cem) product.metadata.cem = resolvePath(absRoot, p.metadata.cem);
    if (p.metadata?.tsconfig) product.metadata.tsconfig = resolvePath(absRoot, p.metadata.tsconfig);
    return product;
  });

  const kinds = plugins.flatMap((plugin) =>
    plugin.kinds.map((k: DeckKind) => ({ ...k, plugin: plugin.name })),
  );
  const preview = config.preview ?? {};
  const resolved: ResolvedConfig = {
    root: absRoot,
    title: config.title,
    dir: config.dir ?? 'ltr',
    lang: config.lang ?? 'en',
    base: normalizeBase(config.base),
    products,
    plugins,
    kinds,
    defaultKind: config.defaultKind ?? kinds[0]?.kind ?? '',
    preview: {
      wrappers: {},
      themes: [...(preview.themes ?? DEFAULT_THEMES)],
      directions: [...(preview.directions ?? DEFAULT_DIRECTIONS)],
      viewports: { ...(preview.viewports ?? DEFAULT_VIEWPORTS) },
      backgrounds: { ...preview.backgrounds },
      layout: preview.layout ?? 'padded',
    },
    live: { modules: normalizeModules(config.live?.modules) },
    devRoutesInProd: config.devRoutesInProd ?? false,
  };
  if (configFile !== undefined) resolved.configFile = toPosix(configFile);
  if (config.description) resolved.description = config.description;
  if (config.editUrl) resolved.editUrl = config.editUrl;
  if (config.brand) {
    const b = config.brand;
    const brand: ResolvedBrand = { showTitle: b.showTitle ?? true };
    if (b.logo) brand.logo = resolvePath(absRoot, b.logo);
    if (b.logoDark ?? b.logo)
      brand.logoDark = resolvePath(absRoot, (b.logoDark ?? b.logo) as string);
    if (b.favicon) brand.favicon = resolvePath(absRoot, b.favicon);
    if (b.font) brand.font = b.font;
    if (b.preset) brand.preset = b.preset;
    if (b.accent)
      brand.accent = typeof b.accent === 'string' ? { light: b.accent, dark: b.accent } : b.accent;
    resolved.brand = brand;
  }
  if (preview.setup) resolved.preview.setup = resolveModuleRef(absRoot, preview.setup);
  for (const [kind, ref] of Object.entries(preview.wrappers ?? {}))
    resolved.preview.wrappers[kind] = resolveModuleRef(absRoot, ref);
  if (config.ui) resolved.ui = resolveModuleRef(absRoot, config.ui);
  if (config.tokens) resolved.tokens = resolveModuleRef(absRoot, config.tokens);
  if (config.pages) resolved.pages = resolvePath(absRoot, config.pages);
  if (config.sidebar) resolved.sidebar = config.sidebar;
  if (config.mdxComponents)
    resolved.mdxComponents = resolveModuleRef(absRoot, config.mdxComponents);
  return resolved;
}
