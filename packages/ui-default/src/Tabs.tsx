import { useRef, type KeyboardEvent } from 'react';
import type { ShowdeckUI } from '@showdeckjs/core';
import s from './ui.module.css';

/** WAI-ARIA tabs with automatic activation; arrow keys follow the reading direction. */
export const Tabs: ShowdeckUI['Tabs'] = ({ items, value, onChange, label }) => {
  const refs = useRef(new Map<string, HTMLButtonElement>());

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    let next: number | undefined;
    if (e.key === 'ArrowRight') next = index + (rtl ? -1 : 1);
    else if (e.key === 'ArrowLeft') next = index + (rtl ? 1 : -1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    if (next === undefined) return;
    e.preventDefault();
    const target = items[(next + items.length) % items.length];
    if (!target) return;
    onChange(target.id);
    refs.current.get(target.id)?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className={s.tabs}>
      {items.map((item, i) => (
        <button
          key={item.id}
          ref={(el) => {
            if (el) refs.current.set(item.id, el);
            else refs.current.delete(item.id);
          }}
          type="button"
          role="tab"
          aria-selected={item.id === value}
          tabIndex={item.id === value ? 0 : -1}
          className={s.tab}
          onClick={() => {
            onChange(item.id);
          }}
          onKeyDown={(e) => {
            onKeyDown(e, i);
          }}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
};
