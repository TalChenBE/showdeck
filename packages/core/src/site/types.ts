/** `virtual:showdeck/site`: data for the home page and search, kept out of the manifest. */

/** One search result: a component, or a heading of its docs page. */
export interface SearchEntry {
  id: string;
  /** `component`, `page` (a guide) or `heading`. */
  type: 'component' | 'page' | 'heading';
  title: string;
  /** Route without the base, e.g. `/ds/button#when-to-use`. */
  href: string;
  /** Component title and product name, for a heading; product name, for a component. */
  context: string;
  /** Searched, not stored: summary, tags, category, headings and deck titles. */
  text?: string;
  tags?: string;
}

export interface SiteData {
  /** Component key → ISO date of its newest file (docs page or deck). */
  updated: Record<string, string>;
  /** A serialized MiniSearch index (`JSON.stringify(index)`), built with `SEARCH_OPTIONS`. */
  search: string;
}

/** The MiniSearch options the index is built and loaded with. */
export const SEARCH_OPTIONS = {
  fields: ['title', 'text', 'tags'],
  storeFields: ['type', 'title', 'href', 'context'],
  searchOptions: { boost: { title: 3, tags: 2 }, prefix: true, fuzzy: 0.2 },
} as const;

/** Heading text → id: lowercase, words joined by `-`. Letters of any script are kept. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

/** `##` and `###` headings of an MDX page, outside code fences. */
export function docsHeadings(mdx: string): { depth: 2 | 3; text: string; id: string }[] {
  const out: { depth: 2 | 3; text: string; id: string }[] = [];
  let fence: string | undefined;
  const body = mdx.replace(/^---\n[\s\S]*?\n---\n/, '');
  for (const line of body.split('\n')) {
    const f = /^\s*(```|~~~)/.exec(line);
    if (f) {
      fence = fence === undefined ? f[1] : fence === f[1] ? undefined : fence;
      continue;
    }
    if (fence) continue;
    const h = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!h?.[1] || !h[2]) continue;
    const text = h[2].replace(/`([^`]*)`/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
    out.push({ depth: h[1].length === 2 ? 2 : 3, text, id: slugify(text) });
  }
  return out;
}
