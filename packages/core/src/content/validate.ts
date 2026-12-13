/**
 * Validation of `meta` and `controls` values once they have been read from a deck.
 * Returns readable issue lines; the caller adds the file name.
 */
import { z } from 'zod';
import { formatIssues } from '../config/errors.ts';
import type { ControlsSchema, ExampleMeta } from './types.ts';

const exampleMetaSchema = z.strictObject({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  order: z.number().optional(),
  draft: z.boolean().optional(),
  height: z.union([z.literal('auto'), z.number().positive()]).optional(),
  layout: z
    .enum(['centered', 'padded', 'fullscreen'], {
      error: (issue) =>
        `${JSON.stringify(issue.input)} is not a layout. Use "centered", "padded" or "fullscreen"`,
    })
    .optional(),
  events: z.array(z.string().min(1)).optional(),
});

const scalar = z.union([z.string(), z.number(), z.boolean()]);
const condition = z.union(
  [
    z.strictObject({ control: z.string().min(1), eq: scalar }),
    z.strictObject({ control: z.string().min(1), neq: scalar }),
    z.strictObject({ control: z.string().min(1), truthy: z.boolean() }),
  ],
  {
    error:
      'if must be { control, eq }, { control, neq } or { control, truthy }, e.g. { control: "variant", eq: "link" }',
  },
);
const display = {
  label: z.string().optional(),
  description: z.string().optional(),
  group: z.string().optional(),
  if: condition.optional(),
};
const binding = {
  bind: z.enum(['prop', 'attr', 'slot']).optional(),
  attr: z.string().min(1).optional(),
  slot: z.string().min(1).optional(),
};
const control = z.discriminatedUnion(
  'type',
  [
    z.strictObject({
      type: z.literal('boolean'),
      default: z.boolean().optional(),
      ...binding,
      ...display,
    }),
    z.strictObject({
      type: z.literal('text'),
      default: z.string().optional(),
      multiline: z.boolean().optional(),
      ...binding,
      ...display,
    }),
    z.strictObject({
      type: z.literal('number'),
      default: z.number().optional(),
      min: z.number().optional(),
      max: z.number().optional(),
      step: z.number().optional(),
      ...binding,
      ...display,
    }),
    z.strictObject({
      type: z.enum(['select', 'radio']),
      options: z.array(z.union([z.string(), z.number()])).min(1),
      default: z.union([z.string(), z.number()]).optional(),
      ...binding,
      ...display,
    }),
    z.strictObject({
      type: z.literal('color'),
      default: z.string().optional(),
      ...binding,
      ...display,
    }),
    z.strictObject({
      type: z.literal('date'),
      default: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}/, 'must be an ISO date string, e.g. "2026-12-06"')
        .optional(),
      ...binding,
      ...display,
    }),
    z.strictObject({
      type: z.literal('json'),
      default: z.unknown().optional(),
      ...binding,
      ...display,
    }),
  ],
  { error: 'type must be one of boolean, text, number, select, radio, color, date, json' },
);
const controlsSchema = z.record(z.string(), control).superRefine((controls, ctx) => {
  const names = Object.keys(controls);
  for (const [name, def] of Object.entries(controls)) {
    const on = def.if?.control;
    if (on === undefined || (on !== name && names.includes(on))) continue;
    ctx.addIssue({
      code: 'custom',
      path: [name, 'if', 'control'],
      message:
        on === name
          ? 'a control cannot depend on itself'
          : `"${on}" is not a control of this deck. Use one of: ${names.filter((n) => n !== name).join(', ')}`,
    });
  }
});

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; issues: string[] };

function run<T>(schema: z.ZodType, raw: unknown, prefix: string): ValidationResult<T> {
  const r = schema.safeParse(raw);
  if (r.success) return { ok: true, value: r.data as T };
  return {
    ok: false,
    issues: formatIssues(r.error.issues, () => []).map((line) =>
      line.startsWith('(config)') ? `${prefix}${line.slice(8)}` : `${prefix}.${line}`,
    ),
  };
}

export function validateExampleMeta(raw: unknown): ValidationResult<ExampleMeta> {
  return run<ExampleMeta>(exampleMetaSchema, raw, 'meta');
}

export function validateControls(raw: unknown): ValidationResult<ControlsSchema> {
  return run<ControlsSchema>(controlsSchema, raw, 'controls');
}
