import { resolve } from 'node:path';
import { buildManifest, loadShowdeckConfig } from '@showdeckjs/vite-plugin';
import type { Manifest } from '@showdeckjs/core';

/** The fixtures e2e tests run against, in `fixtures/`. */
export type FixtureName = 'demo-library' | 'react18' | 'html-only';

export const fixtureDir = (name: FixtureName) =>
  resolve(import.meta.dirname, '../../fixtures', name);

/** The demo library: most tests run against it. */
export const FIXTURE = fixtureDir('demo-library');

export interface Content {
  manifest: Manifest;
  /** Variant key → absolute deck file. */
  files: Map<string, string>;
}

/** Builds the manifest the same way the plugin does, so tests cover every deck without a list. */
export async function loadContent(
  includeDrafts: boolean,
  fixture: FixtureName = 'demo-library',
): Promise<Content> {
  const root = fixtureDir(fixture);
  const { config } = await loadShowdeckConfig(root);
  const { manifest, files } = await buildManifest(config, { includeDrafts });
  return { manifest, files: files.variants };
}
