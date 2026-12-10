import type { ComponentApi, ComponentEntry, ProductEntry } from './types.ts';

export interface Usage {
  /** e.g. `npm install @acme/ui` */
  install?: string;
  /** e.g. `import { Button } from '@acme/ui';` */
  imports?: string;
}

/**
 * Install and import snippets for a component's docs page. The package comes from the docs
 * frontmatter (`package`), else the product config. The import is the frontmatter's `import`,
 * else generated: a named import of the React export, or a side-effect import that registers
 * the custom elements.
 */
export function usageOf(
  component: Pick<ComponentEntry, 'frontmatter'>,
  product: Pick<ProductEntry, 'package'> | undefined,
  api: ComponentApi | undefined,
): Usage {
  const fm = component.frontmatter;
  const pkg = typeof fm.package === 'string' && fm.package ? fm.package : product?.package;
  const usage: Usage = {};
  if (pkg) usage.install = `npm install ${pkg}`;
  if (typeof fm.import === 'string' && fm.import.trim()) usage.imports = fm.import.trim();
  else if (pkg && api?.exportName) usage.imports = `import { ${api.exportName} } from '${pkg}';`;
  else if (pkg) usage.imports = `import '${pkg}';`;
  return usage;
}
