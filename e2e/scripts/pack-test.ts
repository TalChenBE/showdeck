/**
 * Tests the packages the way a user gets them from npm. Packs every published package, then in a
 * fresh folder outside the repo:
 *
 * 1. installs create-showdeck from its tarball and runs it (React and HTML decks);
 * 2. installs the other tarballs (npm overrides stand in for the registry);
 * 3. type-checks the project against the published .d.ts files;
 * 4. opens every page in Chromium with `showdeck dev`, then with `showdeck build` and
 *    `showdeck preview`, and checks that every preview renders without console errors.
 *
 * Run `pnpm build` first. Usage: node scripts/pack-test.ts
 */
import { execSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { serve } from './serve.ts';

const repo = resolve(import.meta.dirname, '../..');
// Not realpath'd on purpose: on Windows runners tmpdir() is an 8.3 short path (RUNNER~1), which
// Showdeck has to handle like any other path.
const work = mkdtempSync(join(tmpdir(), 'showdeck-pack-'));
const tarballs = join(work, 'tarballs');
const project = join(work, 'acme-ui');
mkdirSync(tarballs);
mkdirSync(project);

const run = (command: string, cwd: string) => {
  console.log(`$ ${command}`);
  execSync(command, { cwd, stdio: 'inherit' });
};
const readJson = (file: string) =>
  JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
const writeJson = (file: string, value: unknown) => {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
};

// 1. Pack. pnpm pack applies publishConfig and turns workspace:* into real versions.
const packages = readdirSync(join(repo, 'packages')).filter(
  (dir) => readJson(join(repo, 'packages', dir, 'package.json')).private !== true,
);
for (const dir of packages) {
  const built = join(repo, 'packages', dir, 'dist');
  if (!existsSync(built))
    throw new Error(`packages/${dir} isn't built (no dist/). Run pnpm build.`);
}
for (const dir of packages)
  run(`pnpm pack --pack-destination "${tarballs}"`, join(repo, 'packages', dir));

/** Package name → `file:` URL of its tarball. */
const tarball: Record<string, string> = {};
for (const dir of packages) {
  const { name, version } = readJson(join(repo, 'packages', dir, 'package.json')) as {
    name: string;
    version: string;
  };
  const file = `${name.replace('@', '').replace('/', '-')}-${version}.tgz`;
  tarball[name] = `file:${join(tarballs, file).replaceAll('\\', '/')}`;
}

// 2. A fresh library with one dependency: create-showdeck.
writeJson(join(project, 'package.json'), {
  name: 'acme-ui',
  version: '1.0.0',
  private: true,
  type: 'module',
  dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
  devDependencies: {
    'create-showdeck': tarball['create-showdeck'],
    typescript: '~6.0.3',
    '@types/react': '^19.0.0',
    '@types/react-dom': '^19.0.0',
  },
});
run('npm install --no-audit --no-fund', project);
run('npx create-showdeck --framework react --framework html', project);

// 3. create-showdeck writes ranges for its own version, which isn't on npm yet: check them, then
// point them at the tarballs.
const version = readJson(join(repo, 'packages/showdeck/package.json')).version as string;
const pkg = readJson(join(project, 'package.json')) as {
  devDependencies: Record<string, string>;
};
if (pkg.devDependencies.showdeck !== `^${version}`)
  throw new Error(
    `create-showdeck wrote showdeck@${pkg.devDependencies.showdeck}, not ^${version}`,
  );
for (const name of Object.keys(pkg.devDependencies)) {
  const file = tarball[name];
  if (file) pkg.devDependencies[name] = file;
}
writeJson(join(project, 'package.json'), { ...pkg, overrides: tarball });
run('npm install --no-audit --no-fund', project);

writeJson(join(project, 'tsconfig.json'), {
  compilerOptions: {
    target: 'ES2022',
    module: 'ESNext',
    moduleResolution: 'Bundler',
    jsx: 'react-jsx',
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    types: [],
    lib: ['ES2023', 'DOM', 'DOM.Iterable'],
  },
  include: ['showdeck.config.ts', 'src'],
});
run('npx tsc -p .', project);

const reported = execSync('npx showdeck --version', { cwd: project, encoding: 'utf8' });
if (!reported.startsWith(`showdeck/${version} `))
  throw new Error(`showdeck --version printed "${reported.trim()}", not ${version}`);

// 4. Every page, in dev and in the production build.
async function checkSite(page: Page, base: string): Promise<void> {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  // What the browser saw, for when a page doesn't load: failed requests and error responses.
  const network: string[] = [];
  page.on('requestfailed', (r) =>
    network.push(`failed ${r.url()}: ${r.failure()?.errorText ?? ''}`),
  );
  page.on('response', (r) => {
    if (r.status() >= 400) network.push(`${String(r.status())} ${r.url()}`);
  });
  // llms.txt lists every page: a quick way to find them all.
  const llms = await (await fetch(`${base}/llms.txt`)).text();
  const paths = ['/', ...[...llms.matchAll(/\]\(([^)]+)\.md\)/g)].map((m) => `/${m[1] ?? ''}`)];
  if (paths.length < 2) throw new Error(`llms.txt lists no pages:\n${llms}`);
  for (const path of paths) {
    try {
      await page.goto(base + path);
      const h1 = await page.getByRole('heading', { level: 1 }).innerText({ timeout: 60_000 });
      // Component pages show their examples: wait for the first one before counting.
      if (path !== '/') await page.locator('iframe').first().waitFor({ state: 'attached' });
      const frames = await page.locator('iframe').count();
      for (let i = 0; i < frames; i++) {
        await page.locator('iframe').nth(i).contentFrame().locator('body *').first().waitFor({
          timeout: 60_000,
        });
      }
      console.log(`  ${path}: "${h1}", ${String(frames)} previews rendered`);
    } catch (e) {
      const body = await page
        .locator('body')
        .innerText()
        .catch(() => '');
      throw new Error(
        [
          `${path}: ${e instanceof Error ? e.message : String(e)}`,
          `Console errors:\n${errors.join('\n') || '(none)'}`,
          `Network:\n${network.join('\n') || '(nothing failed)'}`,
          `Page text:\n${body.slice(0, 500) || '(empty)'}`,
        ].join('\n\n'),
        { cause: e },
      );
    }
  }
  if (errors.length > 0) throw new Error(`Console errors:\n${errors.join('\n')}`);
}

const browser = await chromium.launch();
const failures: string[] = [];
const phase = async (name: string, command: string) => {
  console.log(name);
  try {
    const server = await serve(command, project);
    try {
      await checkSite(await browser.newPage(), server.url);
    } finally {
      server.stop();
    }
  } catch (e) {
    console.error(`FAILED: ${name}\n${e instanceof Error ? e.message : String(e)}`);
    failures.push(name);
  }
};

await phase('showdeck dev', 'npx showdeck dev --port 4320 --strictPort');
run('npx showdeck build', project);
await phase('showdeck preview', 'npx showdeck preview --port 4321 --strictPort');
await browser.close();

if (failures.length > 0) {
  console.error(`pack-test: failed (${failures.join(', ')}). The project is in ${project}`);
  process.exit(1);
}
rmSync(work, { recursive: true, force: true });
console.log('pack-test: ok');
