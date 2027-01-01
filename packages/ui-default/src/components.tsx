import { cloneElement, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import type { ShowdeckUI } from '@showdeckjs/core';
import { Icon } from './icons.tsx';
import s from './ui.module.css';

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

export const AppShell: ShowdeckUI['AppShell'] = ({ header, sidebar, path, children }) => {
  // Narrow screens fold the sidebar behind a Menu button. It stays open on the page it was
  // opened on: going to another page closes it.
  const [openOn, setOpenOn] = useState<string>();
  const menuOpen = openOn !== undefined && openOn === (path ?? '');
  const navId = useId();
  return (
    <div className={s.shell}>
      <a className={s.skip} href="#sd-main">
        Skip to content
      </a>
      <header className={s.header}>
        {sidebar ? (
          <button
            type="button"
            className={cx(s.iconButton, s.menuButton)}
            aria-label="Menu"
            title="Menu"
            aria-expanded={menuOpen}
            aria-controls={navId}
            onClick={() => {
              setOpenOn(menuOpen ? undefined : (path ?? ''));
            }}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
        ) : null}
        {header}
      </header>
      <div className={sidebar ? s.body : s.bodyNoSidebar}>
        {sidebar ? (
          <nav
            id={navId}
            className={cx(s.sidebar, menuOpen && s.sidebarOpen)}
            aria-label="Components"
          >
            {sidebar}
          </nav>
        ) : null}
        <main id="sd-main" className={s.main} tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
};

export const Card: ShowdeckUI['Card'] = ({ title, href, children }) => (
  <article className={cx(s.card, href !== undefined && s.cardLinked)}>
    {title !== undefined ? (
      <h3 className={s.cardTitle}>
        {href !== undefined ? (
          <a className={s.link} href={href}>
            {title}
          </a>
        ) : (
          title
        )}
      </h3>
    ) : null}
    {children}
  </article>
);

export const Link: ShowdeckUI['Link'] = ({ href, children }) => (
  <a className={s.link} href={href}>
    {children}
  </a>
);

export const Button: ShowdeckUI['Button'] = ({ variant = 'secondary', onClick, children }) => (
  <button type="button" className={cx(s.button, s[variant])} onClick={onClick}>
    {children}
  </button>
);

export const IconButton: ShowdeckUI['IconButton'] = ({ icon, label, onClick }) => (
  <button type="button" className={s.iconButton} aria-label={label} title={label} onClick={onClick}>
    <Icon name={icon} className={s.icon} />
  </button>
);

export const Switch: ShowdeckUI['Switch'] = ({ checked, onChange, label }) => (
  <label className={s.switch}>
    <input
      type="checkbox"
      role="switch"
      checked={checked}
      onChange={(e) => {
        onChange(e.currentTarget.checked);
      }}
    />
    <span>{label}</span>
  </label>
);

export const Select: ShowdeckUI['Select'] = ({ value, options, onChange, label }) => (
  <label className={s.field}>
    <span>{label}</span>
    <select
      value={value}
      onChange={(e) => {
        onChange(e.currentTarget.value);
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </label>
);

export const TextField: ShowdeckUI['TextField'] = ({
  value,
  onChange,
  label,
  multiline,
  type = 'text',
}) => (
  <label className={s.field}>
    <span>{label}</span>
    {multiline ? (
      <textarea
        value={value}
        rows={3}
        onChange={(e) => {
          onChange(e.currentTarget.value);
        }}
      />
    ) : (
      <input
        type={type}
        value={value}
        onChange={(e) => {
          onChange(e.currentTarget.value);
        }}
      />
    )}
  </label>
);

export const NumberField: ShowdeckUI['NumberField'] = ({
  value,
  onChange,
  label,
  min,
  max,
  step,
}) => (
  <label className={s.field}>
    <span>{label}</span>
    <input
      type="number"
      value={Number.isFinite(value) ? value : ''}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        const n = e.currentTarget.valueAsNumber;
        if (Number.isFinite(n)) onChange(n);
      }}
    />
  </label>
);

export const Badge: ShowdeckUI['Badge'] = ({ tone, children }) => (
  <span className={cx(s.badge, s[tone])}>{children}</span>
);

export const Table: ShowdeckUI['Table'] = ({ columns, rows, label = 'Table' }) => (
  // Scrollable regions must be keyboard-focusable (axe: scrollable-region-focusable).
  // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
  <div className={s.tableWrap} role="region" aria-label={label} tabIndex={0}>
    <table className={s.table}>
      <caption className={s.visuallyHidden}>{label}</caption>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.id} scope="col">
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {columns.map((c) => (
              <td key={c.id}>{row[c.id]}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const Callout: ShowdeckUI['Callout'] = ({ tone, children }) => (
  <div className={cx(s.callout, s[tone])} role={tone === 'info' ? 'note' : 'alert'}>
    {children}
  </div>
);

export const Tooltip: ShowdeckUI['Tooltip'] = ({ content, children }) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const child = children as ReactElement<{ 'aria-describedby'?: string }>;
  return (
    // Listens to hover and focus bubbling from the wrapped interactive child.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <span
      className={s.tooltipAnchor}
      onMouseEnter={() => {
        setOpen(true);
      }}
      onMouseLeave={() => {
        setOpen(false);
      }}
      onFocus={() => {
        setOpen(true);
      }}
      onBlur={() => {
        setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      {cloneElement(child, { 'aria-describedby': id })}
      <span id={id} role="tooltip" className={s.tooltip} hidden={!open}>
        {content}
      </span>
    </span>
  );
};

export const CodeBlock: ShowdeckUI['CodeBlock'] = ({
  code,
  language,
  label,
  title,
  actions,
  children,
}) => {
  const heading = title ?? label;
  return (
    <figure className={s.codeFigure}>
      {heading !== undefined || actions !== undefined ? (
        <figcaption className={s.codeHeader}>
          <span className={s.codeTitle}>{heading}</span>
          {language ? <span className={s.codeLanguage}>{language}</span> : null}
          {actions !== undefined ? <span className={s.codeActions}>{actions}</span> : null}
        </figcaption>
      ) : null}
      {/* Scrollable regions must be keyboard-focusable (axe: scrollable-region-focusable). */}
      <pre
        className={s.code}
        role="region"
        aria-label={label ?? title ?? 'Code'}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        data-language={language}
      >
        <code>{children ?? code}</code>
      </pre>
    </figure>
  );
};

export const Dialog: ShowdeckUI['Dialog'] = ({ open, onClose, label, children }) => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog ref={ref} className={s.dialog} aria-label={label} onClose={onClose}>
      {children}
    </dialog>
  );
};
