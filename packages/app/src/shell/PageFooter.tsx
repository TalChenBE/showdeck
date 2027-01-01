import type { ComponentEntry } from '@showdeckjs/core';
import { componentsInNavOrder, config, href } from './data.ts';
import { strings } from './strings.ts';
import s from './shell.module.css';

export interface PagerLink {
  title: string;
  /** Route without the base. */
  path: string;
}

/** The end of a page: "Edit this page", then the previous and next page. */
export function PageFooter({
  prev,
  next,
  file,
}: {
  prev?: PagerLink | undefined;
  next?: PagerLink | undefined;
  /** The page's source file, relative to the project root, for `editUrl`. */
  file?: string | undefined;
}) {
  const edit = config.editUrl && file ? config.editUrl.replaceAll('{path}', file) : undefined;
  if (!prev && !next && !edit) return null;
  const link = (to: PagerLink, label: string, rel: 'prev' | 'next') => (
    <a className={s.pagerLink} href={href(to.path)} rel={rel} data-rel={rel}>
      <span className={s.pagerLabel}>{label}</span>
      <span className={s.pagerTitle}>{to.title}</span>
    </a>
  );
  return (
    <footer className={s.pageFooter} data-showdeck-page-footer>
      {edit ? (
        <a className={s.editLink} href={edit} target="_blank" rel="noreferrer">
          {strings.editThisPage}
        </a>
      ) : null}
      {prev || next ? (
        <nav className={s.pager} aria-label={strings.morePages}>
          {prev ? link(prev, strings.previous, 'prev') : null}
          {next ? link(next, strings.next, 'next') : null}
        </nav>
      ) : null}
    </footer>
  );
}

/** Previous and next component of the same product. */
export function componentPager(entry: ComponentEntry): { prev?: PagerLink; next?: PagerLink } {
  const siblings = componentsInNavOrder(entry.product);
  const at = siblings.findIndex((c) => c.key === entry.key);
  const toLink = (c: ComponentEntry | undefined) =>
    c ? { title: c.title, path: `/${c.product}/${c.id}` } : undefined;
  const prev = toLink(at > 0 ? siblings[at - 1] : undefined);
  const next = toLink(at >= 0 ? siblings[at + 1] : undefined);
  return { ...(prev ? { prev } : {}), ...(next ? { next } : {}) };
}
