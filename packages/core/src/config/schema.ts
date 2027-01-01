import { z } from 'zod';
import type { ShowdeckPlugin } from '../plugin/types.ts';
import type { ShowdeckConfig } from './types.ts';

/** Product ids that would clash with the shell's own routes. */
export const RESERVED_PRODUCT_IDS = ['dev', 'pages', 'preview', 'assets'] as const;

const KEBAB = /^[a-z][a-z\d]*(?:-[a-z\d]+)*$/;

const nonEmpty = (what: string) =>
  z.string({ error: `${what} must be a string` }).min(1, `${what} must not be empty`);

const productId = z
  .string({ error: 'id must be a string' })
  .regex(
    KEBAB,
    'must be kebab-case: lowercase letters, digits and single dashes, e.g. "design-system"',
  )
  .refine((id) => !(RESERVED_PRODUCT_IDS as readonly string[]).includes(id), {
    error: (issue) =>
      `"${String(issue.input)}" is reserved because it is used by a Showdeck route. Reserved ids: ${RESERVED_PRODUCT_IDS.join(', ')}`,
  });

// Plain (non-strict) objects: plugins may carry members added by later Showdeck versions.
const deckKindSchema = z.object({
  kind: z
    .string({ error: 'kind must be a string' })
    .regex(KEBAB, 'kind must be kebab-case, e.g. "react"'),
  suffix: z
    .string({ error: 'suffix must be a string' })
    .regex(/^\.decks\.[a-z\d]+$/, 'suffix must look like ".decks.<ext>", e.g. ".decks.tsx"'),
  label: nonEmpty('label'),
  language: nonEmpty('language'),
  renderer: nonEmpty('renderer').refine(
    (r) => !r.startsWith('.'),
    'renderer must be an absolute path or a package specifier, not a relative path',
  ),
  metaSidecar: z.boolean().optional(),
  importQuery: z.string().optional(),
  snippet: z.enum(['html', 'jsx', 'dom']).optional(),
  live: nonEmpty('live')
    .refine(
      (r) => !r.startsWith('.'),
      'live must be an absolute path or a package specifier, not a relative path',
    )
    .optional(),
});

type ViteHook = NonNullable<ShowdeckPlugin['vite']>;
type ApiHook = NonNullable<ShowdeckPlugin['api']>;

const pluginSchema = z.object(
  {
    name: nonEmpty('plugin name'),
    kinds: z.array(deckKindSchema).min(1, 'a plugin must register at least one deck kind'),
    vite: z.custom<ViteHook>((v) => typeof v === 'function', 'vite must be a function').optional(),
    optimizeDeps: z.array(nonEmpty('module name')).optional(),
    api: z.custom<ApiHook>((v) => typeof v === 'function', 'api must be a function').optional(),
    liveModules: z.array(nonEmpty('module name')).optional(),
  },
  {
    error: 'not a Showdeck plugin. Call the plugin factory: plugins: [react()], not [react]',
  },
);

const direction = z.enum(['ltr', 'rtl'], {
  error: (issue) => `${JSON.stringify(issue.input)} is not a direction. Use "ltr" or "rtl"`,
});

export const metadataSchema = z.strictObject({
  cem: nonEmpty('metadata.cem').optional(),
  cemAnalyze: z
    .union([z.boolean(), z.strictObject({ globs: z.array(nonEmpty('glob')).min(1) })], {
      error: 'cemAnalyze must be true, false or { globs: string[] }',
    })
    .optional(),
  tsconfig: nonEmpty('metadata.tsconfig').optional(),
});

export const productSchema = z.strictObject({
  id: productId,
  name: nonEmpty('name'),
  summary: z.string().optional(),
  package: nonEmpty('package').optional(),
  content: z.union(
    [
      nonEmpty('content'),
      z.array(nonEmpty('content glob')).min(1, 'content must list at least one glob'),
    ],
    {
      error: 'content must be a glob string or a non-empty list of globs',
    },
  ),
  metadata: metadataSchema.optional(),
  categories: z
    .array(nonEmpty('category'), {
      error: "categories must be a list of names, e.g. ['Atoms', 'Molecules', 'Organisms']",
    })
    .optional(),
});

const moduleName = nonEmpty('module name');

export const wrappersSchema = z.record(z.string(), nonEmpty('wrapper'));

export const previewSchema = z.strictObject({
  setup: nonEmpty('preview.setup').optional(),
  wrappers: wrappersSchema.optional(),
  themes: z.array(nonEmpty('theme')).min(1, 'list at least one theme').optional(),
  directions: z.array(direction).min(1, 'list at least one direction').optional(),
  layout: z
    .enum(['centered', 'padded', 'fullscreen'], {
      error: 'layout must be "centered", "padded" or "fullscreen"',
    })
    .optional(),
  viewports: z
    .record(
      z.string(),
      z.number().int('must be a whole number of px').positive('must be a positive width in px'),
    )
    .optional(),
  backgrounds: z.record(z.string(), nonEmpty('background')).optional(),
});

export const liveSchema = z.strictObject({
  modules: z
    .union([z.array(moduleName), z.record(moduleName, moduleName)], {
      error: 'modules must be a list of module names or a { name: specifier } map',
    })
    .optional(),
});

const hexColor = z
  .string({ error: 'must be a hex color string' })
  .regex(/^#(?:[\da-f]{3}|[\da-f]{6})$/i, 'must be a hex color like "#6d28d9"');

export const brandSchema = z.strictObject({
  logo: nonEmpty('brand.logo').optional(),
  logoDark: nonEmpty('brand.logoDark').optional(),
  showTitle: z.boolean().optional(),
  preset: z
    .enum(['default', 'neutral', 'soft', 'sharp'], {
      error: 'preset must be "default", "neutral", "soft" or "sharp"',
    })
    .optional(),
  accent: z
    .union([hexColor, z.strictObject({ light: hexColor, dark: hexColor })], {
      error: 'accent must be a hex color like "#6d28d9", or { light, dark }',
    })
    .optional(),
  font: nonEmpty('brand.font').optional(),
  favicon: nonEmpty('brand.favicon').optional(),
});

export const configSchema = z
  .strictObject({
    title: nonEmpty('title'),
    description: z.string().optional(),
    editUrl: z
      .string()
      .refine((v) => v.includes('{path}'), {
        error: 'editUrl must contain {path}, e.g. "https://github.com/acme/ui/edit/main/{path}"',
      })
      .optional(),
    brand: brandSchema.optional(),
    dir: z.enum(['ltr', 'rtl'], { error: 'dir must be "ltr" or "rtl"' }).optional(),
    lang: nonEmpty('lang').optional(),
    base: z
      .string()
      .refine((b) => b.startsWith('/'), 'must start with "/", e.g. "/" or "/docs/"')
      .optional(),
    products: z
      .array(productSchema, { error: 'products must be a list' })
      .min(1, 'add at least one product'),
    plugins: z
      .array(pluginSchema, {
        error:
          'plugins must be a list, e.g. plugins: [html()] with html from @showdeckjs/html-plugin',
      })
      .min(1, 'add at least one framework plugin, e.g. html() from @showdeckjs/html-plugin'),
    defaultKind: nonEmpty('defaultKind').optional(),
    preview: previewSchema.optional(),
    live: liveSchema.optional(),
    ui: nonEmpty('ui').optional(),
    tokens: nonEmpty('tokens').optional(),
    pages: nonEmpty('pages').optional(),
    sidebar: z
      .array(
        z.union([
          nonEmpty('sidebar entry'),
          z.strictObject({
            section: nonEmpty('section'),
            pages: z.array(nonEmpty('page')).min(1, 'a section needs at least one page'),
          }),
        ]),
        {
          error:
            "sidebar must be a list of page slugs and sections, e.g. ['index', { section: 'Guides', pages: ['theming'] }]",
        },
      )
      .optional(),
    mdxComponents: nonEmpty('mdxComponents').optional(),
    devRoutesInProd: z.boolean().optional(),
  })
  .superRefine((config, ctx) => {
    const seen = new Map<string, number>();
    config.products.forEach((p, i) => {
      const first = seen.get(p.id);
      if (first !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['products', i, 'id'],
          message: `duplicate product id "${p.id}" (also used by products[${String(first)}])`,
        });
      } else {
        seen.set(p.id, i);
      }
    });
    const kindOwner = new Map<string, string>();
    const suffixOwner = new Map<string, string>();
    config.plugins.forEach((plugin, i) => {
      plugin.kinds.forEach((k, j) => {
        const path = ['plugins', i, 'kinds', j];
        const kindBy = kindOwner.get(k.kind);
        if (kindBy !== undefined)
          ctx.addIssue({
            code: 'custom',
            path: [...path, 'kind'],
            message: `kind "${k.kind}" is registered by both plugin "${kindBy}" and plugin "${plugin.name}"`,
          });
        else kindOwner.set(k.kind, plugin.name);
        const suffixBy = suffixOwner.get(k.suffix);
        if (suffixBy !== undefined)
          ctx.addIssue({
            code: 'custom',
            path: [...path, 'suffix'],
            message: `"${k.suffix}" files are claimed by both plugin "${suffixBy}" and plugin "${plugin.name}"`,
          });
        else suffixOwner.set(k.suffix, plugin.name);
      });
    });
    const known = [...kindOwner.keys()];
    const checkKind = (kind: string, path: PropertyKey[]) => {
      if (kindOwner.size === 0 || kindOwner.has(kind)) return;
      ctx.addIssue({
        code: 'custom',
        path,
        message: `no configured plugin provides kind "${kind}". Available: ${known.join(', ')}`,
      });
    };
    if (config.defaultKind !== undefined) checkKind(config.defaultKind, ['defaultKind']);
    for (const kind of Object.keys(config.preview?.wrappers ?? {}))
      checkKind(kind, ['preview', 'wrappers', kind]);
  });

/** The validated config, before defaults and path resolution. */
export type ParsedConfig = z.output<typeof configSchema>;

/**
 * Compile-time checks: every documented `ShowdeckConfig` passes the schema's types, and both
 * have the same top-level options.
 */
type SchemaInput = z.input<typeof configSchema>;
type Assert<T extends true> = T;
type SameKeys<A, B> = [keyof A] extends [keyof B]
  ? [keyof B] extends [keyof A]
    ? true
    : false
  : false;
export type _ConfigAssignable = Assert<ShowdeckConfig extends SchemaInput ? true : false>;
export type _ConfigSameKeys = Assert<SameKeys<ShowdeckConfig, SchemaInput>>;
