import { useEffect, useRef, useState } from 'react';
import { previewUrl, type DeckEntry } from '@showdeckjs/core';
import { useFollowedPreviewTheme } from './shell-theme.tsx';
import { config } from './data.ts';
import s from './shell.module.css';

/**
 * A live, scaled-down preview of a deck for component cards. Loads when scrolled near. Inert:
 * not focusable and hidden from assistive technology (the card's title is the link).
 */
export function Thumbnail({ deck }: { deck: DeckEntry }) {
  const theme = useFollowedPreviewTheme();
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible || !box.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisible(true);
      },
      { rootMargin: '200px' },
    );
    io.observe(box.current);
    return () => {
      io.disconnect();
    };
  }, [visible]);

  const src = previewUrl(config.base, {
    product: deck.product,
    component: deck.component,
    deck: deck.id,
    embed: true,
    // Small components read best in the middle of the card.
    layout: deck.layout === 'fullscreen' ? 'fullscreen' : 'centered',
    ...(theme ? { theme } : {}),
  });
  return (
    <div ref={box} className={s.thumbnail} inert aria-hidden data-showdeck-thumbnail={deck.key}>
      {visible ? <iframe src={src} title={deck.title} tabIndex={-1} loading="lazy" /> : null}
    </div>
  );
}
