/** `npm create showdeck` / `pnpm create showdeck [dir] [--framework react|html]`. */
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { scaffold, type Framework } from './index.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    framework: { type: 'string', multiple: true },
    version: { type: 'string' },
    help: { type: 'boolean', short: 'h' },
  },
});

if (values.help) {
  console.log(`Usage: create-showdeck [dir] [--framework react|html]... [--version <range>]

Adds Showdeck to the package (or monorepo root) in dir (default: the current folder):
showdeck.config.ts, docs:dev / docs:build / docs:preview scripts, devDependencies and a sample
component. Existing files are never overwritten.`);
  process.exit(0);
}

const frameworks = values.framework?.map((f) => {
  if (f !== 'react' && f !== 'html') {
    console.error(`Unknown framework "${f}". Use react or html.`);
    process.exit(1);
  }
  return f satisfies Framework;
});

try {
  const result = scaffold({
    dir: resolve(positionals[0] ?? '.'),
    ...(frameworks ? { frameworks } : {}),
    ...(values.version ? { version: values.version } : {}),
  });
  console.log(`Showdeck added (${result.layout}, ${result.frameworks.join(' + ')}).`);
  for (const p of result.products) console.log(`  product ${p.id}: ${p.content}`);
  for (const f of result.written) console.log(`  wrote   ${f}`);
  for (const f of result.skipped) console.log(`  kept    ${f} (already there)`);
  for (const s of result.scripts) console.log(`  script  ${s}`);
  console.log('\nNext: install dependencies, then run the docs:dev script.');
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
