/**
 * Discovery and id rules. Pure functions on paths, shared by the Vite plugin and the shell.
 * All paths use forward slashes; Windows paths are normalized first.
 */
import type { DeckKind } from '../plugin/types.ts';

/** `*.decks.<ext>`. Which extensions are handled depends on the configured plugins. */
const DECK_FILE = /\.decks\.[a-z\d]+$/;
const DOCS_FILE = /\.docs\.mdx$/;

/** Folder name that marks "decks live here; the component is the parent folder". */
export const DECKS_FOLDER = 'decks';

export function toPosix(path: string): string {
  return path.replace(/\\/g, '/');
}

function basename(path: string): string {
  const p = toPosix(path).replace(/\/+$/, '');
  return p.slice(p.lastIndexOf('/') + 1);
}

function dirname(path: string): string {
  const p = toPosix(path).replace(/\/+$/, '');
  const i = p.lastIndexOf('/');
  return i <= 0 ? (i === 0 ? '/' : '.') : p.slice(0, i);
}

/**
 * Kebab-case a file or folder name: `DatePicker` → `date-picker`, `HTMLParser` → `html-parser`,
 * `date_picker` → `date-picker`, `Button2` → `button2`.
 */
export function toKebab(name: string): string {
  return name
    .replace(/([a-z\d])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/[^a-zA-Z\d]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

/**
 * `Basic.decks.tsx` is a deck file; `_fixtures.ts`, `Playground.meta.ts` and `x.d.ts` are not.
 * Whether a plugin handles it is a separate question: see `kindFromFile`.
 */
export function isDeckFile(path: string): boolean {
  return DECK_FILE.test(basename(path));
}

/** `Basic.decks.tsx` → `.decks.tsx`; `undefined` for any other file. */
export function deckSuffixOf(path: string): string | undefined {
  return DECK_FILE.exec(basename(path))?.[0];
}

export function isDocsFile(path: string): boolean {
  return DOCS_FILE.test(basename(path));
}

/** The registered kind for a deck file, or `undefined` when no plugin handles it. */
export function kindFromFile<K extends Pick<DeckKind, 'suffix'>>(
  path: string,
  kinds: readonly K[],
): K | undefined {
  const suffix = deckSuffixOf(path);
  return suffix === undefined ? undefined : kinds.find((k) => k.suffix === suffix);
}

/** `Basic.decks.html` → `basic`. Throws for files that are not decks. */
export function deckIdFromFile(path: string): string {
  const name = basename(path);
  if (!DECK_FILE.test(name)) throw new Error(`Not a deck file: ${path}`);
  return toKebab(name.replace(DECK_FILE, ''));
}

/** `Basic.decks.html` → `Basic`: the name used for the default title. */
export function deckNameFromFile(path: string): string {
  return basename(path).replace(DECK_FILE, '');
}

/** The file holding the metadata of every deck in a folder. */
export const FOLDER_META_FILE = 'decks.meta.ts';

/** The folder metadata file for a deck: `decks.meta.ts` next to it. */
export function folderMetaFor(deckPath: string): string {
  return `${dirname(toPosix(deckPath))}/${FOLDER_META_FILE}`;
}

/** The sidecar metadata file of a deck: `Range.decks.html` → `Range.meta.ts`. */
export function metaSidecarFor(deckPath: string): string {
  return toPosix(deckPath).replace(DECK_FILE, '.meta.ts');
}

/**
 * The component folder of a deck: the deck's own folder, or its parent when the deck sits in
 * a folder named `decks`.
 */
export function componentDirOfDeck(deckPath: string): string {
  const dir = dirname(deckPath);
  return basename(dir) === DECKS_FOLDER ? dirname(dir) : dir;
}

/** The component folder of a docs page: the folder it sits in. */
export function componentDirOfDocs(docsPath: string): string {
  return dirname(docsPath);
}

/** `src/components/DatePicker` → `date-picker`. */
export function componentIdFromDir(dir: string): string {
  return toKebab(basename(dir));
}

/** `DatePicker` → `Date Picker`, `date-input` → `Date Input`. Used for default titles. */
export function titleFromName(name: string): string {
  return toKebab(name)
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function componentKey(product: string, component: string): string {
  return `${product}/${component}`;
}

export function deckKey(product: string, component: string, deck: string): string {
  return `${product}/${component}/${deck}`;
}

export function variantKey(product: string, component: string, deck: string, kind: string): string {
  return `${deckKey(product, component, deck)}:${kind}`;
}
