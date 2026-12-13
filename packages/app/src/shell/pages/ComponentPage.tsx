import { useEffect, useRef, useState, type ComponentType } from 'react';
import { useLocation, useParams } from 'react-router';
import { docs, type DocsModule } from 'virtual:showdeck/docs';
import { ProductNav } from '../ProductNav.tsx';
import { ShellFrame } from '../ShellFrame.tsx';
import { StatusBadge } from '../StatusBadge.tsx';
import { decksOf, getComponent } from '../data.ts';
import { Example } from '../mdx/Example.tsx';
import { mdxComponents } from '../mdx/components.tsx';
import { PropsTable } from '../mdx/PropsTable.tsx';
import { Usage } from '../mdx/blocks.tsx';
import { ComponentScope } from '../scope.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import { CopyPage } from '../CopyPage.tsx';
import { OnThisPage } from '../OnThisPage.tsx';
import { PageFooter } from '../PageFooter.tsx';
import { NotFound } from './NotFound.tsx';
import s from '../shell.module.css';

type Content = DocsModule['default'];

function useDocs(key: string) {
  const [state, setState] = useState<{ key: string; Content?: Content; error?: string }>({ key });
  useEffect(() => {
    const load = docs[key];
    if (!load) return;
    let live = true;
    load().then(
      (mod) => {
        if (live) setState({ key, Content: mod.default });
      },
      (e: unknown) => {
        if (live) setState({ key, error: e instanceof Error ? e.message : String(e) });
      },
    );
    return () => {
      live = false;
    };
  }, [key]);
  return state.key === key ? state : { key };
}

export function ComponentPage() {
  const ui = useUI();
  const { product = '', component = '' } = useParams();
  const entry = getComponent(product, component);
  const loaded = useDocs(entry?.key ?? '');
  const { hash } = useLocation();
  const article = useRef<HTMLElement>(null);
  // A link to a heading (search results): scroll once the page's content is there.
  useEffect(() => {
    if (!hash || (entry?.docsFile && !loaded.Content)) return;
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [hash, loaded.Content, entry?.docsFile]);
  if (!entry) return <NotFound />;
  const fm = entry.frontmatter;

  let body;
  if (entry.docsFile) {
    const Content = loaded.Content;
    body = loaded.error ? (
      <ui.Callout tone="danger">
        {strings.docsFailed} {loaded.error}
      </ui.Callout>
    ) : Content ? (
      <Content components={mdxComponents as Record<string, ComponentType<never>>} />
    ) : (
      <p className={s.muted}>{strings.loading}</p>
    );
  } else {
    const decks = decksOf(entry);
    body = (
      <>
        {decks.length ? (
          decks.map((d) => <Example key={d.key} id={d.id} />)
        ) : (
          <p className={s.muted}>{strings.noDecks}</p>
        )}
        <Usage />
        <PropsTable />
      </>
    );
  }

  return (
    <ShellFrame sidebar={<ProductNav activeId={`/${product}/${component}`} />}>
      <ComponentScope.Provider value={{ product, component }}>
        <div className={s.pageWithToc}>
          <article className={s.page} ref={article}>
            <header className={s.pageHeader}>
              <div className={s.titleRow}>
                <h1 className={s.title}>{entry.title}</h1>
                <StatusBadge status={fm.status} />
                <CopyPage product={product} component={component} />
              </div>
              {fm.summary ? <p className={s.summary}>{fm.summary}</p> : null}
            </header>
            <div className={s.prose}>{body}</div>
            <PageFooter entry={entry} />
          </article>
          <OnThisPage key={entry.key} content={article} />
        </div>
      </ComponentScope.Provider>
    </ShellFrame>
  );
}
