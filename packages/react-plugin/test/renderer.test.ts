import { createContext, createElement, useContext, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import type { RenderContext } from '@showdeck/core';
import type { ReactDeckModule } from '../src/index.ts';
import { createReactRenderer } from '../src/renderer.tsx';

const ctx = (over: Partial<RenderContext> = {}): RenderContext => ({
  props: {},
  theme: 'light',
  dir: 'ltr',
  emit: () => undefined,
  ...over,
});

function mountPoint(): HTMLElement {
  const el = document.createElement('div');
  document.body.append(el);
  return el;
}

describe('react renderer', () => {
  const Theme = createContext('none');
  function Wrapper({ theme, dir, children }: { theme: string; dir: string; children: ReactNode }) {
    return createElement(Theme.Provider, { value: theme }, createElement('div', { dir }, children));
  }
  function Deck(props: Record<string, unknown>) {
    const theme = useContext(Theme);
    return createElement(
      'span',
      null,
      `${typeof props['label'] === 'string' ? props['label'] : ''}:${theme}`,
    );
  }

  it('renders the default export inside the wrapper and re-renders on update and env', async () => {
    const r = createReactRenderer({ wrapper: Wrapper });
    const el = mountPoint();
    await r.mount(el, { default: Deck }, ctx({ props: { label: 'x' }, theme: 'dark', dir: 'rtl' }));
    expect(el.innerHTML).toBe('<div dir="rtl"><span>x:dark</span></div>');
    r.update({ label: 'y' });
    expect(el.textContent).toBe('y:dark');
    r.setEnv?.({ theme: 'light', dir: 'ltr' });
    expect(el.innerHTML).toBe('<div dir="ltr"><span>y:light</span></div>');
    r.unmount();
    expect(el.innerHTML).toBe('');
  });

  it('rejects a module without a default component', () => {
    const r = createReactRenderer();
    expect(() => r.mount(mountPoint(), {} as ReactDeckModule, ctx())).toThrow(
      /default-export a React component/,
    );
  });
});
