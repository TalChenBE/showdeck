/**
 * Code snippets for the playground's code panel: a target plus control values in, markup out.
 * Pure and stable, so the output can be snapshot-tested. Pass the component's defaults
 * (`componentDefaults`) so the code does what the preview shows; see `changedValues`.
 */
import type { ControlDefinition, ControlValues, ControlsSchema } from '../content/types.ts';
import { changedValues } from './values.ts';

/** `JSON.stringify`, which returns `undefined` for `undefined` and functions. */
function stringify(v: unknown): string | undefined {
  const out: string | undefined = JSON.stringify(v);
  return out;
}

const escapeAttr = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeText = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function textOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return stringify(value) ?? '';
}

function jsLiteral(value: unknown, def: ControlDefinition): string {
  if (def.type === 'date' && typeof value === 'string') return `new Date(${JSON.stringify(value)})`;
  return stringify(value) ?? 'undefined';
}

/**
 * `<demo-date-input locale="he-IL" disabled></demo-date-input>`. Attribute-bound values become
 * attributes (booleans by presence), slot-bound values become content, and property-bound values
 * a short module script that sets them.
 */
export function toHtml(
  tagName: string,
  values: ControlValues,
  schema: ControlsSchema,
  defaults?: ControlValues,
): string {
  const attrs: string[] = [];
  const content: string[] = [];
  const props: string[] = [];
  for (const [name, value] of changedValues(values, schema, defaults)) {
    const def = schema[name] as ControlDefinition;
    if (def.bind === 'attr') {
      const attr = def.attr ?? name;
      if (value === true) attrs.push(attr);
      else if (value !== false && value !== null)
        attrs.push(`${attr}="${escapeAttr(textOf(value))}"`);
    } else if (def.bind === 'slot') {
      const body = escapeText(textOf(value));
      content.push(def.slot ? `<span slot="${escapeAttr(def.slot)}">${body}</span>` : body);
    } else {
      props.push(`el${propAccess(name)} = ${jsLiteral(value, def)};`);
    }
  }
  const open = `<${tagName}${attrs.map((a) => ` ${a}`).join('')}>`;
  const element =
    content.length <= 1
      ? `${open}${content[0] ?? ''}</${tagName}>`
      : `${open}\n${content.map((c) => `  ${c}`).join('\n')}\n</${tagName}>`;
  if (props.length === 0) return element;
  return [
    element,
    '<script type="module">',
    `  const el = document.querySelector(${JSON.stringify(tagName)});`,
    ...props.map((p) => `  ${p}`),
    '</script>',
  ].join('\n');
}

const propAccess = (name: string) =>
  /^[A-Za-z_$][\w$]*$/.test(name) ? `.${name}` : `[${JSON.stringify(name)}]`;

/** A single-quoted TypeScript string literal. */
const q = (s: string | undefined) =>
  `'${JSON.stringify(s ?? '')
    .slice(1, -1)
    .replace(/\\"/g, '"')
    .replace(/'/g, "\\'")}'`;

function tsLiteral(value: unknown, def: ControlDefinition): string {
  if (typeof value === 'string') return def.type === 'date' ? `new Date(${q(value)})` : q(value);
  return jsLiteral(value, def);
}

/**
 * The same element built in plain TypeScript, for apps without a framework:
 * `document.createElement`, then properties, attributes and slot content, then `append`.
 */
export function toDom(
  tagName: string,
  values: ControlValues,
  schema: ControlsSchema,
  defaults?: ControlValues,
): string {
  const lines = [`const el = document.createElement(${q(tagName)});`];
  const slots: string[] = [];
  let text: string | undefined;
  for (const [name, value] of changedValues(values, schema, defaults)) {
    const def = schema[name] as ControlDefinition;
    if (def.bind === 'attr') {
      const attr = q(def.attr ?? name);
      if (value === true) lines.push(`el.setAttribute(${attr}, '');`);
      else if (value !== false && value !== null)
        lines.push(`el.setAttribute(${attr}, ${q(textOf(value))});`);
    } else if (def.bind === 'slot' && !def.slot) {
      text = `el.textContent = ${q(textOf(value))};`;
    } else if (def.bind === 'slot') {
      const v = `${def.slot ?? 'slot'}Slot`.replace(/[^\w$]/g, '_');
      slots.push(
        `const ${v} = document.createElement('span');`,
        `${v}.slot = ${q(def.slot)};`,
        `${v}.textContent = ${q(textOf(value))};`,
        `el.append(${v});`,
      );
    } else {
      lines.push(`el${propAccess(name)} = ${tsLiteral(value, def)};`);
    }
  }
  // The default slot's text first: `textContent` would remove the named slots.
  if (text) lines.push(text);
  lines.push(...slots, 'document.body.append(el);');
  return lines.join('\n');
}

const MAX_LINE = 80;

function jsxProp(name: string, value: unknown): string {
  if (value === true) return name;
  if (typeof value === 'string' && !/["\\{}<>\n\r]/.test(value)) return `${name}="${value}"`;
  return `${name}={${stringify(value) ?? 'undefined'}}`;
}

function jsxChild(value: unknown): string {
  const s = textOf(value);
  return /[{}<>\n\r]/.test(s) || s !== s.trim() ? `{${JSON.stringify(s)}}` : s;
}

/**
 * `<Button variant="ghost" disabled>Click me</Button>`. `children` and the default slot become
 * the element's content; a named slot becomes a prop of that name.
 */
export function toJsx(
  componentName: string,
  values: ControlValues,
  schema: ControlsSchema,
  defaults?: ControlValues,
): string {
  const props: string[] = [];
  let children: string | undefined;
  for (const [name, value] of changedValues(values, schema, defaults)) {
    const def = schema[name] as ControlDefinition;
    if (name === 'children' || (def.bind === 'slot' && !def.slot)) {
      children = jsxChild(value);
    } else if (def.bind === 'slot' && def.slot) {
      props.push(jsxProp(def.slot, textOf(value)));
    } else if (def.bind === 'attr') {
      props.push(jsxProp(def.attr ?? name, value));
    } else {
      props.push(jsxProp(name, value));
    }
  }
  const inline = `<${componentName}${props.map((p) => ` ${p}`).join('')}`;
  const oneLine =
    children === undefined ? `${inline} />` : `${inline}>${children}</${componentName}>`;
  if (oneLine.length <= MAX_LINE) return oneLine;
  const head = [`<${componentName}`, ...props.map((p) => `  ${p}`)].join('\n');
  return children === undefined ? `${head}\n/>` : `${head}\n>\n  ${children}\n</${componentName}>`;
}
