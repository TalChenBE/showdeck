import { describe, expect, it } from 'vitest';
import { buildPages, globBase, pageSlug } from '../src/discovery/pages.ts';

describe('guide pages', () => {
  it('finds the folder of a glob and the slug of a page', () => {
    expect(globBase('/site/guides/**/*.mdx')).toBe('/site/guides');
    expect(globBase('/site/guides/*.mdx')).toBe('/site/guides');
    expect(pageSlug('/site/guides/start.mdx', '/site/guides')).toBe('start');
    expect(pageSlug('/site/guides/plugins/writing.mdx', '/site/guides')).toBe('plugins/writing');
    expect(pageSlug('/site/guides/plugins/index.mdx', '/site/guides')).toBe('plugins');
    expect(pageSlug('/site/guides/index.mdx', '/site/guides')).toBe('index');
  });

  it('orders pages by order, then title; pages without a section first, then by section', () => {
    const src: Record<string, string> = {
      '/r/g/intro.mdx': '---\ntitle: Introduction\norder: 1\n---\n',
      '/r/g/theming.mdx': '---\ntitle: Theming\nsection: Customize\norder: 1\n---\n',
      '/r/g/plugins.mdx': '---\ntitle: Plugins\nsection: Extend\n---\n',
      '/r/g/decks.mdx': '---\ntitle: Decks\nsection: Basics\norder: 1\nsummary: Examples.\n---\n',
      '/r/g/docs-pages.mdx': '---\nsection: Basics\norder: 2\n---\n',
    };
    const errors: string[] = [];
    const { pages, docs } = buildPages(
      { root: '/r', pages: '/r/g/**/*.mdx' },
      Object.keys(src),
      (f) => src[f] ?? '',
      errors,
    );
    expect(errors).toEqual([]);
    expect(pages.map((p) => `${p.section ?? '-'}/${p.title}`)).toEqual([
      '-/Introduction',
      'Basics/Decks',
      'Basics/Docs pages',
      'Customize/Theming',
      'Extend/Plugins',
    ]);
    expect(pages[1]).toEqual({
      slug: 'decks',
      key: 'pages/decks',
      title: 'Decks',
      summary: 'Examples.',
      section: 'Basics',
      file: 'g/decks.mdx',
    });
    expect(docs.get('pages/decks')).toBe('/r/g/decks.mdx');
  });

  it('reports two pages with one address', () => {
    const errors: string[] = [];
    buildPages(
      { root: '/r', pages: '/r/g/**/*.mdx' },
      ['/r/g/a/index.mdx', '/r/g/a.mdx'],
      () => '',
      errors,
    );
    expect(errors).toEqual([
      'Two pages have the address /pages/a: "g/a/index.mdx" and "g/a.mdx". Rename one.',
    ]);
  });
});
