import { describe, expect, it } from 'vitest';
import type { Manifest } from '@showdeckjs/core';
import { report, testTargets, violationLines } from '../src/test-command.ts';

const manifest = {
  products: [],
  components: {},
  examples: {
    'ds/button/basic': {
      id: 'basic',
      key: 'ds/button/basic',
      product: 'ds',
      component: 'button',
      title: 'Basic',
      layout: 'centered',
      variants: [
        { kind: 'html', key: 'ds/button/basic:html', file: 'a.decks.html', meta: {} },
        { kind: 'react', key: 'ds/button/basic:react', file: 'a.decks.tsx', meta: {} },
      ],
    },
  },
} as unknown as Manifest;

describe('showdeck test', () => {
  it('checks every variant in every preview theme', () => {
    const targets = testTargets(manifest, {
      base: '/docs/',
      preview: { themes: ['light', 'dark'] } as never,
    });
    expect(targets.map((t) => t.name)).toEqual([
      'ds/button/basic:html (light)',
      'ds/button/basic:html (dark)',
      'ds/button/basic:react (light)',
      'ds/button/basic:react (dark)',
    ]);
    expect(targets[0]?.url).toBe(
      '/docs/preview.html?p=ds&c=button&d=basic&v=html&theme=light&layout=centered',
    );
  });

  it('keeps axe issues at the chosen impact or worse', () => {
    const v = (id: string, impact: string) => ({
      id,
      impact,
      help: 'Help',
      helpUrl: 'https://x',
      nodes: [{ target: ['img'] }],
    });
    const all = [v('a', 'minor'), v('b', 'serious'), v('c', 'critical')];
    expect(violationLines(all, 'serious')).toEqual([
      'b (serious): Help. img https://x',
      'c (critical): Help. img https://x',
    ]);
    expect(violationLines(all, 'minor')).toHaveLength(3);
  });

  it('reports passes, failures and their problems', () => {
    const { text, failed } = report([
      { name: 'a', problems: [] },
      { name: 'b', problems: ['error: boom'] },
    ]);
    expect(failed).toBe(1);
    expect(text).toBe('  ✓ a\n  ✗ b\n      error: boom\n\n1 passed, 1 failed');
  });
});
