/**
 * Turns the MDX blocks of a docs page into plain Markdown for AI tools: a `<PropsTable />` becomes
 * the component's API as tables, a `<TokenTable>` or `<ColorPalette>` becomes a table of names and
 * values, and an example block becomes a pointer to the example's code further down the page.
 * Everything else stays as written.
 */
import type { ComponentApi, DeckEntry } from '@showdeckjs/core';

export interface JsxAttr {
  kind: 'string' | 'expression' | 'flag';
  value: string;
}

export interface JsxBlock {
  name: string;
  start: number;
  end: number;
  attrs: Record<string, JsxAttr>;
}

/**
 * Self-closing JSX elements with one of the given names, outside code (fences and `inline`
 * spans: a guide that quotes a block shows it, it doesn't use it). Attribute values
 * may be strings or `{expressions}` with nested braces and strings.
 */
export function findBlocks(mdx: string, names: readonly string[]): JsxBlock[] {
  const blocks: JsxBlock[] = [];
  const code = codeRanges(mdx);
  const pattern = new RegExp(`<(${names.join('|')})(?=[\\s/>])`, 'g');
  for (const match of mdx.matchAll(pattern)) {
    const start = match.index;
    if (code.some(([a, b]) => start >= a && start < b)) continue;
    const parsed = parseAttrs(mdx, start + match[0].length);
    if (parsed) blocks.push({ name: match[1] ?? '', start, end: parsed.end, attrs: parsed.attrs });
  }
  return blocks;
}

/** Code fences, plus inline code spans outside them. */
function codeRanges(text: string): [number, number][] {
  const fences = fenceRanges(text);
  const spans: [number, number][] = [];
  for (const m of text.matchAll(/(`+)(?:(?!\1)[^\n])+?\1/g)) {
    if (!fences.some(([a, b]) => m.index >= a && m.index < b))
      spans.push([m.index, m.index + m[0].length]);
  }
  return [...fences, ...spans];
}

function fenceRanges(text: string): [number, number][] {
  const ranges: [number, number][] = [];
  const fence = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$/gm;
  for (const m of text.matchAll(fence)) ranges.push([m.index, m.index + m[0].length]);
  return ranges;
}

/** Reads attributes up to `/>`. Undefined for an element with children (`>`). */
function parseAttrs(
  text: string,
  from: number,
): { attrs: Record<string, JsxAttr>; end: number } | undefined {
  const attrs: Record<string, JsxAttr> = {};
  let i = from;
  const skipSpace = () => {
    while (i < text.length && /\s/.test(text[i] ?? '')) i++;
  };
  for (;;) {
    skipSpace();
    if (text.startsWith('/>', i)) return { attrs, end: i + 2 };
    if (text[i] === '>' || i >= text.length) return undefined;
    const name = /^[A-Za-z_][\w-]*/.exec(text.slice(i))?.[0];
    if (!name) return undefined;
    i += name.length;
    skipSpace();
    if (text[i] !== '=') {
      attrs[name] = { kind: 'flag', value: '' };
      continue;
    }
    i++;
    skipSpace();
    const quote = text[i];
    if (quote === '"' || quote === "'") {
      const close = text.indexOf(quote, i + 1);
      if (close < 0) return undefined;
      attrs[name] = { kind: 'string', value: text.slice(i + 1, close) };
      i = close + 1;
    } else if (quote === '{') {
      const close = matchBrace(text, i);
      if (close < 0) return undefined;
      attrs[name] = { kind: 'expression', value: text.slice(i + 1, close).trim() };
      i = close + 1;
    } else return undefined;
  }
}

/** Index of the `}` that closes the `{` at `open`, skipping strings and template literals. */
function matchBrace(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      for (i++; i < text.length && text[i] !== ch; i++) if (text[i] === '\\') i++;
    } else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return i;
  }
  return -1;
}

/** The `import … from '…'` statements at the top level of an MDX file. */
export function mdxImports(mdx: string): string[] {
  const fences = fenceRanges(mdx);
  return [...mdx.matchAll(/^import\s[\s\S]*?from\s+['"][^'"]+['"];?[ \t]*$/gm)]
    .filter((m) => !fences.some(([a, b]) => m.index >= a && m.index < b))
    .map((m) => m[0]);
}

/** Drops the top-level imports: they mean nothing outside the site. */
export function stripImports(mdx: string): string {
  let out = mdx;
  for (const line of mdxImports(mdx)) out = out.replace(line, '');
  return out.replace(/\n{3,}/g, '\n\n');
}

const cell = (text: string | undefined) =>
  (text ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\s*\n\s*/g, ' ')
    .trim();
const code = (text: string | undefined) => (text ? `\`${cell(text).replace(/`/g, "'")}\`` : '');

function table(head: string[], rows: string[][]): string {
  return [
    `| ${head.join(' | ')} |`,
    `| ${head.map(() => '---').join(' | ')} |`,
    ...rows.map((r) => `| ${r.join(' | ')} |`),
  ].join('\n');
}

/** A component's API as Markdown tables, under an `## API` heading. */
export function apiMarkdown(api: ComponentApi): string {
  const out = ['## API'];
  const members = (title: string, kind: ComponentApi['members'][number]['kind']) => {
    const list = api.members.filter((m) => m.kind === kind);
    if (list.length === 0) return;
    out.push(
      `### ${title}`,
      table(
        ['Name', 'Type', 'Default', 'Description'],
        list.map((m) => [
          code(m.name) + (m.required ? ' (required)' : ''),
          code(m.type),
          code(m.default),
          cell(m.description),
        ]),
      ),
    );
  };
  members('Props', 'prop');
  members('Attributes', 'attribute');
  members('Properties', 'property');
  const named = (
    title: string,
    rows: { name: string; type?: string; default?: string; description?: string }[],
  ) => {
    if (rows.length === 0) return;
    const typed = rows.some((r) => r.type);
    const defaulted = rows.some((r) => r.default);
    out.push(
      `### ${title}`,
      table(
        ['Name', ...(typed ? ['Type'] : []), ...(defaulted ? ['Default'] : []), 'Description'],
        rows.map((r) => [
          code(r.name || '(default)'),
          ...(typed ? [code(r.type)] : []),
          ...(defaulted ? [code(r.default)] : []),
          cell(r.description),
        ]),
      ),
    );
  };
  named('Events', api.events);
  named('Slots', api.slots);
  named('CSS parts', api.cssParts);
  named('CSS custom properties', api.cssProperties);
  return out.length > 1 ? out.join('\n\n') : '';
}

type TokenList = { name: string; value: string; description?: string }[];

/** A value passed as `tokens` or `colors`, if it has the shape those blocks accept. */
export function asTokens(value: unknown): TokenList | undefined {
  if (Array.isArray(value)) {
    const list = value.filter(
      (t): t is TokenList[number] =>
        typeof t === 'object' &&
        t !== null &&
        typeof (t as { name?: unknown }).name === 'string' &&
        typeof (t as { value?: unknown }).value === 'string',
    );
    return list.length === value.length ? list : undefined;
  }
  if (typeof value !== 'object' || value === null) return undefined;
  const entries = Object.entries(value);
  if (!entries.every(([, v]) => typeof v === 'string')) return undefined;
  return entries.map(([name, v]) => ({ name, value: v as string }));
}

export function tokensMarkdown(tokens: TokenList, label?: string): string {
  const described = tokens.some((t) => t.description);
  const rows = tokens.map((t) => [
    code(t.name),
    code(t.value),
    ...(described ? [cell(t.description)] : []),
  ]);
  const head = ['Token', 'Value', ...(described ? ['Description'] : [])];
  return [label ? `**${cell(label)}**` : '', table(head, rows)].filter(Boolean).join('\n\n');
}

const EXAMPLE_BLOCKS = ['Hero', 'Example', 'Playground'];
const TOKEN_BLOCKS = ['TokenTable', 'ColorPalette'];

export interface ExpandOptions {
  api?: ComponentApi | undefined;
  decks?: DeckEntry[];
  /**
   * Evaluates attribute expressions in the context of the file's imports. Undefined values are
   * expressions it could not evaluate.
   */
  evaluate?: (imports: string[], expressions: string[]) => Promise<unknown[]>;
}

/** The MDX body, with the blocks above turned into Markdown and the imports dropped. */
export async function expandBlocks(mdx: string, options: ExpandOptions = {}): Promise<string> {
  const blocks = findBlocks(mdx, ['PropsTable', 'Usage', ...EXAMPLE_BLOCKS, ...TOKEN_BLOCKS]);
  const tokenExprs = blocks
    .filter((b) => TOKEN_BLOCKS.includes(b.name))
    .map((b) => (b.name === 'TokenTable' ? b.attrs['tokens'] : b.attrs['colors']));
  const expressions = tokenExprs.flatMap((a) => (a?.kind === 'expression' ? [a.value] : []));
  const values =
    expressions.length > 0 && options.evaluate
      ? await options.evaluate(mdxImports(mdx), expressions).catch(() => [])
      : [];
  const valueOf = new Map(expressions.map((e, i) => [e, values[i]]));

  let out = '';
  let at = 0;
  for (const block of blocks) {
    out += mdx.slice(at, block.start);
    at = block.end;
    out += replacement(block, options, valueOf) ?? mdx.slice(block.start, block.end);
  }
  return stripImports(out + mdx.slice(at));
}

function replacement(
  block: JsxBlock,
  options: ExpandOptions,
  valueOf: Map<string, unknown>,
): string | undefined {
  const attr = (name: string) => block.attrs[name]?.value;
  switch (block.name) {
    case 'PropsTable':
      // Another component's table, or no API: the tag says nothing useful on its own.
      if (attr('component') || attr('product')) return undefined;
      return options.api ? apiMarkdown(options.api) : '';
    case 'Usage':
      return ''; // The install and import lines are at the top of the page.
    case 'TokenTable':
    case 'ColorPalette': {
      const source = block.attrs[block.name === 'TokenTable' ? 'tokens' : 'colors'];
      if (!source || source.kind !== 'expression') return undefined;
      const tokens = asTokens(valueOf.get(source.value));
      if (!tokens) return undefined;
      return tokensMarkdown(tokens, attr('label') ?? attr('title'));
    }
    default: {
      // Hero, Example, Playground: point at the example's code, listed under "Examples".
      if (attr('component') || attr('product')) return undefined;
      const id = attr('id');
      const deck = options.decks?.find((d) => d.id === id);
      if (!deck) return undefined;
      const what = block.name === 'Playground' ? 'Playground' : 'Example';
      return `_${what}: "${deck.title}" (code under Examples below)._`;
    }
  }
}
