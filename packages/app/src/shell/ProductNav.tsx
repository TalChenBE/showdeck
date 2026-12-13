import { useNavigate } from 'react-router';
import type { NavItem } from '@showdeck/core';
import { componentsOf, href, manifest } from './data.ts';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';

/** Guide pages as tree items: pages without a section first, then a group per section. */
function guideItems(): NavItem[] {
  const items: NavItem[] = [];
  const groups = new Map<string, NavItem>();
  for (const page of manifest.pages) {
    const item = {
      id: `/pages/${page.slug}`,
      label: page.title,
      href: href(`/pages/${page.slug}`),
    };
    if (!page.section) {
      items.push(item);
      continue;
    }
    let group = groups.get(page.section);
    if (!group) {
      group = { id: `section:${page.section}`, label: page.section, children: [] };
      groups.set(page.section, group);
      items.push(group);
    }
    group.children?.push(item);
  }
  return items;
}

/** The sidebar: guide pages, then products and their components. */
export function ProductNav({ activeId }: { activeId?: string }) {
  const ui = useUI();
  const navigate = useNavigate();
  const items: NavItem[] = [
    ...guideItems(),
    ...manifest.products.map((p) => ({
      id: `/${p.id}`,
      label: p.name,
      href: href(`/${p.id}`),
      children: componentsOf(p.id).map((c) => ({
        id: `/${p.id}/${c.id}`,
        label: c.title,
        href: href(`/${p.id}/${c.id}`),
      })),
    })),
  ];
  return (
    <ui.NavTree
      items={items}
      label={manifest.pages.length > 0 ? strings.siteNavigation : strings.components}
      {...(activeId ? { activeId } : {})}
      onSelect={(id) => {
        void navigate(id);
      }}
    />
  );
}
