import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { NavItem, ShowdeckUI } from '@showdeckjs/core';
import s from './ui.module.css';

interface Flat {
  item: NavItem;
  level: number;
  parent?: string;
}

function textOf(item: NavItem): string {
  return typeof item.label === 'string' || typeof item.label === 'number'
    ? String(item.label)
    : item.id;
}

function containsId(item: NavItem, id: string | undefined): boolean {
  if (!id) return false;
  return item.id === id || (item.children ?? []).some((c) => containsId(c, id));
}

/**
 * Tree view following the WAI-ARIA tree pattern: one tab stop (roving tabindex), arrow keys
 * (mirrored in RTL), Home/End, Enter/Space to select, and type-ahead on the first letter.
 */
export const NavTree: ShowdeckUI['NavTree'] = ({
  items,
  activeId,
  onSelect,
  label = 'Navigation',
}) => {
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const [focusId, setFocusId] = useState<string | undefined>(activeId);
  const refs = useRef(new Map<string, HTMLLIElement>());
  const moved = useRef(false);

  const visible = useMemo(() => {
    const out: Flat[] = [];
    const walk = (list: NavItem[], level: number, parent?: string) => {
      for (const item of list) {
        out.push(parent === undefined ? { item, level } : { item, level, parent });
        if (item.children?.length && !collapsed.has(item.id))
          walk(item.children, level + 1, item.id);
      }
    };
    walk(items, 1);
    return out;
  }, [items, collapsed]);

  const tabStop = visible.some((v) => v.item.id === focusId)
    ? focusId
    : (visible.find((v) => v.item.id === activeId)?.item.id ?? visible[0]?.item.id);

  useEffect(() => {
    if (moved.current && tabStop) refs.current.get(tabStop)?.focus();
    moved.current = false;
  }, [tabStop]);

  const move = (id: string | undefined) => {
    if (!id) return;
    moved.current = true;
    setFocusId(id);
  };
  const setOpen = (id: string, open: boolean) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (open) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLLIElement>, flat: Flat) => {
    e.stopPropagation();
    const index = visible.findIndex((v) => v.item.id === flat.item.id);
    const hasChildren = (flat.item.children?.length ?? 0) > 0;
    const open = hasChildren && !collapsed.has(flat.item.id);
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const key =
      rtl && e.key === 'ArrowRight'
        ? 'ArrowLeft'
        : rtl && e.key === 'ArrowLeft'
          ? 'ArrowRight'
          : e.key;
    switch (key) {
      case 'ArrowDown':
        move(visible[index + 1]?.item.id);
        break;
      case 'ArrowUp':
        move(visible[index - 1]?.item.id);
        break;
      case 'Home':
        move(visible[0]?.item.id);
        break;
      case 'End':
        move(visible[visible.length - 1]?.item.id);
        break;
      case 'ArrowRight':
        if (hasChildren && !open) setOpen(flat.item.id, true);
        else if (open) move(flat.item.children?.[0]?.id);
        else return;
        break;
      case 'ArrowLeft':
        if (open) setOpen(flat.item.id, false);
        else if (flat.parent) move(flat.parent);
        else return;
        break;
      case 'Enter':
      case ' ':
        if (hasChildren && !flat.item.href) setOpen(flat.item.id, !open);
        else onSelect(flat.item.id);
        break;
      default: {
        if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
        const ch = e.key.toLowerCase();
        const after = [...visible.slice(index + 1), ...visible.slice(0, index + 1)];
        const hit = after.find((v) => textOf(v.item).toLowerCase().startsWith(ch));
        if (!hit) return;
        move(hit.item.id);
      }
    }
    e.preventDefault();
  };

  const render = (list: NavItem[], level: number, parent?: string) =>
    list.map((item) => {
      const hasChildren = (item.children?.length ?? 0) > 0;
      const open = hasChildren && !collapsed.has(item.id);
      const flat: Flat = parent === undefined ? { item, level } : { item, level, parent };
      const selected = item.id === activeId;
      return (
        // WAI-ARIA tree pattern: the <li> is the treeitem and owns focus and keys.
        <li
          key={item.id}
          ref={(el) => {
            if (el) refs.current.set(item.id, el);
            else refs.current.delete(item.id);
          }}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
          role="treeitem"
          aria-level={level}
          aria-selected={selected}
          aria-current={selected ? 'page' : undefined}
          aria-expanded={hasChildren ? open : undefined}
          tabIndex={item.id === tabStop ? 0 : -1}
          className={s.treeItem}
          data-id={item.id}
          onKeyDown={(e) => {
            onKeyDown(e, flat);
          }}
          onFocus={(e) => {
            if (e.target === e.currentTarget) setFocusId(item.id);
          }}
        >
          {/* Pointer target only; the keyboard is handled by the treeitem. */}
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
          <div
            className={s.treeRow}
            onClick={(e) => {
              e.stopPropagation();
              setFocusId(item.id);
              if (hasChildren && !item.href) setOpen(item.id, !open);
              else onSelect(item.id);
            }}
          >
            {hasChildren ? (
              <svg className={s.chevron} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            ) : (
              <span className={s.chevronSpacer} />
            )}
            <span>{item.label}</span>
          </div>
          {open ? (
            <ul role="group" className={s.group}>
              {render(item.children ?? [], level + 1, item.id)}
            </ul>
          ) : null}
        </li>
      );
    });

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role -- WAI-ARIA tree pattern
    <ul role="tree" aria-label={label} className={s.tree}>
      {render(items, 1)}
    </ul>
  );
};

export { containsId };
