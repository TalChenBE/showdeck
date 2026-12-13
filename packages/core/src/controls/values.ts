/**
 * Control values: defaults, binding defaults and comparison. Pure functions shared by the shell
 * (controls panel) and the preview (renderers).
 */
import type {
  ComponentApi,
  ControlDefinition,
  ControlValues,
  ControlsSchema,
} from '../content/types.ts';
import { memberDefault } from './auto.ts';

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

/**
 * What the component itself does when a control's prop or attribute is left out: the default its
 * API documents. Controls without a documented default are missing from the result.
 */
export function componentDefaults(
  schema: ControlsSchema,
  api: ComponentApi | undefined,
): ControlValues {
  const out: ControlValues = {};
  for (const [name, def] of Object.entries(schema)) {
    if (def.bind === 'slot') continue;
    const key = def.bind === 'attr' ? (def.attr ?? name) : name;
    const member = api?.members.find(
      (m) =>
        m.name === key && (def.bind === 'attr' ? m.kind === 'attribute' : m.kind !== 'attribute'),
    );
    const value = member ? memberDefault(member) : undefined;
    if (value !== undefined) out[name] = value;
  }
  return out;
}

/**
 * The values to write out, in schema order. With `defaults` (see `componentDefaults`), a value is
 * left out only when the component would behave the same without it: it equals the component's
 * default, or it is `false` and the component documents none. Without `defaults`, values equal to
 * their control's default are left out.
 */
export function changedValues(
  values: ControlValues,
  schema: ControlsSchema,
  defaults?: ControlValues,
): [string, unknown][] {
  return Object.entries(schema).flatMap(([name, def]): [string, unknown][] => {
    const value = values[name];
    if (value === undefined) return [];
    if (defaults === undefined) return sameValue(value, def.default) ? [] : [[name, value]];
    if (name in defaults) return sameValue(value, defaults[name]) ? [] : [[name, value]];
    return value === false ? [] : [[name, value]];
  });
}

/** Whether a control shows in the panel, given the current values (its `if`). */
export function controlVisible(def: ControlDefinition, values: ControlValues): boolean {
  const when = def.if;
  if (!when) return true;
  const value = values[when.control];
  if ('eq' in when) return value === when.eq;
  if ('neq' in when) return value !== when.neq;
  return Boolean(value) === when.truthy;
}

/**
 * A control's label from its prop name: `readOnly`, `read-only` and `read_only` all become
 * "Read only"; acronyms stay (`ariaURL` → "Aria URL").
 */
export function humanize(name: string): string {
  const words = name
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .trim()
    .split(/\s+/)
    .map((w, i) => (/^[A-Z\d]+$/.test(w) && w.length > 1 ? w : i === 0 ? w : w.toLowerCase()));
  const text = words.join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
