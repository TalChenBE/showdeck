import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import type { NavItem } from '@showdeck/core';
import { PreviewFrame } from '../PreviewFrame.tsx';
import { ShellFrame } from '../ShellFrame.tsx';
import { componentsOf, decksOf, href, manifest } from '../data.ts';
import { frameworkLabel, strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import { NotFound } from './NotFound.tsx';
import s from '../shell.module.css';

/** Dev mode: every component and deck in a sidebar, one deck on a clean canvas. */
export function DevPage() {
  const ui = useUI();
  const navigate = useNavigate();
  const { product, component, deck } = useParams();
  const [search, setSearch] = useSearchParams();

  const items: NavItem[] = manifest.products.map((p) => ({
    id: `p:${p.id}`,
    label: p.name,
    children: componentsOf(p.id).map((c) => ({
      id: `c:${p.id}/${c.id}`,
      label: c.title,
      children: decksOf(c).map((d) => ({
        id: `/dev/${p.id}/${c.id}/${d.id}`,
        label: d.title,
        href: href(`/dev/${p.id}/${c.id}/${d.id}`),
      })),
    })),
  }));

  if (!product || !component || !deck) {
    const first = Object.values(manifest.examples)[0];
    return first ? (
      <Navigate replace to={`/dev/${first.product}/${first.component}/${first.id}`} />
    ) : (
      <NotFound />
    );
  }
  const entry = manifest.examples[`${product}/${component}/${deck}`];
  if (!entry) return <NotFound />;
  const variant = entry.variants.find((v) => v.kind === search.get('v')) ?? entry.variants[0];
  if (!variant) return <NotFound />;

  const sidebar = (
    <ui.NavTree
      items={items}
      label={strings.components}
      activeId={`/dev/${product}/${component}/${deck}`}
      onSelect={(id) => {
        void navigate(id);
      }}
    />
  );

  return (
    <ShellFrame sidebar={sidebar}>
      <div className={s.devCanvas}>
        <div className={s.exampleHeader}>
          <h1 className={s.exampleTitle}>{entry.title}</h1>
          <span className={s.exampleActions}>
            <ui.Link href={href(`/${product}/${component}`)}>{strings.viewDocs}</ui.Link>
          </span>
        </div>
        {entry.variants.length > 1 ? (
          <ui.Tabs
            label={strings.framework}
            value={variant.kind}
            onChange={(kind) => {
              setSearch({ v: kind }, { replace: true });
            }}
            items={entry.variants.map((v) => ({
              id: v.kind,
              label: frameworkLabel[v.kind] ?? v.kind,
            }))}
          />
        ) : null}
        <PreviewFrame
          key={variant.key}
          product={product}
          component={component}
          deck={deck}
          variant={variant.kind}
          title={entry.title}
          height={entry.height}
          minHeight={192}
          lazy={false}
        />
      </div>
    </ShellFrame>
  );
}
