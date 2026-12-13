import { describe, expect, it } from 'vitest';
import { decodeShare, encodeShare } from '../src/share.ts';

describe('share links', () => {
  it('round-trips through the URL hash', () => {
    const shared = {
      p: 'demo',
      c: 'button',
      d: 'basic',
      v: 'react',
      code: 'export default 1; // ✓ אבג',
    };
    const hash = encodeShare(shared);
    expect(hash.startsWith('#live=')).toBe(true);
    expect(hash.slice(1)).not.toMatch(/[\s#&?]/);
    expect(decodeShare(hash)).toEqual(shared);
  });

  it('ignores other hashes and garbage', () => {
    expect(decodeShare('#section')).toBeUndefined();
    expect(decodeShare('#live=not-lz')).toBeUndefined();
    expect(decodeShare('#live=' + 'N4Ig'.repeat(3))).toBeUndefined();
  });
});
