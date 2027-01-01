import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  envelope,
  isPreviewMessage,
  previewUrl,
  type ControlValues,
  type Direction,
  type ParentMessage,
  type PreviewEvent,
  type PreviewLayout,
} from '@showdeckjs/core';
import { config } from './data.ts';
import { useFollowedPreviewTheme } from './shell-theme.tsx';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

export interface PreviewFrameProps {
  product: string;
  component: string;
  deck: string;
  variant?: string;
  title: string;
  /** `'auto'` follows the content (via the bridge's resize messages). */
  height?: 'auto' | number;
  minHeight?: number;
  /** Load only when scrolled near the viewport. Default true. */
  lazy?: boolean;
  hero?: boolean;
  /** The deck's layout; default `preview.layout`, but `centered` for the hero. */
  layout?: PreviewLayout;
  /** Preview theme; default: the site's theme when `preview.themes` has it, else the first. */
  theme?: string;
  dir?: Direction;
  /** A CSS background behind the example (a `preview.backgrounds` value). */
  background?: string;
  /** Iframe width in px (viewport emulation); default: full width. */
  width?: number;
  /** Control values, sent with `set-props` whenever they change (no reload). */
  values?: ControlValues;
  /** Component events reported by the preview, for the events panel. */
  onEvent?: (event: PreviewEvent) => void;
}

/** One preview iframe plus its side of the bridge. Every preview runs in preview.html (D3). */
export function PreviewFrame(props: PreviewFrameProps) {
  const {
    product,
    component,
    deck,
    variant,
    title,
    height = 'auto',
    minHeight = 48,
    lazy = true,
    hero,
  } = props;
  const ui = useUI();
  const layout = props.layout ?? (hero ? 'centered' : config.preview.layout);
  const followed = useFollowedPreviewTheme();
  const theme = props.theme ?? followed;
  const frameId = `sd${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(!lazy);
  const [contentHeight, setContentHeight] = useState<number>(
    typeof height === 'number' ? height : 120,
  );
  const [error, setError] = useState<string>();
  const iframe = useRef<HTMLIFrameElement>(null);
  const ready = useRef(false);
  const latest = useRef({
    values: props.values,
    onEvent: props.onEvent,
    theme,
    dir: props.dir,
    background: props.background,
  });
  useLayoutEffect(() => {
    latest.current = {
      values: props.values,
      onEvent: props.onEvent,
      theme,
      dir: props.dir,
      background: props.background,
    };
  });
  // The URL keeps the first theme and direction; later changes go through set-env (no reload).
  // Set again when a lazy preview comes into view, so it loads with the theme current then.
  // The background is never in the URL: a preview starts with its own and gets it by set-env.
  const [initialEnv, setInitialEnv] = useState(() => ({
    theme,
    dir: props.dir,
    background: undefined as string | undefined,
  }));

  const post = useCallback(
    (message: ParentMessage) => {
      iframe.current?.contentWindow?.postMessage(envelope(frameId, message), location.origin);
    },
    [frameId],
  );

  const sendValues = useCallback(() => {
    const values = latest.current.values;
    if (!values || !ready.current) return;
    post({ type: 'set-props', payload: values });
  }, [post]);

  // The theme and direction the preview has now: the URL's until a set-env changes them.
  const shownEnv = useRef(initialEnv);
  const sendEnv = useCallback(() => {
    const { theme, dir, background } = latest.current;
    const shown = shownEnv.current;
    if (
      !ready.current ||
      (theme === shown.theme && dir === shown.dir && background === shown.background)
    )
      return;
    post({
      type: 'set-env',
      payload: {
        theme: theme ?? config.preview.themes[0] ?? 'light',
        dir: dir ?? config.preview.directions[0] ?? 'ltr',
        ...(background ? { background } : {}),
      },
    });
    shownEnv.current = { theme, dir, background };
  }, [post]);

  useEffect(() => {
    if (visible || !box.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInitialEnv({
            theme: latest.current.theme,
            dir: latest.current.dir,
            background: undefined,
          });
          setVisible(true);
        }
      },
      { rootMargin: '800px' },
    );
    io.observe(box.current);
    return () => {
      io.disconnect();
    };
  }, [visible]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || !isPreviewMessage(e.data) || e.data.frameId !== frameId)
        return;
      const msg = e.data;
      if (msg.type === 'resize' && height === 'auto')
        setContentHeight(Math.max(minHeight, msg.payload.height));
      else if (msg.type === 'ready') {
        setError(undefined);
        ready.current = true;
        // A (re)loaded preview starts from the URL's theme and direction again.
        shownEnv.current = initialEnv;
        sendEnv();
        sendValues();
      } else if (msg.type === 'event') latest.current.onEvent?.(msg.payload);
      else if (msg.type === 'error' && msg.payload.phase !== 'runtime')
        setError(msg.payload.message);
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
    };
  }, [frameId, height, minHeight, sendValues, sendEnv, initialEnv]);

  useEffect(() => {
    sendValues();
  }, [props.values, sendValues]);

  useEffect(() => {
    sendEnv();
  }, [theme, props.dir, props.background, sendEnv]);

  const src = previewUrl(config.base, {
    product,
    component,
    deck,
    frameId,
    embed: true,
    ...(layout === 'padded' ? {} : { layout }),
    ...(variant ? { variant } : {}),
    ...(initialEnv.theme ? { theme: initialEnv.theme } : {}),
    ...(initialEnv.dir ? { dir: initialEnv.dir } : {}),
  });

  return (
    <div
      ref={box}
      className={`${s.frame ?? ''} ${hero ? (s.frameHero ?? '') : ''}`}
      style={{
        blockSize: contentHeight,
        ...(props.width ? { inlineSize: props.width, maxInlineSize: '100%' } : {}),
      }}
      data-showdeck-frame={`${product}/${component}/${deck}${variant ? `:${variant}` : ''}`}
    >
      {visible ? (
        <iframe
          ref={iframe}
          key={src}
          title={strings.previewOf(title)}
          src={src}
          style={{ blockSize: contentHeight }}
        />
      ) : null}
      {error ? (
        <div className={s.frameError}>
          <ui.Callout tone="danger">
            {strings.previewFailed} {error}
          </ui.Callout>
        </div>
      ) : null}
    </div>
  );
}
