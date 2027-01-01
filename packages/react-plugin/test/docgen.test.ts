// @vitest-environment node
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ApiRequest } from '@showdeckjs/core';
import { extractReactApis } from '../src/docgen.ts';

const fixture = join(import.meta.dirname, '../../../fixtures/demo-library');
const comp = (id: string, folder: string, file: string) => ({
  key: `demo/${id}`,
  id,
  dir: join(fixture, 'src/components', folder),
  files: [join(fixture, 'src/components', folder, file)],
});

describe('extractReactApis', () => {
  const request: ApiRequest = {
    root: fixture,
    command: 'build',
    product: {
      id: 'demo',
      name: 'Demo',
      content: [],
      metadata: { cemAnalyze: false, tsconfig: join(fixture, 'tsconfig.json') },
    },
    components: [
      comp('button', 'Button', 'Button.tsx'),
      comp('card', 'Card', 'Card.tsx'),
      comp('toggle', 'Toggle', 'demo-toggle.ts'),
    ],
  };
  const apis = extractReactApis(request);

  it('documents the React components and skips Web Components', () => {
    expect(Object.keys(apis).sort()).toEqual(['demo/button', 'demo/card']);
  });

  it('reads types, defaults, descriptions and required props', () => {
    const button = apis['demo/button'];
    expect(button?.exportName).toBe('Button');
    expect(button?.members).toEqual([
      {
        name: 'variant',
        kind: 'prop',
        type: '"primary" | "secondary" | "ghost"',
        default: 'primary',
        description: 'Visual style.',
      },
      {
        name: 'size',
        kind: 'prop',
        type: '"sm" | "md" | "lg"',
        default: 'md',
        description: 'Size of the button.',
      },
      {
        name: 'disabled',
        kind: 'prop',
        type: 'boolean',
        default: 'false',
        description: 'Disables the button.',
      },
      {
        name: 'type',
        kind: 'prop',
        type: '"button" | "submit" | "reset"',
        default: 'button',
        description: 'Button type attribute.',
      },
      {
        name: 'onClick',
        kind: 'prop',
        type: '() => void',
        description: 'Called when the button is clicked.',
      },
      {
        name: 'children',
        kind: 'prop',
        type: 'ReactNode',
        description: 'Button label.',
        required: true,
      },
    ]);
  });

  it('caches until a file changes', () => {
    expect(extractReactApis(request)).toBe(apis);
  });
});
