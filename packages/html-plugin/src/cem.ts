/**
 * Component APIs from a Custom Elements Manifest (`custom-elements.json`), normalized to
 * `ComponentApi`. Node only.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { spawn, type ChildProcess } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, relative } from 'node:path';
import type { ApiMember, ApiRequest, ApiResult, ComponentApi } from '@showdeckjs/core';

interface CemType {
  text?: string;
}
interface CemField {
  kind?: string;
  name: string;
  type?: CemType;
  default?: string;
  description?: string;
  summary?: string;
  privacy?: string;
  static?: boolean;
  attribute?: string;
}
interface CemAttribute {
  name: string;
  type?: CemType;
  default?: string;
  description?: string;
  summary?: string;
  fieldName?: string;
}
interface CemNamed {
  name: string;
  description?: string;
  summary?: string;
  type?: CemType;
  default?: string;
}
interface CemDeclaration {
  kind?: string;
  name?: string;
  tagName?: string;
  customElement?: boolean;
  members?: CemField[];
  attributes?: CemAttribute[];
  events?: CemNamed[];
  slots?: CemNamed[];
  cssParts?: CemNamed[];
  cssProperties?: CemNamed[];
}
interface CemModule {
  path: string;
  declarations?: CemDeclaration[];
}
export interface CustomElementsManifest {
  modules?: CemModule[];
}

const describe = (x: { description?: string; summary?: string }) => x.description ?? x.summary;

function withOptional<T extends object>(base: T, extra: Record<string, string | undefined>): T {
  const out: Record<string, unknown> = { ...(base as object) };
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== '') out[k] = v;
  return out as unknown as T;
}

/** Normalizes one custom element declaration. */
export function apiFromDeclaration(decl: CemDeclaration): ComponentApi {
  const fields = (decl.members ?? []).filter(
    (m) =>
      (m.kind ?? 'field') === 'field' &&
      !m.static &&
      !m.name.startsWith('#') &&
      (m.privacy === undefined || m.privacy === 'public'),
  );
  const byField = new Map(fields.map((f) => [f.name, f]));
  const attributes = decl.attributes ?? [];
  const reflected = new Set(attributes.map((a) => a.fieldName).filter(Boolean));
  const members: ApiMember[] = [
    ...attributes.map((a) => {
      const field = a.fieldName ? byField.get(a.fieldName) : undefined;
      return withOptional<ApiMember>(
        { name: a.name, kind: 'attribute', type: a.type?.text ?? field?.type?.text ?? 'string' },
        {
          default: a.default ?? field?.default,
          description: describe(a) ?? (field && describe(field)),
        },
      );
    }),
    ...fields
      .filter((f) => !reflected.has(f.name) && f.attribute === undefined)
      .map((f) =>
        withOptional<ApiMember>(
          { name: f.name, kind: 'property', type: f.type?.text ?? 'unknown' },
          { default: f.default, description: describe(f) },
        ),
      ),
  ];
  const named = (list: CemNamed[] | undefined, withType = false) =>
    (list ?? []).map((x) =>
      withOptional(
        { name: x.name },
        {
          description: describe(x),
          ...(withType ? { type: x.type?.text } : { default: x.default }),
        },
      ),
    );
  const api: ComponentApi = {
    members,
    events: named(decl.events, true),
    slots: (decl.slots ?? []).map((x) =>
      withOptional({ name: x.name }, { description: describe(x) }),
    ),
    cssParts: (decl.cssParts ?? []).map((x) =>
      withOptional({ name: x.name }, { description: describe(x) }),
    ),
    cssProperties: named(decl.cssProperties),
  };
  if (decl.tagName) api.tagName = decl.tagName;
  return api;
}

/** The manifest's path: `metadata.cem`, else the project's package.json `customElements`. */
export function cemPath(request: Pick<ApiRequest, 'root' | 'product'>): string | undefined {
  if (request.product.metadata.cem) return request.product.metadata.cem;
  const pkgFile = join(request.root, 'package.json');
  if (!existsSync(pkgFile)) return undefined;
  const pkg = JSON.parse(readFileSync(pkgFile, 'utf8')) as { customElements?: unknown };
  return typeof pkg.customElements === 'string'
    ? join(request.root, pkg.customElements)
    : undefined;
}

let cache: { file: string; mtime: number; manifest: CustomElementsManifest } | undefined;

function readManifest(file: string): CustomElementsManifest | undefined {
  if (!existsSync(file)) return undefined;
  const mtime = statSync(file).mtimeMs;
  if (cache?.file === file && cache.mtime === mtime) return cache.manifest;
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as CustomElementsManifest;
  cache = { file, mtime, manifest };
  return manifest;
}

const inside = (dir: string, file: string) => {
  const rel = relative(dir, file);
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
};

/** Matches each component folder to the custom element declared in a module inside it. */
export function extractCemApis(request: ApiRequest): ApiResult {
  const file = cemPath(request);
  if (!file) return {};
  const manifest = readManifest(file);
  if (!manifest) return {};
  // CEM module paths are relative to the package that holds the manifest.
  const base = dirname(file);
  const result: ApiResult = {};
  // Deepest folders first, so a nested component claims its own module.
  const components = [...request.components].sort((a, b) => b.dir.length - a.dir.length);
  for (const mod of manifest.modules ?? []) {
    const decl = mod.declarations?.find((d) => d.customElement === true || d.tagName);
    if (!decl) continue;
    const modFile = join(base, mod.path);
    const component = components.find((c) => inside(c.dir, modFile));
    if (component && !result[component.key]) result[component.key] = apiFromDeclaration(decl);
  }
  return result;
}

const analyzers = new Map<string, ChildProcess>();

/**
 * `metadata.cemAnalyze`: keeps the manifest up to date while `showdeck dev` runs, with the
 * project's own `@custom-elements-manifest/analyzer` in watch mode.
 */
export function startCemAnalyzer(request: ApiRequest, log: (msg: string) => void): void {
  const settings = request.product.metadata.cemAnalyze;
  const file = cemPath(request);
  if (request.command !== 'serve' || settings === false || !file || analyzers.has(file)) return;
  let bin: string;
  try {
    const require = createRequire(join(request.root, 'package.json'));
    const pkgJson = require.resolve('@custom-elements-manifest/analyzer/package.json');
    bin = join(dirname(pkgJson), 'cem.js');
    if (!existsSync(bin)) bin = join(dirname(pkgJson), 'index.js');
  } catch {
    log(
      'Showdeck: metadata.cemAnalyze is on, but @custom-elements-manifest/analyzer is not installed in this project.',
    );
    analyzers.set(file, undefined as unknown as ChildProcess);
    return;
  }
  const args = [
    bin,
    'analyze',
    '--watch',
    '--outdir',
    relative(request.root, dirname(file)) || '.',
  ];
  for (const glob of settings.globs) args.push('--globs', glob);
  const child = spawn(process.execPath, args, { cwd: request.root, stdio: 'ignore' });
  analyzers.set(file, child);
  const stop = () => child.kill();
  process.once('exit', stop);
  child.once('exit', () => {
    process.off('exit', stop);
  });
}
