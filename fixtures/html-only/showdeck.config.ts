import html from '@showdeck/html-plugin';
import { defineConfig } from 'showdeck';

export default defineConfig({
  title: 'HTML-only Fixture',
  plugins: [html()],
  defaultKind: 'dom',
  products: [{ id: 'wc', name: 'Web Components', content: 'src/components/**' }],
  preview: { setup: './showdeck/preview-setup.ts' },
});
