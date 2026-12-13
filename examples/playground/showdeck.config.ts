import html from '@showdeck/html-plugin';
import react from '@showdeck/react-plugin';
import { defineConfig } from 'showdeck';

/**
 * The playground: a make-believe "Acme UI" library documented with Showdeck.
 * Change anything here; no test depends on it. Run it from the repo root with `pnpm play`.
 */
export default defineConfig({
  title: 'Acme UI',
  description: 'A make-believe component library to try Showdeck on.',
  brand: {
    logo: './showdeck/logo.svg',
    favicon: './showdeck/logo.svg',
    accent: '#6d28d9',
  },
  products: [
    {
      id: 'acme',
      name: 'Acme UI',
      summary: 'Two React components and one Web Component.',
      package: '@acme/ui',
      content: 'src/components/**',
      metadata: { cem: 'custom-elements.json', tsconfig: 'tsconfig.json' },
    },
  ],
  plugins: [react(), html()],
  preview: {
    setup: './showdeck/preview-setup.ts',
    themes: ['light', 'dark'],
    directions: ['ltr', 'rtl'],
    viewports: { mobile: 375, tablet: 768, desktop: 1280 },
  },
  live: {
    modules: ['react', '@acme/ui'],
  },
});
