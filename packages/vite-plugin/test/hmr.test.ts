import { describe, expect, it } from 'vitest';
import type { EnvironmentModuleNode } from 'vite';
import { partitionUpdate } from '../src/hmr.ts';

interface Fake {
  url: string;
  id: string;
  file: string | null;
  type: 'js' | 'css';
  isSelfAccepting?: boolean;
  importers: Set<Fake>;
}

function node(url: string, file: string | null = url, extra: Partial<Fake> = {}): Fake {
  return { url, id: url, file, type: 'js', importers: new Set(), ...extra };
}
function imports(importer: Fake, ...mods: Fake[]) {
  for (const m of mods) m.importers.add(importer);
}

// Graph: shell → sources → deck?raw ⇢ (watch edge) deck → component; preview → loaders → deck
const shell = node('/shell', '/app/shell.tsx');
const preview = node('/preview', '/app/preview.ts');
const sources = node('\0virtual:showdeck/sources', null);
const loaders = node('\0virtual:showdeck/loaders', null);
const deck = node('/src/X/decks/Basic.decks.tsx', '/src/X/decks/Basic.decks.tsx');
const raw = node('/src/X/decks/Basic.decks.tsx?raw', '/src/X/decks/Basic.decks.tsx');
const component = node('/src/X/X.tsx', '/src/X/X.tsx');
const element = node('/src/X/x-el.ts', '/src/X/x-el.ts');
const css = node('/src/X/X.css', '/src/X/X.css', { type: 'css' });
imports(shell, sources);
imports(sources, raw);
imports(raw, deck); // the same-file "watch" edge Vite adds for ?raw
imports(preview, loaders);
imports(loaders, deck);
imports(deck, component, element, css);

const entries = { shell: '/app/shell.tsx', preview: '/app/preview.ts' };
const own = (m: EnvironmentModuleNode) => m.id?.startsWith('\0') ?? false;
const run = (...mods: Fake[]) =>
  partitionUpdate(mods as unknown as EnvironmentModuleNode[], entries, own);
const urls = (mods: EnvironmentModuleNode[]) => mods.map((m) => m.url);

describe('partitionUpdate', () => {
  it('ignores same-file watch edges: a component is preview-only', () => {
    const r = run(element);
    expect(urls(r.vite)).toEqual([]);
    expect(r.previewUrls.sort()).toEqual([deck.url, element.url].sort());
  });

  it('leaves self-accepting preview modules (Fast Refresh) to Vite', () => {
    component.isSelfAccepting = true;
    expect(urls(run(component).vite)).toEqual([component.url]);
    expect(run(component).previewUrls).toEqual([]);
  });

  it('sends the raw source to the shell and the deck to its previews', () => {
    const r = run(raw, deck);
    expect(urls(r.vite)).toEqual([raw.url]);
    expect(r.previewUrls).toEqual([deck.url]);
  });

  it('always leaves CSS to Vite', () => {
    expect(urls(run(css).vite)).toEqual([css.url]);
  });

  it('leaves modules in no known graph to Vite', () => {
    const lone = node('/lone.ts');
    expect(urls(run(lone).vite)).toEqual(['/lone.ts']);
  });
});
