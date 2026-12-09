import { describe, expect, it, vi } from 'vitest';
import { createElement, useContext, createContext, type ReactNode } from 'react';
import type { RenderContext } from '@showdeck/core';
import { applyToElement, isKnownKind, loadRenderer } from '../src/index.ts';
import type { DomDeckModule, HtmlDeckModule, ReactDeckModule } from '../src/index.ts';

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

describe('registry', () => {
  it('knows the built-in kinds and rejects others', async () => {
    expect(isKnownKind('html')).toBe(true);
    expect(isKnownKind('vue')).toBe(false);
    await expect(loadRenderer('vue')).rejects.toThrow(/No renderer for deck kind "vue"/);
  });
});

describe('html renderer', () => {
  it('sets markup, runs module scripts in order and unmounts', async () => {
    const order: number[] = [];
    const mod: HtmlDeckModule = {
      html: '<demo-x>hi</demo-x>',
      scripts: [() => Promise.resolve(order.push(1)), () => Promise.resolve(order.push(2))],
    };
    const r = (await loadRenderer<HtmlDeckModule>('html'))();
    const el = mountPoint();
    await r.mount(el, mod, ctx());
    expect(el.innerHTML).toBe('<demo-x>hi</demo-x>');
    expect(order).toEqual([1, 2]);
    r.unmount();
    expect(el.innerHTML).toBe('');
  });

  it('applies props to the target element', async () => {
    const r = (await loadRenderer<HtmlDeckModule>('html'))();
    const el = mountPoint();
    await r.mount(
      el,
      { html: '<div><demo-a></demo-a><demo-b data-showdeck-target></demo-b></div>', scripts: [] },
      ctx({ props: { open: true }, bindings: { open: { type: 'boolean', bind: 'attr' } } }),
    );
    expect(el.querySelector('demo-b')?.hasAttribute('open')).toBe(true);
    expect(el.querySelector('demo-a')?.hasAttribute('open')).toBe(false);
    r.update({ open: false });
    expect(el.querySelector('demo-b')?.hasAttribute('open')).toBe(false);
  });
});

describe('dom renderer', () => {
  it('calls the deck, keeps the cleanup and re-runs on update', async () => {
    const cleanup = vi.fn();
    const deck = vi.fn((mount: HTMLElement, props: Record<string, unknown>) => {
      mount.textContent = typeof props['label'] === 'string' ? props['label'] : 'none';
      return cleanup;
    });
    const r = (await loadRenderer<DomDeckModule>('dom'))();
    const el = mountPoint();
    await r.mount(el, { default: deck }, ctx({ props: { label: 'a' } }));
    expect(el.textContent).toBe('a');
    r.update({ label: 'b' });
    await Promise.resolve();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(el.textContent).toBe('b');
    r.unmount();
    expect(cleanup).toHaveBeenCalledTimes(2);
  });

  it('prefers the module update export', async () => {
    const update = vi.fn();
    const deck = vi.fn();
    const r = (await loadRenderer<DomDeckModule>('dom'))();
    await r.mount(mountPoint(), { default: deck, update }, ctx());
    r.update({ x: 1 });
    expect(update).toHaveBeenCalledWith({ x: 1 });
    expect(deck).toHaveBeenCalledTimes(1);
  });
});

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
    const r = (await loadRenderer<ReactDeckModule>('react'))({ wrapper: Wrapper });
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

  it('rejects a module without a default component', async () => {
    const r = (await loadRenderer<ReactDeckModule>('react'))();
    expect(() => r.mount(mountPoint(), {} as ReactDeckModule, ctx())).toThrow(
      /default-export a React component/,
    );
  });
});

describe('applyToElement', () => {
  it('handles attr, prop, slot and date bindings', () => {
    const el = document.createElement('demo-x');
    el.innerHTML = 'old<span slot="label">L</span>';
    applyToElement(
      el,
      {
        locale: 'he-IL',
        disabled: true,
        count: 3,
        text: 'new',
        label: 'Label',
        when: '2026-01-02',
      },
      {
        locale: { type: 'text', bind: 'attr' },
        disabled: { type: 'boolean', bind: 'attr' },
        count: { type: 'number' },
        text: { type: 'text', bind: 'slot' },
        label: { type: 'text', bind: 'slot', slot: 'label' },
        when: { type: 'date' },
      },
    );
    expect(el.getAttribute('locale')).toBe('he-IL');
    expect(el.hasAttribute('disabled')).toBe(true);
    const rec = el as unknown as Record<string, unknown>;
    expect(rec['count']).toBe(3);
    expect(rec['when']).toBeInstanceOf(Date);
    expect(el.innerHTML).toBe('new<span slot="label">Label</span>');
  });
});
