/**
 * The live transform: edited source in, the module the renderer expects out. SVG needs no
 * compiling, so the edited text is the module. With this, every SVG deck gets an Edit button.
 */
import type { LiveTransform } from 'showdeck/runtime';

const transform: LiveTransform = (code) => Promise.resolve({ default: code });

export default transform;
