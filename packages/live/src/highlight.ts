/**
 * Read-only syntax highlighting for code panels, with the same parsers as the live editor
 * (CodeMirror's Lezer grammars). Returns the code split into tokens with a style name, so the
 * caller can render them however it likes. Loaded lazily by the shell.
 */
import { htmlLanguage } from '@codemirror/lang-html';
import {
  javascriptLanguage,
  jsxLanguage,
  tsxLanguage,
  typescriptLanguage,
} from '@codemirror/lang-javascript';
import type { Language } from '@codemirror/language';
import { highlightTree, tagHighlighter, tags as t } from '@lezer/highlight';

/** The style of a token; `undefined` for plain text. */
export type TokenStyle =
  | 'keyword'
  | 'string'
  | 'number'
  | 'comment'
  | 'tag'
  | 'type'
  | 'attribute'
  | 'property'
  | 'function'
  | 'punctuation';

export interface Token {
  text: string;
  style?: TokenStyle;
}

const highlighter = tagHighlighter([
  { tag: [t.keyword, t.operatorKeyword, t.modifier, t.controlKeyword], class: 'keyword' },
  { tag: [t.string, t.special(t.string), t.attributeValue, t.regexp], class: 'string' },
  { tag: [t.number, t.bool, t.null, t.atom], class: 'number' },
  { tag: [t.comment, t.lineComment, t.blockComment], class: 'comment' },
  { tag: [t.tagName, t.angleBracket], class: 'tag' },
  { tag: [t.typeName, t.className, t.namespace], class: 'type' },
  { tag: [t.attributeName], class: 'attribute' },
  { tag: [t.propertyName, t.definition(t.propertyName)], class: 'property' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], class: 'function' },
  { tag: [t.punctuation, t.bracket, t.separator], class: 'punctuation' },
]);

/** The grammar for a language hint (`tsx`, `ts`, `jsx`, `js`, `json`, `html`), if any. */
function grammar(language: string | undefined): Language | undefined {
  switch (language) {
    case 'tsx':
      return tsxLanguage;
    case 'ts':
    case 'typescript':
      return typescriptLanguage;
    case 'jsx':
      return jsxLanguage;
    case 'js':
    case 'javascript':
    case 'mjs':
    case 'json':
      return javascriptLanguage;
    case 'html':
      return htmlLanguage;
    default:
      return undefined;
  }
}

/**
 * Splits `code` into tokens. Without a grammar for `language`, returns the code as one plain
 * token. The tokens' texts always join back to `code`.
 */
export function highlightCode(code: string, language: string | undefined): Token[] {
  const lang = grammar(language);
  if (!lang) return [{ text: code }];
  const tokens: Token[] = [];
  let at = 0;
  highlightTree(lang.parser.parse(code), highlighter, (from, to, classes) => {
    if (from > at) tokens.push({ text: code.slice(at, from) });
    // Nested tags give several classes ("tag punctuation"); the first is the most specific.
    tokens.push({ text: code.slice(from, to), style: classes.split(' ')[0] as TokenStyle });
    at = to;
  });
  if (at < code.length) tokens.push({ text: code.slice(at) });
  return tokens;
}
