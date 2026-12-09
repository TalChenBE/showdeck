import { describe, expect, it } from 'vitest';
import { docsHeadings, slugify } from '../src/index.ts';

describe('slugify', () => {
  it('makes heading ids', () => {
    expect(slugify('When to use')).toBe('when-to-use');
    expect(slugify('  Do & don’t!  ')).toBe('do-don-t');
    expect(slugify('Café déjà vu')).toBe('cafe-deja-vu');
    expect(slugify('מתי להשתמש')).toBe('מתי-להשתמש');
  });
});

describe('docsHeadings', () => {
  it('reads ## and ### outside frontmatter and code fences', () => {
    const mdx = [
      '---',
      'title: X',
      '---',
      '# Title',
      '## When to use',
      '```md',
      '## Not a heading',
      '```',
      '### The `size` prop',
      '#### Too deep',
      '## [Linked](http://x) ##',
    ].join('\n');
    expect(docsHeadings(mdx)).toEqual([
      { depth: 2, text: 'When to use', id: 'when-to-use' },
      { depth: 3, text: 'The size prop', id: 'the-size-prop' },
      { depth: 2, text: 'Linked', id: 'linked' },
    ]);
  });
});
