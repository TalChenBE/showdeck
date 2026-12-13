import { describe, expect, it } from 'vitest';
import { highlightCode } from '../src/highlight.ts';

const styled = (code: string, language: string) =>
  highlightCode(code, language)
    .filter((t) => t.style)
    .map((t) => `${String(t.style)}:${t.text}`);

describe('highlightCode', () => {
  it('colors TSX', () => {
    expect(styled(`import { A } from './a';\nconst x = <A tone="info">{1}</A>;`, 'tsx')).toEqual(
      expect.arrayContaining(['keyword:import', "string:'./a'", 'attribute:tone', 'number:1']),
    );
  });
  it('colors HTML', () => {
    expect(styled('<acme-rating value="3"></acme-rating>', 'html')).toEqual(
      expect.arrayContaining(['tag:acme-rating', 'attribute:value', 'string:"3"']),
    );
  });
  it('keeps the code exactly, also for unknown languages', () => {
    for (const [code, language] of [
      ['const a = `x ${1}`; // c\n', 'ts'],
      ['<p>Hi <!-- c --></p>', 'html'],
      ['{"a": [1, null]}', 'json'],
      ['npm install x', 'sh'],
    ] as const)
      expect(
        highlightCode(code, language)
          .map((t) => t.text)
          .join(''),
      ).toBe(code);
    expect(highlightCode('npm install x', 'sh')).toEqual([{ text: 'npm install x' }]);
  });
});
