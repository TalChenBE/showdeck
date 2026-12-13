import type { ComponentEntry } from '@showdeck/core';
import { componentsOf, config, href } from './data.ts';
import { strings } from './strings.ts';
import s from './shell.module.css';

/** The end of a component page: "Edit this page", then the previous and next components. */
export function PageFooter({ entry }: { entry: ComponentEntry }) {
  const siblings = componentsOf(entry.product);
  const at = siblings.findIndex((c) => c.key === entry.key);
  const prev = at > 0 ? siblings[at - 1] : undefined;
  const next = at >= 0 ? siblings[at + 1] : undefined;
  const edit =
    config.editUrl && entry.docsFile
      ? config.editUrl.replaceAll('{path}', entry.docsFile)
      : undefined;
  if (!prev && !next && !edit) return null;
  const link = (c: ComponentEntry, label: string, rel: 'prev' | 'next') => (
    <a className={s.pagerLink} href={href(`/${c.product}/${c.id}`)} rel={rel} data-rel={rel}>
      <span className={s.pagerLabel}>{label}</span>
      <span className={s.pagerTitle}>{c.title}</span>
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
