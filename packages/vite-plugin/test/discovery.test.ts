import { describe, expect, it } from 'vitest';
import { validateConfig } from '@showdeck/core';
import { buildManifestFromFiles, ShowdeckContentError } from '../src/discovery/build.ts';
import type { ScannedProduct } from '../src/discovery/scan.ts';

const config = validateConfig(
  {
    title: 'T',
    products: [
      { id: 'ds', name: 'Design System', content: 'ds/**' },
      { id: 'vis', name: 'Vis', content: 'vis/**' },
    ],
  },
  { root: '/r' },
);

function build(files: Record<string, string>, includeDrafts = true) {
  const scanned: ScannedProduct[] = config.products.map((p) => {
    const mine = Object.keys(files)
      .filter((f) => f.startsWith(`/r/${p.id}/`))
      .sort();
    return {
      id: p.id,
      decks: mine.filter((f) => /\.decks\.(html|tsx|ts)$/.test(f)),
      docs: mine.filter((f) => f.endsWith('.docs.mdx')),
    };
  });
  return buildManifestFromFiles(config, scanned, {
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
