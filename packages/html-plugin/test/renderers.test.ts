import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { PreviewEvent, RenderContext } from '@showdeckjs/core';
import { html, type HtmlDeckModule } from '../src/index.ts';
import { createDomRenderer } from '../src/renderer-dom.ts';
import { createHtmlRenderer } from '../src/renderer-html.ts';
import { applyToElement } from '../src/target.ts';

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

describe('html()', () => {
  it('registers .decks.html and .decks.ts with renderers that exist', () => {
    const plugin = html();
    expect(plugin.kinds.map((k) => [k.kind, k.suffix, k.label])).toEqual([
      ['html', '.decks.html', 'HTML'],
      ['dom', '.decks.ts', 'TypeScript'],
    ]);
    for (const k of plugin.kinds) expect(existsSync(k.renderer)).toBe(true);
    expect(plugin.kinds[0]?.metaSidecar).toBe(true);
  });

  it('leaves out .decks.ts on request', () => {
    expect(html({ ts: false }).kinds.map((k) => k.kind)).toEqual(['html']);
  });
});

describe('html renderer', () => {
  it('sets markup, runs module scripts in order and unmounts', async () => {
    const order: number[] = [];
    const mod: HtmlDeckModule = {
      html: '<demo-x>hi</demo-x>',
      scripts: [() => Promise.resolve(order.push(1)), () => Promise.resolve(order.push(2))],
    };
    const r = createHtmlRenderer();
    const el = mountPoint();
    await r.mount(el, mod, ctx());
    expect(el.innerHTML).toBe('<demo-x>hi</demo-x>');
    expect(order).toEqual([1, 2]);
    r.unmount();
    expect(el.innerHTML).toBe('');
  });

  it('applies props to the target element', async () => {
    const r = createHtmlRenderer();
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

describe('events', () => {
  it('forwards the listed DOM events, including ones that do not bubble', async () => {
    const events: PreviewEvent[] = [];
    const r = createHtmlRenderer();
    const el = mountPoint();
    await r.mount(
      el,
      { html: '<x-el></x-el>', scripts: [] },
      ctx({ events: ['date-change', 'onIgnored'], emit: (e) => events.push(e) }),
    );
    el.querySelector('x-el')?.dispatchEvent(
      new CustomEvent('date-change', { detail: { value: '2026-12-06' } }),
    );
    el.querySelector('x-el')?.dispatchEvent(new Event('other'));
    expect(events.map((e) => [e.name, e.detail])).toEqual([
      ['date-change', { value: '2026-12-06' }],
    ]);
    r.unmount();
    el.querySelector('x-el')?.dispatchEvent(new CustomEvent('date-change'));
    expect(events).toHaveLength(1);
  });

  it('works for dom decks too', async () => {
    const events: PreviewEvent[] = [];
    const r = createDomRenderer();
    const el = mountPoint();
    await r.mount(
      el,
      {
        default: (m) => {
          const b = document.createElement('button');
          m.append(b);
        },
      },
      ctx({ events: ['click'], emit: (e) => events.push(e) }),
    );
    el.querySelector('button')?.click();
    expect(events.map((e) => e.name)).toEqual(['click']);
  });
});

describe('dom renderer', () => {
  it('calls the deck, keeps the cleanup and re-runs on update', async () => {
    const cleanup = vi.fn();
    const deck = vi.fn((mount: HTMLElement, props: Record<string, unknown>) => {
      mount.textContent = typeof props['label'] === 'string' ? props['label'] : 'none';
      return cleanup;
    });
    const r = createDomRenderer();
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
    const r = createDomRenderer();
    await r.mount(mountPoint(), { default: deck, update }, ctx());
    r.update({ x: 1 });
    expect(update).toHaveBeenCalledWith({ x: 1 });
    expect(deck).toHaveBeenCalledTimes(1);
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

describe('live html transform', () => {
  it('splits the edited deck and maps script syntax errors to file lines', async () => {
    const { default: transform } = await import('../src/live-html.ts');
    const { LiveSyntaxError } = await import('@showdeckjs/core');
    const evaluated: string[] = [];
    const tools = {
      transpile: (code: string) => {
        if (code.includes('= ;')) throw new LiveSyntaxError('Unexpected token (3:12)', 3, 12);
        return code;
      },
      evaluate: (code: string) => {
        evaluated.push(code);
        return Promise.resolve({});
      },
      import: () => Promise.resolve({}),
    };
    const mod = (await transform(
      '<x-el></x-el>\n<script type="module">\n  run();\n</script>',
      tools,
    )) as HtmlDeckModule;
    expect(mod.html).toBe('<x-el></x-el>');
    await mod.scripts[0]?.();
    expect(evaluated).toEqual(['\n  run();\n']);

    const bad = '<p></p>\n\n<script type="module">\n  const a = 1;\n  const b = ;\n</script>';
    await expect(Promise.resolve().then(() => transform(bad, tools))).rejects.toMatchObject({
      line: 5,
    });
  });
});
