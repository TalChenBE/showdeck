import html from '@showdeckjs/html-plugin';
import react from '@showdeckjs/react-plugin';
import { defineConfig } from 'showdeck';

export default defineConfig({
  title: 'Demo Library',
  description: 'The components Showdeck is tested against, documented the way a team would.',
  // A teal the default palette doesn't have, so tests can see the brand applied.
  editUrl: 'https://example.com/demo-library/edit/{path}',
  pages: 'guides/**/*.mdx',
  brand: { logo: './showdeck/logo.svg', favicon: './showdeck/logo.svg', accent: '#0f766e' },
  products: [
    {
      id: 'demo',
      name: 'Demo Library',
      summary: 'Two React components and two Web Components that Showdeck is tested against.',
      package: '@demo/library',
      content: 'src/components/**',
      metadata: { cem: 'custom-elements.json', tsconfig: 'tsconfig.json' },
    },
  ],
  // Framework-tab order: HTML, TypeScript, React.
  plugins: [html(), react()],
  preview: {
    setup: './showdeck/preview-setup.ts',
    wrappers: { react: './showdeck/ReactWrapper.tsx' },
    themes: ['light', 'dark'],
    directions: ['ltr', 'rtl'],
    viewports: { mobile: 375, tablet: 768, desktop: 1280 },
    backgrounds: {
      gray: '#e9ecef',
      checkered: 'repeating-conic-gradient(#d0d4d9 0 25%, #fff 0 50%) 0 0 / 16px 16px',
    },
  },
  live: {
    modules: ['react', '@demo/library'],
  },
});
