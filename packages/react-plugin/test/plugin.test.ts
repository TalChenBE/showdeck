// @vitest-environment node
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { react } from '../src/index.ts';

describe('react()', () => {
  it('registers .decks.tsx, its renderer and the React Vite plugin', () => {
    const plugin = react();
    expect(plugin.kinds.map((k) => [k.kind, k.suffix, k.label])).toEqual([
      ['react', '.decks.tsx', 'React'],
    ]);
    expect(existsSync(plugin.kinds[0]?.renderer ?? '')).toBe(true);
    expect(plugin.vite?.()).toBeTruthy();
  });
});
