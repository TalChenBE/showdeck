/**
 * Markdown copies of the site for AI tools (https://llmstxt.org): `llms.txt` lists every
 * component page, `<product>/<component>.md` is one page, `llms-full.txt` is all of them. Deck
 * code is the deck file, byte for byte (D2).
 */
import { readFile } from 'node:fs/promises';
import type {
  ApiResult,
  ComponentEntry,
  Manifest,
  PageEntry,
  ResolvedConfig,
} from '@showdeckjs/core';
import type { ManifestFiles } from './discovery/build.ts';
import { apiMarkdown, expandBlocks, type ExpandOptions } from './llms-blocks.ts';

/** Evaluates a docs file's block expressions; see `ExpandOptions.evaluate`. */
export type Evaluator = (file: string) => ExpandOptions['evaluate'];

export interface LlmsExtras {
  /** Component APIs, for `<PropsTable />`. */
  apis?: ApiResult;
  /** For `<TokenTable tokens={…}>` and `<ColorPalette colors={…}>`. */
  evaluator?: Evaluator;
}

/** Served path of a component's Markdown, relative to the base. */
export const pageMarkdownPath = (c: Pick<ComponentEntry, 'product' | 'id'>) =>
  `${c.product}/${c.id}.md`;

/** Served path of a guide page's Markdown, relative to the base. */
export const guideMarkdownPath = (page: Pick<PageEntry, 'slug'>) => `pages/${page.slug}.md`;

/** A guide page: its title and summary, then the MDX as written, without frontmatter. */
export async function guideMarkdown(
  page: PageEntry,
  files: ManifestFiles,
  read: Read = readText,
  extras: LlmsExtras = {},
): Promise<string> {
  const out = [`# ${page.title}`];
  if (page.summary) out.push(`> ${page.summary}`);
  const file = files.docs.get(page.key);
  const mdx = file ? (await read(file)).replace(FRONTMATTER, '').trim() : '';
  const evaluate = file ? extras.evaluator?.(file) : undefined;
  const body = (await expandBlocks(mdx, evaluate ? { evaluate } : {})).trim();
  if (body) out.push(body);
  return `${out.join('\n\n')}\n`;
}

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/;

/** A fence long enough for code that itself holds fences. */
function fence(code: string, info: string): string {
  const longest = Math.max(2, ...[...code.matchAll(/`{3,}/g)].map((m) => m[0].length));
  const ticks = '`'.repeat(longest + 1);
  return `${ticks}${info}\n${code.replace(/\n$/, '')}\n${ticks}`;
}

type Read = (file: string) => Promise<string>;
const readText: Read = (file) => readFile(file, 'utf8').catch(() => '');

export async function pageMarkdown(
  component: ComponentEntry,
  manifest: Manifest,
  files: ManifestFiles,
  config: Pick<ResolvedConfig, 'kinds' | 'products'>,
  read: Read = readText,
  extras: LlmsExtras = {},
): Promise<string> {
  const fm = component.frontmatter;
  const product = config.products.find((p) => p.id === component.product);
  const pkg = typeof fm.package === 'string' && fm.package ? fm.package : product?.package;
  const api = extras.apis?.[component.key];
  const out: string[] = [`# ${component.title}`];
  if (fm.summary) out.push(`> ${fm.summary}`);
  if (fm.category) out.push(`Category: ${fm.category}`);
  if (pkg) out.push(fence(`npm install ${pkg}`, 'sh'));
  const imports =
    typeof fm.import === 'string' && fm.import.trim()
      ? fm.import.trim()
      : pkg && api?.exportName
        ? `import { ${api.exportName} } from '${pkg}';`
        : '';
  if (imports) out.push(fence(imports, 'ts'));

  const decks = component.decks.flatMap((k) => manifest.examples[k] ?? []);
  const docsFile = files.docs.get(component.key);
  const mdx = docsFile ? (await read(docsFile)).replace(FRONTMATTER, '').trim() : '';
  const evaluate = docsFile ? extras.evaluator?.(docsFile) : undefined;
  const body = (await expandBlocks(mdx, { api, decks, ...(evaluate ? { evaluate } : {}) })).trim();
  if (body) out.push(body);
  // No docs page, or one without <PropsTable />: the API still belongs on the page.
  if (api && !/<PropsTable\b/.test(mdx)) {
    const tables = apiMarkdown(api);
    if (tables) out.push(tables);
  }

  if (decks.length) out.push('## Examples');
  for (const deck of decks) {
    out.push(`### ${deck.title}`);
    if (deck.description) out.push(deck.description);
    for (const variant of deck.variants) {
      const file = files.variants.get(variant.key);
      if (!file) continue;
      const language = config.kinds.find((k) => k.kind === variant.kind)?.language ?? '';
      const name = variant.file.slice(variant.file.lastIndexOf('/') + 1);
      out.push(fence(await read(file), `${language} title="${name}"`));
    }
  }
  return `${out.join('\n\n')}\n`;
}

/** A product's components, in sidebar order: grouped by `categories` when it has them. */
function orderedComponents(
  manifest: Manifest,
  product: Manifest['products'][number],
): ComponentEntry[] {
  const all = product.components.flatMap((id) => {
    const c = manifest.components[`${product.id}/${id}`];
    return c ? [c] : [];
  });
  const order = product.categories;
  if (!order) return all;
  const rank = (c: ComponentEntry) => {
    const at =
      typeof c.frontmatter.category === 'string' ? order.indexOf(c.frontmatter.category) : -1;
    return at < 0 ? order.length : at;
  };
  return [...all].sort((a, b) => rank(a) - rank(b));
}

/** The `llms.txt` index: the site, then a link per component page, by product. */
export function llmsTxt(
  manifest: Manifest,
  config: Pick<ResolvedConfig, 'title' | 'description'>,
): string {
  const out = [`# ${config.title}`];
  if (config.description) out.push(`> ${config.description}`);
  if (manifest.pages.length > 0) {
    const lines = manifest.pages.map((p) => {
      const summary = p.summary ? `: ${p.summary}` : '';
      return `- [${p.title}](${guideMarkdownPath(p)})${summary}`;
    });
    out.push('## Guides', lines.join('\n'));
  }
  for (const product of manifest.products) {
    const components = orderedComponents(manifest, product);
    const line = (c: ComponentEntry) => {
      const summary = c.frontmatter.summary ? `: ${c.frontmatter.summary}` : '';
      return `- [${c.title}](${pageMarkdownPath(c)})${summary}`;
    };
    out.push(`## ${product.name}`);
    if (product.summary) out.push(product.summary);
    if (!product.categories) {
      out.push(components.map(line).join('\n'));
      continue;
    }
    // The same groups and order as the sidebar.
    for (const category of [...product.categories, undefined]) {
      const group = components.filter((c) => c.frontmatter.category === category);
      if (group.length === 0) continue;
      out.push(`### ${category ?? 'Other'}`, group.map(line).join('\n'));
    }
  }
  return `${out.join('\n\n')}\n`;
}

/** Every Markdown file the site serves, by path relative to the base. */
export async function llmsFiles(
  manifest: Manifest,
  files: ManifestFiles,
  config: Pick<ResolvedConfig, 'kinds' | 'products' | 'title' | 'description'>,
  read: Read = readText,
  extras: LlmsExtras = {},
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const pages: string[] = [];
  for (const page of manifest.pages) {
    const md = await guideMarkdown(page, files, read, extras);
    result.set(guideMarkdownPath(page), md);
    pages.push(md);
  }
  for (const product of manifest.products) {
    for (const c of orderedComponents(manifest, product)) {
      const md = await pageMarkdown(c, manifest, files, config, read, extras);
      result.set(pageMarkdownPath(c), md);
      pages.push(md);
    }
  }
  const index = llmsTxt(manifest, config);
  result.set('llms.txt', index);
  result.set('llms-full.txt', [index, ...pages].join('\n---\n\n'));
  return result;
}
