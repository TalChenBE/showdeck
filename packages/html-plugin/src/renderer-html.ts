import { forwardDomEvents, type Renderer, type RendererFactory } from '@showdeckjs/core/runtime';
import { applyToElement, findTarget } from './target.ts';
import type { HtmlDeckModule } from './types.ts';

/** Re-creates classic `<script>` elements so they run (innerHTML never runs scripts). */
function runClassicScripts(root: HTMLElement): void {
  for (const old of root.querySelectorAll('script')) {
    const script = root.ownerDocument.createElement('script');
    for (const attr of old.attributes) script.setAttribute(attr.name, attr.value);
    script.textContent = old.textContent;
    old.replaceWith(script);
  }
}

export const createHtmlRenderer: RendererFactory<HtmlDeckModule> = () => {
  let mountEl: HTMLElement | undefined;
  let bindings: Parameters<typeof applyToElement>[2];
  let stopEvents: (() => void) | undefined;
  const renderer: Renderer<HtmlDeckModule> = {
    kind: 'html',
    async mount(el, mod, ctx) {
      mountEl = el;
      bindings = ctx.bindings;
      stopEvents = forwardDomEvents(el, ctx.events, (e) => {
        ctx.emit(e);
      });
      el.innerHTML = mod.html;
      runClassicScripts(el);
      for (const load of mod.scripts) await load();
      if (Object.keys(ctx.props).length > 0) renderer.update(ctx.props);
    },
    update(props) {
      const target = mountEl ? findTarget(mountEl) : undefined;
      if (target) applyToElement(target, props, bindings);
    },
    unmount() {
      stopEvents?.();
      mountEl?.replaceChildren();
      mountEl = undefined;
    },
  };
  return renderer;
};

export default createHtmlRenderer;
