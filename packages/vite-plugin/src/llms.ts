/**
 * Markdown copies of the site for AI tools (https://llmstxt.org): `llms.txt` lists every
 * component page, `<product>/<component>.md` is one page, `llms-full.txt` is all of them. Deck
 * code is the deck file, byte for byte (D2).
 */
import { readFile } from 'node:fs/promises';
import type { ComponentEntry, Manifest, PageEntry, ResolvedConfig } from '@showdeck/core';
import type { ManifestFiles } from './discovery/build.ts';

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
): Promise<string> {
  const out = [`# ${page.title}`];
  if (page.summary) out.push(`> ${page.summary}`);
  const file = files.docs.get(page.key);
  const body = file ? (await read(file)).replace(FRONTMATTER, '').trim() : '';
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
): Promise<string> {
  const fm = component.frontmatter;
  const product = config.products.find((p) => p.id === component.product);
  const pkg = typeof fm.package === 'string' && fm.package ? fm.package : product?.package;
  const out: string[] = [`# ${component.title}`];
  if (fm.summary) out.push(`> ${fm.summary}`);
  if (pkg) out.push(fence(`npm install ${pkg}`, 'sh'));
  if (typeof fm.import === 'string' && fm.import.trim()) out.push(fence(fm.import.trim(), 'ts'));

  const docsFile = files.docs.get(component.key);
  if (docsFile) {
    const body = (await read(docsFile)).replace(FRONTMATTER, '').trim();
    if (body) out.push(body);
  }

  const decks = component.decks.flatMap((k) => manifest.examples[k] ?? []);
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
    const lines = product.components.flatMap((id) => {
      const c = manifest.components[`${product.id}/${id}`];
      if (!c) return [];
      const summary = c.frontmatter.summary ? `: ${c.frontmatter.summary}` : '';
      return [`- [${c.title}](${pageMarkdownPath(c)})${summary}`];
    });
    out.push(`## ${product.name}`, lines.join('\n'));
  }
  return `${out.join('\n\n')}\n`;
}

/** Every Markdown file the site serves, by path relative to the base. */
export async function llmsFiles(
  manifest: Manifest,
  files: ManifestFiles,
  config: Pick<ResolvedConfig, 'kinds' | 'products' | 'title' | 'description'>,
  read: Read = readText,
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const pages: string[] = [];
  for (const page of manifest.pages) {
    const md = await guideMarkdown(page, files, read);
    result.set(guideMarkdownPath(page), md);
    pages.push(md);
  }
  for (const product of manifest.products) {
    for (const id of product.components) {
      const c = manifest.components[`${product.id}/${id}`];
      if (!c) continue;
      const md = await pageMarkdown(c, manifest, files, config, read);
      result.set(pageMarkdownPath(c), md);
      pages.push(md);
    }
  }
  const index = llmsTxt(manifest, config);
  result.set('llms.txt', index);
  result.set('llms-full.txt', [index, ...pages].join('\n---\n\n'));
  return result;
}
