/** Guide pages: the MDX files matched by the `pages` glob, served at `/pages/<slug>`. */
import { relative } from 'node:path';
import { glob } from 'tinyglobby';
import { toPosix, type PageEntry, type ResolvedConfig } from '@showdeck/core';
import { readFrontmatter } from './frontmatter.ts';

const IGNORE = ['**/node_modules/**', '**/dist/**', '**/.*/**'];

/** The glob's folder: everything before the first segment with a wildcard. */
export function globBase(pattern: string): string {
  const parts = toPosix(pattern).split('/');
  const at = parts.findIndex((p) => /[*?{[]/.test(p));
  return (at === -1 ? parts.slice(0, -1) : parts.slice(0, at)).join('/');
}

/** `guides/plugins/index.mdx` below `guides` → `plugins`; the top `index.mdx` → `index`. */
export function pageSlug(file: string, base: string): string {
  const path = toPosix(file)
    .slice(base.length)
    .replace(/^\/+/, '')
    .replace(/\.mdx$/, '');
  const slug = path.replace(/(^|\/)index$/, '');
  return slug === '' ? 'index' : slug;
}

const titleOf = (slug: string) => {
  const name = slug.slice(slug.lastIndexOf('/') + 1).replace(/[-_]+/g, ' ');
  return name.charAt(0).toUpperCase() + name.slice(1);
};

export async function scanPages(config: ResolvedConfig): Promise<string[]> {
  if (!config.pages) return [];
  const pattern = toPosix(relative(config.root, config.pages));
  const files = await glob([pattern], {
    cwd: config.root,
    absolute: true,
    ignore: IGNORE,
    onlyFiles: true,
    expandDirectories: false,
  });
  return [...new Set(files.map(toPosix))].filter((f) => f.endsWith('.mdx')).sort();
}

/**
 * Page entries in sidebar order: by `order` then title; pages without a `section` first, then
 * each section where its first page falls.
 */
export function buildPages(
  config: Pick<ResolvedConfig, 'root' | 'pages'>,
  files: string[],
  read: (file: string) => string,
  errors: string[],
): { pages: PageEntry[]; docs: Map<string, string> } {
  const base = config.pages ? globBase(config.pages) : '';
  const docs = new Map<string, string>();
  const entries: (PageEntry & { order: number })[] = [];
  const bySlug = new Map<string, string>();
  for (const abs of files) {
    const file = toPosix(relative(config.root, abs));
    const slug = pageSlug(abs, base);
    const other = bySlug.get(slug);
    if (other) {
      errors.push(
        `Two pages have the address /pages/${slug}: "${other}" and "${file}". Rename one.`,
      );
      continue;
    }
    bySlug.set(slug, file);
    let fm;
    try {
      fm = readFrontmatter(read(abs), file);
    } catch (e) {
      errors.push((e as Error).message);
      continue;
    }
    const entry: PageEntry & { order: number } = {
      slug,
      key: `pages/${slug}`,
      title: typeof fm.title === 'string' && fm.title ? fm.title : titleOf(slug),
      file,
      order: typeof fm['order'] === 'number' ? fm['order'] : Number.MAX_SAFE_INTEGER,
    };
    if (typeof fm.summary === 'string') entry.summary = fm.summary;
    if (typeof fm['section'] === 'string' && fm['section']) entry.section = fm['section'];
    entries.push(entry);
    docs.set(entry.key, abs);
  }
  entries.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  const sections = [...new Set(entries.map((e) => e.section))];
  const rank = (s: string | undefined) => (s === undefined ? -1 : sections.indexOf(s));
  const pages = entries
    .map((e, i) => ({ e, i }))
    .sort((a, b) => rank(a.e.section) - rank(b.e.section) || a.i - b.i)
    .map(({ e }) => {
      const page: PageEntry & { order?: number } = { ...e };
      delete page.order;
      return page;
    });
  return { pages, docs };
}
