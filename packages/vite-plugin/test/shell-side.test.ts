import { describe, expect, it } from 'vitest';
import {
  hasShellQuery,
  isBareImport,
  looksLikeCommonJs,
  withShellQuery,
  withoutShellQuery,
} from '../src/shell-side.ts';

describe('shell query', () => {
  it('adds, detects and removes the query', () => {
    expect(withShellQuery('/a/ui.tsx')).toBe('/a/ui.tsx?showdeck-shell');
    expect(withShellQuery('/a/x.css?inline')).toBe('/a/x.css?inline&showdeck-shell');
    expect(withShellQuery('/a/ui.tsx?showdeck-shell')).toBe('/a/ui.tsx?showdeck-shell');
    expect(hasShellQuery('/a/x.css?inline&showdeck-shell')).toBe(true);
    expect(hasShellQuery('/a/x?showdeck-shellfish')).toBe(false);
    expect(withoutShellQuery('/a/ui.tsx?showdeck-shell')).toBe('/a/ui.tsx');
    expect(withoutShellQuery('/a/x.css?inline&showdeck-shell')).toBe('/a/x.css?inline');
    expect(withoutShellQuery('/a/x.css?showdeck-shell&inline')).toBe('/a/x.css?inline');
  });

  it('tells bare imports from paths', () => {
    expect(isBareImport('react')).toBe(true);
    expect(isBareImport('@org/ds/button')).toBe(true);
    expect(isBareImport('./x')).toBe(false);
    expect(isBareImport('/abs/x')).toBe(false);
    expect(isBareImport('C:/x')).toBe(false);
    expect(isBareImport('virtual:showdeck/ui')).toBe(false);
  });

  it('spots CommonJS', () => {
    expect(looksLikeCommonJs("const R = require('react');\nexports.A = 1;")).toBe(true);
    expect(looksLikeCommonJs("import R from 'react';\nexport const A = 1;")).toBe(false);
    expect(looksLikeCommonJs('export default function x() { return require; }')).toBe(false);
  });
});
