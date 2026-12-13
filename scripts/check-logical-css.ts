/**
 * Spec rule 7: shell CSS uses logical properties only, so RTL works everywhere.
 * Fails when a CSS file under packages/ uses a physical property or value.
 */
import { readFileSync } from 'node:fs';
import { glob } from 'node:fs/promises';

const PHYSICAL =
  /(?<![\w-])(margin|padding|border)-(left|right)(?![\w-])|(?<![\w-])(left|right)\s*:|(?<![\w-])(text-align|float|clear)\s*:\s*(left|right)\b|border-(top|bottom)-(left|right)-radius/;

const problems: string[] = [];
for await (const file of glob('packages/**/*.css', {
  exclude: (f) => f.includes('node_modules') || f.includes('dist'),
})) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (PHYSICAL.test(line) && !line.includes('logical-css-ignore')) {
      problems.push(`${file}:${String(i + 1)}: ${line.trim()}`);
    }
  });
}

if (problems.length > 0) {
  console.error(
    'Physical CSS properties found. Use logical ones (margin-inline-start, inset-inline-end, text-align: start, ...):',
  );
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log('check-logical-css: ok');
