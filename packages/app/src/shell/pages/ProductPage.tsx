import { useParams } from 'react-router';
import type { ComponentEntry } from '@showdeck/core';
import { ProductNav } from '../ProductNav.tsx';
import { ShellFrame } from '../ShellFrame.tsx';
import { StatusBadge } from '../StatusBadge.tsx';
import { Thumbnail } from '../Thumbnail.tsx';
import { componentsOf, decksOf, href, manifest } from '../data.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import { NotFound } from './NotFound.tsx';
import s from '../shell.module.css';

/** Components grouped by `category`, in first-seen order of the sorted list; uncategorized last. */
function byCategory(components: ComponentEntry[]): [string | undefined, ComponentEntry[]][] {
  const groups = new Map<string | undefined, ComponentEntry[]>();
  for (const c of components) {
    const key = c.frontmatter.category;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  return [...groups].sort(([a], [b]) =>
    a === undefined ? 1 : b === undefined ? -1 : a.localeCompare(b),
  );
}

export function ProductPage() {
  const ui = useUI();
  const { product = '' } = useParams();
  const p = manifest.products.find((x) => x.id === product);
  if (!p) return <NotFound />;
  const groups = byCategory(componentsOf(p.id));
  const single = groups.length === 1 && groups[0]?.[0] === undefined;
  return (
    <ShellFrame sidebar={<ProductNav activeId={`/${p.id}`} />}>
      <div className={s.page}>
        <header className={s.pageHeader}>
          <h1 className={s.title}>{p.name}</h1>
          {p.summary ? <p className={s.summary}>{p.summary}</p> : null}
        </header>
        {groups.map(([category, components]) => {
          const id = `sd-category-${category ?? 'other'}`.replace(/[^\w-]/g, '-');
          return (
            <section
              key={category ?? ''}
              className={s.section}
              aria-labelledby={single ? undefined : id}
              data-showdeck-category={category ?? ''}
            >
              {single ? null : (
                <h2 id={id} className={s.sectionTitle}>
                  {category ?? strings.otherCategory}
                </h2>
              )}
              <div className={s.grid}>
                {components.map((c) => {
                  const first = decksOf(c)[0];
                  return (
                    <ui.Card key={c.id} title={c.title} href={href(`/${p.id}/${c.id}`)}>
                      {first ? <Thumbnail deck={first} /> : null}
                      <StatusBadge status={c.frontmatter.status} />
                      {c.frontmatter.summary ? (
                        <p className={s.muted}>{c.frontmatter.summary}</p>
                      ) : null}
                    </ui.Card>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </ShellFrame>
  );
}
