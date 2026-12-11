#!/usr/bin/env node
// Development: runs the TypeScript source directly. Node 22.18+ strips types by itself; Node
// 22.12-22.17 can with --experimental-strip-types, so the CLI restarts itself with that flag.
// A compiled entry replaces this when the package is published.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [major = 0, minor = 0] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 12)) {
  console.error(`Showdeck needs Node.js 22.12 or newer; this is ${process.version}.`);
  process.exit(1);
}

if (process.features.typescript) {
  await import('../src/cli.ts');
} else {
  const flags = ['--experimental-strip-types', '--disable-warning=ExperimentalWarning'];
  const self = fileURLToPath(import.meta.url);
  const args = [...flags, ...process.execArgv, self, ...process.argv.slice(2)];
  const { status, error } = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (error) throw error;
  process.exit(status ?? 1);
}
