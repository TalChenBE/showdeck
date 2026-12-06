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
  unmount(): void;
}

export type RendererFactory<M = unknown> = () => Renderer<M>;

/** Props of the component in `preview.wrappers.react`, e.g. the design system's ThemeProvider. */
export interface PreviewWrapperProps {
  theme: string;
  dir: Direction;
  children: ReactNode;
}
