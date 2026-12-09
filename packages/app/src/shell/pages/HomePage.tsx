import { ShellFrame } from '../ShellFrame.tsx';
import { componentsOf, config, href, manifest } from '../data.ts';
import { useSite } from '../site.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

const RECENT = 5;

export function HomePage() {
  const ui = useUI();
  const site = useSite();
  const recent = site
    ? Object.entries(site.updated)
        .sort(([, a], [, b]) => b.localeCompare(a))
        .slice(0, RECENT)
        .flatMap(([key, date]) => {
          const c = manifest.components[key];
          return c ? [{ c, date }] : [];
        })
    : [];
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

  return (
    <ShellFrame>
      <div className={s.page}>
        <header className={s.pageHeader}>
          <h1 className={s.title}>{config.title}</h1>
          {config.description ? <p className={s.summary}>{config.description}</p> : null}
        </header>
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
