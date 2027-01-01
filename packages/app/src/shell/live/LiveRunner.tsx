import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { envelope, isPreviewMessage, previewUrl, type ParentMessage } from '@showdeckjs/core';
import { config } from '../data.ts';
import { useFollowedPreviewTheme } from '../shell-theme.tsx';
import { strings } from '../strings.ts';
import s from '../shell.module.css';

export interface LiveRun {
  /** Increases with every run. */
  id: number;
  code: string;
}

export interface LiveError {
  message: string;
  line?: number;
  column?: number;
}

export interface LiveRunnerProps {
  product: string;
  component: string;
  deck: string;
  kind: string;
  title: string;
  run: LiveRun;
  minHeight?: number;
  /** Called when a run renders (`undefined`) or fails (the error). */
  onResult: (error: LiveError | undefined) => void;
}

/**
 * Runs edited code in the live runner (`preview.html?live=1`). Every run gets a fresh iframe, so
 * nothing leaks between runs (custom element definitions, globals). The new iframe loads hidden
 * behind the current one and replaces it only once it has rendered: a run that fails keeps the
 * last good render on screen.
 */
export function LiveRunner(props: LiveRunnerProps) {
  const theme = useFollowedPreviewTheme();
  const { product, component, deck, kind, title, run, minHeight = 48 } = props;
  const base = `sdlive${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [shown, setShown] = useState<number>();
  const [failed, setFailed] = useState<number>();
  const [height, setHeight] = useState(120);
  const pendingHeight = useRef<number>(undefined);
  const frames = useRef(new Map<number, HTMLIFrameElement>());
  const latest = useRef({ run, onResult: props.onResult });
  useLayoutEffect(() => {
    latest.current = { run, onResult: props.onResult };
  });

  const frameId = (id: number) => `${base}r${String(id)}`;
  const pending = run.id !== shown && run.id !== failed ? run.id : undefined;

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || !isPreviewMessage(e.data)) return;
      const { run: current, onResult } = latest.current;
      const msg = e.data;
      if (msg.frameId !== frameId(current.id)) {
        // The frame on screen: it may still resize.
        if (shown !== undefined && msg.frameId === frameId(shown) && msg.type === 'resize')
          setHeight(Math.max(minHeight, msg.payload.height));
        return;
      }
      if (msg.type === 'ready') {
        const message: ParentMessage = { type: 'run-code', payload: { kind, code: current.code } };
        frames.current
          .get(current.id)
          ?.contentWindow?.postMessage(envelope(msg.frameId, message), location.origin);
      } else if (msg.type === 'resize') {
        pendingHeight.current = Math.max(minHeight, msg.payload.height);
      } else if (msg.type === 'rendered') {
        setShown(current.id);
        if (pendingHeight.current !== undefined) setHeight(pendingHeight.current);
        pendingHeight.current = undefined;
        onResult(undefined);
      } else if (msg.type === 'error') {
        setFailed(current.id);
        const error: LiveError = { message: msg.payload.message };
        if (msg.payload.line !== undefined) error.line = msg.payload.line;
        if (msg.payload.column !== undefined) error.column = msg.payload.column;
        onResult(error);
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
    };
    // frameId only depends on base.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, kind, minHeight, shown]);

  const src = (id: number) =>
    previewUrl(config.base, {
      product,
      component,
      deck,
      variant: kind,
      frameId: frameId(id),
      embed: true,
      live: true,
      ...(theme ? { theme } : {}),
    });

  const ids = [shown, pending].filter((id): id is number => id !== undefined);
  return (
    <div
      className={s.frame}
      style={{ blockSize: height }}
      data-showdeck-live-runner={`${product}/${component}/${deck}:${kind}`}
      aria-busy={pending !== undefined}
    >
      {ids.map((id) => (
        <iframe
          key={id}
          ref={(el) => {
            if (el) frames.current.set(id, el);
            else frames.current.delete(id);
          }}
          title={strings.livePreviewOf(title)}
          src={src(id)}
          className={id === shown ? undefined : s.livePending}
          style={{ blockSize: height }}
          data-showdeck-run={id}
          {...(id === shown ? {} : { 'aria-hidden': true, tabIndex: -1 })}
        />
      ))}
    </div>
  );
}
