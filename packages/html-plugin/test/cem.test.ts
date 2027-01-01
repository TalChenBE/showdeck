// @vitest-environment node
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ApiRequest } from '@showdeckjs/core';
import { extractCemApis } from '../src/cem.ts';

const fixture = join(import.meta.dirname, '../../../fixtures/demo-library');

function request(root: string, cem: string | undefined, dirs: Record<string, string>): ApiRequest {
  return {
    root,
    command: 'build',
    product: {
      id: 'demo',
      name: 'Demo',
      content: [],
      metadata: { cemAnalyze: false, ...(cem ? { cem } : {}) },
    },
    components: Object.entries(dirs).map(([id, dir]) => ({
      key: `demo/${id}`,
      id,
      dir: join(root, dir),
      files: [],
    })),
  };
}

describe('extractCemApis', () => {
  const apis = extractCemApis(
    request(fixture, join(fixture, 'custom-elements.json'), {
      toggle: 'src/components/Toggle',
      'date-input': 'src/components/DateInput',
      button: 'src/components/Button',
    }),
  );

  it('matches components by the module inside their folder', () => {
    expect(Object.keys(apis).sort()).toEqual(['demo/date-input', 'demo/toggle']);
  });

  it('normalizes attributes, property-only fields, events, slots and CSS', () => {
    const api = apis['demo/date-input'];
    expect(api?.tagName).toBe('demo-date-input');
    expect(api?.members.map((m) => `${m.kind}:${m.name}:${m.type}`)).toEqual([
      'attribute:value:string',
      'attribute:min:string',
      'attribute:max:string',
      'attribute:locale:string',
      'attribute:disabled:boolean',
      'property:valueAsDate:Date | null',
    ]);
    expect(api?.events).toEqual([
      {
        name: 'date-change',
        description:
          "Fired when the user picks a date. `detail: { value: string }` (ISO `yyyy-mm-dd`, or `''`).",
      },
    ]);
    expect(api?.slots).toEqual([
      { name: 'label', description: 'The field label. Defaults to "Date".' },
    ]);
    expect(api?.cssParts.map((p) => p.name)).toEqual(['label', 'input', 'formatted']);
    expect(apis['demo/toggle']?.cssProperties).toEqual([
      { name: '--demo-color-brand', description: 'Track color when on.' },
    ]);
  });

  it('falls back to package.json "customElements"', () => {
    const root = mkdtempSync(join(tmpdir(), 'sd-cem-'));
    writeFileSync(join(root, 'package.json'), JSON.stringify({ customElements: 'cem.json' }));
    writeFileSync(
      join(root, 'cem.json'),
      JSON.stringify({
        modules: [
          {
            path: 'src/x/x-el.js',
            declarations: [{ kind: 'class', tagName: 'x-el', customElement: true }],
          },
        ],
      }),
    );
    const result = extractCemApis(request(root, undefined, { x: 'src/x' }));
    expect(result['demo/x']?.tagName).toBe('x-el');
  });

  it('returns nothing without a manifest', () => {
    expect(extractCemApis(request('/nowhere', undefined, { x: 'src/x' }))).toEqual({});
  });
});
