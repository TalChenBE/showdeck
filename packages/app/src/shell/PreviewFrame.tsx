import { useEffect, useId, useRef, useState } from 'react';
import { isPreviewMessage, previewUrl, type Direction } from '@showdeck/core';
import { config } from './data.ts';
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
  theme?: string;
  dir?: Direction;
  /** Iframe width in px (viewport emulation); default: full width. */
  width?: number;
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
  const frameId = `sd${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(!lazy);
  const [contentHeight, setContentHeight] = useState<number>(
    typeof height === 'number' ? height : 120,
  );
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (visible || !box.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisible(true);
      },
      { rootMargin: '300px' },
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
      else if (msg.type === 'ready') setError(undefined);
      else if (msg.type === 'error' && msg.payload.phase !== 'runtime')
        setError(msg.payload.message);
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
    };
  }, [frameId, height, minHeight]);

  const src = previewUrl(config.base, {
    product,
    component,
    deck,
    frameId,
    embed: true,
    ...(variant ? { variant } : {}),
    ...(props.theme ? { theme: props.theme } : {}),
    ...(props.dir ? { dir: props.dir } : {}),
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
