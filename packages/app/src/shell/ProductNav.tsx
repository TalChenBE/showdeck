import { useNavigate } from 'react-router';
import type { ComponentEntry, NavItem, ProductEntry } from '@showdeckjs/core';
import { componentsByCategory, componentsOf, href, manifest } from './data.ts';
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

/**
 * A product's components as tree items. With `categories` in its config, a group per category in
 * that order, then the components without one.
 */
function componentItems(product: ProductEntry): NavItem[] {
  const item = (c: ComponentEntry): NavItem => ({
    id: `/${product.id}/${c.id}`,
    label: c.title,
    href: href(`/${product.id}/${c.id}`),
  });
  if (!product.categories) return componentsOf(product.id).map(item);
  return componentsByCategory(product.id).flatMap(([category, components]) =>
    category === undefined
      ? components.map(item)
      : [
          {
            id: `category:${product.id}:${category}`,
            label: category,
            children: components.map(item),
          },
        ],
  );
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
      children: componentItems(p),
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
