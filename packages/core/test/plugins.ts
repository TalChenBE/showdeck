import type { ShowdeckPlugin } from '../src/index.ts';

/** Stand-ins for @showdeckjs/html-plugin and @showdeckjs/react-plugin. */
export const htmlPlugin: ShowdeckPlugin = {
  name: 'html',
  kinds: [
    {
      kind: 'html',
      suffix: '.decks.html',
      label: 'HTML',
      language: 'html',
      renderer: '/plugins/html/renderer-html.ts',
      metaSidecar: true,
      importQuery: 'showdeck-deck&lang.js',
    },
    {
      kind: 'dom',
      suffix: '.decks.ts',
      label: 'TypeScript',
      language: 'ts',
      renderer: '/plugins/html/renderer-dom.ts',
    },
  ],
};

export const reactPlugin: ShowdeckPlugin = {
  name: 'react',
  kinds: [
    {
      kind: 'react',
      suffix: '.decks.tsx',
      label: 'React',
      language: 'tsx',
      renderer: '@showdeckjs/react-plugin/renderer',
    },
  ],
};

export const kinds = [...htmlPlugin.kinds, ...reactPlugin.kinds];
