/**
 * Evaluates the expressions of a docs page's token blocks (`<TokenTable tokens={pick(light, …)}>`)
 * for the Markdown copy: a small module with the page's imports, loaded through Vite so
 * TypeScript and the project's packages resolve as they do on the site.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { runnerImport } from 'vite';
import { toPosix } from '@showdeckjs/core';
import type { Evaluator } from './llms.ts';

/** Relative import specifiers, made absolute from the docs file's folder. */
export function absoluteImports(imports: string[], file: string): string[] {
  return imports.map((line) =>
    line.replace(
      /(from\s+)(['"])(\.{1,2}\/[^'"]+)\2/,
      (_, from: string, quote: string, spec: string) =>
        `${from}${quote}${toPosix(resolve(dirname(file), spec))}${quote}`,
    ),
  );
}

/** The module: the imports, then each expression's value (undefined when it throws). */
export function evaluationModule(imports: string[], expressions: string[]): string {
  const values = expressions.map(
    (e) =>
      `  (() => {\n    try {\n      return (${e});\n    } catch {\n      return undefined;\n    }\n  })(),`,
  );
  return `${imports.join('\n')}\n\nexport default [\n${values.join('\n')}\n];\n`;
}

/**
 * An evaluator for docs files under `root`. Results are kept per module text for `ttl` ms, so
 * the many requests of one `llms-full.txt` don't load the same module again.
 */
export function createEvaluator(
  root: string,
  warn: (message: string) => void,
  ttl = 2000,
): Evaluator {
  const cache = new Map<string, { at: number; values: Promise<unknown[]> }>();
  const dir = join(root, '.showdeck');
  return (file) => async (imports, expressions) => {
    const source = evaluationModule(absoluteImports(imports, file), expressions);
    const key = createHash('sha1').update(source).digest('hex').slice(0, 12);
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < ttl) return hit.values;
    const values = (async () => {
      mkdirSync(dir, { recursive: true });
      const module = join(dir, `llms-${key}.ts`);
      writeFileSync(module, source);
      try {
        const { module: loaded } = await runnerImport<{ default: unknown[] }>(module, {
          configFile: false,
          root,
          logLevel: 'silent',
        });
        return loaded.default;
      } catch (e) {
        warn(
          `Showdeck: could not read the token values of ${toPosix(file)} for its Markdown copy: ${e instanceof Error ? e.message : String(e)}`,
        );
        return [];
      } finally {
        rmSync(module, { force: true });
      }
    })();
    cache.set(key, { at: Date.now(), values });
    return values;
  };
}
