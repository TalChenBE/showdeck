/**
 * Component APIs for React components, from react-docgen-typescript with the product's tsconfig.
 * Node only. One TypeScript program per product, cached until a source file changes.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import ts from 'typescript';
import { withCompilerOptions, type ComponentDoc, type PropItem } from 'react-docgen-typescript';
import type {
  ApiComponent,
  ApiMember,
  ApiRequest,
  ApiResult,
  ComponentApi,
} from '@showdeckjs/core';

const SOURCE = /\.(?:tsx|ts|jsx|js|mts|mjs)$/;
const JSX_FILE = /\.(?:tsx|jsx)$/;

function compilerOptions(tsconfig: string | undefined): ts.CompilerOptions {
  const defaults: ts.CompilerOptions = {
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    allowImportingTsExtensions: true,
    noEmit: true,
    skipLibCheck: true,
  };
  if (!tsconfig || !existsSync(tsconfig)) return defaults;
  const read = ts.readConfigFile(tsconfig, (f) => ts.sys.readFile(f));
  if (read.error) return defaults;
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, dirname(tsconfig));
  return { ...parsed.options, noEmit: true };
}

const pascal = (s: string) =>
  s.replace(/(^|[-_\s]+)([a-zA-Z\d])/g, (_, __: string, c: string) => c.toUpperCase());

function member(prop: PropItem): ApiMember {
  const type = prop.type.raw ?? prop.type.name;
  const m: ApiMember = { name: prop.name, kind: 'prop', type };
  const value = (prop.defaultValue as { value?: unknown } | null | undefined)?.value;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    m.default = String(value);
  if (prop.description) m.description = prop.description;
  if (prop.required) m.required = true;
  return m;
}

function fromDoc(doc: ComponentDoc): ComponentApi {
  return {
    exportName: doc.displayName,
    members: Object.values(doc.props).map(member),
    events: [],
    slots: [],
    cssParts: [],
    cssProperties: [],
  };
}

/** The doc that documents the folder: named after it, else after its file, else the first. */
function pick(component: ApiComponent, docs: ComponentDoc[]): ComponentDoc | undefined {
  const names = [pascal(component.id), basename(component.dir)];
  return (
    docs.find((d) => names.includes(d.displayName)) ??
    docs.find((d) => names.includes(basename(d.filePath).replace(SOURCE, ''))) ??
    docs[0]
  );
}

const cache = new Map<string, { hash: string; result: ApiResult }>();

export function extractReactApis(request: ApiRequest): ApiResult {
  const tsconfig =
    request.product.metadata.tsconfig ??
    (existsSync(join(request.root, 'tsconfig.json'))
      ? join(request.root, 'tsconfig.json')
      : undefined);
  // React components live in JSX files; .ts files are helpers or other frameworks (a Web
  // Component class would otherwise pass for a component without props).
  const files = request.components.flatMap((c) => c.files.filter((f) => JSX_FILE.test(f)));
  const hash = createHash('sha1');
  hash.update(tsconfig ? readFileSync(tsconfig, 'utf8') : '');
  for (const f of files) hash.update(f).update(existsSync(f) ? readFileSync(f) : '');
  const digest = hash.digest('hex');
  const cacheKey = `${request.root}:${request.product.id}`;
  const cached = cache.get(cacheKey);
  if (cached?.hash === digest) return cached.result;

  const result: ApiResult = {};
  if (files.length > 0) {
    const options = compilerOptions(tsconfig);
    const program = ts.createProgram(files, options);
    const parser = withCompilerOptions(options, {
      savePropValueAsString: true,
      shouldRemoveUndefinedFromOptional: true,
      // Props inherited from DOM and library types would bury the component's own.
      propFilter: (prop) => !prop.parent?.fileName.includes('/node_modules/'),
    });
    const docs = parser.parseWithProgramProvider(files, () => program);
    for (const c of request.components) {
      const own = docs.filter((d) => c.files.includes(d.filePath));
      const doc = pick(c, own);
      if (doc) result[c.key] = fromDoc(doc);
    }
  }
  cache.set(cacheKey, { hash: digest, result });
  return result;
}
