/**
 * Control values: defaults, binding defaults and comparison. Pure functions shared by the shell
 * (controls panel) and the preview (renderers).
 */
import type { ComponentApi, ControlValues, ControlsSchema } from '../content/types.ts';

/** The default of every control that has one. */
export function defaultValues(schema: ControlsSchema | undefined): ControlValues {
  const values: ControlValues = {};
  for (const [name, def] of Object.entries(schema ?? {})) {
    if (def.default !== undefined) values[name] = def.default;
  }
  return values;
}

/**
 * Fills in `bind` where the schema leaves it out: `attr` when the component's API lists an
 * attribute with that name (Web Components), otherwise `prop`, as the spec says.
 */
export function withDefaultBindings(
  schema: ControlsSchema | undefined,
  api: ComponentApi | undefined,
): ControlsSchema {
  const attributes = new Set(
    (api?.members ?? []).filter((m) => m.kind === 'attribute').map((m) => m.name),
  );
  const out: ControlsSchema = {};
  for (const [name, def] of Object.entries(schema ?? {})) {
    out[name] = def.bind === undefined && attributes.has(name) ? { ...def, bind: 'attr' } : def;
  }
  return out;
}

/** Structural equality for control values (JSON-like data). */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) =>
    sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
  );
}

/** The values that differ from their control's default, in schema order. */
export function changedValues(values: ControlValues, schema: ControlsSchema): [string, unknown][] {
  return Object.entries(schema).flatMap(([name, def]): [string, unknown][] => {
    const value = values[name];
    if (value === undefined || sameValue(value, def.default)) return [];
    return [[name, value]];
  });
}
