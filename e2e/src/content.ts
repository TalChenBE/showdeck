import { resolve } from 'node:path';
import { buildManifest, loadShowdeckConfig } from '@showdeck/vite-plugin';
import type { Manifest } from '@showdeck/core';

/** The fixture every e2e test runs against. */
export const FIXTURE = resolve(import.meta.dirname, '../../fixtures/demo-library');

export interface Content {
  manifest: Manifest;
  /** Variant key → absolute deck file. */
  files: Map<string, string>;
}

/** Builds the manifest the same way the plugin does, so tests cover every deck without a list. */
export async function loadContent(includeDrafts: boolean): Promise<Content> {
  const { config } = await loadShowdeckConfig(FIXTURE);
  const { manifest, files } = await buildManifest(config, { includeDrafts });
  return { manifest, files: files.variants };
}
