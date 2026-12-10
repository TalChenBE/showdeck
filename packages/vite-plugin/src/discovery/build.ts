import { existsSync, readFileSync } from 'node:fs';
import { relative } from 'node:path';
import {
  componentDirOfDeck,
  componentDirOfDocs,
  componentIdFromDir,
  componentKey,
  deckIdFromFile,
  deckKey,
  deckNameFromFile,
  deckSuffixOf,
  kindFromFile,
  metaSidecarFor,
  titleFromName,
  toPosix,
  validateControls,
  validateExampleMeta,
  variantKey,
  type ComponentEntry,
  type DeckEntry,
  type DocsFrontmatter,
  type ExampleMeta,
  type Manifest,
  type ResolvedConfig,
  type VariantEntry,
} from '@showdeck/core';
import { readFrontmatter } from './frontmatter.ts';
import { scanContent, type ScannedProduct } from './scan.ts';
import { readStaticExports } from './static-meta.ts';

export class ShowdeckContentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ShowdeckContentError';
  }
}

export interface BuildManifestOptions {
  /** `true` keeps draft decks (dev). */
  includeDrafts: boolean;
  /** Reads a file. Injected in tests; defaults to the file system. */
  read?: (file: string) => string;
  exists?: (file: string) => boolean;
}

/** Where every manifest entry's absolute file lives, for loaders and HMR. */
export interface ManifestFiles {
  /** Variant key → absolute deck file. */
  variants: Map<string, string>;
  /** Component key → absolute docs file. */
  docs: Map<string, string>;
  /** Every file whose content affects the manifest (decks, sidecars, docs). */
  watched: Set<string>;
}

export interface ManifestResult {
  manifest: Manifest;
  files: ManifestFiles;
  /** Deck files no configured plugin handles, by suffix (`.decks.vue` → files). */
  unhandled: Map<string, string[]>;
}

interface DraftComponent {
  id: string;
  dir: string;
  docsFile?: string;
  frontmatter: DocsFrontmatter;
  decks: Map<string, VariantEntry[]>;
  deckNames: Map<string, string>;
}

function rel(config: ResolvedConfig, file: string): string {
  return toPosix(relative(config.root, file));
}

/** Builds the manifest from already-scanned files. Pure apart from reading files. */
export function buildManifestFromFiles(
  config: ResolvedConfig,
  scanned: ScannedProduct[],
  options: BuildManifestOptions,
): ManifestResult {
  const read = options.read ?? ((f: string) => readFileSync(f, 'utf8'));
  const exists = options.exists ?? existsSync;
  const errors: string[] = [];
  const files: ManifestFiles = { variants: new Map(), docs: new Map(), watched: new Set() };
  const manifest: Manifest = { products: [], components: {}, examples: {} };
  const unhandled = new Map<string, string[]>();
  const kindOrder = (kind: string) => {
    const i = config.kinds.findIndex((k) => k.kind === kind);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };

  for (const product of config.products) {
    const found = scanned.find((s) => s.id === product.id) ?? {
      id: product.id,
      decks: [],
      docs: [],
    };
    const byDir = new Map<string, DraftComponent>();
    const idOwner = new Map<string, string>();

    const componentFor = (dir: string): DraftComponent | undefined => {
      let c = byDir.get(dir);
      if (c) return c;
      const id = componentIdFromDir(dir);
      const owner = idOwner.get(id);
      if (owner !== undefined) {
        errors.push(
          `Product "${product.id}": the folders "${rel(config, owner)}" and "${rel(config, dir)}" both map to component id "${id}". Rename one of them.`,
        );
        return undefined;
      }
      if (!id) {
        errors.push(
          `Product "${product.id}": cannot derive a component id from "${rel(config, dir)}".`,
        );
        return undefined;
      }
      idOwner.set(id, dir);
      c = { id, dir, frontmatter: {}, decks: new Map(), deckNames: new Map() };
      byDir.set(dir, c);
      return c;
    };

    for (const file of found.docs) {
      const comp = componentFor(componentDirOfDocs(file));
      if (!comp) continue;
      if (comp.docsFile) {
        errors.push(
          `Component "${product.id}/${comp.id}" has two docs pages: "${rel(config, comp.docsFile)}" and "${rel(config, file)}". Keep one *.docs.mdx per component.`,
        );
        continue;
      }
      files.watched.add(file);
      try {
        comp.docsFile = file;
        comp.frontmatter = readFrontmatter(read(file), rel(config, file));
      } catch (e) {
        errors.push((e as Error).message);
      }
    }

    for (const file of found.decks) {
      const deckKind = kindFromFile(file, config.kinds);
      if (!deckKind) {
        const suffix = deckSuffixOf(file) ?? '';
        unhandled.set(suffix, [...(unhandled.get(suffix) ?? []), rel(config, file)]);
        continue;
      }
      const kind = deckKind.kind;
      const comp = componentFor(componentDirOfDeck(file));
      if (!comp) continue;
      const deck = deckIdFromFile(file);
      files.watched.add(file);
      try {
        let metaSource = file;
        if (deckKind.metaSidecar) {
          const sidecar = metaSidecarFor(file);
          files.watched.add(sidecar);
          metaSource = exists(sidecar) ? sidecar : '';
        }
        const statics = metaSource
          ? readStaticExports(read(metaSource), rel(config, metaSource))
          : {};
        let meta: ExampleMeta = {};
        if (statics.meta !== undefined) {
          const r = validateExampleMeta(statics.meta);
          if (r.ok) meta = r.value;
          else errors.push(...r.issues.map((i) => `${rel(config, metaSource)}: ${i}`));
        }
        if (meta.draft && !options.includeDrafts) continue;
        const variant: VariantEntry = {
          kind,
          key: variantKey(product.id, comp.id, deck, kind),
          file: rel(config, file),
          meta,
        };
        if (deckKind.metaSidecar && metaSource) variant.metaFile = rel(config, metaSource);
        if (statics.controls !== undefined) {
          const r = validateControls(statics.controls);
          if (r.ok) variant.controls = r.value;
          else errors.push(...r.issues.map((i) => `${rel(config, metaSource)}: ${i}`));
        }
        const list = comp.decks.get(deck) ?? [];
        if (list.some((v) => v.kind === kind)) {
          errors.push(
            `Deck "${product.id}/${comp.id}/${deck}" has two ${kind} files. Deck ids come from file names, so rename one of them.`,
          );
          continue;
        }
        list.push(variant);
        comp.decks.set(deck, list);
        if (!comp.deckNames.has(deck)) comp.deckNames.set(deck, deckNameFromFile(file));
        files.variants.set(variant.key, file);
      } catch (e) {
        errors.push((e as Error).message);
      }
    }

    const componentIds: string[] = [];
    const entries: ComponentEntry[] = [];
    for (const comp of byDir.values()) {
      const key = componentKey(product.id, comp.id);
      const decks: DeckEntry[] = [];
      for (const [id, variants] of comp.decks) {
        variants.sort((a, b) => kindOrder(a.kind) - kindOrder(b.kind));
        const primary = variants[0];
        if (!primary) continue;
        const entry: DeckEntry = {
          id,
          key: deckKey(product.id, comp.id, id),
          product: product.id,
          component: comp.id,
          title: primary.meta.title ?? titleFromName(comp.deckNames.get(id) ?? id),
          draft: variants.every((v) => v.meta.draft === true),
          height: primary.meta.height ?? 'auto',
          variants,
        };
        if (primary.meta.description !== undefined) entry.description = primary.meta.description;
        if (primary.meta.order !== undefined) entry.order = primary.meta.order;
        decks.push(entry);
      }
      if (decks.length === 0 && !comp.docsFile) continue;
      decks.sort(
        (a, b) =>
          (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
          a.id.localeCompare(b.id),
      );
      const title =
        typeof comp.frontmatter.title === 'string'
          ? comp.frontmatter.title
          : titleFromName(comp.dir.slice(comp.dir.lastIndexOf('/') + 1));
      const entry: ComponentEntry = {
        id: comp.id,
        key,
        product: product.id,
        title,
        dir: rel(config, comp.dir),
        frontmatter: comp.frontmatter,
        decks: decks.map((d) => d.key),
      };
      if (comp.docsFile) {
        entry.docsFile = rel(config, comp.docsFile);
        files.docs.set(key, comp.docsFile);
      }
      for (const d of decks) manifest.examples[d.key] = d;
      entries.push(entry);
    }
    entries.sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
    for (const e of entries) {
      manifest.components[e.key] = e;
      componentIds.push(e.id);
    }
    const p: Manifest['products'][number] = {
      id: product.id,
      name: product.name,
      components: componentIds,
    };
    if (product.summary !== undefined) p.summary = product.summary;
    if (product.package !== undefined) p.package = product.package;
    manifest.products.push(p);
  }

  if (errors.length > 0) {
    throw new ShowdeckContentError(
      `Showdeck found problems in your content:\n${errors.map((e) => `  - ${e.replace(/\n/g, '\n    ')}`).join('\n')}`,
    );
  }
  return { manifest, files, unhandled };
}

export async function buildManifest(
  config: ResolvedConfig,
  options: BuildManifestOptions,
): Promise<ManifestResult> {
  return buildManifestFromFiles(config, await scanContent(config), options);
}
