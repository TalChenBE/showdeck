/**
 * Reads `export const meta` and `export const controls` from a deck (or a `*.meta.ts` sidecar),
 * and `export const decks` from a folder's `decks.meta.ts`, without running them. Both must be plain object literals; anything else is an error that names
 * the file, the export, the property and what to write instead.
 */
import ts from 'typescript';

export const STATIC_EXPORTS = ['meta', 'controls', 'decks'] as const;
export type StaticExportName = (typeof STATIC_EXPORTS)[number];

export class StaticMetaError extends Error {
  readonly file: string;
  readonly exportName: string;
  readonly path: string;
  readonly problem: string;

  constructor(file: string, exportName: string, path: string, problem: string) {
    super(
      `${file}: \`export const ${exportName}\` must be a plain object literal.\n` +
        `  ${path}: ${problem}\n` +
        `  Write the value inline (strings, numbers, booleans, null, arrays and objects; \`as const\` and \`satisfies\` are fine). ` +
        `See "meta and controls must be plain object literals" in the @showdeckjs/core README.`,
    );
    this.name = 'StaticMetaError';
    this.file = file;
    this.exportName = exportName;
    this.path = path;
    this.problem = problem;
  }
}

function unwrap(node: ts.Expression): ts.Expression {
  let n = node;
  for (;;) {
    if (ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isTypeAssertionExpression(n))
      n = n.expression;
    else if (ts.isParenthesizedExpression(n)) n = n.expression;
    else return n;
  }
}

function describe(node: ts.Node, sf: ts.SourceFile): string {
  const text = node.getText(sf).replace(/\s+/g, ' ');
  return text.length > 40 ? `${text.slice(0, 37)}...` : text;
}

function propertyName(name: ts.PropertyName): string | undefined {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name))
    return name.text;
  if (ts.isNoSubstitutionTemplateLiteral(name)) return name.text;
  return undefined;
}

function evaluate(
  node: ts.Expression,
  sf: ts.SourceFile,
  fail: (path: string, problem: string) => never,
  path: string,
): unknown {
  const n = unwrap(node);
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isNumericLiteral(n)) return Number(n.text);
  if (
    ts.isPrefixUnaryExpression(n) &&
    n.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(n.operand)
  ) {
    return -Number(n.operand.text);
  }
  if (n.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (n.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (n.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isIdentifier(n) && n.text === 'undefined') return undefined;

  if (ts.isArrayLiteralExpression(n)) {
    return n.elements.map((el, i) => {
      if (ts.isSpreadElement(el))
        fail(`${path}[${String(i)}]`, `spread (\`${describe(el, sf)}\`) is not allowed`);
      return evaluate(el, sf, fail, `${path}[${String(i)}]`);
    });
  }

  if (ts.isObjectLiteralExpression(n)) {
    const out: Record<string, unknown> = {};
    for (const prop of n.properties) {
      if (ts.isSpreadAssignment(prop)) {
        fail(
          path,
          `spread (\`${describe(prop, sf)}\`) is not allowed; list the properties instead`,
        );
      }
      if (ts.isShorthandPropertyAssignment(prop)) {
        fail(
          `${path}.${prop.name.text}`,
          `shorthand property refers to the variable \`${prop.name.text}\`; write \`${prop.name.text}: <value>\` inline`,
        );
      }
      if (!ts.isPropertyAssignment(prop)) {
        fail(path, `\`${describe(prop, sf)}\` is not allowed; only \`key: value\` properties are`);
      }
      const key = propertyName(prop.name);
      if (key === undefined)
        fail(path, `computed key \`${describe(prop.name, sf)}\` is not allowed`);
      const value = evaluate(prop.initializer, sf, fail, `${path}.${key}`);
      if (value !== undefined) out[key] = value;
    }
    return out;
  }

  if (ts.isTemplateExpression(n))
    fail(path, `template string with \`\${…}\` is not allowed; use a plain string`);
  if (ts.isIdentifier(n)) fail(path, `\`${n.text}\` is a variable; write its value inline`);
  if (ts.isPropertyAccessExpression(n))
    fail(path, `\`${describe(n, sf)}\` reads another value; write the value inline`);
  if (ts.isCallExpression(n) || ts.isNewExpression(n))
    fail(path, `\`${describe(n, sf)}\` is a function call; write the result inline`);
  return fail(path, `\`${describe(n, sf)}\` is not a literal value`);
}

export type StaticExports = Partial<Record<StaticExportName, unknown>>;

/**
 * Extracts the static exports from source text. `file` is only used in error messages.
 * Throws `StaticMetaError` when an export exists but is not a plain literal.
 */
export function readStaticExports(
  source: string,
  file: string,
  names: readonly StaticExportName[] = ['meta', 'controls'],
): StaticExports {
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind);
  const result: StaticExports = {};
  const wanted = new Set<string>(names);

  for (const stmt of sf.statements) {
    if (
      ts.isVariableStatement(stmt) &&
      stmt.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      for (const decl of stmt.declarationList.declarations) {
        if (!ts.isIdentifier(decl.name) || !wanted.has(decl.name.text)) continue;
        const name = decl.name.text as StaticExportName;
        const fail = (path: string, problem: string): never => {
          throw new StaticMetaError(file, name, path, problem);
        };
        if ((stmt.declarationList.flags & ts.NodeFlags.Const) === 0)
          fail(name, 'declare it with `const`');
        if (!decl.initializer) fail(name, 'it has no value');
        const init = unwrap(decl.initializer as ts.Expression);
        if (!ts.isObjectLiteralExpression(init))
          fail(name, `the value \`${describe(init, sf)}\` is not an object literal`);
        result[name] = evaluate(init, sf, fail, name);
      }
    }
    // `export { meta }` / `export { x as meta }` cannot be read statically.
    if (ts.isExportDeclaration(stmt) && stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
      for (const spec of stmt.exportClause.elements) {
        if (wanted.has(spec.name.text)) {
          throw new StaticMetaError(
            file,
            spec.name.text,
            spec.name.text,
            '`export { … }` is not supported; write `export const ' + spec.name.text + ' = { … }`',
          );
        }
      }
    }
  }
  return result;
}
