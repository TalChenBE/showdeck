import { describe, expect, it } from 'vitest';
import type { SidebarEntry } from '@showdeckjs/core';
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

  const files: Record<string, string> = {
    '/r/g/index.mdx': '---\ntitle: Introduction\n---\n',
    '/r/g/theming.mdx': '---\ntitle: Theming\nsection: Old section\norder: 1\n---\n',
    '/r/g/decks.mdx': '---\ntitle: Decks\n---\n',
    '/r/g/faq.mdx': '---\ntitle: FAQ\n---\n',
    '/r/g/extra.mdx': '---\ntitle: Extra\nsection: More\n---\n',
  };
  const build = (sidebar: SidebarEntry[], errors: string[] = []) =>
    buildPages(
      { root: '/r', pages: '/r/g/**/*.mdx', sidebar },
      Object.keys(files),
      (f) => files[f] ?? '',
      errors,
    ).pages.map((p) => `${p.section ?? '-'}/${p.title}`);

  it('follows the sidebar list: its order and its sections; pages it leaves out follow', () => {
    const errors: string[] = [];
    expect(
      build(['index', { section: 'Basics', pages: ['decks', 'theming'] }, 'faq'], errors),
    ).toEqual(['-/Introduction', 'Basics/Decks', 'Basics/Theming', '-/FAQ', 'More/Extra']);
    expect(errors).toEqual([]);
  });

  it("puts the pages the sidebar leaves out where '...' is", () => {
    const errors: string[] = [];
    expect(build(['index', '...', 'faq'], errors)).toEqual([
      '-/Introduction',
      '-/Decks',
      'Old section/Theming',
      'More/Extra',
      '-/FAQ',
    ]);
    expect(errors).toEqual([]);
  });

  it('reports sidebar entries that name no page, or a page twice', () => {
    const errors: string[] = [];
    build(['index', 'themeing', 'decks', { section: 'Again', pages: ['decks'] }], errors);
    expect(errors).toEqual([
      'sidebar: no guide page "themeing". Did you mean "theming"? Pages: index, theming, decks, faq, extra.',
      'sidebar: "decks" is listed twice. List each page once.',
    ]);
  });
});
