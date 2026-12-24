/**
 * Builds the package in the current folder for publishing: `tsc -p tsconfig.build.json` writes
 * dist/ (JavaScript and .d.ts). tsc rewrites `./x.ts` imports to `./x.js` in the JavaScript but
 * not in the .d.ts files, so this rewrites those too.
 *
 * Run from a package folder: `node ../../scripts/build-package.ts`.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
rmSync(dist, { recursive: true, force: true });

const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
execFileSync(process.execPath, [tsc, '-p', 'tsconfig.build.json'], { stdio: 'inherit' });

const RELATIVE_TS = /((?:from|import)\s*\(?\s*['"])(\.{1,2}\/[^'"]+?)\.tsx?(['"])/g;
for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.d.ts')) continue;
  const file = join(entry.parentPath, entry.name);
  const text = readFileSync(file, 'utf8');
  const next = text.replace(RELATIVE_TS, '$1$2.js$3');
  if (next !== text) writeFileSync(file, next);
}
