import {
  envelope,
  isParentMessage,
  type ParentMessage,
  type PreviewMessage,
} from '@showdeckjs/core/runtime';

type Handler<T extends ParentMessage['type']> = (
  payload: Extract<ParentMessage, { type: T }>['payload'],
) => void;

/** The preview's side of the postMessage bridge. Same-origin only; ignores foreign messages. */
export function createPreviewBridge(frameId: string | undefined) {
  const parent = window.parent !== window ? window.parent : undefined;
  const handlers = new Map<string, (payload: unknown) => void>();

  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== parent) return;
    if (!isParentMessage(event.data) || event.data.frameId !== frameId) return;
    handlers.get(event.data.type)?.(event.data.payload);
  });

  return {
    send(message: PreviewMessage): void {
      if (parent && frameId) parent.postMessage(envelope(frameId, message), location.origin);
    },
    on<T extends ParentMessage['type']>(type: T, handler: Handler<T>): void {
      handlers.set(type, handler as (payload: unknown) => void);
    },
  };
}
