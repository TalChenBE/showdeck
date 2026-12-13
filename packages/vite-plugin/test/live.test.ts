import { describe, expect, it } from 'vitest';
import { relativeSpecifiers } from '../src/live.ts';

describe('relativeSpecifiers', () => {
  it('finds static, side-effect, dynamic, re-export and script src imports', () => {
    const source = [
      `import { Button } from '../Button';`,
      `import type { T } from "./types";`,
      `import './side.css';`,
      `const lazy = import('./lazy.ts');`,
      `export { x } from './x.ts';`,
      `<script type="module" src="./el.ts"></script>`,
      `import react from 'react';`,
      `import { Button as B } from '../Button';`,
    ].join('\n');
    expect(relativeSpecifiers(source)).toEqual([
      '../Button',
      './types',
      './side.css',
      './lazy.ts',
      './x.ts',
      './el.ts',
    ]);
  });
});
