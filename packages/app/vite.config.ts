/**
 * Builds the shell into dist/shell: React 19, React Router and the default UI bundled in, so the
 * shell never depends on the user's React (or on React being installed at all).
 *
 * Entries:
 * - `shell.js`: the app. `virtual:showdeck/*` imports stay external; the Vite plugin serves them.
 * - `ui-default.js`: the default UI adapter, imported by `virtual:showdeck/ui`.
 * - `react.js`, `react-dom.js`, `react-dom-client.js`, `jsx-runtime.js`, `jsx-dev-runtime.js`:
 *   the shell's React, which user modules running in the shell (MDX pages, a `ui` adapter) are
 *   resolved to. All entries share one React chunk.
 * - `shell.css`: shell and default UI styles.
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const require = createRequire(import.meta.url);
const ENTRY = 'showdeck-react-entry:';

/** ES entry modules with named exports for React's CommonJS packages. */
const REACT_ENTRIES: Record<string, string> = {
  react: 'react',
  'react-dom': 'react-dom',
  'react-dom-client': 'react-dom/client',
  'jsx-runtime': 'react/jsx-runtime',
};

function reactEntries(): Plugin {
  return {
    name: 'showdeck:react-entries',
    enforce: 'pre',
    resolveId(id) {
      // Library entries arrive as paths relative to the root.
      const i = id.indexOf(ENTRY);
      return i === -1 ? undefined : `\0${id.slice(i)}`;
    },
    load(id) {
      if (!id.startsWith(`\0${ENTRY}`)) return undefined;
      const name = id.slice(ENTRY.length + 1);
      if (name === 'jsx-dev-runtime') {
        // The bundled React is a production build, which has no jsxDEV. User modules compiled in
        // dev mode call jsxDEV(type, props, key, ...); the extra arguments are debug info.
        return [
          "import { jsx, Fragment } from 'react/jsx-runtime';",
          'export { Fragment };',
          'export const jsxDEV = (type, props, key) => jsx(type, props, key);',
        ].join('\n');
      }
      const specifier = REACT_ENTRIES[name];
      if (!specifier) throw new Error(`Unknown React entry ${name}`);
      const keys = Object.keys(require(specifier) as object).filter((k) =>
        /^[A-Za-z_$][\w$]*$/.test(k),
      );
      return [
        `import * as M from '${specifier}';`,
        'export default M;',
        `export const { ${keys.join(', ')} } = M;`,
      ].join('\n');
    },
  };
}

export default defineConfig({
  plugins: [reactEntries()],
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  oxc: { jsx: { runtime: 'automatic' } },
  // Production builds of React and React Router, whatever NODE_ENV the build runs with.
  resolve: { conditions: ['module', 'browser', 'production'] },
  build: {
    outDir: 'dist/shell',
    emptyOutDir: true,
    // No source maps: they would be 4 MB of the package, and the shell is not user code.
    sourcemap: false,
    minify: true,
    lib: {
      entry: {
        shell: fileURLToPath(new URL('./src/shell/main.tsx', import.meta.url)),
        'ui-default': require.resolve('@showdeckjs/ui-default'),
        ...Object.fromEntries(
          [...Object.keys(REACT_ENTRIES), 'jsx-dev-runtime'].map((name) => [
            name,
            `${ENTRY}${name}`,
          ]),
        ),
      },
      formats: ['es'],
      cssFileName: 'shell',
    },
    rolldownOptions: {
      external: [/^virtual:showdeck\//],
      onLog(level, log, handler) {
        // React Router marks its modules "use client"; that only matters to RSC bundlers.
        if (log.code === 'MODULE_LEVEL_DIRECTIVE') return;
        handler(level, log);
      },
    },
  },
});
