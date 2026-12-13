/**
 * The SVG renderer. Showdeck creates one per preview: `mount` once, then `update` every time a
 * control changes, and `unmount` at the end. Runs in the preview iframe only.
 */
import type { Renderer, RendererFactory } from 'showdeck/runtime';
import type { SvgDeckModule, SvgProps } from './types.ts';

const createSvgRenderer: RendererFactory<SvgDeckModule> = () => {
  let host: HTMLElement | undefined;

  function apply(props: SvgProps): void {
    const icon = host?.querySelector('svg');
    if (!icon) return;
    if (props.size !== undefined) {
      icon.setAttribute('width', String(props.size));
      icon.setAttribute('height', String(props.size));
    }
    if (props.color) icon.style.color = props.color;
    if (props.label) {
      icon.setAttribute('role', 'img');
      icon.setAttribute('aria-label', props.label);
    }
  }

  const renderer: Renderer<SvgDeckModule> = {
    kind: 'svg',
    mount(el, mod, ctx) {
      host = el;
      el.innerHTML = mod.default; // the deck file, as written
      apply(ctx.props);
    },
    update(props) {
      apply(props);
    },
    unmount() {
      host?.replaceChildren();
      host = undefined;
    },
  };
  return renderer;
};

export default createSvgRenderer;
