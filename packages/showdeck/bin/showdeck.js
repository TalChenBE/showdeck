#!/usr/bin/env node
// Published: runs the compiled dist/. In this repo (src/ is there): runs the TypeScript source.
// Node 22.18+ strips types by itself; Node 22.12-22.17 can with --experimental-strip-types, so
// the CLI restarts itself with that flag.
import { spawnSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [major = 0, minor = 0] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 12)) {
  console.error(`Showdeck needs Node.js 22.12 or newer; this is ${process.version}.`);
  process.exit(1);
}

// On Windows a folder can have an 8.3 short name too (C:\Users\RUNNER~1). Started from one, Node
// loads Showdeck and Vite by the short name while other paths come out long, and Vite then refuses
// its own files. So: work in the long name, and load the CLI (and through it, Vite) by it too.
const real = (path) => {
  try {
    return realpathSync.native(path);
  } catch {
    return path;
  }
};
const cwd = real(process.cwd());
if (cwd !== process.cwd()) process.chdir(cwd);
const entry = (file) => {
  const path = real(fileURLToPath(new URL(file, import.meta.url)));
  return existsSync(path) ? pathToFileURL(path).href : undefined;
};

const src = entry('../src/cli.ts');
if (!src) {
  await import(entry('../dist/cli.js') ?? '../dist/cli.js');
} else if (process.features.typescript) {
  await import(src);
} else {
  const flags = ['--experimental-strip-types', '--disable-warning=ExperimentalWarning'];
  const self = fileURLToPath(import.meta.url);
  const args = [...flags, ...process.execArgv, self, ...process.argv.slice(2)];
  const { status, error } = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (error) throw error;
  process.exit(status ?? 1);
}
