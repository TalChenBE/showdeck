/**
 * @showdeckjs/live. Entry points by document:
 * - `@showdeckjs/live/runtime`: the live runner (preview document): transpile and evaluate.
 * - `@showdeckjs/live/editor`: CodeMirror (shell document, loaded on the first Edit).
 * - `@showdeckjs/live/share`: share links (shell document).
 */
export type { LiveRegistry } from './runtime.ts';
export type { LiveEditor, EditorOptions } from './editor.ts';
export type { SharedCode } from './share.ts';
