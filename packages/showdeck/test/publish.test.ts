/**
 * The published packages: in the repo their exports point at src/*.ts; publishConfig swaps in
 * dist/ for npm. These checks keep the two in step. e2e/scripts/pack-test.ts installs the real
 * tarballs.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface PackageJson {
  name: string;
  version: string;
  private?: boolean;
  license?: string;
  exports?: Record<string, string>;
  files?: string[];
  bin?: Record<string, string>;
  publishConfig?: { access?: string; exports?: Record<string, unknown> };
  repository?: { type?: string; url?: string; directory?: string };
}

const root = resolve(import.meta.dirname, '../../..');
const all = readdirSync(join(root, 'packages')).map((dir) => ({
  dir: join(root, 'packages', dir),
  pkg: JSON.parse(readFileSync(join(root, 'packages', dir, 'package.json'), 'utf8')) as PackageJson,
}));
const published = all.filter(({ pkg }) => pkg.private !== true);
const compiled = published.filter(({ dir }) => existsSync(join(dir, 'tsconfig.build.json')));

describe('published packages', () => {
  it('share one version', () => {
    expect(new Set(published.map(({ pkg }) => pkg.version)).size).toBe(1);
  });

  it('are MIT licensed, with the license file next to them', () => {
    for (const { dir, pkg } of published) {
      expect(pkg.license, pkg.name).toBe('MIT');
      expect(existsSync(join(dir, 'LICENSE')), pkg.name).toBe(true);
    }
  });

  it('name this repository, which trusted publishing and provenance check', () => {
    for (const { dir, pkg } of published) {
      expect(pkg.repository, pkg.name).toEqual({
        type: 'git',
        url: 'git+https://github.com/TalChenBE/showdeck.git',
        directory: `packages/${dir.split(/[/\\]/).pop() ?? ''}`,
      });
    }
  });

  it('are public and list their files', () => {
    for (const { pkg } of published) {
      expect(pkg.publishConfig?.access, pkg.name).toBe('public');
      expect(pkg.files?.length, pkg.name).toBeGreaterThan(0);
    }
  });

  it('publish every export from dist/, with types', () => {
    for (const { pkg } of compiled) {
      const dev = pkg.exports ?? {};
      const pub = pkg.publishConfig?.exports ?? {};
      expect(Object.keys(pub), pkg.name).toEqual(Object.keys(dev));
      for (const [key, source] of Object.entries(dev)) {
        if (!/^\.\/src\/.+\.tsx?$/.test(source)) {
          expect(pub[key], `${pkg.name} ${key}`).toBe(source);
          continue;
        }
        const base = source.replace('./src/', './dist/').replace(/\.tsx?$/, '');
        expect(pub[key], `${pkg.name} ${key}`).toEqual({
          types: `${base}.d.ts`,
          default: `${base}.js`,
        });
      }
      expect(pkg.files, pkg.name).toContain('dist');
      if (pkg.bin) expect(pkg.files, pkg.name).toContain('bin');
    }
  });

  it('depend only on packages that are published too', () => {
    const names = new Set(published.map(({ pkg }) => pkg.name));
    for (const { dir, pkg } of published) {
      const { dependencies = {} } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as {
        dependencies?: Record<string, string>;
      };
      for (const [dep, range] of Object.entries(dependencies)) {
        if (range.startsWith('workspace:')) expect(names, `${pkg.name} → ${dep}`).toContain(dep);
      }
    }
  });
});
