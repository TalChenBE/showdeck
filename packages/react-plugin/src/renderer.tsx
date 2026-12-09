import { createElement, version, type ComponentType } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import type { Direction, PreviewWrapperProps, Renderer, RendererFactory } from '@showdeck/core';
import type { ReactDeckModule } from './types.ts';

/** Works with React 18 and 19: only createRoot, flushSync and createElement are used. */
export const createReactRenderer: RendererFactory<ReactDeckModule> = (options) => {
  const Wrapper = options?.wrapper as ComponentType<PreviewWrapperProps> | undefined;
  let root: Root | undefined;
  let mod: ReactDeckModule | undefined;
  let props: Record<string, unknown> = {};
  let env: { theme: string; dir: Direction } = { theme: 'light', dir: 'ltr' };

  function render(): void {
    if (!root || !mod) return;
    const deck = createElement(mod.default, props);
    const tree = Wrapper
      ? createElement(Wrapper, { theme: env.theme, dir: env.dir, children: deck })
      : deck;
    const r = root;
    flushSync(() => {
      r.render(tree);
    });
  }

  const renderer: Renderer<ReactDeckModule> = {
    kind: 'react',
    mount(el, m, ctx) {
      if (typeof m.default !== 'function') {
        throw new TypeError('A .decks.tsx file must default-export a React component.');
      }
      mod = m;
      props = { ...ctx.props };
      env = { theme: ctx.theme, dir: ctx.dir };
      // Which React the previews run (the project's own). Exposed for tests and bug reports.
      el.ownerDocument.documentElement.dataset['showdeckReact'] = version;
      root = createRoot(el);
      render();
    },
    update(next) {
      props = { ...props, ...next };
      render();
    },
    setEnv(next) {
      env = next;
      render();
    },
    unmount() {
      root?.unmount();
      root = undefined;
      mod = undefined;
    },
  };
  return renderer;
};

export default createReactRenderer;
