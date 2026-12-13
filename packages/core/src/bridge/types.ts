/**
 * The postMessage bridge between a page and its preview iframes. Both sides validate
 * `event.origin` and the envelope with `isShowdeckMessage` before trusting a message.
 */
import type { Direction, ExampleKind } from '../content/types.ts';
import type { PreviewEvent } from '../renderer/types.ts';

export const BRIDGE_SOURCE = 'showdeck';
export const BRIDGE_VERSION = 1;

export interface Envelope {
  source: typeof BRIDGE_SOURCE;
  v: typeof BRIDGE_VERSION;
  /** Identifies one iframe on the parent page. */
  frameId: string;
}

export type ErrorPhase = 'load' | 'transpile' | 'runtime';

/** parent → preview */
export type ParentMessage =
  | { type: 'set-props'; payload: Record<string, unknown> }
  /** `background`: a CSS background behind the example; absent: the preview's own. */
  | { type: 'set-env'; payload: { theme: string; dir: Direction; background?: string } }
  | { type: 'run-code'; payload: { kind: ExampleKind; code: string } };

/** preview → parent */
export type PreviewMessage =
  | { type: 'ready'; payload?: undefined }
  /** Live runner: the code sent with `run-code` is mounted. */
  | { type: 'rendered'; payload?: undefined }
  | { type: 'resize'; payload: { height: number } }
  | { type: 'event'; payload: PreviewEvent }
  | {
      type: 'error';
      payload: {
        message: string;
        stack?: string;
        phase: ErrorPhase;
        /** 1-based position in the edited code, for transpile errors in the live editor. */
        line?: number;
        column?: number;
      };
    };

export type BridgeMessage = ParentMessage | PreviewMessage;
export type BridgeMessageType = BridgeMessage['type'];

export type WithEnvelope<M extends BridgeMessage> = M & Envelope;

const PARENT_TYPES: ReadonlySet<string> = new Set(['set-props', 'set-env', 'run-code']);
const PREVIEW_TYPES: ReadonlySet<string> = new Set([
  'ready',
  'rendered',
  'resize',
  'event',
  'error',
]);

export function envelope<M extends BridgeMessage>(frameId: string, message: M): WithEnvelope<M> {
  return { ...message, source: BRIDGE_SOURCE, v: BRIDGE_VERSION, frameId };
}

function hasEnvelope(data: unknown): data is Envelope & { type: string } {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return (
    d['source'] === BRIDGE_SOURCE &&
    d['v'] === BRIDGE_VERSION &&
    typeof d['frameId'] === 'string' &&
    typeof d['type'] === 'string'
  );
}

/** A message the preview may receive from its parent. */
export function isParentMessage(data: unknown): data is WithEnvelope<ParentMessage> {
  return hasEnvelope(data) && PARENT_TYPES.has(data.type);
}

/** A message the parent may receive from a preview. */
export function isPreviewMessage(data: unknown): data is WithEnvelope<PreviewMessage> {
  return hasEnvelope(data) && PREVIEW_TYPES.has(data.type);
}
