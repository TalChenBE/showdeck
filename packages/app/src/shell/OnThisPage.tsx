/**
 * "On this page": the page's `h2` and `h3` headings that have ids, with the one being read
 * highlighted. Built from the rendered page, so MDX headings, examples and the API section all
 * appear without authors listing them.
 */
import { useEffect, useState, type RefObject } from 'react';
import { strings } from './strings.ts';
import s from './shell.module.css';

interface Item {
  id: string;
  text: string;
  level: 2 | 3;
}

/** How far below the top of the window a heading counts as the one being read. */
const READING_LINE = 120;

function collect(root: HTMLElement): Item[] {
  return [...root.querySelectorAll<HTMLElement>('h2[id], h3[id]')]
    .filter((h) => !h.closest('[data-showdeck-toc-skip]'))
    .map((h) => ({
      id: h.id,
      text: h.textContent.trim(),
      level: h.tagName === 'H2' ? (2 as const) : (3 as const),
    }))
    .filter((item) => item.text !== '');
}

export function OnThisPage({ content }: { content: RefObject<HTMLElement | null> }) {
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState<string>();

  // Headings appear as docs load and examples render: follow the content's changes.
  useEffect(() => {
    const root = content.current;
    if (!root) return;
    let last = '';
    const update = () => {
      const next = collect(root);
      const key = JSON.stringify(next);
      if (key !== last) {
        last = key;
        setItems(next);
      }
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
    };
  }, [content]);

  useEffect(() => {
    if (items.length === 0) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        let current = items[0]?.id;
        for (const item of items) {
          const el = document.getElementById(item.id);
          if (el && el.getBoundingClientRect().top <= READING_LINE) current = item.id;
        }
        // At the very bottom, the last heading may never reach the line: it is the one read.
        if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2)
          current = items.at(-1)?.id;
        setActive(current);
      });
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', onScroll);
    };
  }, [items]);

  if (items.length < 2) return null;
  return (
    <nav className={s.toc} aria-label={strings.onThisPage} data-showdeck-toc>
      <p className={s.tocTitle}>{strings.onThisPage}</p>
      <ul className={s.tocList}>
        {items.map((item) => (
          <li key={item.id} className={item.level === 3 ? s.tocNested : undefined}>
            <a
              className={s.tocLink}
              href={`#${item.id}`}
              aria-current={item.id === active ? 'location' : undefined}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
