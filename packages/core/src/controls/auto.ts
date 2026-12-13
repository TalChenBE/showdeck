/**
 * Controls generated from a component's API, for `<Playground auto />` on decks that export no
 * `controls`. React props and Web Component attributes, properties and slots.
 */
import type {
  ApiMember,
  ComponentApi,
  ControlDefinition,
  ControlsSchema,
} from '../content/types.ts';

/** Splits a TypeScript union type at its top level: `'a' | 'b' | undefined` → ["'a'", "'b'", 'undefined']. */
export function splitUnion(type: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | undefined;
  let current = '';
  let prev = '';
  for (const ch of type) {
    const before = prev;
    prev = ch;
    if (quote) {
      if (ch === quote) quote = undefined;
    } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if ('([{<'.includes(ch)) depth++;
    else if (')]}>'.includes(ch) && !(ch === '>' && before === '=')) depth--;
    else if (ch === '|' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current.trim());
  return parts.filter((p) => p !== '');
}

function literal(part: string): string | number | undefined {
  const m = /^(["'])(.*)\1$/.exec(part);
  if (m) return m[2];
  if (/^-?\d+(\.\d+)?$/.test(part)) return Number(part);
  return undefined;
}

type Shape =
  | { type: 'boolean' }
  | { type: 'text' }
  | { type: 'number' }
  | { type: 'select'; options: (string | number)[] };

/** Maps a type to a control, or `undefined` for functions, nodes and objects. */
export function controlShapeOf(type: string): Shape | undefined {
  const parts = splitUnion(type).filter((p) => p !== 'undefined' && p !== 'null');
  if (parts.length === 0) return undefined;
  if (parts.every((p) => p === 'boolean' || p === 'true' || p === 'false'))
    return { type: 'boolean' };
  if (parts.length === 1 && parts[0] === 'string') return { type: 'text' };
  if (parts.length === 1 && parts[0] === 'number') return { type: 'number' };
  const literals = parts.map(literal);
  if (literals.every((l) => l !== undefined)) return { type: 'select', options: literals };
  return undefined;
}

function parseDefault(raw: string | undefined, shape: Shape): unknown {
  if (raw === undefined) return undefined;
  const value = raw.trim();
  switch (shape.type) {
    case 'boolean':
      return value === 'true' ? true : value === 'false' ? false : undefined;
    case 'number':
      return /^-?\d+(\.\d+)?$/.test(value) ? Number(value) : undefined;
    case 'text': {
      const m = /^(["'`])(.*)\1$/.exec(value);
      return m ? m[2] : undefined;
    }
    case 'select': {
      // CEM quotes string defaults ("'md'"); react-docgen-typescript does not ("md").
      const l = literal(value) ?? value;
      return shape.options.includes(l) ? l : undefined;
    }
  }
}

function fromMember(
  member: ApiMember,
  shape: Shape,
  extra: Partial<ControlDefinition>,
): ControlDefinition {
  const def: Record<string, unknown> = { ...shape, ...extra };
  const d = parseDefault(member.default, shape);
  if (d !== undefined) def['default'] = d;
  if (member.description) def['description'] = member.description;
  return def as unknown as ControlDefinition;
}

/** The member's documented default as a control value, when its type and default allow one. */
export function memberDefault(member: ApiMember): unknown {
  const shape = controlShapeOf(member.type);
  return shape ? parseDefault(member.default, shape) : undefined;
}

const REACT_NODE = /^(React\.)?ReactNode$/;

/**
 * - React (`prop` members): booleans, strings, numbers and literal unions; functions, nodes and
 *   objects are skipped. `children: ReactNode` becomes a text control, so a playground can set a
 *   label.
 * - Web Components: attributes first (bound as attributes), then public properties with primitive
 *   types, then slots as text controls.
 */
export function autoControls(api: ComponentApi | undefined): ControlsSchema {
  const schema: ControlsSchema = {};
  if (!api) return schema;
  const props = api.members.filter((m) => m.kind === 'prop');
  for (const m of props) {
    if (
      m.name === 'children' &&
      REACT_NODE.test(splitUnion(m.type).filter((p) => p !== 'undefined')[0] ?? '')
    ) {
      schema['children'] = {
        type: 'text',
        ...(m.description ? { description: m.description } : {}),
      };
      continue;
    }
    const shape = controlShapeOf(m.type);
    if (shape) schema[m.name] = fromMember(m, shape, {});
  }
  for (const m of api.members.filter((x) => x.kind === 'attribute')) {
    const shape = controlShapeOf(m.type);
    if (shape) schema[m.name] = fromMember(m, shape, { bind: 'attr' });
  }
  for (const m of api.members.filter((x) => x.kind === 'property')) {
    const shape = controlShapeOf(m.type);
    if (shape && !(m.name in schema)) schema[m.name] = fromMember(m, shape, { bind: 'prop' });
  }
  for (const slot of api.slots) {
    const key = slot.name ? `slot:${slot.name}` : 'slot:default';
    schema[key] = {
      type: 'text',
      bind: 'slot',
      label: slot.name ? `${slot.name} slot` : 'Default slot',
      ...(slot.name ? { slot: slot.name } : {}),
      ...(slot.description ? { description: slot.description } : {}),
    };
  }
  return schema;
}

/** Event names a preview forwards to the events panel: the API's events and `on*` function props. */
export function eventNames(api: ComponentApi | undefined, extra: readonly string[] = []): string[] {
  const names = new Set<string>();
  for (const e of api?.events ?? []) names.add(e.name);
  for (const m of api?.members ?? []) {
    if (m.kind === 'prop' && /^on[A-Z]/.test(m.name) && m.type.includes('=>')) names.add(m.name);
  }
  for (const e of extra) names.add(e);
  return [...names];
}
