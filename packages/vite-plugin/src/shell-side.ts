/**
 * Modules that run in the shell document (MDX docs pages, the `ui` adapter, `mdxComponents` and
 * everything they import) resolve React to the prebuilt shell's own copy. The previews use the
 * project's React. The two documents are separate JS realms anyway; giving shell-side modules a
 * `?showdeck-shell` query keeps their URLs apart from the preview's copies of the same files.
 */
import { SHELL_QUERY } from '@showdeckjs/core';

const QUERY_RE = new RegExp(`[?&]${SHELL_QUERY}(?=&|$)`);

export function hasShellQuery(id: string): boolean {
  return QUERY_RE.test(id);
}

export function withShellQuery(id: string): string {
  if (hasShellQuery(id)) return id;
  return `${id}${id.includes('?') ? '&' : '?'}${SHELL_QUERY}`;
}

export function withoutShellQuery(id: string): string {
  return id
    .replace(QUERY_RE, (m) => (m.startsWith('?') ? '?' : ''))
    .replace(/\?(&|$)/, (_, rest: string) => (rest ? '?' : ''));
}

export function cleanId(id: string): string {
  const q = id.indexOf('?');
  return q === -1 ? id : id.slice(0, q);
}

/** Bare package import (`react`, `@org/ds/button`), not a path, URL or virtual id. */
export function isBareImport(id: string): boolean {
  return /^(?![a-zA-Z]:)[\w@](?!.*:\/\/)/.test(id) && !id.startsWith('virtual:');
}

/**
 * Whether a module looks like CommonJS: it uses `require`/`exports` and has no ES module syntax.
 * Shell-side packages are served from their own files in dev (the dependency optimizer bundles
 * packages with the project's React), and the browser can't run CommonJS.
 */
export function looksLikeCommonJs(code: string): boolean {
  const cjs = /\b(module\.exports|exports\.[\w$]+\s*=|require\s*\()/.test(code);
  const esm = /^\s*(import\s*[\w{*'"]|export\s)/m.test(code);
  return cjs && !esm;
}
