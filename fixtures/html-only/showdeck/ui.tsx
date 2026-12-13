/**
 * A custom UI adapter, as a team would write one to bring its own components into the shell.
 * It replaces two components and fills the three layout slots; the rest stay the default ones. It runs on the shell's React:
 * this project installs no React, only its types.
 */
import { useRef, type KeyboardEvent } from 'react';
import type { ShowdeckUIAdapter } from 'showdeck';
import './ui.css';

const ui: ShowdeckUIAdapter = {
  HeaderActions: () => (
    <a className="acme-header-link" href="https://example.com/acme" data-acme-header-action>
      Changelog
    </a>
  ),
  Footer: () => <p data-acme-footer>Acme Web Components. Released under the MIT license.</p>,
  HomePage: () => (
    <div data-acme-home>
      <h1>Acme Web Components</h1>
      <p>
        Start with the <a href="wc">component list</a>.
      </p>
    </div>
  ),

  Button: ({ variant = 'secondary', onClick, children }) => (
    <button
      type="button"
      className={`acme-button acme-button--${variant}`}
      data-acme-button
      onClick={onClick}
    >
      {children}
    </button>
  ),

  // Tabs keep the WAI-ARIA tab pattern: roles, aria-selected, roving tabindex, arrow keys.
  Tabs: ({ items, value, onChange, label }) => {
    const list = useRef<HTMLDivElement>(null);
    const move = (e: KeyboardEvent, index: number) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (step === 0) return;
      e.preventDefault();
      const next = items[(index + step + items.length) % items.length];
      if (!next) return;
      onChange(next.id);
      list.current?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)?.focus();
    };
    return (
      <div ref={list} role="tablist" aria-label={label} className="acme-tabs" data-acme-tabs>
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            data-tab={item.id}
            aria-selected={item.id === value}
            tabIndex={item.id === value ? 0 : -1}
            className="acme-tab"
            onClick={() => {
              onChange(item.id);
            }}
            onKeyDown={(e) => {
              move(e, i);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
    );
  },
};

export default ui;
