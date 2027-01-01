import type { ProductEntry } from '@showdeckjs/core';
import { StatusBadge } from './StatusBadge.tsx';
import { Thumbnail } from './Thumbnail.tsx';
import { componentsByCategory, decksOf, href } from './data.ts';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

/** A product's components as cards with live thumbnails, grouped by category. */
export function Gallery({ product }: { product: Pick<ProductEntry, 'id'> }) {
  const ui = useUI();
  const groups = componentsByCategory(product.id);
  const single = groups.length === 1 && groups[0]?.[0] === undefined;
  return groups.map(([category, components]) => {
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
              <ui.Card key={c.id} title={c.title} href={href(`/${product.id}/${c.id}`)}>
                {first ? <Thumbnail deck={first} /> : null}
                <StatusBadge status={c.frontmatter.status} />
                {c.frontmatter.summary ? <p className={s.muted}>{c.frontmatter.summary}</p> : null}
              </ui.Card>
            );
          })}
        </div>
      </section>
    );
  });
}
