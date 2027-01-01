import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { format } from 'prettier';
import { describe, expect, it } from 'vitest';
import { ownVersion, productId, scaffold, siteTitle, title, workspaceGlobs } from '../src/index.ts';

function project(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'create-showdeck-'));
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(join(dir, file, '..'), { recursive: true });
    writeFileSync(join(dir, file), content);
  }
  return dir;
}
const read = (dir: string, file: string) => readFileSync(join(dir, file), 'utf8');

describe('scaffold', () => {
  it('adds Showdeck to a React package', () => {
    const dir = project({
      'package.json': JSON.stringify({
        name: '@acme/ui-kit',
        scripts: { dev: 'vite' },
        dependencies: { react: '^19.0.0' },
      }),
      '.gitignore': 'node_modules',
    });
    const result = scaffold({ dir });
    expect(result.layout).toBe('package');
    expect(result.frameworks).toEqual(['react']);
    expect(result.written.sort()).toEqual([
      'showdeck.config.ts',
      'src/components/Hello/Hello.docs.mdx',
      'src/components/Hello/Hello.tsx',
      'src/components/Hello/decks/Basic.decks.tsx',
      'src/components/Hello/decks/decks.meta.ts',
    ]);
    // The deck holds only what a user would write; its title and controls are in decks.meta.ts.
    expect(read(dir, 'src/components/Hello/decks/Basic.decks.tsx')).not.toContain('export const');
    expect(read(dir, 'src/components/Hello/decks/decks.meta.ts')).toContain('satisfies DecksMeta');
    expect(read(dir, 'showdeck.config.ts')).toMatchInlineSnapshot(`
      "import react from '@showdeckjs/react-plugin';
      import { defineConfig } from 'showdeck';

      export default defineConfig({
        title: 'Acme UI Kit',
        plugins: [react()],
        products: [
          {
            id: 'ui-kit',
            name: 'UI Kit',
            content: 'src/components/**',
          },
        ],
      });
      "
    `);
    const pkg = JSON.parse(read(dir, 'package.json')) as {
      scripts: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(pkg.scripts).toEqual({
      dev: 'vite',
      'docs:dev': 'showdeck dev',
      'docs:build': 'showdeck build',
      'docs:preview': 'showdeck preview',
    });
    expect(pkg.devDependencies).toEqual({
      showdeck: `^${ownVersion()}`,
      '@showdeckjs/react-plugin': `^${ownVersion()}`,
    });
    expect(read(dir, '.gitignore')).toBe('node_modules\n.showdeck\n');
  });

  it('writes a config that Prettier leaves as it is', async () => {
    const dir = project({
      'package.json': JSON.stringify({ name: 'acme-monorepo', private: true }),
      'pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
      'packages/design-system-ui/package.json': JSON.stringify({
        name: '@acme/design-system-ui',
        dependencies: { react: '*' },
      }),
      'packages/design-system-ui/src/index.ts': '',
    });
    scaffold({ dir, frameworks: ['react', 'html'] });
    const source = read(dir, 'showdeck.config.ts');
    expect(source).toContain("title: 'Acme',");
    expect(source).toContain("name: 'Design System UI',");
    for (const options of [{ singleQuote: true }, { singleQuote: true, printWidth: 100 }])
      expect(await format(source, { parser: 'typescript', ...options })).toBe(source);
  });

  it('uses the html plugin without React, with a preview setup that registers the element', () => {
    const dir = project({ 'package.json': JSON.stringify({ name: 'elements' }) });
    const result = scaffold({ dir, version: 'workspace:*' });
    expect(result.frameworks).toEqual(['html']);
    expect(read(dir, 'showdeck.config.ts')).toContain(
      "preview: { setup: './showdeck/preview-setup.ts' }",
    );
    expect(read(dir, 'showdeck/preview-setup.ts')).toContain(
      "import '../src/components/Hello/hello-badge.ts';",
    );
    expect(read(dir, 'src/components/Hello/decks/Basic.decks.html')).toContain('<hello-badge');
    expect(JSON.parse(read(dir, 'package.json'))).toMatchObject({
      devDependencies: { showdeck: 'workspace:*', '@showdeckjs/html-plugin': 'workspace:*' },
    });
  });

  it('finds the packages of a monorepo and writes one product per package', () => {
    const dir = project({
      'package.json': JSON.stringify({ name: 'acme', private: true }),
      'pnpm-workspace.yaml': "packages:\n  - 'packages/*'\n  - apps/site # the app\n",
      'packages/buttons/package.json': JSON.stringify({
        name: '@acme/buttons',
        dependencies: { react: '^18.0.0' },
      }),
      'packages/buttons/src/index.ts': '',
      'packages/tokens/package.json': JSON.stringify({ name: '@acme/tokens' }),
      'apps/site/package.json': JSON.stringify({ name: 'site' }),
      'apps/site/src/main.ts': '',
    });
    expect(workspaceGlobs(dir)).toEqual(['packages/*', 'apps/site']);
    const result = scaffold({ dir });
    expect(result.layout).toBe('monorepo');
    expect(result.frameworks).toEqual(['react']);
    expect(result.products).toEqual([
      { id: 'site', name: 'Site', content: 'apps/site/src/components/**' },
      { id: 'buttons', name: 'Buttons', content: 'packages/buttons/src/components/**' },
    ]);
    expect(result.written).toContain('apps/site/src/components/Hello/Hello.tsx');
  });

  it('never overwrites, and keeps existing scripts and dependencies', () => {
    const dir = project({
      'package.json': JSON.stringify({
        name: 'x',
        scripts: { 'docs:dev': 'custom' },
        devDependencies: { showdeck: '1.2.3' },
      }),
      'showdeck.config.ts': '// mine',
    });
    const result = scaffold({ dir });
    expect(result.skipped).toEqual(['showdeck.config.ts']);
    expect(read(dir, 'showdeck.config.ts')).toBe('// mine');
    const pkg = JSON.parse(read(dir, 'package.json')) as {
      scripts: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(pkg.scripts['docs:dev']).toBe('custom');
    expect(pkg.devDependencies['showdeck']).toBe('1.2.3');
  });

  it('fails clearly without a package.json', () => {
    expect(() => scaffold({ dir: project({}) })).toThrow(/No package.json/);
  });
});

describe('titles', () => {
  it('names the site after the package, scope included', () => {
    expect(siteTitle('@acme/ui', 'x')).toBe('Acme UI');
    expect(siteTitle('elements', 'x')).toBe('Elements');
    expect(siteTitle('acme-monorepo', 'x')).toBe('Acme');
    expect(siteTitle(undefined, 'components')).toBe('Components');
  });
  it('writes known acronyms in capitals', () => {
    expect(title('ui-kit')).toBe('UI Kit');
    expect(title('css-api')).toBe('CSS API');
    expect(title('buttons')).toBe('Buttons');
  });
});

describe('productId', () => {
  it('derives ids from package names and avoids reserved ones', () => {
    expect(productId('@acme/Design System', 'x')).toBe('design-system');
    expect(productId('preview', 'x')).toBe('preview-docs');
    expect(productId(undefined, 'buttons')).toBe('buttons');
  });
});
