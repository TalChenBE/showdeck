import { defineConfig } from 'showdeck';

export default defineConfig({
  title: 'Demo Library',
  products: [
    {
      id: 'demo',
      name: 'Demo Library',
      summary: 'Two React components and two Web Components that Showdeck is tested against.',
      content: 'src/components/**',
      metadata: { cem: 'custom-elements.json', tsconfig: 'tsconfig.json' },
    },
  ],
  renderers: ['html', 'react', 'dom'],
  preview: {
    setup: './showdeck/preview-setup.ts',
    wrappers: { react: './showdeck/ReactWrapper.tsx' },
    themes: ['light', 'dark'],
    directions: ['ltr', 'rtl'],
    viewports: { mobile: 375, tablet: 768, desktop: 1280 },
  },
  live: {
    modules: ['react', '@demo/library'],
  },
});
