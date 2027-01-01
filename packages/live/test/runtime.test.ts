// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { LiveImportError, LiveSyntaxError } from '@showdeckjs/core';
import { createLiveTools, findImports, shimSource, transpile } from '../src/runtime.ts';

const dataUrl = (source: string) => `data:text/javascript,${encodeURIComponent(source)}`;

describe('transpile', () => {
  it('strips types and compiles JSX to the automatic runtime', () => {
    const out = transpile('const a: number = 1;\nexport default () => <b>{a}</b>;', {
      typescript: true,
      jsx: true,
    });
    expect(out).toContain('react/jsx-runtime');
    expect(out).not.toContain(': number');
  });

  it('reports syntax errors with their line and column', () => {
    let error: unknown;
    try {
      transpile('const a = 1;\nconst b = ;\n', { typescript: true });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(LiveSyntaxError);
    expect((error as LiveSyntaxError).line).toBe(2);
    expect((error as LiveSyntaxError).column).toBeGreaterThan(1);
  });
});

describe('imports', () => {
  it('finds static, re-export and literal dynamic imports', async () => {
    const code = `import a from 'x';\nexport { b } from './y';\nconst c = () => import('z');\nimport.meta.url;`;
    expect((await findImports(code)).map((i) => [i.specifier, i.dynamic])).toEqual([
      ['x', false],
      ['./y', false],
      ['z', true],
    ]);
  });

  it('re-exports a namespace, default included', () => {
    expect(shimSource('1:x', { default: 1, a: 2, 'not-ident': 3, then: 4 })).toBe(
      'const m = globalThis.__showdeckLive.get("1:x");\nexport default m.default;\nexport const { a } = m;',
    );
  });
});

describe('createLiveTools', () => {
  const tools = () =>
    createLiveTools(
      {
        modules: { lib: () => Promise.resolve({ default: 'D', greet: (n: string) => `hi ${n}` }) },
        relative: { './helper': () => Promise.resolve({ two: 2 }) },
      },
      { moduleUrl: dataUrl },
    );

  it('evaluates code whose imports resolve to the registry', async () => {
    const ns = await tools().evaluate(
      `import D, { greet } from 'lib';\nimport * as h from './helper';\nexport const out = greet(D) + h.two;\nexport const later = () => import('lib').then((m) => m.default);`,
    );
    expect(ns['out']).toBe('hi D2');
    expect(await (ns['later'] as () => Promise<string>)()).toBe('D');
  });

  it('rejects imports the editor does not provide, naming the allowed ones', async () => {
    await expect(tools().evaluate(`import x from 'left-pad';`)).rejects.toThrow(LiveImportError);
    await expect(tools().evaluate(`import x from 'left-pad';`)).rejects.toThrow(
      /Available: lib, \.\/helper/,
    );
  });
});
