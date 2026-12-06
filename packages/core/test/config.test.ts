import { describe, expect, it } from 'vitest';
import { ShowdeckConfigError, defineConfig, resolvePath, validateConfig } from '../src/index.ts';

const root = '/repo/site';
const minimal = { title: 'Demo', products: [{ id: 'demo', name: 'Demo', content: 'src/**' }] };

function errorOf(raw: unknown): ShowdeckConfigError {
  try {
    validateConfig(raw, { root, configFile: '/repo/site/showdeck.config.ts' });
  } catch (e) {
    if (e instanceof ShowdeckConfigError) return e;
    throw e;
  }
  throw new Error('expected validation to fail');
}

describe('validateConfig: valid configs', () => {
  it('applies defaults to a minimal config', () => {
    const c = validateConfig(minimal, { root });
    expect(c).toEqual({
      root: '/repo/site',
      title: 'Demo',
      base: '/',
      products: [
        {
          id: 'demo',
          name: 'Demo',
          content: ['/repo/site/src/**'],
          metadata: { cemAnalyze: false },
        },
      ],
      renderers: ['html', 'react', 'dom'],
      preview: {
        wrappers: {},
        themes: ['light'],
        directions: ['ltr', 'rtl'],
        viewports: { mobile: 375, tablet: 768, desktop: 1280 },
      },
      live: { modules: {} },
      devRoutesInProd: false,
    });
  });

  it('resolves the full spec example', () => {
    const c = validateConfig(
      defineConfig({
        title: 'Foundation UI',
        base: '/docs',
        products: [
          {
            id: 'design-system',
            name: 'Design System',
            summary: 'Core components for every product.',
            content: 'packages/design-system/src/components/**',
            metadata: {
              cem: 'packages/design-system/custom-elements.json',
              tsconfig: 'packages/design-system/tsconfig.json',
              cemAnalyze: true,
            },
          },
          { id: 'vis', name: 'Visualisation', content: ['packages/vis/src/**', '../shared/**'] },
        ],
        renderers: ['react', 'html'],
        preview: {
          setup: './showdeck/preview-setup.ts',
          wrappers: { react: './showdeck/ReactWrapper.tsx' },
          themes: ['light', 'dark'],
          directions: ['ltr', 'rtl'],
          viewports: { mobile: 375 },
        },
        live: { modules: ['@org/design-system', 'react'] },
        ui: './showdeck/ui-adapter.ts',
        tokens: './showdeck/tokens.css',
        pages: './showdeck/pages/**/*.mdx',
        mdxComponents: '@org/showdeck-mdx',
        devRoutesInProd: true,
      }),
      { root, configFile: 'C:\\x\\showdeck.config.ts' },
    );
    expect(c.base).toBe('/docs/');
    expect(c.configFile).toBe('C:/x/showdeck.config.ts');
    expect(c.products[0]?.metadata).toEqual({
      cem: '/repo/site/packages/design-system/custom-elements.json',
      tsconfig: '/repo/site/packages/design-system/tsconfig.json',
      cemAnalyze: { globs: [] },
    });
    expect(c.products[1]?.content).toEqual(['/repo/site/packages/vis/src/**', '/repo/shared/**']);
    expect(c.renderers).toEqual(['react', 'html']);
    expect(c.preview.setup).toBe('/repo/site/showdeck/preview-setup.ts');
    expect(c.preview.wrappers.react).toBe('/repo/site/showdeck/ReactWrapper.tsx');
    expect(c.live.modules).toEqual({ '@org/design-system': '@org/design-system', react: 'react' });
    expect(c.ui).toBe('/repo/site/showdeck/ui-adapter.ts');
    expect(c.pages).toBe('/repo/site/showdeck/pages/**/*.mdx');
    // A bare specifier stays a package reference.
    expect(c.mdxComponents).toBe('@org/showdeck-mdx');
    expect(c.devRoutesInProd).toBe(true);
  });

  it('accepts live.modules as a name → specifier map', () => {
    const c = validateConfig(
      { ...minimal, live: { modules: { '@org/ds': '@org/ds/dist/index.js' } } },
      { root },
    );
    expect(c.live.modules).toEqual({ '@org/ds': '@org/ds/dist/index.js' });
  });
});

describe('validateConfig: readable errors', () => {
  it('reports every problem on its own line with its path', () => {
    const err = errorOf({
      products: [
        { id: 'dev', name: 'Dev', content: 'a/**' },
        { id: 'Design System', name: '', content: [] },
      ],
      renderers: ['html', 'vue'],
      preview: { directions: ['up'], viewports: { phone: -1 } },
    });
    expect(err.message).toMatchInlineSnapshot(`
      "Invalid Showdeck config (/repo/site/showdeck.config.ts):
        - title: required
        - products[0].id: "dev" is reserved because it is used by a Showdeck route. Reserved ids: dev, pages, preview, assets
        - products[1].id: must be kebab-case: lowercase letters, digits and single dashes, e.g. "design-system"
        - products[1].name: name must not be empty
        - products[1].content: content must list at least one glob
        - renderers[1]: unknown renderer "vue". Available: html, react, dom
        - preview.directions[0]: "up" is not a direction. Use "ltr" or "rtl"
        - preview.viewports.phone: must be a positive width in px"
    `);
  });

  it('suggests the closest option for a typo', () => {
    const err = errorOf({ ...minimal, renderer: ['html'], preview: { theme: ['dark'] } });
    expect([...err.issues].sort()).toEqual([
      'preview.theme: unknown option. Did you mean "themes"?',
      'renderer: unknown option. Did you mean "renderers"?',
    ]);
  });

  it('lists allowed keys when nothing is close', () => {
    const err = errorOf({
      ...minimal,
      products: [{ id: 'a', name: 'A', content: 'x', metadata: { zzzzzzz: 1 } }],
    });
    expect(err.issues).toEqual([
      'products[0].metadata.zzzzzzz: unknown option. Allowed here: cem, cemAnalyze, tsconfig',
    ]);
  });

  it('rejects duplicate product ids and renderers', () => {
    const err = errorOf({
      ...minimal,
      products: [
        { id: 'a', name: 'A', content: 'x' },
        { id: 'a', name: 'A2', content: 'y' },
      ],
      renderers: ['html', 'html'],
    });
    expect(err.issues).toEqual([
      'products[1].id: duplicate product id "a" (also used by products[0])',
      'renderers: "html" is listed twice',
    ]);
  });

  it('rejects a non-object config and a bad base', () => {
    expect(errorOf(undefined).issues).toEqual(['(config): required']);
    expect(errorOf({ ...minimal, base: 'docs' }).issues).toEqual([
      'base: must start with "/", e.g. "/" or "/docs/"',
    ]);
    expect(errorOf({ ...minimal, live: { modules: 'react' } }).issues).toEqual([
      'live.modules: modules must be a list of module names or a { name: specifier } map',
    ]);
  });
});

describe('resolvePath', () => {
  it('joins, normalizes and keeps absolute paths', () => {
    expect(resolvePath('/a/b', './c/../d')).toBe('/a/b/d');
    expect(resolvePath('/a/b', '/x/y')).toBe('/x/y');
    expect(resolvePath('/a/b', 'C:\\x\\y')).toBe('C:/x/y');
    expect(resolvePath('C:/a', '../b')).toBe('C:/b');
  });
});
