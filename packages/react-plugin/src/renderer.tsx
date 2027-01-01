import { createElement, version, type ComponentType } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import {
  forwardDomEvents,
  isHandlerProp,
  toCloneable,
  type ControlsSchema,
  type Direction,
  type PreviewEvent,
  type PreviewWrapperProps,
  type Renderer,
  type RendererFactory,
} from '@showdeckjs/core/runtime';
import type { ReactDeckModule } from './types.ts';

/**
 * Control values → React props. A slot binding maps the default slot to `children` and a named
 * slot to the prop of that name; an attribute binding uses the attribute's name.
 */
export function toReactProps(
  values: Record<string, unknown>,
  bindings: ControlsSchema | undefined,
): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(values)) {
    const def = bindings?.[name];
    if (def?.bind === 'slot') props[def.slot ?? 'children'] = value;
    else if (def?.bind === 'attr') props[def.attr ?? name] = value;
    else props[name] = value;
  }
  return props;
}

/** `on*` props that report their calls to the events panel. */
function handlerProps(
  names: readonly string[] | undefined,
  emit: (event: PreviewEvent) => void,
): Record<string, (...args: unknown[]) => void> {
  const out: Record<string, (...args: unknown[]) => void> = {};
  for (const name of names ?? []) {
    if (!isHandlerProp(name)) continue;
    out[name] = (...args: unknown[]) => {
      const event: PreviewEvent = { name, time: Date.now() };
      if (args.length > 0) event.detail = toCloneable(args.length === 1 ? args[0] : args);
      emit(event);
    };
  }
  return out;
}

/** Works with React 18 and 19: only createRoot, flushSync and createElement are used. */
export const createReactRenderer: RendererFactory<ReactDeckModule> = (options) => {
  const Wrapper = options?.wrapper as ComponentType<PreviewWrapperProps> | undefined;
  let root: Root | undefined;
  let mod: ReactDeckModule | undefined;
  let props: Record<string, unknown> = {};
  let bindings: ControlsSchema | undefined;
  let handlers: Record<string, (...args: unknown[]) => void> = {};
  let stopEvents: (() => void) | undefined;
  let env: { theme: string; dir: Direction } = { theme: 'light', dir: 'ltr' };

  function render(): void {
    if (!root || !mod) return;
    const deck = createElement(mod.default, { ...handlers, ...toReactProps(props, bindings) });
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
      bindings = ctx.bindings;
      handlers = handlerProps(ctx.events, (e) => {
        ctx.emit(e);
      });
      stopEvents = forwardDomEvents(el, ctx.events, (e) => {
        ctx.emit(e);
      });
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
      stopEvents?.();
      root?.unmount();
      root = undefined;
      mod = undefined;
    },
  };
  return renderer;
};

export default createReactRenderer;
