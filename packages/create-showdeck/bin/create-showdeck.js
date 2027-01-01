#!/usr/bin/env node
// Published: runs the compiled dist/. In this repo (src/ is there): runs the TypeScript source.
// Node 22.18+ strips types by itself; Node 22.12-22.17 can with --experimental-strip-types, so
// the CLI restarts itself with that flag.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [major = 0, minor = 0] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 12)) {
  console.error(`Showdeck needs Node.js 22.12 or newer; this is ${process.version}.`);
  process.exit(1);
}

if (!existsSync(fileURLToPath(new URL('../src/cli.ts', import.meta.url)))) {
  await import('../dist/cli.js');
} else if (process.features.typescript) {
  await import('../src/cli.ts');
} else {
  const flags = ['--experimental-strip-types', '--disable-warning=ExperimentalWarning'];
  const self = fileURLToPath(import.meta.url);
  const args = [...flags, ...process.execArgv, self, ...process.argv.slice(2)];
  const { status, error } = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (error) throw error;
  process.exit(status ?? 1);
}
