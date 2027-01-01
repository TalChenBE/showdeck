import { describe, expect, it } from 'vitest';
import type { ComponentApi, DeckEntry, Manifest } from '@showdeckjs/core';
import type { ManifestFiles } from '../src/discovery/build.ts';
import { absoluteImports, evaluationModule } from '../src/llms-eval.ts';
import { apiMarkdown, expandBlocks, findBlocks, mdxImports } from '../src/llms-blocks.ts';
import { llmsTxt, pageMarkdown } from '../src/llms.ts';

const api: ComponentApi = {
  exportName: 'Button',
  members: [
    {
      name: 'variant',
      kind: 'prop',
      type: "'primary' | 'ghost'",
      default: 'primary',
      description: 'How loud.',
    },
    { name: 'children', kind: 'prop', type: 'ReactNode', required: true },
  ],
  events: [],
  slots: [],
  cssParts: [],
  cssProperties: [],
};

const decks = [{ id: 'basic', title: 'Basic' }] as DeckEntry[];

describe('findBlocks', () => {
  it('reads string, expression and flag attributes, with nested braces, outside code fences', () => {
    const mdx = [
      '<TokenTable tokens={pick(light, "--x-{")} kind="color" wide />',
      '```mdx',
      '<TokenTable tokens={nope} />',
      '```',
      '<Example id="a">children are left alone</Example>',
    ].join('\n');
    const blocks = findBlocks(mdx, ['TokenTable', 'Example']);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.attrs).toEqual({
      tokens: { kind: 'expression', value: 'pick(light, "--x-{")' },
      kind: { kind: 'string', value: 'color' },
      wide: { kind: 'flag', value: '' },
    });
  });

  it('skips blocks quoted in inline code, like a table that documents them', () => {
    const mdx = [
      '| In the docs page              | In the Markdown |',
      '| `<TokenTable tokens={...} />` | A table         |',
      'Use ``<ColorPalette colors={x} />`` for colors.',
      '<TokenTable tokens={real} />',
    ].join('\n');
    const blocks = findBlocks(mdx, ['TokenTable', 'ColorPalette']);
    expect(blocks.map((b) => b.attrs.tokens?.value)).toEqual(['real']);
  });

  it('finds top-level imports, not those in code fences', () => {
    const mdx = "import { a } from '../a.ts';\n\n```ts\nimport { b } from 'b';\n```\n";
    expect(mdxImports(mdx)).toEqual(["import { a } from '../a.ts';"]);
  });
});

describe('expandBlocks', () => {
  it('turns PropsTable into tables, examples into pointers, drops Usage and imports', async () => {
    const mdx = [
      "import { x } from './x.ts';",
      '<Hero id="basic" />',
      '## Developers',
      '<Usage />',
      '<PropsTable />',
    ].join('\n\n');
    const md = await expandBlocks(mdx, { api, decks });
    expect(md).not.toContain('import');
    expect(md).not.toContain('<Usage');
    expect(md).toContain('_Example: "Basic" (code under Examples below)._');
    expect(md).toContain(
      "| `variant` | `'primary' \\| 'ghost'` | `primary` | How loud. |\n| `children` (required) | `ReactNode` |  |  |",
    );
  });

  it('writes token tables from evaluated expressions, and keeps what it cannot evaluate', async () => {
    const mdx =
      '<TokenTable tokens={pick(light)} label="Colors" />\n\n<ColorPalette colors={broken} />';
    const md = await expandBlocks(mdx, {
      evaluate: (_imports, expressions) =>
        Promise.resolve(
          expressions.map((e) => (e === 'pick(light)' ? { '--brand': '#4f46e5' } : undefined)),
        ),
    });
    expect(md).toContain(
      '**Colors**\n\n| Token | Value |\n| --- | --- |\n| `--brand` | `#4f46e5` |',
    );
    expect(md).toContain('<ColorPalette colors={broken} />');
  });

  it('leaves blocks about another component as written', async () => {
    const md = await expandBlocks('<PropsTable component="icon" />', { api });
    expect(md).toBe('<PropsTable component="icon" />');
  });
});

describe('evaluation module', () => {
  it('makes relative imports absolute and guards each expression', () => {
    expect(
      absoluteImports(["import { a } from '../tokens.ts';"], '/r/docs/color/Color.docs.mdx'),
    ).toEqual(["import { a } from '/r/docs/tokens.ts';"]);
    const source = evaluationModule(["import { a } from '/a.ts';"], ['a.b']);
    expect(source).toContain('return (a.b);');
    expect(source).toContain('catch');
  });
});

describe('pages for AI tools', () => {
  const manifest = {
    pages: [],
    products: [
      {
        id: 'ds',
        name: 'DS',
        components: ['button', 'card', 'misc'],
        categories: ['Atoms', 'Organisms'],
      },
    ],
    components: {
      'ds/button': {
        id: 'button',
        key: 'ds/button',
        product: 'ds',
        title: 'Button',
        frontmatter: { category: 'Atoms', summary: 'Acts.' },
        decks: [],
      },
      'ds/card': {
        id: 'card',
        key: 'ds/card',
        product: 'ds',
        title: 'Card',
        frontmatter: { category: 'Organisms' },
        decks: [],
      },
      'ds/misc': {
        id: 'misc',
        key: 'ds/misc',
        product: 'ds',
        title: 'Misc',
        frontmatter: {},
        decks: [],
      },
    },
    examples: {},
  } as unknown as Manifest;

  it('groups llms.txt by category, in the configured order', () => {
    expect(llmsTxt(manifest, { title: 'T' })).toBe(
      '# T\n\n## DS\n\n### Atoms\n\n- [Button](ds/button.md): Acts.\n\n### Organisms\n\n- [Card](ds/card.md)\n\n### Other\n\n- [Misc](ds/misc.md)\n',
    );
  });

  it('adds the category, a generated import and the API, even without a docs page', async () => {
    const button = manifest.components['ds/button'];
    if (!button) throw new Error('fixture');
    const files = {
      variants: new Map(),
      docs: new Map(),
      watched: new Set(),
    } as unknown as ManifestFiles;
    const config = { products: [{ id: 'ds', name: 'DS', package: '@ds/ui' }], kinds: [] } as never;
    const md = await pageMarkdown(button, manifest, files, config, () => Promise.resolve(''), {
      apis: { 'ds/button': api },
    });
    expect(md).toContain('Category: Atoms');
    expect(md).toContain("```ts\nimport { Button } from '@ds/ui';\n```");
    expect(md).toContain(apiMarkdown(api));
  });
});
