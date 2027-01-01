import { describe, expect, it } from 'vitest';
import type { Manifest } from '@showdeckjs/core';
import { routeHtmlFiles } from '../src/routes.ts';

describe('routeHtmlFiles', () => {
  it('lists an index.html for every product, component and guide page', () => {
    const manifest = {
      products: [{ id: 'ds' }, { id: 'icons' }],
      components: { 'ds/button': {}, 'ds/date-picker': {}, 'icons/arrow': {} },
      pages: [{ slug: 'getting-started' }, { slug: 'guides/theming' }],
      examples: {},
    } as unknown as Manifest;
    expect(routeHtmlFiles(manifest)).toEqual([
      'ds/index.html',
      'icons/index.html',
      'ds/button/index.html',
      'ds/date-picker/index.html',
      'icons/arrow/index.html',
      'pages/getting-started/index.html',
      'pages/guides/theming/index.html',
    ]);
  });

  it('lists nothing for an empty site', () => {
    expect(routeHtmlFiles({ products: [], components: {}, pages: [], examples: {} })).toEqual([]);
  });
});
