/**
 * @showdeck/live. Entry points by document:
 * - `@showdeck/live/runtime`: the live runner (preview document): transpile and evaluate.
 * - `@showdeck/live/editor`: CodeMirror (shell document, loaded on the first Edit).
 * - `@showdeck/live/share`: share links (shell document).
 */
export type { LiveRegistry } from './runtime.ts';
export type { LiveEditor, EditorOptions } from './editor.ts';
export type { SharedCode } from './share.ts';
