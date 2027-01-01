import { describe, expect, it } from 'vitest';
import { validateConfig, type DeckKind, type ShowdeckPlugin } from '@showdeckjs/core';
import { buildManifestFromFiles, ShowdeckContentError } from '../src/discovery/build.ts';
import type { ScannedProduct } from '../src/discovery/scan.ts';

const kind = (k: string, suffix: string, extra: Partial<DeckKind> = {}): DeckKind => ({
  kind: k,
  suffix,
  label: k,
  language: k,
  renderer: `/renderers/${k}.ts`,
  ...extra,
});
const plugin = (name: string, kinds: DeckKind[]): ShowdeckPlugin => ({ name, kinds });

/** Same kinds as the html and react plugins, in the order html, react, dom. */
const plugins = [
  plugin('html', [kind('html', '.decks.html', { metaSidecar: true })]),
  plugin('react', [kind('react', '.decks.tsx')]),
  plugin('dom', [kind('dom', '.decks.ts')]),
];

const config = validateConfig(
  {
    title: 'T',
    plugins,
    products: [
      { id: 'ds', name: 'Design System', content: 'ds/**' },
      { id: 'vis', name: 'Vis', content: 'vis/**' },
    ],
  },
  { root: '/r' },
);

function build(files: Record<string, string>, includeDrafts = true, cfg = config) {
  const scanned: ScannedProduct[] = cfg.products.map((p) => {
    const mine = Object.keys(files)
      .filter((f) => f.startsWith(`/r/${p.id}/`))
      .sort();
    return {
      id: p.id,
      decks: mine.filter((f) => /\.decks\.[a-z]+$/.test(f)),
      docs: mine.filter((f) => f.endsWith('.docs.mdx')),
    };
  });
  return buildManifestFromFiles(cfg, scanned, {
    includeDrafts,
    read: (f) => {
      const v = files[f];
      if (v === undefined) throw new Error(`missing ${f}`);
      return v;
    },
    exists: (f) => f in files,
  });
}

const tsx = (meta = '') => `${meta}\nexport default function D() { return null; }`;

describe('buildManifestFromFiles', () => {
  it('groups variants, orders decks and components, and reads frontmatter and sidecars', () => {
    const { manifest, files } = build({
      '/r/ds/DatePicker/DatePicker.docs.mdx':
        '---\ntitle: Date Picker\nstatus: beta\ntags: [form]\n---\n# x',
      '/r/ds/DatePicker/decks/Basic.decks.html': '<x-a></x-a>',
      '/r/ds/DatePicker/decks/Basic.decks.tsx': tsx(
        "export const meta = { title: 'React title' };",
      ),
      '/r/ds/DatePicker/decks/Basic.decks.ts': tsx(),
      '/r/ds/DatePicker/decks/Range.decks.html': '<x-a></x-a>',
      '/r/ds/DatePicker/decks/Range.meta.ts':
        "export const meta = { title: 'Date range', order: 0 };",
      '/r/ds/Button/Button.decks.tsx': tsx(),
    });
    expect(manifest.products).toEqual([
      { id: 'ds', name: 'Design System', components: ['button', 'date-picker'] },
      { id: 'vis', name: 'Vis', components: [] },
    ]);
    const dp = manifest.components['ds/date-picker'];
    expect(dp).toMatchObject({
      title: 'Date Picker',
      dir: '../ds/DatePicker'.replace('../', ''),
      docsFile: 'ds/DatePicker/DatePicker.docs.mdx',
      frontmatter: { status: 'beta', tags: ['form'] },
      decks: ['ds/date-picker/range', 'ds/date-picker/basic'],
    });
    const basic = manifest.examples['ds/date-picker/basic'];
    expect(basic?.variants.map((v) => v.kind)).toEqual(['html', 'react', 'dom']);
    // The default (first) variant has no meta, so the title comes from the file name.
    expect(basic?.title).toBe('Basic');
    expect(basic?.variants[1]?.meta.title).toBe('React title');
    const range = manifest.examples['ds/date-picker/range'];
    expect(range?.title).toBe('Date range');
    expect(range?.variants[0]?.metaFile).toBe('ds/DatePicker/decks/Range.meta.ts');
    // A deck directly in the component folder (no decks/ folder) belongs to that folder.
    expect(manifest.components['ds/button']?.decks).toEqual(['ds/button/button']);
    expect(files.variants.get('ds/date-picker/basic:react')).toBe(
      '/r/ds/DatePicker/decks/Basic.decks.tsx',
    );
  });

  it('allows the same component id in two products', () => {
    const { manifest } = build({
      '/r/ds/Button/decks/Basic.decks.tsx': tsx(),
      '/r/vis/Button/decks/Basic.decks.tsx': tsx(),
    });
    expect(Object.keys(manifest.components)).toEqual(['ds/button', 'vis/button']);
  });

  it('drops drafts unless asked to keep them', () => {
    const files = {
      '/r/ds/Button/decks/Basic.decks.tsx': tsx(),
      '/r/ds/Button/decks/Wip.decks.tsx': tsx('export const meta = { draft: true };'),
    };
    expect(build(files, true).manifest.examples['ds/button/wip']?.draft).toBe(true);
    expect(build(files, false).manifest.examples['ds/button/wip']).toBeUndefined();
    expect(build(files, false).files.variants.has('ds/button/wip:react')).toBe(false);
  });

  it('reports every content problem in one error', () => {
    let error: unknown;
    try {
      build({
        '/r/ds/date-picker/decks/A.decks.tsx': tsx(),
        '/r/ds/DatePicker/decks/A.decks.tsx': tsx(),
        '/r/ds/Bad/decks/A.decks.tsx': tsx('export const meta = { order: "first" };'),
        '/r/ds/Worse/decks/A.decks.tsx': tsx('export const controls = make();'),
        '/r/ds/Docs/A.docs.mdx': '---\nstatus: done\n---',
      });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(ShowdeckContentError);
    const message = (error as Error).message;
    expect(message).toContain('both map to component id "date-picker"');
    expect(message).toContain('ds/Bad/decks/A.decks.tsx: meta.order:');
    expect(message).toContain(
      'ds/Worse/decks/A.decks.tsx: `export const controls` must be a plain object literal',
    );
    expect(message).toContain('status "done" is not one of stable, beta, experimental, deprecated');
  });
});

describe('product categories', () => {
  const withCategories = (categories: string[]) =>
    validateConfig(
      { title: 'T', plugins, products: [{ id: 'ds', name: 'DS', content: 'ds/**', categories }] },
      { root: '/r' },
    );
  const docs = (category: string) => `---\ncategory: ${category}\n---\n# x`;
  const files = {
    '/r/ds/Card/Card.docs.mdx': docs('Organisms'),
    '/r/ds/Button/Button.docs.mdx': docs('Atoms'),
    '/r/ds/Field/Field.docs.mdx': docs('Molecules'),
    '/r/ds/Chart/Chart.docs.mdx': docs('Charts'),
    '/r/ds/Misc/Misc.docs.mdx': '# no category',
  };

  it('lists the configured order, then the other categories A to Z', () => {
    const { manifest } = build(files, true, withCategories(['Atoms', 'Molecules', 'Organisms']));
    expect(manifest.products[0]?.categories).toEqual(['Atoms', 'Molecules', 'Organisms', 'Charts']);
  });

  it('leaves categories out when the config has none', () => {
    const { manifest } = build(files);
    expect(manifest.products[0]).not.toHaveProperty('categories');
  });

  it('reports a category no component uses, with a hint, and a repeated one', () => {
    expect(() => build(files, true, withCategories(['Atoms', 'Molecule', 'Atoms']))).toThrow(
      /no component has category "Molecule"\. Did you mean "Molecules"\?[\s\S]*"Atoms" is listed twice/,
    );
  });
});

describe('decks.meta.ts and sidecars keep deck files clean', () => {
  it('reads every deck of a folder from one decks.meta.ts, keyed by id or file name', () => {
    const { manifest } = build({
      '/r/ds/Badge/decks/Basic.decks.tsx': tsx(),
      '/r/ds/Badge/decks/ReadOnly.decks.tsx': tsx(),
      '/r/ds/Badge/decks/ReadOnly.decks.html': '<x-a></x-a>',
      '/r/ds/Badge/decks/Playground.decks.tsx': tsx(),
      '/r/ds/Badge/decks/decks.meta.ts': `export const decks = {
        ReadOnly: { title: 'Read-only', order: 1 },
        playground: { title: 'Try it', order: 0, controls: { solid: { type: 'boolean' } } },
      };`,
    });
    const deck = (id: string) => manifest.examples[`ds/badge/${id}`];
    expect(deck('read-only')?.title).toBe('Read-only');
    // One entry serves every variant of the deck.
    expect(deck('read-only')?.variants.map((v) => v.meta.title)).toEqual([
      'Read-only',
      'Read-only',
    ]);
    expect(deck('read-only')?.variants[0]?.metaFile).toBe('ds/Badge/decks/decks.meta.ts');
    expect(deck('playground')?.variants[0]?.controls).toEqual({ solid: { type: 'boolean' } });
    expect(deck('basic')?.title).toBe('Basic');
    expect(manifest.components['ds/badge']?.decks).toEqual([
      'ds/badge/playground',
      'ds/badge/read-only',
      'ds/badge/basic',
    ]);
  });

  it('prefers the deck, then its sidecar, then decks.meta.ts, for meta and controls apart', () => {
    const { manifest } = build({
      '/r/ds/Card/decks/A.decks.tsx': tsx("export const meta = { title: 'From deck' };"),
      '/r/ds/Card/decks/A.meta.ts': "export const controls = { n: { type: 'number' } };",
      '/r/ds/Card/decks/B.decks.tsx': tsx(),
      '/r/ds/Card/decks/B.meta.ts': "export const meta = { title: 'From sidecar' };",
      '/r/ds/Card/decks/decks.meta.ts': `export const decks = {
        a: { title: 'Folder', controls: { x: { type: 'text' } } },
        b: { title: 'Folder', description: 'not used: the sidecar has meta' },
      };`,
    });
    const a = manifest.examples['ds/card/a']?.variants[0];
    expect(a?.meta.title).toBe('From deck');
    expect(a?.controls).toEqual({ n: { type: 'number' } });
    const b = manifest.examples['ds/card/b']?.variants[0];
    expect(b?.meta).toEqual({ title: 'From sidecar' });
  });

  it('reports a key that names no deck, and an invalid entry', () => {
    expect(() =>
      build({
        '/r/ds/Card/decks/Basic.decks.tsx': tsx(),
        '/r/ds/Card/decks/decks.meta.ts': `export const decks = { basik: { title: 'x' }, basic: { order: 'first' } };`,
      }),
    ).toThrow(
      /decks\.meta\.ts: decks\.basic\.order: expected number, got string[\s\S]*decks\.meta\.ts: "basik" names no deck in this folder\. Decks here: basic\./,
    );
  });

  it("applies the '*' entry to every deck of the folder; a deck's own value wins", () => {
    const { manifest } = build({
      '/r/ds/Card/decks/Basic.decks.tsx': tsx(),
      '/r/ds/Card/decks/Wide.decks.tsx': tsx(),
      '/r/ds/Card/decks/decks.meta.ts': `export const decks = {
        '*': { layout: 'centered', height: 200 },
        Wide: { title: 'Wide', layout: 'fullscreen' },
      };`,
    });
    expect(manifest.examples['ds/card/basic']).toMatchObject({ layout: 'centered', height: 200 });
    expect(manifest.examples['ds/card/wide']).toMatchObject({ layout: 'fullscreen', height: 200 });
  });

  it("reports a '*' entry with per-deck fields, and an unknown layout", () => {
    expect(() =>
      build({
        '/r/ds/Card/decks/Basic.decks.tsx': tsx(),
        '/r/ds/Card/decks/decks.meta.ts': `export const decks = {
          '*': { title: 'All' },
          Basic: { layout: 'middle' },
        };`,
      }),
    ).toThrow(
      /decks\['\*'\] sets defaults for every deck here, so it takes only layout, height, events\. Move title[\s\S]*decks\.Basic\.layout: "middle" is not a layout/,
    );
  });
});

describe('kinds come from plugins', () => {
  it('discovers a kind a third-party plugin registers', () => {
    const withText = validateConfig(
      {
        title: 'T',
        plugins: [...plugins, plugin('text', [kind('text', '.decks.txt', { metaSidecar: true })])],
        products: [{ id: 'ds', name: 'DS', content: 'ds/**' }],
      },
      { root: '/r' },
    );
    const { manifest, files } = build(
      {
        '/r/ds/Note/decks/Hello.decks.txt': 'Hello',
        '/r/ds/Note/decks/Hello.meta.ts': "export const meta = { title: 'Greeting' };",
        '/r/ds/Note/decks/Hello.decks.tsx': tsx(),
      },
      true,
      withText,
    );
    const deck = manifest.examples['ds/note/hello'];
    expect(deck?.variants[1]?.meta.title).toBe('Greeting');
    expect(deck?.variants.map((v) => v.kind)).toEqual(['react', 'text']);
    expect(deck?.variants[1]?.metaFile).toBe('ds/Note/decks/Hello.meta.ts');
    expect(files.variants.get('ds/note/hello:text')).toBe('/r/ds/Note/decks/Hello.decks.txt');
  });

  it('reports deck files no plugin handles instead of failing', () => {
    const { manifest, unhandled } = build({
      '/r/ds/Card/decks/Basic.decks.vue': '<template />',
      '/r/ds/Card/decks/Other.decks.vue': '<template />',
      '/r/ds/Card/decks/Basic.decks.tsx': tsx(),
    });
    expect(manifest.examples['ds/card/basic']?.variants.map((v) => v.kind)).toEqual(['react']);
    expect(unhandled.get('.decks.vue')).toEqual([
      'ds/Card/decks/Basic.decks.vue',
      'ds/Card/decks/Other.decks.vue',
    ]);
  });
});
