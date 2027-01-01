import html from '@showdeckjs/html-plugin';
import react from '@showdeckjs/react-plugin';
import { defineConfig } from 'showdeck';
import { svg } from './showdeck/svg-plugin/index.ts';

/**
 * Showdeck's own site, built with Showdeck. Everything on it comes from this folder:
 * - the landing page is the `HomePage` slot of the `ui` adapter (showdeck/ui.tsx),
 * - the guides are MDX files in guides/ (the `pages` glob),
 * - "Spark UI" is a small sample library, so every feature has something real to show,
 * - its icons are `.decks.svg` files, rendered by a plugin written in showdeck/svg-plugin.
 * Run it from the repo root with `pnpm site`.
 */
export default defineConfig({
  title: 'Showdeck',
  description:
    'Turn the example files you already write into a fast docs site: live previews, playgrounds, guides and search.',
  editUrl: 'https://github.com/TalChenBE/showdeck/edit/main/examples/site/{path}',
  pages: 'guides/**/*.mdx',
  // The guides in the sidebar, top to bottom. A name is the file name without .mdx.
  sidebar: [
    'index',
    'getting-started',
    'why',
    {
      section: 'Write docs',
      pages: ['decks', 'docs-pages', 'controls', 'live-editing', 'writing-guides'],
    },
    { section: 'Make it yours', pages: ['theming', 'ui-adapters', 'configuration'] },
    { section: 'Extend', pages: ['plugins'] },
    { section: 'Ship', pages: ['cli', 'testing', 'deploying', 'ai'] },
    'faq',
  ],
  ui: './showdeck/ui.tsx',
  brand: {
    logo: './showdeck/logo.svg',
    favicon: './showdeck/logo.svg',
    accent: { light: '#6d28d9', dark: '#a78bfa' },
    preset: 'soft',
  },
  products: [
    {
      id: 'spark',
      name: 'Spark UI',
      summary: 'A tiny sample library: a React button, a Web Component and SVG icons.',
      package: '@spark/ui',
      content: 'src/components/**',
      metadata: { tsconfig: 'tsconfig.json' },
    },
  ],
  // Framework-tab order: React, HTML, TypeScript, then our own SVG kind.
  plugins: [react(), html(), svg()],
  preview: {
    setup: './showdeck/preview-setup.ts',
    themes: ['light', 'dark'],
    directions: ['ltr', 'rtl'],
    viewports: { mobile: 375, tablet: 768, desktop: 1280 },
    backgrounds: {
      dots: 'radial-gradient(#c4b5fd 1px, transparent 1px) 0 0 / 14px 14px',
      ink: '#1e1b4b',
    },
  },
  live: {
    modules: ['react', '@spark/ui'],
  },
});
