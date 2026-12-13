import { describe, expect, it } from 'vitest';
import {
  envelope,
  isParentMessage,
  isPreviewMessage,
  parsePreviewParams,
  previewUrl,
} from '../src/index.ts';

describe('bridge guards', () => {
  it('accepts well-formed messages in the right direction', () => {
    const toPreview = envelope('f1', { type: 'set-env', payload: { theme: 'dark', dir: 'rtl' } });
    const toParent = envelope('f1', { type: 'resize', payload: { height: 120 } });
    expect(isParentMessage(toPreview)).toBe(true);
    expect(isPreviewMessage(toPreview)).toBe(false);
    expect(isPreviewMessage(toParent)).toBe(true);
    expect(isParentMessage(toParent)).toBe(false);
  });

  it('rejects foreign or malformed messages', () => {
    expect(isPreviewMessage(null)).toBe(false);
    expect(isPreviewMessage('ready')).toBe(false);
    expect(isPreviewMessage({ type: 'ready', source: 'other', v: 1, frameId: 'x' })).toBe(false);
    expect(isPreviewMessage({ type: 'ready', source: 'showdeck', v: 2, frameId: 'x' })).toBe(false);
    expect(isPreviewMessage({ type: 'ready', source: 'showdeck', v: 1 })).toBe(false);
    expect(isPreviewMessage({ type: 'nope', source: 'showdeck', v: 1, frameId: 'x' })).toBe(false);
  });
});

describe('preview URLs', () => {
  it('round-trip the layout, and leave out unknown ones', () => {
    const url = previewUrl('/', { product: 'p', component: 'c', deck: 'd', layout: 'centered' });
    expect(parsePreviewParams(url.slice(url.indexOf('?')))).toMatchObject({ layout: 'centered' });
    expect(parsePreviewParams('?p=p&c=c&d=d&layout=middle')).not.toHaveProperty('layout');
  });
});
