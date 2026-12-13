import { useEffect, useRef, type ComponentType } from 'react';
import { useLocation, useParams } from 'react-router';
import { CopyPage } from '../CopyPage.tsx';
import { OnThisPage } from '../OnThisPage.tsx';
import { PageFooter } from '../PageFooter.tsx';
import { ProductNav } from '../ProductNav.tsx';
import { ShellFrame } from '../ShellFrame.tsx';
import { manifest } from '../data.ts';
import { mdxComponents } from '../mdx/components.tsx';
import { strings } from '../strings.ts';
import { useDocs } from '../use-docs.ts';
import { useUI } from '../ui-context.tsx';
import { NotFound } from './NotFound.tsx';
import s from '../shell.module.css';

/** A guide page (`/pages/<slug>`): MDX from the `pages` glob. */
export function GuidePage() {
  const ui = useUI();
  const slug = useParams()['*']?.replace(/\/+$/, '') || 'index';
  const at = manifest.pages.findIndex((p) => p.slug === slug);
  const page = manifest.pages[at];
  const loaded = useDocs(page?.key ?? '');
  const { hash } = useLocation();
  const article = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!hash || !loaded.Content) return;
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [hash, loaded.Content]);
  if (!page) return <NotFound />;

  const Content = loaded.Content;
  const link = (i: number) => {
    const p = manifest.pages[i];
    return p ? { title: p.title, path: `/pages/${p.slug}` } : undefined;
  };
  return (
    <ShellFrame sidebar={<ProductNav activeId={`/pages/${page.slug}`} />}>
      <div className={s.pageWithToc}>
        <article className={s.page} ref={article} data-showdeck-guide={page.slug}>
          <header className={s.pageHeader}>
            {page.section ? <p className={s.eyebrow}>{page.section}</p> : null}
            <div className={s.titleRow}>
              <h1 className={s.title}>{page.title}</h1>
              <CopyPage path={`pages/${page.slug}.md`} />
            </div>
            {page.summary ? <p className={s.summary}>{page.summary}</p> : null}
          </header>
          <div className={s.prose}>
            {loaded.error ? (
              <ui.Callout tone="danger">
                {strings.docsFailed} {loaded.error}
              </ui.Callout>
            ) : Content ? (
              <Content components={mdxComponents as Record<string, ComponentType<never>>} />
            ) : (
              <p className={s.muted}>{strings.loading}</p>
            )}
          </div>
          <PageFooter prev={link(at - 1)} next={link(at + 1)} file={page.file} />
        </article>
        <OnThisPage key={page.key} content={article} />
      </div>
    </ShellFrame>
  );
}
