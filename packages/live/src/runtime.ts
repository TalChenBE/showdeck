/**
 * The live runner's tools (browser, preview document): transpile with sucrase, then evaluate as
 * an ES module from a Blob URL. Imports are rewritten with es-module-lexer: each allowed
 * specifier points at a small shim module that re-exports the already loaded module, so default,
 * named and namespace imports and re-exports all keep their syntax.
 */
import { init, parse } from 'es-module-lexer';
import { transform } from 'sucrase';
import { LiveImportError, LiveSyntaxError, type LiveTools } from '@showdeckjs/core';

type Loader = () => Promise<unknown>;

export interface LiveRegistry {
  /** Bare specifiers the editor allows. */
  modules: Record<string, Loader>;
  /** Relative specifiers the original deck imports, resolved against the deck. */
  relative: Record<string, Loader>;
}

const IDENT = /^[A-Za-z_$][\w$]*$/;
const RESERVED = new Set(['default', 'then']);
const GLOBAL = '__showdeckLive';

type Namespace = Record<string, unknown>;

function globalModules(): Map<string, Namespace> {
  const g = globalThis as unknown as Record<string, Map<string, Namespace> | undefined>;
  g[GLOBAL] ??= new Map();
  return g[GLOBAL];
}

/** A module that re-exports `ns`. */
export function shimSource(id: string, ns: Namespace): string {
  const names = Object.keys(ns).filter((k) => IDENT.test(k) && !RESERVED.has(k));
  const lines = [`const m = globalThis.${GLOBAL}.get(${JSON.stringify(id)});`];
  if ('default' in ns) lines.push('export default m.default;');
  if (names.length > 0) lines.push(`export const { ${names.join(', ')} } = m;`);
  return lines.join('\n');
}

/** Turns a sucrase error into a `LiveSyntaxError` with its position. */
export function syntaxError(e: unknown): LiveSyntaxError {
  const message = e instanceof Error ? e.message : String(e);
  const pos = /\((\d+):(\d+)\)\s*$/.exec(message);
  return pos
    ? new LiveSyntaxError(message, Number(pos[1]), Number(pos[2]) + 1)
    : new LiveSyntaxError(message);
}

export function transpile(code: string, options: { typescript?: boolean; jsx?: boolean }): string {
  const transforms: ('typescript' | 'jsx')[] = [];
  if (options.typescript) transforms.push('typescript');
  if (options.jsx) transforms.push('jsx');
  if (transforms.length === 0) return code;
  try {
    return transform(code, {
      transforms,
      jsxRuntime: 'automatic',
      production: true,
      disableESTransforms: true,
    }).code;
  } catch (e) {
    throw syntaxError(e);
  }
}

/** Every static and string-literal dynamic import: where its specifier is, and what it says. */
export async function findImports(
  code: string,
): Promise<{ specifier: string; start: number; end: number; dynamic: boolean }[]> {
  await init();
  let imports;
  try {
    [imports] = parse(code);
  } catch (e) {
    const idx = (e as { idx?: number }).idx;
    if (idx === undefined) throw syntaxError(e);
    const before = code.slice(0, idx).split('\n');
    throw new LiveSyntaxError(
      `Unexpected syntax: ${e instanceof Error ? e.message : String(e)}`,
      before.length,
      (before.at(-1)?.length ?? 0) + 1,
    );
  }
  return imports.flatMap((i) => {
    if (i.type === 'import-meta' || i.specifier === undefined) return [];
    return [{ specifier: i.specifier, start: i.start, end: i.end, dynamic: i.type === 'dynamic' }];
  });
}

export interface LiveToolsOptions {
  /** Turns module source into an importable URL. Default: a Blob URL. */
  moduleUrl?: (source: string) => string;
}

export function createLiveTools(
  registry: LiveRegistry,
  options: LiveToolsOptions = {},
): LiveTools & { dispose(): void } {
  const urls: string[] = [];
  const shims = new Map<string, string>();
  const allowed = [...Object.keys(registry.modules), ...Object.keys(registry.relative)];

  const blob = (source: string) => {
    if (options.moduleUrl) return options.moduleUrl(source);
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    urls.push(url);
    return url;
  };
  let count = 0;

  async function load(specifier: string): Promise<Namespace> {
    const loader = registry.modules[specifier] ?? registry.relative[specifier];
    if (!loader) throw new LiveImportError(specifier, allowed);
    return (await loader()) as Namespace;
  }

  async function shimUrl(specifier: string): Promise<string> {
    const known = shims.get(specifier);
    if (known) return known;
    const ns = await load(specifier);
    const id = `${String(count++)}:${specifier}`;
    globalModules().set(id, ns);
    const url = blob(shimSource(id, ns));
    shims.set(specifier, url);
    return url;
  }

  return {
    transpile,
    import: load,
    async evaluate(code) {
      const imports = await findImports(code);
      let out = code;
      // Back to front, so earlier offsets stay valid.
      for (const imp of [...imports].sort((a, b) => b.start - a.start)) {
        const url = await shimUrl(imp.specifier);
        const replacement = imp.dynamic ? JSON.stringify(url) : url;
        out = out.slice(0, imp.start) + replacement + out.slice(imp.end);
      }
      return (await import(/* @vite-ignore */ blob(out))) as Namespace;
    },
    dispose() {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.length = 0;
    },
  };
}
