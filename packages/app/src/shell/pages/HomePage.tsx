import { Gallery } from '../Gallery.tsx';
import { ShellFrame } from '../ShellFrame.tsx';
import { siteBlocks } from '../blocks.ts';
import { componentsOf, config, href, manifest } from '../data.ts';
import { useSite } from '../site.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

const RECENT = 5;

export function HomePage() {
  const ui = useUI();
  const site = useSite();
  // A shallow clone gives every component the same date: then the list says nothing.
  const dates = Object.values(site?.updated ?? {});
  const informative = dates.length > 1 && new Set(dates).size > 1;
  const recent =
    site && informative
      ? Object.entries(site.updated)
          .sort(([, a], [, b]) => b.localeCompare(a))
          .slice(0, RECENT)
          .flatMap(([key, date]) => {
            const c = manifest.components[key];
            return c ? [{ c, date }] : [];
          })
      : [];
  const only = manifest.products.length === 1 ? manifest.products[0] : undefined;
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

  if (ui.HomePage)
    return (
      <ShellFrame>
        <ui.HomePage blocks={siteBlocks} base={config.base} />
      </ShellFrame>
    );
  return (
    <ShellFrame>
      <div className={s.page}>
        <header className={s.pageHeader}>
          <h1 className={s.title}>{config.title}</h1>
          {config.description ? <p className={s.summary}>{config.description}</p> : null}
        </header>
        {only ? (
          // One product: its components are what the home page is for.
          <Gallery product={only} />
        ) : (
          <section aria-labelledby="sd-products" className={s.section}>
            <h2 id="sd-products" className={s.sectionTitle}>
              {strings.products}
            </h2>
            <div className={s.grid}>
              {manifest.products.map((p) => {
                const components = componentsOf(p.id);
                const stable = components.filter((c) => c.frontmatter.status === 'stable').length;
                return (
                  <ui.Card key={p.id} title={p.name} href={href(`/${p.id}`)}>
                    {p.summary ? <p className={s.muted}>{p.summary}</p> : null}
                    <p className={s.muted} data-showdeck-count={p.id}>
                      {strings.componentCount(components.length)} · {strings.stableCount(stable)}
                    </p>
                  </ui.Card>
                );
              })}
            </div>
          </section>
        )}
        {recent.length > 0 ? (
          <section aria-labelledby="sd-recent" className={s.section} data-showdeck-recent>
            <h2 id="sd-recent" className={s.sectionTitle}>
              {strings.recentlyUpdated}
            </h2>
            <ul className={s.recentList}>
              {recent.map(({ c, date }) => (
                <li key={c.key}>
                  <ui.Link href={href(`/${c.product}/${c.id}`)}>{c.title}</ui.Link>{' '}
                  <time className={s.muted} dateTime={date}>
                    {dateFormat.format(new Date(date))}
                  </time>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </ShellFrame>
  );
}
