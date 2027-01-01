import { describe, expect, it } from 'vitest';
import type { Manifest } from '@showdeckjs/core';
import type { ManifestFiles } from '../src/discovery/build.ts';
import { llmsFiles, pageMarkdown } from '../src/llms.ts';

const manifest = {
  pages: [
    {
      slug: 'start',
      key: 'pages/start',
      title: 'Getting started',
      summary: 'Install and run.',
      file: 'guides/start.mdx',
    },
  ],
  products: [{ id: 'ds', name: 'Design System', components: ['button'] }],
  components: {
    'ds/button': {
      id: 'button',
      key: 'ds/button',
      product: 'ds',
      title: 'Button',
      dir: 'src/button',
      frontmatter: { summary: 'Starts an action.' },
      decks: ['ds/button/basic'],
    },
  },
  examples: {
    'ds/button/basic': {
      id: 'basic',
      key: 'ds/button/basic',
      product: 'ds',
      component: 'button',
      title: 'Basic',
      description: 'The default button.',
      variants: [
        { kind: 'react', key: 'ds/button/basic:react', file: 'src/button/Basic.decks.tsx' },
      ],
    },
  },
} as unknown as Manifest;

const files = {
  variants: new Map([['ds/button/basic:react', '/abs/Basic.decks.tsx']]),
  docs: new Map([
    ['ds/button', '/abs/Button.docs.mdx'],
    ['pages/start', '/abs/start.mdx'],
  ]),
  watched: new Set(),
} as unknown as ManifestFiles;

const config = {
  title: 'Acme',
  description: 'Acme components.',
  products: [{ id: 'ds', name: 'Design System', package: '@acme/ui' }],
  kinds: [{ kind: 'react', language: 'tsx' }],
} as never;

const read = (file: string) =>
  Promise.resolve(
    file.endsWith('start.mdx')
      ? '---\ntitle: Getting started\n---\n\nRun `npx create-showdeck`.\n'
      : file.endsWith('.mdx')
        ? '---\ntitle: Button\n---\n\n## When to use\n\nFor actions.\n'
        : 'export default () => <Button>Save</Button>;\n',
  );

describe('llms', () => {
  it('writes a page: title, summary, install, docs without frontmatter, deck files verbatim', async () => {
    const button = manifest.components['ds/button'];
    if (!button) throw new Error('fixture');
    const md = await pageMarkdown(button, manifest, files, config, read);
    expect(md).toBe(
      [
        '# Button',
        '> Starts an action.',
        '```sh\nnpm install @acme/ui\n```',
        '## When to use\n\nFor actions.',
        '## Examples',
        '### Basic',
        'The default button.',
        '```tsx title="Basic.decks.tsx"\nexport default () => <Button>Save</Button>;\n```',
      ].join('\n\n') + '\n',
    );
  });

  it('lists every page in llms.txt and joins them in llms-full.txt', async () => {
    const all = await llmsFiles(manifest, files, config, read);
    expect([...all.keys()]).toEqual([
      'pages/start.md',
      'ds/button.md',
      'llms.txt',
      'llms-full.txt',
    ]);
    expect(all.get('llms.txt')).toBe(
      '# Acme\n\n> Acme components.\n\n## Guides\n\n- [Getting started](pages/start.md): Install and run.\n\n## Design System\n\n- [Button](ds/button.md): Starts an action.\n',
    );
    expect(all.get('pages/start.md')).toBe(
      '# Getting started\n\n> Install and run.\n\nRun `npx create-showdeck`.\n',
    );
    expect(all.get('llms-full.txt')).toContain('# Button');
  });
});
