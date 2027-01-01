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
  folderMetaFor,
  metaSidecarFor,
  toKebab,
  titleFromName,
  toPosix,
  validateControls,
  validateExampleMeta,
  suggest,
  variantKey,
  type ComponentEntry,
  type DeckEntry,
  type DocsFrontmatter,
  type ExampleMeta,
  type Manifest,
  type ResolvedConfig,
  type VariantEntry,
} from '@showdeckjs/core';
import { readFrontmatter } from './frontmatter.ts';
import { buildPages, scanPages } from './pages.ts';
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
  /** Guide page files (absolute), from `scanPages`. */
  pages?: string[];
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

/** A folder's `decks.meta.ts`. */
interface FolderMeta {
  /** The deck's entry, if any; also records that the deck exists. */
  entry: (deck: string) => MetaSource | undefined;
  /** Deck id → the key as written. */
  keys: Map<string, string>;
  /** Deck ids found in the folder. */
  decks: Set<string>;
  /** The `'*'` entry: defaults for every deck here. */
  defaults: ExampleMeta;
}

/** Where a deck's meta and controls were read from. */
interface MetaSource {
  file: string;
  /** Where in the file, for messages: `decks.basic` in a decks.meta.ts. */
  at?: string;
  meta?: unknown;
  controls?: unknown;
}

/** Only placement fields make sense for every deck of a folder. */
const FOLDER_DEFAULT_KEYS = new Set(['layout', 'height', 'events']);

/** A decks.meta.ts `'*'` entry, validated: defaults for every deck in the folder. */
function folderDefaults(
  entry: Record<string, unknown>,
  where: string,
  errors: string[],
): ExampleMeta {
  const other = Object.keys(entry).filter((k) => !FOLDER_DEFAULT_KEYS.has(k));
  if (other.length > 0) {
    errors.push(
      `${where}: decks['*'] sets defaults for every deck here, so it takes only ${[...FOLDER_DEFAULT_KEYS].join(', ')}. Move ${other.join(', ')} to a deck's own entry.`,
    );
    return {};
  }
  const r = validateExampleMeta(entry);
  if (r.ok) return r.value;
  errors.push(...r.issues.map((i) => `${where}: ${i.replace(/^meta/, "decks['*']")}`));
  return {};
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
  const manifest: Manifest = { pages: [], products: [], components: {}, examples: {} };
  const unhandled = new Map<string, string[]>();
  const kindOrder = (kind: string) => {
    const i = config.kinds.findIndex((k) => k.kind === kind);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };

  /** Each folder's `decks.meta.ts`, read once: `undefined` when the folder has none. */
  const folders = new Map<string, FolderMeta | undefined>();
  const folderMeta = (folderFile: string): FolderMeta | undefined => {
    if (folders.has(folderFile)) return folders.get(folderFile);
    let found: FolderMeta | undefined;
    if (exists(folderFile)) {
      const where = rel(config, folderFile);
      const value = readStaticExports(read(folderFile), where, ['decks']).decks;
      const byId = new Map<string, Record<string, unknown>>();
      const keys = new Map<string, string>(); // deck id → key as written
      let defaults: ExampleMeta = {};
      if (value === undefined)
        errors.push(`${where}: export the decks' metadata as \`export const decks = { … }\`.`);
      for (const [key, entry] of Object.entries((value ?? {}) as Record<string, unknown>)) {
        if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
          errors.push(
            `${where}: decks.${key} must be an object ({ title, description, controls, … }).`,
          );
          continue;
        }
        if (key === '*') {
          defaults = folderDefaults(entry as Record<string, unknown>, where, errors);
          continue;
        }
        byId.set(toKebab(key), entry as Record<string, unknown>);
        keys.set(toKebab(key), key);
      }
      const decks = new Set<string>();
      found = {
        keys,
        decks,
        defaults,
        entry: (deck) => {
          decks.add(deck);
          const e = byId.get(deck);
          if (!e) return undefined;
          const { controls, ...meta } = e;
          return {
            file: folderFile,
            at: `decks.${keys.get(deck) ?? deck}`,
            ...(Object.keys(meta).length > 0 ? { meta } : {}),
            ...(controls !== undefined ? { controls } : {}),
          };
        },
      };
    }
    folders.set(folderFile, found);
    return found;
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
        // A deck's meta and controls, most specific source first: the deck's own exports
        // (TSX/TS), its sidecar `X.meta.ts`, the folder's `decks.meta.ts`. Each of the two comes
        // from the first source that has it.
        const sources: MetaSource[] = [];
        if (!deckKind.metaSidecar)
          sources.push({ file, ...readStaticExports(read(file), rel(config, file)) });
        const sidecar = metaSidecarFor(file);
        const folderFile = folderMetaFor(file);
        files.watched.add(sidecar);
        files.watched.add(folderFile);
        if (sidecar !== folderFile && exists(sidecar))
          sources.push({
            file: sidecar,
            ...readStaticExports(read(sidecar), rel(config, sidecar)),
          });
        const fromFolder = folderMeta(folderFile)?.entry(deck);
        if (fromFolder) sources.push(fromFolder);
        const metaFrom = sources.find((src) => src.meta !== undefined);
        const folderDefaults = folderMeta(folderFile)?.defaults ?? {};
        const controlsFrom = sources.find((src) => src.controls !== undefined);

        let meta: ExampleMeta = {};
        if (metaFrom) {
          const r = validateExampleMeta(metaFrom.meta);
          if (r.ok) meta = r.value;
          else
            errors.push(
              ...r.issues.map(
                (i) =>
                  `${rel(config, metaFrom.file)}: ${metaFrom.at ? i.replace(/^meta/, metaFrom.at) : i}`,
              ),
            );
        }
        meta = { ...folderDefaults, ...meta };
        if (meta.draft && !options.includeDrafts) continue;
        const variant: VariantEntry = {
          kind,
          key: variantKey(product.id, comp.id, deck, kind),
          file: rel(config, file),
          meta,
        };
        const metaFile = (metaFrom ?? controlsFrom)?.file;
        if (metaFile !== undefined && metaFile !== file) variant.metaFile = rel(config, metaFile);
        if (controlsFrom) {
          const r = validateControls(controlsFrom.controls);
          if (r.ok) variant.controls = r.value;
          else
            errors.push(
              ...r.issues.map(
                (i) =>
                  `${rel(config, controlsFrom.file)}: ${controlsFrom.at ? `${controlsFrom.at}.${i}` : i}`,
              ),
            );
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
        if (primary.meta.layout !== undefined) entry.layout = primary.meta.layout;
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
    if (product.categories) p.categories = orderCategories(product, entries, errors);
    manifest.products.push(p);
  }

  // A key in decks.meta.ts that names no deck is most likely a typo.
  for (const [folderFile, folder] of folders) {
    if (!folder) continue;
    for (const [id, key] of folder.keys)
      if (!folder.decks.has(id))
        errors.push(
          `${rel(config, folderFile)}: "${key}" names no deck in this folder. Decks here: ${[...folder.decks].sort().join(', ') || 'none'}.`,
        );
  }

  const guides = buildPages(config, options.pages ?? [], read, errors);
  manifest.pages = guides.pages;
  for (const [key, file] of guides.docs) {
    files.docs.set(key, file);
    files.watched.add(file);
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
  const [scanned, pages] = await Promise.all([scanContent(config), scanPages(config)]);
  return buildManifestFromFiles(config, scanned, { ...options, pages });
}

/**
 * The product's `categories`, then the other categories its components use, A to Z. A listed
 * category no component uses is most likely a typo.
 */
function orderCategories(
  product: Pick<ResolvedConfig['products'][number], 'id' | 'categories'>,
  components: ComponentEntry[],
  errors: string[],
): string[] {
  const listed = product.categories ?? [];
  const used = [
    ...new Set(
      components.flatMap((c) =>
        typeof c.frontmatter.category === 'string' ? [c.frontmatter.category] : [],
      ),
    ),
  ];
  const seen = new Set<string>();
  for (const name of listed) {
    if (seen.has(name)) {
      errors.push(
        `products "${product.id}": category "${name}" is listed twice. List each category once.`,
      );
      continue;
    }
    seen.add(name);
    if (used.includes(name)) continue;
    const hint = suggest(
      name,
      used.filter((u) => !listed.includes(u)),
    );
    errors.push(
      `products "${product.id}": no component has category "${name}".${hint ? ` Did you mean "${hint}"?` : ''} Categories in use: ${used.join(', ') || 'none'}.`,
    );
  }
  return [...seen, ...used.filter((u) => !seen.has(u)).sort((a, b) => a.localeCompare(b))];
}
