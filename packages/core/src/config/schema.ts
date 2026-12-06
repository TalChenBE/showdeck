import { z } from 'zod';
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

const renderer = z.enum(['html', 'react', 'dom'], {
  error: (issue) => `unknown renderer ${JSON.stringify(issue.input)}. Available: html, react, dom`,
});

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
});

const moduleName = nonEmpty('module name');

export const wrappersSchema = z.strictObject({
  react: nonEmpty('preview.wrappers.react').optional(),
});

export const previewSchema = z.strictObject({
  setup: nonEmpty('preview.setup').optional(),
  wrappers: wrappersSchema.optional(),
  themes: z.array(nonEmpty('theme')).min(1, 'list at least one theme').optional(),
  directions: z.array(direction).min(1, 'list at least one direction').optional(),
  viewports: z
    .record(
      z.string(),
      z.number().int('must be a whole number of px').positive('must be a positive width in px'),
    )
    .optional(),
});

export const liveSchema = z.strictObject({
  modules: z
    .union([z.array(moduleName), z.record(moduleName, moduleName)], {
      error: 'modules must be a list of module names or a { name: specifier } map',
    })
    .optional(),
});

export const configSchema = z
  .strictObject({
    title: nonEmpty('title'),
    base: z
      .string()
      .refine((b) => b.startsWith('/'), 'must start with "/", e.g. "/" or "/docs/"')
      .optional(),
    products: z
      .array(productSchema, { error: 'products must be a list' })
      .min(1, 'add at least one product'),
    renderers: z.array(renderer).min(1, 'enable at least one renderer').optional(),
    preview: previewSchema.optional(),
    live: liveSchema.optional(),
    ui: nonEmpty('ui').optional(),
    tokens: nonEmpty('tokens').optional(),
    pages: nonEmpty('pages').optional(),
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
    const renderers = config.renderers ?? [];
    const dup = renderers.find((r, i) => renderers.indexOf(r) !== i);
    if (dup) {
      ctx.addIssue({ code: 'custom', path: ['renderers'], message: `"${dup}" is listed twice` });
    }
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
