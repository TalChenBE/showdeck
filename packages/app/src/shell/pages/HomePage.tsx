import { ShellFrame } from '../ShellFrame.tsx';
import { componentsOf, config, href, manifest } from '../data.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

export function HomePage() {
  const ui = useUI();
  return (
    <ShellFrame>
      <div className={s.page}>
        <header className={s.pageHeader}>
          <h1 className={s.title}>{config.title}</h1>
        </header>
        <section aria-label={strings.products} className={s.grid}>
          {manifest.products.map((p) => (
            <ui.Card key={p.id} title={p.name} href={href(`/${p.id}`)}>
              {p.summary ? <p className={s.muted}>{p.summary}</p> : null}
              <p className={s.muted}>{strings.componentCount(componentsOf(p.id).length)}</p>
            </ui.Card>
          ))}
        </section>
      </div>
    </ShellFrame>
  );
}
