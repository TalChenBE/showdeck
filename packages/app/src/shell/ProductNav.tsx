import { useNavigate } from 'react-router';
import type { NavItem } from '@showdeck/core';
import { componentsOf, href, manifest } from './data.ts';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';

/** Sidebar of products and their components, for product and component pages. */
export function ProductNav({ activeId }: { activeId?: string }) {
  const ui = useUI();
  const navigate = useNavigate();
  const items: NavItem[] = manifest.products.map((p) => ({
    id: `/${p.id}`,
    label: p.name,
    href: href(`/${p.id}`),
    children: componentsOf(p.id).map((c) => ({
      id: `/${p.id}/${c.id}`,
      label: c.title,
      href: href(`/${p.id}/${c.id}`),
    })),
  }));
  return (
    <ui.NavTree
      items={items}
      label={strings.components}
      {...(activeId ? { activeId } : {})}
      onSelect={(id) => {
        void navigate(id);
      }}
    />
  );
}
