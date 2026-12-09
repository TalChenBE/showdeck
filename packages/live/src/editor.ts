/**
 * The live editor (shell document): CodeMirror 6, colored with the shell's --sd-* tokens so it
 * follows the light and dark themes.
 */
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import {
  HighlightStyle,
  bracketMatching,
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language';
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { EditorState, type Extension } from '@codemirror/state';
import {
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { tags as t } from '@lezer/highlight';

export interface LiveEditor {
  getValue(): string;
  setValue(code: string): void;
  /** Marks an error at a 1-based line and column; `undefined` clears the marks. */
  setError(error: { message: string; line?: number; column?: number } | undefined): void;
  focus(): void;
  destroy(): void;
}

export interface EditorOptions {
  code: string;
  /** The deck kind's language: `tsx`, `ts`, `html`, … */
  language: string;
  /** Accessible name of the editor. */
  label: string;
  onChange: (code: string) => void;
}

const theme = EditorView.theme({
  '&': {
    backgroundColor: 'var(--sd-color-code-bg)',
    color: 'var(--sd-color-text)',
    fontSize: 'var(--sd-font-size-sm)',
    borderRadius: 'var(--sd-radius-md)',
  },
  '&.cm-focused': { outline: '2px solid var(--sd-color-focus)', outlineOffset: '2px' },
  '.cm-content': { fontFamily: 'var(--sd-font-mono)', caretColor: 'var(--sd-color-text)' },
  '.cm-scroller': { fontFamily: 'var(--sd-font-mono)', lineHeight: '1.55' },
  '.cm-gutters': {
    backgroundColor: 'var(--sd-color-code-bg)',
    color: 'var(--sd-color-muted)',
    borderInlineEnd: '1px solid var(--sd-color-border)',
  },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'var(--sd-color-surface)' },
  '.cm-cursor': { borderInlineStartColor: 'var(--sd-color-text)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
    backgroundColor: 'var(--sd-color-info-bg)',
  },
  '.cm-tooltip': {
    backgroundColor: 'var(--sd-color-surface-raised)',
    color: 'var(--sd-color-text)',
    border: '1px solid var(--sd-color-border)',
  },
});

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.modifier], color: 'var(--sd-color-accent)' },
  { tag: [t.string, t.special(t.string), t.attributeValue], color: 'var(--sd-color-success)' },
  { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--sd-color-warning)' },
  { tag: [t.comment], color: 'var(--sd-color-muted)', fontStyle: 'italic' },
  { tag: [t.tagName, t.typeName, t.className], color: 'var(--sd-color-danger)' },
  { tag: [t.attributeName, t.propertyName], color: 'var(--sd-color-info)' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: 'var(--sd-color-info)' },
]);

function languageFor(language: string): Extension {
  if (language === 'html') return html();
  return javascript({
    typescript: language.startsWith('ts'),
    jsx: language.endsWith('x'),
  });
}

function offsetOf(state: EditorState, line: number | undefined, column: number | undefined) {
  if (line === undefined) return 0;
  const l = state.doc.line(Math.min(Math.max(line, 1), state.doc.lines));
  return Math.min(l.from + Math.max((column ?? 1) - 1, 0), l.to);
}

export function createEditor(parent: HTMLElement, options: EditorOptions): LiveEditor {
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: options.code,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        drawSelection(),
        history(),
        indentOnInput(),
        bracketMatching(),
        lintGutter(),
        // Tab indents; Escape then Tab leaves the editor (CodeMirror's focus-trap escape).
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        syntaxHighlighting(highlight),
        languageFor(options.language),
        theme,
        EditorView.contentAttributes.of({ 'aria-label': options.label }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) options.onChange(update.state.doc.toString());
        }),
      ],
    }),
  });

  return {
    getValue: () => view.state.doc.toString(),
    setValue(code) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } });
    },
    setError(error) {
      const diagnostics: Diagnostic[] = [];
      if (error) {
        const from = offsetOf(view.state, error.line, error.column);
        const to = Math.min(from + 1, view.state.doc.length);
        diagnostics.push({ from, to, severity: 'error', message: error.message });
      }
      view.dispatch(setDiagnostics(view.state, diagnostics));
    },
    focus: () => {
      view.focus();
    },
    destroy: () => {
      view.destroy();
    },
  };
}
