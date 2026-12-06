import type { Renderer, RendererFactory } from '@showdeck/core';
import type { DomDeckModule } from './types.ts';

export const createDomRenderer: RendererFactory<DomDeckModule> = () => {
  let mountEl: HTMLElement | undefined;
  let mod: DomDeckModule | undefined;
  let props: Record<string, unknown> = {};
  let cleanup: (() => void) | undefined;

  async function run(): Promise<void> {
    if (!mountEl || !mod) return;
    const result = await mod.default(mountEl, props);
    cleanup = typeof result === 'function' ? result : undefined;
  }

  function teardown(): void {
    cleanup?.();
    cleanup = undefined;
    mountEl?.replaceChildren();
  }

  const renderer: Renderer<DomDeckModule> = {
    kind: 'dom',
    async mount(el, m, ctx) {
      mountEl = el;
      mod = m;
      props = { ...ctx.props };
      await run();
    },
    update(next) {
      props = { ...props, ...next };
      if (mod?.update) {
        mod.update(props);
        return;
      }
      teardown();
      void run();
    },
    unmount() {
      teardown();
      mountEl = undefined;
      mod = undefined;
    },
  };
  return renderer;
};

export default createDomRenderer;
