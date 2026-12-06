import { describe, expect, it } from 'vitest';
import { StaticMetaError, readStaticExports } from '../src/discovery/static-meta.ts';

const read = (src: string, file = 'Deck.decks.tsx') => readStaticExports(src, file);

describe('readStaticExports', () => {
  it('reads literal meta and controls, with as const, satisfies and annotations', () => {
    const out = read(`
      import type { ExampleMeta, ControlsSchema } from 'showdeck';
      export const meta = { title: 'Playground', order: -1, draft: false, height: 240, events: ['change'] } satisfies ExampleMeta;
      export const controls: ControlsSchema = {
        variant: { type: 'select', options: ['primary', 'ghost'] as const, default: 'primary' },
        'aria-label': { type: 'text', default: \`plain\`, label: undefined },
        n: { type: 'json', default: { a: [1, null, true] } },
      };
      export default function Deck() { return <div />; }
    `);
    expect(out).toEqual({
      meta: { title: 'Playground', order: -1, draft: false, height: 240, events: ['change'] },
      controls: {
        variant: { type: 'select', options: ['primary', 'ghost'], default: 'primary' },
        'aria-label': { type: 'text', default: 'plain' },
        n: { type: 'json', default: { a: [1, null, true] } },
      },
    });
  });

  it('returns nothing when the exports are missing', () => {
    expect(read('export default function X() {}', 'x.decks.ts')).toEqual({});
  });

  it.each([
    ['export const meta = { ...base, title: "x" };', 'meta', 'spread'],
    ['export const controls = makeControls();', 'controls', 'is not an object literal'],
    [
      'export const controls = { size: { type: "select", options: SIZES } };',
      'controls.size.options',
      '`SIZES` is a variable',
    ],
    ['export const meta = { title };', 'meta.title', 'shorthand property'],
    ['export const meta = { title: `a${b}` };', 'meta.title', 'template string'],
    ['export const meta = { [key]: 1 };', 'meta', 'computed key'],
    ['export const meta = { title: t.name };', 'meta.title', 'reads another value'],
    ['export const meta = { order: Math.max(1, 2) };', 'meta.order', 'function call'],
    ['export let meta = { title: "x" };', 'meta', 'with `const`'],
    ['const meta = {}; export { meta };', 'meta', '`export { … }` is not supported'],
    ['export const meta = { get title() { return "x"; } };', 'meta', 'only `key: value`'],
  ])('rejects %s', (src, path, problem) => {
    let error: unknown;
    try {
      read(src, 'src/Button/decks/Basic.decks.tsx');
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(StaticMetaError);
    const err = error as StaticMetaError;
    expect(err.path).toBe(path);
    expect(err.problem).toContain(problem);
    expect(err.message).toContain('src/Button/decks/Basic.decks.tsx');
    expect(err.message).toContain('plain object literal');
  });
});
