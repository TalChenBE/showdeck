/** Runs the real plugin on fixtures/demo-library with Vite's dev server (no browser). */
import { rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createServer, type ViteDevServer } from 'vite';
import MiniSearch from 'minisearch';
import {
  SEARCH_OPTIONS,
  type ComponentApi,
  type Manifest,
  type SearchEntry,
  type SiteData,
} from '@showdeckjs/core';
import { showdeck } from '../src/index.ts';

const root = fileURLToPath(new URL('../../../fixtures/demo-library', import.meta.url));
let server: ViteDevServer;

async function manifest(): Promise<Manifest> {
  const mod = await server.environments.client.transformRequest('virtual:showdeck/manifest');
  const json = mod?.code.replace(/^export default /, '').replace(/;\s*$/, '') ?? '{}';
  return JSON.parse(json) as Manifest;
}

beforeAll(async () => {
  server = await createServer({
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: [showdeck({ root })],
    server: { port: 0 },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  await server.listen();
}, 30_000);

afterAll(async () => {
  await server.close();
});

describe('plugin on the fixture', () => {
  it('builds the manifest: components, variants, sidecar meta and drafts (dev)', async () => {
    const m = await manifest();
    expect(m.products[0]?.components).toEqual(['button', 'card', 'date-input', 'toggle']);
    expect(m.examples['demo/toggle/basic']?.variants.map((v) => v.kind)).toEqual([
      'html',
      'dom',
      'react',
    ]);
    expect(m.examples['demo/date-input/range']?.title).toBe('Date range');
    expect(m.examples['demo/date-input/draft']?.draft).toBe(true);
    expect(m.examples['demo/button/playground']?.variants[0]?.controls?.['variant']).toMatchObject({
      type: 'select',
    });
    // Decks with an explicit `order` come first, then the rest by id.
    expect(m.components['demo/date-input']?.decks).toEqual([
      'demo/date-input/range',
      'demo/date-input/playground',
      'demo/date-input/basic',
      'demo/date-input/draft',
    ]);
    // _fixtures.ts and *.meta.ts are not decks
    expect(Object.keys(m.examples).some((k) => k.includes('fixtures') || k.includes('meta'))).toBe(
      false,
    );
  });

  it('extracts the API of every component, from the CEM and from React types', async () => {
    const mod = await server.environments.client.transformRequest('virtual:showdeck/api');
    const json = /export default ([\s\S]*?);\nif \(import\.meta\.hot\)/.exec(mod?.code ?? '')?.[1];
    const apis = JSON.parse(json ?? '{}') as Record<string, ComponentApi>;
    expect(Object.keys(apis).sort()).toEqual([
      'demo/button',
      'demo/card',
      'demo/date-input',
      'demo/toggle',
    ]);
    expect(apis['demo/button']?.exportName).toBe('Button');
    expect(apis['demo/card']?.members.map((m) => m.name)).toEqual([
      'title',
      'elevated',
      'footer',
      'children',
    ]);
    expect(apis['demo/date-input']?.tagName).toBe('demo-date-input');
    expect(apis['demo/toggle']?.events.map((e) => e.name)).toEqual(['change']);
  });

  it("lists what the live editor may import, per deck, and each kind's transform", async () => {
    const mod = await server.environments.client.transformRequest('virtual:showdeck/live');
    const code = mod?.code ?? '';
    for (const name of ['react', 'react/jsx-runtime', '@demo/library'])
      expect(code).toContain(`${JSON.stringify(name)}: () => import(`);
    // The Range deck's inline script imports ./_fixtures.ts; Button decks import ../Button.
    expect(code).toMatch(
      /"demo\/date-input\/range:html": \{\s*"\.\/_fixtures\.ts": \(\) => import\(/,
    );
    expect(code).toMatch(/"\.\.\/Button": \(\) => import\("[^"]*\/Button\/Button\.tsx"\)/);
    expect(code).toContain('live-html.ts');
    expect(code).toContain('live-dom.ts');
    expect(code).toMatch(/"react": \(\) => import\("[^"]*\/live\.ts"\)/);
  });

  it('builds the search index and last-updated dates', async () => {
    const mod = await server.environments.client.transformRequest('virtual:showdeck/site');
    const json = /export default (.*);\n/.exec(mod?.code ?? '')?.[1];
    const site = JSON.parse(json ?? '{}') as SiteData;
    expect(Object.keys(site.updated).sort()).toEqual([
      'demo/button',
      'demo/card',
      'demo/date-input',
      'demo/toggle',
    ]);
    const index = MiniSearch.loadJSON<SearchEntry>(site.search, {
      fields: [...SEARCH_OPTIONS.fields],
      storeFields: [...SEARCH_OPTIONS.storeFields],
    });
    const hits = index.search('when to use');
    expect(hits.some((h) => h['href'] === '/demo/button#when-to-use')).toBe(true);
    expect(index.search('switch')[0]?.['href']).toBe('/demo/toggle'); // a tag
  });

  it('compiles html decks into markup plus lazy scripts', async () => {
    const id = `${root}/src/components/DateInput/decks/Range.decks.html?showdeck-deck&lang.js`;
    const out = await server.environments.client.transformRequest(id);
    expect(out?.code).toContain('export const html');
    expect(out?.code).toMatch(/showdeck-script=0/);
  });

  it(
    'updates the manifest when a deck is added, without a restart',
    { timeout: 30_000 },
    async () => {
      const file = `${root}/src/components/Card/decks/Added.decks.tsx`;
      const write = () => {
        writeFileSync(file, 'export default function Added() { return null; }\n');
      };
      write();
      try {
        // The watcher may still be on its initial scan, which reports no event for a new file.
        // Rewriting it until it shows up turns that into a change event, which also rescans.
        await expect
          .poll(
            async () => {
              const found = (await manifest()).examples['demo/card/added'];
              if (!found) write();
              return found;
            },
            { timeout: 10_000, interval: 300 },
          )
          .toBeDefined();
      } finally {
        rmSync(file);
      }
      await expect
        .poll(async () => (await manifest()).examples['demo/card/added'], {
          timeout: 10_000,
          interval: 300,
        })
        .toBeUndefined();
    },
  );
});
