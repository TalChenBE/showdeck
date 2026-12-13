/**
 * Preview iframe URLs: `preview.html?p=<product>&c=<component>&d=<deck>[&v=<kind>][&f=<frameId>]
 * [&embed=1][&theme=…][&dir=…]`, and `preview.html?live=1` for the live runner. Query parameters
 * work on every static host and under any `base`.
 */
import type { Direction, PreviewLayout } from './content/types.ts';

export interface PreviewParams {
  product: string;
  component: string;
  deck: string;
  variant?: string;
  frameId?: string;
  embed?: boolean;
  theme?: string;
  dir?: Direction;
  layout?: PreviewLayout;
  /** The live editor's runner: waits for `run-code` and mounts that code instead of the deck. */
  live?: boolean;
}

export const PREVIEW_DOCUMENT = 'preview.html';

/** `base` must start and end with `/` (as in `ResolvedConfig.base`). */
export function previewUrl(base: string, params: PreviewParams): string {
  const q = new URLSearchParams({ p: params.product, c: params.component, d: params.deck });
  if (params.variant) q.set('v', params.variant);
  if (params.frameId) q.set('f', params.frameId);
  if (params.embed) q.set('embed', '1');
  if (params.theme) q.set('theme', params.theme);
  if (params.dir) q.set('dir', params.dir);
  if (params.layout) q.set('layout', params.layout);
  if (params.live) q.set('live', '1');
  return `${base}${PREVIEW_DOCUMENT}?${q.toString()}`;
}

/** Reads the params of a preview URL's query string. Returns `undefined` if p, c or d is missing. */
export function parsePreviewParams(search: string): PreviewParams | undefined {
  const q = new URLSearchParams(search);
  const product = q.get('p');
  const component = q.get('c');
  const deck = q.get('d');
  if (!product || !component || !deck) return undefined;
  const params: PreviewParams = { product, component, deck };
  const v = q.get('v');
  const f = q.get('f');
  const theme = q.get('theme');
  const dir = q.get('dir');
  if (v) params.variant = v;
  if (f) params.frameId = f;
  if (q.get('embed') === '1') params.embed = true;
  if (q.get('live') === '1') params.live = true;
  if (theme) params.theme = theme;
  if (dir === 'ltr' || dir === 'rtl') params.dir = dir;
  const layout = q.get('layout');
  if (layout === 'centered' || layout === 'padded' || layout === 'fullscreen')
    params.layout = layout;
  return params;
}
