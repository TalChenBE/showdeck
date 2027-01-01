import { describe, expect, it } from 'vitest';
import { ShowdeckConfigError, defineConfig, resolvePath, validateConfig } from '../src/index.ts';
import { htmlPlugin, reactPlugin } from './plugins.ts';

const root = '/repo/site';
const minimal = {
  title: 'Demo',
  plugins: [htmlPlugin],
  products: [{ id: 'demo', name: 'Demo', content: 'src/**' }],
};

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
      dir: 'ltr',
      lang: 'en',
      base: '/',
      products: [
        {
          id: 'demo',
          name: 'Demo',
          content: ['/repo/site/src/**'],
          metadata: { cemAnalyze: false },
        },
      ],
      plugins: [htmlPlugin],
      kinds: htmlPlugin.kinds.map((k) => ({ ...k, plugin: 'html' })),
      defaultKind: 'html',
      preview: {
        wrappers: {},
        themes: ['light'],
        directions: ['ltr', 'rtl'],
        viewports: { mobile: 375, tablet: 768, desktop: 1280 },
        backgrounds: {},
        layout: 'padded',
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
        plugins: [reactPlugin, htmlPlugin],
        defaultKind: 'dom',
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
    expect(c.kinds.map((k) => k.kind)).toEqual(['react', 'html', 'dom']);
    expect(c.defaultKind).toBe('dom');
    expect(c.plugins[0]).toBe(reactPlugin);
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

  it('resolves brand: image paths, one accent for both themes, the dark logo falls back', () => {
    const c = validateConfig(
      { ...minimal, brand: { logo: './logo.svg', accent: '#6d28d9', favicon: 'icon.png' } },
      { root },
    );
    expect(c.brand).toEqual({
      showTitle: true,
      logo: '/repo/site/logo.svg',
      logoDark: '/repo/site/logo.svg',
      favicon: '/repo/site/icon.png',
      accent: { light: '#6d28d9', dark: '#6d28d9' },
    });
  });

  it('rejects an accent that is not a hex color', () => {
    expect(errorOf({ ...minimal, brand: { accent: 'purple' } }).issues).toEqual([
      'brand.accent: must be a hex color like "#6d28d9"',
    ]);
  });

  it('keeps editUrl, which needs a {path}', () => {
    const url = 'https://github.com/acme/ui/edit/main/{path}';
    expect(validateConfig({ ...minimal, editUrl: url }, { root }).editUrl).toBe(url);
    expect(errorOf({ ...minimal, editUrl: 'https://github.com/acme/ui' }).issues).toEqual([
      'editUrl: editUrl must contain {path}, e.g. "https://github.com/acme/ui/edit/main/{path}"',
    ]);
  });
  it('keeps the sidebar list, and rejects an empty section', () => {
    const sidebar = ['index', { section: 'Customize', pages: ['theming'] }, '...'];
    expect(validateConfig({ ...minimal, sidebar }, { root }).sidebar).toEqual(sidebar);
    expect(
      errorOf({ ...minimal, sidebar: [{ section: 'Empty', pages: [] }] }).issues.join('\n'),
    ).toContain('a section needs at least one page');
  });
  it("keeps a product's categories, and rejects an empty name", () => {
    const categories = ['Atoms', 'Molecules'];
    const products = [{ ...minimal.products[0], categories }];
    expect(validateConfig({ ...minimal, products }, { root }).products[0]?.categories).toEqual(
      categories,
    );
    const bad = [{ ...minimal.products[0], categories: [''] }];
    expect(errorOf({ ...minimal, products: bad }).issues.join('\n')).toContain(
      'products[0].categories[0]: category',
    );
  });
});

describe('validateConfig: readable errors', () => {
  it('reports every problem on its own line with its path', () => {
    const err = errorOf({
      products: [
        { id: 'dev', name: 'Dev', content: 'a/**' },
        { id: 'Design System', name: '', content: [] },
      ],
      preview: { directions: ['up'], viewports: { phone: -1 } },
    });
    expect(err.message).toMatchInlineSnapshot(`
      "Invalid Showdeck config (/repo/site/showdeck.config.ts):
        - title: required
        - products[0].id: "dev" is reserved because it is used by a Showdeck route. Reserved ids: dev, pages, preview, assets
        - products[1].id: must be kebab-case: lowercase letters, digits and single dashes, e.g. "design-system"
        - products[1].name: name must not be empty
        - products[1].content: content must list at least one glob
        - plugins: required
        - preview.directions[0]: "up" is not a direction. Use "ltr" or "rtl"
        - preview.viewports.phone: must be a positive width in px"
    `);
  });

  it('suggests the closest option for a typo', () => {
    const err = errorOf({ ...minimal, plugin: [], preview: { theme: ['dark'] } });
    expect([...err.issues].sort()).toEqual([
      'plugin: unknown option. Did you mean "plugins"?',
      'preview.theme: unknown option. Did you mean "themes"?',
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

  it('rejects duplicate product ids, kinds and suffixes, and an unknown defaultKind', () => {
    const err = errorOf({
      ...minimal,
      products: [
        { id: 'a', name: 'A', content: 'x' },
        { id: 'a', name: 'A2', content: 'y' },
      ],
      plugins: [htmlPlugin, { ...reactPlugin, kinds: [{ ...reactPlugin.kinds[0], kind: 'dom' }] }],
      defaultKind: 'vue',
    });
    expect(err.issues).toEqual([
      'products[1].id: duplicate product id "a" (also used by products[0])',
      'plugins[1].kinds[0].kind: kind "dom" is registered by both plugin "html" and plugin "react"',
      'defaultKind: no configured plugin provides kind "vue". Available: html, dom',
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

describe('validateConfig: plugins', () => {
  it('requires at least one plugin', () => {
    expect(errorOf({ ...minimal, plugins: [] }).issues).toEqual([
      'plugins: add at least one framework plugin, e.g. html() from @showdeckjs/html-plugin',
    ]);
    expect(errorOf({ title: 'x', products: minimal.products }).issues).toEqual([
      'plugins: required',
    ]);
  });

  it('explains a plugin factory passed without calling it', () => {
    const err = errorOf({ ...minimal, plugins: [() => htmlPlugin] });
    expect(err.issues).toEqual([
      'plugins[0]: not a Showdeck plugin. Call the plugin factory: plugins: [react()], not [react]',
    ]);
  });

  it('checks deck kinds', () => {
    const bad = {
      name: 'vue',
      kinds: [{ kind: 'Vue', suffix: '.vue', label: 'Vue', language: 'vue', renderer: './r.ts' }],
    };
    expect(errorOf({ ...minimal, plugins: [bad] }).issues).toEqual([
      'plugins[0].kinds[0].kind: kind must be kebab-case, e.g. "react"',
      'plugins[0].kinds[0].suffix: suffix must look like ".decks.<ext>", e.g. ".decks.tsx"',
      'plugins[0].kinds[0].renderer: renderer must be an absolute path or a package specifier, not a relative path',
    ]);
  });

  it('checks wrapper kinds', () => {
    const err = errorOf({ ...minimal, preview: { wrappers: { react: './W.tsx' } } });
    expect(err.issues).toEqual([
      'preview.wrappers.react: no configured plugin provides kind "react". Available: html, dom',
    ]);
  });

  it('keeps plugin members the schema does not know', () => {
    const future = { ...reactPlugin, controls: { applies: true } };
    const c = validateConfig({ ...minimal, plugins: [future] }, { root });
    expect(c.plugins[0]).toBe(future);
  });

  it('points the old renderers option to plugins', () => {
    expect(errorOf({ ...minimal, renderers: ['html'] }).issues[0]).toMatch(
      /^renderers: replaced by "plugins"/,
    );
  });
});
