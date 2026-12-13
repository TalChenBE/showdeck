import { describe, expect, it } from 'vitest';
import {
  htmlDeckModule,
  htmlDeckScript,
  htmlScriptIndex,
  isHtmlDeckModuleId,
  splitHtmlDeck,
} from '../src/html-deck.ts';

const deck = `<demo-x id="a"></demo-x>
<script type="module">
  import { f } from './_fixtures.ts';
  f();
</script>
<script>window.classic = 1;</script>
<script type='module' src="./setup.ts"></script>
<script type=module>console.log(2)</script>`;

describe('html decks', () => {
  it('splits module scripts out of the markup, in order, and keeps classic scripts', () => {
    const { html, scripts } = splitHtmlDeck(deck);
    expect(html).toBe('<demo-x id="a"></demo-x>\n\n<script>window.classic = 1;</script>');
    expect(scripts).toEqual([
      { inline: "\n  import { f } from './_fixtures.ts';\n  f();\n" },
      { src: './setup.ts' },
      { inline: 'console.log(2)' },
    ]);
  });

  it('generates a module with lazy script imports', () => {
    const code = htmlDeckModule(deck, '/p/Range.decks.html');
    expect(code).toContain('export const html = "<demo-x id=\\"a\\"></demo-x>');
    expect(code).toContain('() => import("/p/Range.decks.html?showdeck-script=0&lang.js")');
    expect(code).toContain('() => import("./setup.ts")');
    expect(code).toContain('() => import("/p/Range.decks.html?showdeck-script=2&lang.js")');
  });

  it('serves one inline script by index and recognizes ids', () => {
    expect(htmlDeckScript(deck, 2, 'x')).toBe('console.log(2)');
    expect(() => htmlDeckScript(deck, 1, 'x.decks.html')).toThrow(/no inline module script #1/);
    expect(htmlScriptIndex('/p/Range.decks.html?showdeck-script=3&lang.js')).toBe(3);
    expect(htmlScriptIndex('/p/other.html?showdeck-script=3')).toBeUndefined();
    expect(isHtmlDeckModuleId('/p/Range.decks.html?showdeck-deck&lang.js')).toBe(true);
    expect(isHtmlDeckModuleId('/p/Range.decks.html?raw')).toBe(false);
  });
});
