/**
 * Routing of hot updates between the two documents.
 *
 * The shell (index.html) and every preview iframe (preview.html) are separate Vite clients. When a
 * change finds no HMR boundary, Vite falls back to a full reload of *every* page, so editing a
 * component would also reload the shell. A custom element can't be redefined either, so a preview
 * must reload instead of re-running its modules.
 *
 * - Modules the shell uses, and CSS (which hot-swaps), go through Vite as usual.
 * - Preview-only modules that accept their own updates (React components with Fast Refresh) also
 *   go through Vite: only the previews that loaded them update, in place.
 * - Every other preview-only module is taken out of Vite's HMR, and a `showdeck:preview-reload`
 *   event tells the previews that loaded an affected module to reload.
 *
 * Vite links `file?raw` (and other same-file variants) to the file's own module so they update
 * together. Those edges are not imports, so the walk below skips them.
 */
import type { EnvironmentModuleNode } from 'vite';

export const PREVIEW_RELOAD_EVENT = 'showdeck:preview-reload';
/** Dispatched in a preview when the deck loaders accept an updated deck. */
export const DECK_UPDATED_EVENT = 'showdeck:deck-updated';

export interface PreviewReloadPayload {
  /** Module URLs that changed or import a changed module. Previews that loaded any of them reload. */
  urls: string[];
}

function importersOf(mod: EnvironmentModuleNode): EnvironmentModuleNode[] {
  return [...mod.importers].filter(
    (imp) => imp === mod || imp.file === null || imp.file !== mod.file,
  );
}

/** Returns the importer chain from `start` to the module whose file is `target`, if any. */
export function findChain(start: EnvironmentModuleNode, target: string): string[] | undefined {
  const seen = new Set<EnvironmentModuleNode>();
  const stack: [EnvironmentModuleNode, string[]][] = [[start, []]];
  while (stack.length > 0) {
    const next = stack.pop();
    if (!next) break;
    const [mod, path] = next;
    if (seen.has(mod)) continue;
    seen.add(mod);
    if (mod.file === target) return [...path, mod.url];
    for (const imp of importersOf(mod)) stack.push([imp, [...path, mod.url]]);
  }
  return undefined;
}

export interface Partition {
  /** Modules to leave to Vite. */
  vite: EnvironmentModuleNode[];
  /** URLs for the preview reload event; empty when nothing needs a preview reload. */
  previewUrls: string[];
}

/**
 * Splits changed modules by which document uses them. `isOwnModule` marks Showdeck's own and
 * virtual modules: every preview loads them, so they must not appear in the reload URLs.
 */
export function partitionUpdate(
  modules: readonly EnvironmentModuleNode[],
  entries: { shell: string; preview: string },
  isOwnModule: (mod: EnvironmentModuleNode) => boolean,
  debug?: (message: string) => void,
): Partition {
  const vite: EnvironmentModuleNode[] = [];
  const urls = new Set<string>();
  for (const mod of modules) {
    if (mod.type === 'css' || /\.css($|\?)/.test(mod.url)) {
      vite.push(mod);
      continue;
    }
    const toShell = findChain(mod, entries.shell);
    if (toShell) {
      debug?.(`shell: ${toShell.join(' <- ')}`);
      vite.push(mod);
      continue;
    }
    if (!findChain(mod, entries.preview) || mod.isSelfAccepting === true) {
      vite.push(mod);
      continue;
    }
    const seen = new Set<EnvironmentModuleNode>();
    const stack = [mod];
    while (stack.length > 0) {
      const m = stack.pop();
      if (!m || seen.has(m)) continue;
      seen.add(m);
      if (m.file === entries.preview || isOwnModule(m)) continue;
      urls.add(m.url);
      for (const imp of importersOf(m)) stack.push(imp);
    }
  }
  return { vite, previewUrls: [...urls] };
}
