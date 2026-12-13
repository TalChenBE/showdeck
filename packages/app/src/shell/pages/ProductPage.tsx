import { useParams } from 'react-router';
import { Gallery } from '../Gallery.tsx';
import { ProductNav } from '../ProductNav.tsx';
import { ShellFrame } from '../ShellFrame.tsx';
import { manifest } from '../data.ts';
import { NotFound } from './NotFound.tsx';
import s from '../shell.module.css';

export function ProductPage() {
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
        <Gallery product={p} />
      </div>
    </ShellFrame>
  );
}
