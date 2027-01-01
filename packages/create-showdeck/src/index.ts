/**
 * create-showdeck: adds Showdeck to an existing package or monorepo. Detects the layout and the
 * frameworks in use, then writes `showdeck.config.ts`, package scripts, devDependencies and a
 * sample component. Never overwrites a file; reports what it did and skipped.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { sampleFiles, type Framework } from './templates.ts';

export type { Framework } from './templates.ts';

export type Layout = 'package' | 'monorepo';

/** create-showdeck is released in step with showdeck and the plugins, so its version is theirs. */
export function ownVersion(): string {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    version: string;
  };
  return pkg.version;
}

export interface ScaffoldOptions {
  /** The package (or monorepo root) to add Showdeck to. */
  dir: string;
  /** Default: detected from dependencies (React → `react`, otherwise `html`). */
  frameworks?: Framework[];
  /** Version range written for `showdeck` and the plugins. Default: `^` and this package's version. */
  version?: string;
}

export interface ScaffoldResult {
  layout: Layout;
  frameworks: Framework[];
  /** Products written to the config: id and content glob. */
  products: { id: string; name: string; content: string }[];
  /** Files written, relative to `dir`. */
  written: string[];
  /** Files that already existed and were left alone. */
  skipped: string[];
  /** Scripts added to package.json. */
  scripts: string[];
}

interface PackageJson {
  name?: string;
  workspaces?: string[] | { packages?: string[] };
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  [key: string]: unknown;
}

function readJson(file: string): PackageJson | undefined {
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, 'utf8')) as PackageJson;
}

/** Workspace globs of a monorepo root (pnpm-workspace.yaml or package.json `workspaces`). */
export function workspaceGlobs(dir: string): string[] | undefined {
  const pnpm = join(dir, 'pnpm-workspace.yaml');
  if (existsSync(pnpm)) {
    const globs: string[] = [];
    let inPackages = false;
    for (const line of readFileSync(pnpm, 'utf8').split('\n')) {
      if (/^packages:\s*$/.test(line)) inPackages = true;
      else if (/^\S/.test(line)) inPackages = false;
      else if (inPackages) {
        const m = /^\s*-\s*['"]?([^'"#]+?)['"]?\s*(#.*)?$/.exec(line);
        if (m?.[1]) globs.push(m[1]);
      }
    }
    return globs;
  }
  const ws = readJson(join(dir, 'package.json'))?.workspaces;
  if (Array.isArray(ws)) return ws;
  return ws?.packages;
}

/** Package folders matched by simple workspace globs (`packages/*`, `apps/web`). */
export function workspacePackages(dir: string, globs: string[]): string[] {
  const out: string[] = [];
  for (const glob of globs) {
    if (glob.startsWith('!')) continue;
    const clean = glob.replace(/\/+$/, '');
    if (clean.endsWith('/*') || clean.endsWith('/**')) {
      const parent = join(dir, clean.replace(/\/\*\*?$/, ''));
      if (!existsSync(parent)) continue;
      for (const entry of readdirSync(parent, { withFileTypes: true })) {
        if (entry.isDirectory() && existsSync(join(parent, entry.name, 'package.json')))
          out.push(relative(dir, join(parent, entry.name)).replaceAll('\\', '/'));
      }
    } else if (existsSync(join(dir, clean, 'package.json'))) {
      out.push(clean);
    }
  }
  return [...new Set(out)].sort();
}

const hasDep = (pkg: PackageJson | undefined, name: string) =>
  Boolean(
    pkg?.dependencies?.[name] ?? pkg?.devDependencies?.[name] ?? pkg?.peerDependencies?.[name],
  );

export function detectFrameworks(pkgs: (PackageJson | undefined)[]): Framework[] {
  return pkgs.some((p) => hasDep(p, 'react')) ? ['react'] : ['html'];
}

/** A product id from a package name: `@acme/ui-kit` → `ui-kit`. */
export function productId(name: string | undefined, fallback: string): string {
  const id = (name ?? fallback)
    .replace(/^@[^/]+\//, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ['dev', 'pages', 'preview', 'assets'].includes(id) ? `${id}-docs` : id || 'components';
}

/** Words written in capitals in titles. */
const ACRONYMS = new Set(['ui', 'ux', 'api', 'css', 'html', 'js', 'ts', 'sdk', 'cli', 'io', 'db']);

/** `ui-kit` → `UI Kit`. */
export function title(id: string): string {
  return id
    .split(/[^a-zA-Z0-9]+/)
    .filter((w) => w !== '')
    .map((w) =>
      ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(' ');
}

/**
 * The site's title from the package name, scope included: `@acme/ui` → `Acme UI`. A monorepo
 * root's `-monorepo`, `-root` or `-workspace` is dropped: `acme-monorepo` → `Acme`.
 */
export function siteTitle(name: string | undefined, fallback: string): string {
  const words = (name ?? '')
    .replace(/^@/, '')
    .split(/[^a-zA-Z0-9]+/)
    .filter((w) => w !== '');
  while (words.length > 1 && /^(monorepo|root|workspace)$/i.test(words.at(-1) ?? '')) words.pop();
  return title(words.join(' ')) || title(fallback);
}

/** A single-quoted string literal, like the rest of the generated config. */
const quote = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

function configSource(
  frameworks: Framework[],
  products: ScaffoldResult['products'],
  site: string,
  setup: boolean,
): string {
  const imports = frameworks.map((f) =>
    f === 'react'
      ? "import react from '@showdeckjs/react-plugin';"
      : "import html from '@showdeckjs/html-plugin';",
  );
  const plugins = frameworks.map((f) => `${f}()`).join(', ');
  const productLines = products.flatMap((p) => [
    '    {',
    `      id: ${quote(p.id)},`,
    `      name: ${quote(p.name)},`,
    `      content: ${quote(p.content)},`,
    '    },',
  ]);
  return [
    ...imports,
    "import { defineConfig } from 'showdeck';",
    '',
    'export default defineConfig({',
    `  title: ${quote(site)},`,
    `  plugins: [${plugins}],`,
    '  products: [',
    ...productLines,
    '  ],',
    ...(setup ? ["  preview: { setup: './showdeck/preview-setup.ts' },"] : []),
    '});',
    '',
  ].join('\n');
}

export function scaffold(options: ScaffoldOptions): ScaffoldResult {
  const dir = options.dir;
  const pkgFile = join(dir, 'package.json');
  const pkg = readJson(pkgFile);
  if (!pkg) throw new Error(`No package.json in ${dir}. Run this in a package or monorepo root.`);
  const version = options.version ?? `^${ownVersion()}`;

  const globs = workspaceGlobs(dir);
  const layout: Layout = globs ? 'monorepo' : 'package';
  const memberDirs = globs ? workspacePackages(dir, globs) : [];
  const members = memberDirs.map((d) => ({ dir: d, pkg: readJson(join(dir, d, 'package.json')) }));
  const frameworks =
    options.frameworks ??
    detectFrameworks(layout === 'monorepo' ? members.map((m) => m.pkg) : [pkg]);

  // Products: the package itself, or each workspace package that has a src folder.
  const products: ScaffoldResult['products'] =
    layout === 'package'
      ? [{ id: productId(pkg.name, 'components'), content: 'src/components/**' }].map((p) => ({
          ...p,
          name: title(p.id),
        }))
      : members
          .filter((m) => existsSync(join(dir, m.dir, 'src')))
          .map((m) => {
            const id = productId(m.pkg?.name, m.dir.split('/').pop() ?? m.dir);
            return { id, name: title(id), content: `${m.dir}/src/components/**` };
          });
  if (products.length === 0) {
    const id = productId(pkg.name, 'components');
    products.push({ id, name: title(id), content: 'src/components/**' });
  }

  const written: string[] = [];
  const skipped: string[] = [];
  const write = (file: string, content: string) => {
    const abs = join(dir, file);
    if (existsSync(abs)) {
      skipped.push(file);
      return;
    }
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
    written.push(file);
  };

  // The sample goes into the first product's component folder.
  const first = products[0];
  const componentsDir = first ? first.content.replace(/\/\*\*$/, '') : 'src/components';
  const sample = sampleFiles(frameworks, componentsDir);
  for (const [file, content] of Object.entries(sample.files))
    write(file.startsWith('showdeck/') ? file : `${componentsDir}/${file}`, content);

  write(
    'showdeck.config.ts',
    configSource(frameworks, products, siteTitle(pkg.name, 'components'), sample.setup),
  );

  // Scripts and devDependencies. Existing entries win.
  const scripts: string[] = [];
  pkg.scripts ??= {};
  for (const [name, command] of [
    ['docs:dev', 'showdeck dev'],
    ['docs:build', 'showdeck build'],
    ['docs:preview', 'showdeck preview'],
  ] as const) {
    if (pkg.scripts[name] === undefined) {
      pkg.scripts[name] = command;
      scripts.push(name);
    }
  }
  pkg.devDependencies ??= {};
  const deps = [
    'showdeck',
    ...frameworks.map((f) =>
      f === 'react' ? '@showdeckjs/react-plugin' : '@showdeckjs/html-plugin',
    ),
  ];
  for (const dep of deps) if (!hasDep(pkg, dep)) pkg.devDependencies[dep] = version;
  writeFileSync(pkgFile, `${JSON.stringify(pkg, null, 2)}\n`);

  // Build output of the docs site stays out of git, when there is a .gitignore.
  const gitignore = join(dir, '.gitignore');
  if (existsSync(gitignore)) {
    const text = readFileSync(gitignore, 'utf8');
    if (!/^\.showdeck\/?$/m.test(text))
      writeFileSync(gitignore, `${text.replace(/\n?$/, '\n')}.showdeck\n`);
  }

  return { layout, frameworks, products, written, skipped, scripts };
}
