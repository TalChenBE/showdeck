/**
 * Phase 5 acceptance: an empty Vite + React package, then `create-showdeck`, then `showdeck build`,
 * served statically. node_modules is linked to the workspace packages, standing in for an install.
 * Usage: node scripts/scaffold-e2e.ts <port>
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const port = process.argv[2] ?? '5198';
const repo = resolve(import.meta.dirname, '../..');
const dir = join(repo, 'e2e/.tmp/my-app');

rmSync(dir, { recursive: true, force: true });
mkdirSync(join(dir, 'src'), { recursive: true });
// What `npm create vite@latest my-app -- --template react-ts` leaves, minus the boilerplate.
writeFileSync(
  join(dir, 'package.json'),
  JSON.stringify(
    {
      name: 'my-app',
      private: true,
      type: 'module',
      scripts: { dev: 'vite', build: 'vite build' },
      dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
      devDependencies: { vite: '^8.0.0' },
    },
    null,
    2,
  ),
);
writeFileSync(
  join(dir, 'index.html'),
  '<!doctype html><div id="root"></div><script type="module" src="/src/main.tsx"></script>\n',
);
writeFileSync(join(dir, 'src/main.tsx'), "console.log('app');\n");
writeFileSync(join(dir, '.gitignore'), 'node_modules\ndist\n');

execFileSync(
  process.execPath,
  [join(repo, 'packages/create-showdeck/bin/create-showdeck.js'), dir],
  {
    stdio: 'inherit',
  },
);

// "Install": link what package.json now lists to the workspace's copies.
const links: Record<string, string> = {
  showdeck: join(repo, 'packages/showdeck'),
  '@showdeckjs/react-plugin': join(repo, 'packages/react-plugin'),
  react: realpathSync(join(repo, 'fixtures/demo-library/node_modules/react')),
  'react-dom': realpathSync(join(repo, 'fixtures/demo-library/node_modules/react-dom')),
  vite: realpathSync(join(repo, 'packages/showdeck/node_modules/vite')),
};
for (const [name, target] of Object.entries(links)) {
  const link = join(dir, 'node_modules', name);
  mkdirSync(dirname(link), { recursive: true });
  symlinkSync(target, link, 'dir');
}

execFileSync(process.execPath, [join(repo, 'packages/showdeck/bin/showdeck.js'), 'build'], {
  cwd: dir,
  stdio: 'inherit',
});
spawn(
  process.execPath,
  [join(repo, 'e2e/scripts/static-server.ts'), join(dir, 'dist'), '/', port],
  {
    stdio: 'inherit',
  },
);
