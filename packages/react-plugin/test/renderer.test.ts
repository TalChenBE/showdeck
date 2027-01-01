import { createContext, createElement, useContext, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import type { PreviewEvent, RenderContext } from '@showdeckjs/core';
import type { ReactDeckModule } from '../src/index.ts';
import { createReactRenderer, toReactProps } from '../src/renderer.tsx';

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

  it('maps slot and attribute bindings to props', () => {
    expect(
      toReactProps(
        { a: 1, label: 'L', body: 'B', 'is-on': true },
        {
          label: { type: 'text', bind: 'slot', slot: 'heading' },
          body: { type: 'text', bind: 'slot' },
          'is-on': { type: 'boolean', bind: 'attr', attr: 'isOn' },
        },
      ),
    ).toEqual({ a: 1, heading: 'L', children: 'B', isOn: true });
  });

  it('reports on* handler calls and DOM events to the events panel', async () => {
    const events: PreviewEvent[] = [];
    function Clicky(props: { onPress?: (v: { n: number }) => void }) {
      return createElement(
        'button',
        {
          onClick: () => {
            props.onPress?.({ n: 1 });
          },
        },
        'go',
      );
    }
    const r = createReactRenderer();
    const el = mountPoint();
    await r.mount(
      el,
      { default: Clicky as ReactDeckModule['default'] },
      ctx({ events: ['onPress', 'ping'], emit: (e) => events.push(e) }),
    );
    el.querySelector('button')?.click();
    el.querySelector('button')?.dispatchEvent(new CustomEvent('ping', { detail: { ok: true } }));
    expect(events.map((e) => [e.name, e.detail])).toEqual([
      ['onPress', { n: 1 }],
      ['ping', { ok: true }],
    ]);
    r.unmount();
  });

  it('rejects a module without a default component', () => {
    const r = createReactRenderer();
    expect(() => r.mount(mountPoint(), {} as ReactDeckModule, ctx())).toThrow(
      /default-export a React component/,
    );
  });
});
