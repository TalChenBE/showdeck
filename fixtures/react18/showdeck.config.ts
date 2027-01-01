import react from '@showdeckjs/react-plugin';
import { defineConfig } from 'showdeck';

export default defineConfig({
  title: 'React 18 Fixture',
  // A right-to-left site (previews keep their own direction, from preview.directions).
  dir: 'rtl',
  lang: 'he',
  plugins: [react()],
  products: [{ id: 'r18', name: 'React 18 Fixture', content: 'src/components/**' }],
  // A custom UI adapter: it runs in the shell (React 19) and imports a component the decks use
  // too (React 18 there).
  ui: './showdeck/ui.tsx',
});
