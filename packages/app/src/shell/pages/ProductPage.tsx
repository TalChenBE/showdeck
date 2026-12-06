import { useParams } from 'react-router';
import { ProductNav } from '../ProductNav.tsx';
import { ShellFrame } from '../ShellFrame.tsx';
import { StatusBadge } from '../StatusBadge.tsx';
import { componentsOf, href, manifest } from '../data.ts';
import { useUI } from '../ui-context.tsx';
import { NotFound } from './NotFound.tsx';
import s from '../shell.module.css';

export function ProductPage() {
  const ui = useUI();
  const { product = '' } = useParams();
  const p = manifest.products.find((x) => x.id === product);
  if (!p) return <NotFound />;
  return (
    <ShellFrame sidebar={<ProductNav activeId={`/${p.id}`} />}>
      <div className={s.page}>
        <header className={s.pageHeader}>
          <h1 className={s.title}>{p.name}</h1>
          {p.summary ? <p className={s.summary}>{p.summary}</p> : null}
        </header>
        <div className={s.grid}>
          {componentsOf(p.id).map((c) => (
            <ui.Card key={c.id} title={c.title} href={href(`/${p.id}/${c.id}`)}>
              <StatusBadge status={c.frontmatter.status} />
              {c.frontmatter.summary ? <p className={s.muted}>{c.frontmatter.summary}</p> : null}
            </ui.Card>
          ))}
        </div>
      </div>
    </ShellFrame>
  );
}
