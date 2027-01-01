import html from '@showdeckjs/html-plugin';
import react from '@showdeckjs/react-plugin';
import { defineConfig } from 'showdeck';

/**
 * The playground: Valence, a make-believe design system built the atomic way and documented with
 * Showdeck. Change anything here. Run it from the repo root with `pnpm play`.
 *
 * - The landing page is the `HomePage` slot of showdeck/ui.tsx.
 * - The guides (what atomic design is, tokens, contributing, AI) are MDX files in guides/.
 * - The components live in src/components/, one flat folder each. The docs-only pages (the
 *   foundations and the example pages) live in docs/. Each docs page's `category` puts it in its
 *   stage; `categories` below sets the order in the sidebar.
 */
export default defineConfig({
  title: 'Valence',
  description:
    'A design system built the atomic way: tokens, atoms, molecules, organisms, templates and pages.',
  pages: 'guides/**/*.mdx',
  sidebar: ['index', 'atomic-design', 'design-tokens', 'accessibility', 'contributing', 'ai'],
  ui: './showdeck/ui.tsx',
  brand: {
    logo: './showdeck/logo.svg',
    favicon: './showdeck/logo.svg',
    accent: { light: '#4f46e5', dark: '#818cf8' },
    preset: 'soft',
  },
  products: [
    {
      id: 'valence',
      name: 'Valence',
      summary: 'Foundations, 9 atoms, 5 molecules, 5 organisms, 2 templates and 3 example pages.',
      package: '@valence/ui',
      // The components, plus the docs-only parts: foundations (tokens) and example pages.
      content: ['src/components/**', 'docs/**'],
      metadata: { cem: 'custom-elements.json', tsconfig: 'tsconfig.json' },
      categories: ['Foundations', 'Atoms', 'Molecules', 'Organisms', 'Templates', 'Pages'],
    },
  ],
  plugins: [react(), html()],
  preview: {
    setup: './showdeck/preview-setup.ts',
    themes: ['light', 'dark'],
    directions: ['ltr', 'rtl'],
    viewports: { mobile: 375, tablet: 768, desktop: 1280 },
    backgrounds: {
      grid: 'linear-gradient(#e2e8f0 1px, transparent 1px) 0 0 / 16px 16px, linear-gradient(90deg, #e2e8f0 1px, transparent 1px) 0 0 / 16px 16px',
    },
  },
  live: {
    modules: ['react', '@valence/ui'],
  },
});
