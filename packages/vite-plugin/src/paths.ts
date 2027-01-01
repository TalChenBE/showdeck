import { existsSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { toPosix } from '@showdeckjs/core';

const require = createRequire(import.meta.url);

/** A package's folder by its real path (on Windows, the long name, never the 8.3 short one). */
function packageDir(name: string): string {
  return toPosix(realpathSync.native(dirname(require.resolve(`${name}/package.json`))));
}

/** Absolute locations of the files the plugin wires together. */
export function showdeckPaths() {
  const app = packageDir('@showdeckjs/app');
  const shellDist = `${app}/dist/shell`;
  return {
    app,
    core: packageDir('@showdeckjs/core'),
    indexHtml: `${app}/html/index.html`,
    previewHtml: `${app}/html/preview.html`,
    previewEntry: `${app}/src/preview/main.ts`,
    /** The prebuilt shell (`pnpm --filter @showdeckjs/app build`). */
    shellDist,
    shellEntry: `${shellDist}/shell.js`,
    shellCss: `${shellDist}/shell.css`,
    uiDefault: `${shellDist}/ui-default.js`,
    /** The shell's own React, for user modules that run in the shell document. */
    shellReact: {
      react: `${shellDist}/react.js`,
      'react-dom': `${shellDist}/react-dom.js`,
      'react-dom/client': `${shellDist}/react-dom-client.js`,
      'react/jsx-runtime': `${shellDist}/jsx-runtime.js`,
      'react/jsx-dev-runtime': `${shellDist}/jsx-dev-runtime.js`,
    } as Record<string, string>,
  };
}

export type ShowdeckPaths = ReturnType<typeof showdeckPaths>;

/** Fails early, with the fix, when the shell has not been built. */
export function assertShellBuilt(paths: ShowdeckPaths): void {
  if (!existsSync(paths.shellEntry)) {
    throw new Error(
      `Showdeck: the prebuilt shell is missing (${paths.shellEntry}). Run: pnpm --filter @showdeckjs/app build`,
    );
  }
}
