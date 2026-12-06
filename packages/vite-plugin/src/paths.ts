import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { toPosix } from '@showdeck/core';

const require = createRequire(import.meta.url);

function packageDir(name: string): string {
  return toPosix(dirname(require.resolve(`${name}/package.json`)));
}

/** Absolute locations of the files the plugin wires together. */
export function showdeckPaths() {
  const app = packageDir('@showdeck/app');
  const uiDefault = packageDir('@showdeck/ui-default');
  const renderers = packageDir('@showdeck/renderers');
  return {
    app,
    uiDefault,
    renderers,
    core: packageDir('@showdeck/core'),
    indexHtml: `${app}/html/index.html`,
    previewHtml: `${app}/html/preview.html`,
    shellEntry: `${app}/src/shell/main.tsx`,
    previewEntry: `${app}/src/preview/main.ts`,
    uiDefaultEntry: `${uiDefault}/src/index.ts`,
    uiDefaultTokens: `${uiDefault}/src/tokens.css`,
  };
}

export type ShowdeckPaths = ReturnType<typeof showdeckPaths>;
