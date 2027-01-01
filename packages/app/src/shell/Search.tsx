import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import MiniSearch from 'minisearch';
import { SEARCH_OPTIONS, type SearchEntry } from '@showdeckjs/core';
import { href } from './data.ts';
import { useSite } from './site.ts';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

const MAX_RESULTS = 12;

type Result = Pick<SearchEntry, 'id' | 'type' | 'title' | 'href' | 'context'>;

export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** The search button in the header, and the dialog it opens (also with `/` and Ctrl+K). */
export function Search() {
  const ui = useUI();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const ctrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target);
      if (!ctrlK && !slash) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <>
      <ui.IconButton
        icon="search"
        label={strings.searchButton}
        onClick={() => {
          setOpen(true);
        }}
      />
      <ui.Dialog
        open={open}
        label={strings.search}
        onClose={() => {
          setOpen(false);
        }}
      >
        {open ? (
          <SearchPanel
            onDone={() => {
              setOpen(false);
            }}
          />
        ) : null}
      </ui.Dialog>
    </>
  );
}

function SearchPanel({ onDone }: { onDone: () => void }) {
  const ui = useUI();
  const navigate = useNavigate();
  const site = useSite();
  const [query, setQuery] = useState('');
  const list = useRef<HTMLUListElement>(null);

  const index = useMemo(
    () =>
      site
        ? MiniSearch.loadJSON<SearchEntry>(site.search, {
            fields: [...SEARCH_OPTIONS.fields],
            storeFields: [...SEARCH_OPTIONS.storeFields],
          })
        : undefined,
    [site],
  );
  const results: Result[] = useMemo(() => {
    if (!index || query.trim() === '') return [];
    return index
      .search(query, {
        boost: { ...SEARCH_OPTIONS.searchOptions.boost },
        prefix: SEARCH_OPTIONS.searchOptions.prefix,
        fuzzy: SEARCH_OPTIONS.searchOptions.fuzzy,
      })
      .slice(0, MAX_RESULTS)
      .map((r) => r as unknown as Result);
  }, [index, query]);

  const go = (r: Result) => {
    onDone();
    void navigate(r.href);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const links = [...(list.current?.querySelectorAll('a') ?? [])];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? at + 1 : at - 1;
      if (next < 0) (e.currentTarget.querySelector('input') as HTMLElement | null)?.focus();
      else links[Math.min(next, links.length - 1)]?.focus();
    } else if (e.key === 'Enter' && at === -1 && results[0]) {
      e.preventDefault();
      go(results[0]);
    }
  };

  return (
    // Arrow keys move between the field and the results (keyboard handling for the list).
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={s.search} onKeyDown={onKeyDown} data-showdeck-search>
      <ui.TextField label={strings.search} value={query} onChange={setQuery} />
      <p className={s.visuallyHidden} role="status">
        {query.trim() === '' ? '' : strings.resultCount(results.length)}
      </p>
      {results.length > 0 ? (
        <ul ref={list} className={s.searchResults} aria-label={strings.searchResults}>
          {results.map((r) => (
            <li key={r.id}>
              <a
                className={s.searchResult}
                href={href(r.href)}
                onClick={(e) => {
                  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  go(r);
                }}
              >
                <span className={s.searchTitle}>{r.title}</span>
                <span className={s.muted}>{r.context}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : query.trim() !== '' && site ? (
        <p className={s.muted}>{strings.noResults(query)}</p>
      ) : null}
      <p className={s.muted}>{strings.searchHint}</p>
    </div>
  );
}
