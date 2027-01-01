/** `virtual:showdeck/site`: last-updated dates and the search index, built in Node. */
import { readFile } from 'node:fs/promises';
import MiniSearch from 'minisearch';
import {
  SEARCH_OPTIONS,
  docsHeadings,
  type Manifest,
  type SearchEntry,
  type SiteData,
} from '@showdeckjs/core';
import type { ManifestFiles } from './discovery/build.ts';
import type { DateSource } from './git-dates.ts';

export async function siteData(
  manifest: Manifest,
  files: ManifestFiles,
  dates: DateSource,
): Promise<SiteData> {
  const updated: Record<string, string> = {};
  const entries: SearchEntry[] = [];
  const productName = new Map(manifest.products.map((p) => [p.id, p.name]));

  for (const component of Object.values(manifest.components)) {
    const docsFile = files.docs.get(component.key);
    const deckFiles = [...files.variants]
      .filter(([key]) => key.startsWith(`${component.key}/`))
      .map(([, file]) => file);
    const newest = await dates.newest(
      component.dir,
      [docsFile, ...deckFiles].filter((f): f is string => f !== undefined),
    );
    if (newest > 0) updated[component.key] = new Date(newest).toISOString();

    const headings = docsFile ? docsHeadings(await readFile(docsFile, 'utf8').catch(() => '')) : [];
    const fm = component.frontmatter;
    const product = productName.get(component.product) ?? component.product;
    const href = `/${component.product}/${component.id}`;
    const deckTitles = component.decks.map((k) => manifest.examples[k]?.title ?? '');
    entries.push({
      id: component.key,
      type: 'component',
      title: component.title,
      href,
      context: product,
      text: [fm.summary, fm.category, ...headings.map((h) => h.text), ...deckTitles]
        .filter(Boolean)
        .join(' · '),
      tags: (fm.tags ?? []).join(' '),
    });
    for (const h of headings) {
      entries.push({
        id: `${component.key}#${h.id}`,
        type: 'heading',
        title: h.text,
        href: `${href}#${h.id}`,
        context: `${component.title} · ${product}`,
      });
    }
  }

  for (const page of manifest.pages) {
    const file = files.docs.get(page.key);
    const headings = file ? docsHeadings(await readFile(file, 'utf8').catch(() => '')) : [];
    const href = `/pages/${page.slug}`;
    const context = page.section ?? 'Guides';
    entries.push({
      id: page.key,
      type: 'page',
      title: page.title,
      href,
      context,
      text: [page.summary, ...headings.map((h) => h.text)].filter(Boolean).join(' · '),
    });
    for (const h of headings) {
      entries.push({
        id: `${page.key}#${h.id}`,
        type: 'heading',
        title: h.text,
        href: `${href}#${h.id}`,
        context: `${page.title} · ${context}`,
      });
    }
  }

  const index = new MiniSearch<SearchEntry>({
    fields: [...SEARCH_OPTIONS.fields],
    storeFields: [...SEARCH_OPTIONS.storeFields],
  });
  index.addAll(entries);
  return { updated, search: JSON.stringify(index) };
}
