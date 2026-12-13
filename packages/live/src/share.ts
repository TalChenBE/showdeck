/** Share links: an edited example, compressed into the URL hash. */
import * as LZString from 'lz-string';

export interface SharedCode {
  /** Product, component, deck and variant kind. */
  p: string;
  c: string;
  d: string;
  v: string;
  code: string;
}

export const SHARE_PREFIX = '#live=';

export function encodeShare(shared: SharedCode): string {
  return `${SHARE_PREFIX}${LZString.compressToEncodedURIComponent(JSON.stringify(shared))}`;
}

/** The shared code in a URL hash, or `undefined` when it holds none (or garbage). */
export function decodeShare(hash: string): SharedCode | undefined {
  if (!hash.startsWith(SHARE_PREFIX)) return undefined;
  const json = LZString.decompressFromEncodedURIComponent(hash.slice(SHARE_PREFIX.length));
  if (!json) return undefined;
  try {
    const data = JSON.parse(json) as Record<string, unknown>;
    const fields = ['p', 'c', 'd', 'v', 'code'] as const;
    if (!fields.every((f) => typeof data[f] === 'string')) return undefined;
    return {
      p: data['p'] as string,
      c: data['c'] as string,
      d: data['d'] as string,
      v: data['v'] as string,
      code: data['code'] as string,
    };
  } catch {
    return undefined;
  }
}
