/**
 * TypeScript's `include` expansion skips `X.tsx` when `X.ts` exists in the same folder, which is
 * what deck variants look like (Basic.decks.ts + Basic.decks.tsx). This writes
 * `.showdeck/tsconfig.decks.json`, which lists every TS deck in `files` so all are typechecked:
 *
 *   tsc -p .showdeck/tsconfig.decks.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { toPosix } from '@showdeckjs/core';

export const CACHE_DIR = '.showdeck';

function writeIfChanged(file: string, content: string): void {
  if (existsSync(file) && readFileSync(file, 'utf8') === content) return;
  writeFileSync(file, content);
}

export function writeDecksTsconfig(root: string, deckFiles: Iterable<string>): string {
  const dir = `${root}/${CACHE_DIR}`;
  mkdirSync(dir, { recursive: true });
  writeIfChanged(`${dir}/.gitignore`, '*\n');
  const files = [...deckFiles]
    .filter((f) => /\.decks\.tsx?$/.test(f))
    .map((f) => toPosix(relative(dir, f)))
    .sort();
  // Extending keeps the project's own `include` (ambient .d.ts files and all); `files` adds the decks.
  const tsconfig: Record<string, unknown> = existsSync(`${root}/tsconfig.json`)
    ? { extends: '../tsconfig.json', compilerOptions: { noEmit: true }, files }
    : { compilerOptions: { noEmit: true, jsx: 'react-jsx' }, include: [], files };
  const out = `${dir}/tsconfig.decks.json`;
  writeIfChanged(out, `${JSON.stringify(tsconfig, null, 2)}\n`);
  return out;
}
