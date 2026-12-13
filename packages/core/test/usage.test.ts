import { describe, expect, it } from 'vitest';
import { installCommand, usageOf, type ComponentApi } from '../src/index.ts';

const api = (a: Partial<ComponentApi>): ComponentApi => ({
  members: [],
  events: [],
  slots: [],
  cssParts: [],
  cssProperties: [],
  ...a,
});

describe('usageOf', () => {
  it('names the React export from the product package', () => {
    expect(
      usageOf({ frontmatter: {} }, { package: '@acme/ui' }, api({ exportName: 'Button' })),
    ).toEqual({
      package: '@acme/ui',
      install: 'npm install @acme/ui',
      imports: "import { Button } from '@acme/ui';",
    });
  });
  it('imports a Web Components package for its side effect', () => {
    expect(usageOf({ frontmatter: {} }, { package: '@acme/wc' }, api({ tagName: 'x-a' }))).toEqual({
      package: '@acme/wc',
      install: 'npm install @acme/wc',
      imports: "import '@acme/wc';",
    });
  });
  it('lets frontmatter override the package and the import', () => {
    const fm = { package: '@acme/dates', import: "import '@acme/dates/define';\n" };
    expect(usageOf({ frontmatter: fm }, { package: '@acme/ui' }, undefined)).toEqual({
      package: '@acme/dates',
      install: 'npm install @acme/dates',
      imports: "import '@acme/dates/define';",
    });
  });
  it('is empty without a package', () => {
    expect(usageOf({ frontmatter: {} }, {}, api({ exportName: 'X' }))).toEqual({});
  });
  it('writes the install command for each package manager', () => {
    expect(installCommand('npm', '@acme/ui')).toBe('npm install @acme/ui');
    expect(installCommand('pnpm', '@acme/ui')).toBe('pnpm add @acme/ui');
    expect(installCommand('yarn', '@acme/ui')).toBe('yarn add @acme/ui');
    expect(installCommand('bun', '@acme/ui')).toBe('bun add @acme/ui');
  });
});
