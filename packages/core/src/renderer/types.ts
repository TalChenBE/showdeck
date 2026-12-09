import type { ReactNode } from 'react';
import type { ControlsSchema, Direction, ExampleKind } from '../content/types.ts';

/** A component event forwarded from the preview to the parent page. */
export interface PreviewEvent {
  name: string;
  detail?: unknown;
  /** `Date.now()` when the event fired. */
  time: number;
}

export interface RenderContext {
  /** Initial control values. */
  props: Record<string, unknown>;
  /** How to apply each value (prop / attr / slot). */
  bindings?: ControlsSchema;
  theme: string;
  dir: Direction;
  /**
   * Event names to forward with `emit`: the component's events from its API, `on*` function props
   * and `meta.events`. A renderer listens for them on the deck's target element, or wraps
   * same-named function props.
   */
  events?: readonly string[];
  /** Forwards component events to the parent. */
  emit(event: PreviewEvent): void;
}

/**
 * A renderer adapter instance. One instance belongs to one mount: create a new one with the
 * kind's `RendererFactory` for every mount.
 */
export interface Renderer<M = unknown> {
  kind: ExampleKind;
  mount(el: HTMLElement, mod: M, ctx: RenderContext): void | Promise<void>;
  /** Control values changed. */
  update(props: Record<string, unknown>): void;
  /**
   * Theme or direction changed. Optional: when missing, the preview only updates `data-theme` and
   * `dir` on `<html>`. (Addition to the spec: React wrappers need a re-render.)
   */
  setEnv?(env: { theme: string; dir: Direction }): void;
  unmount(): void;
}

export interface RendererOptions {
  /** Wrapper component for this kind (the default export of `preview.wrappers[kind]`). */
  wrapper?: unknown;
}

/** Creates one renderer instance, for one mount. */
export type RendererFactory<M = unknown> = (options?: RendererOptions) => Renderer<M>;

/** Props of the component in `preview.wrappers.react`, e.g. the design system's ThemeProvider. */
export interface PreviewWrapperProps {
  theme: string;
  dir: Direction;
  children: ReactNode;
}
