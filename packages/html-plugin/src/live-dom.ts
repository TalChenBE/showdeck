/** Live editing of `.decks.ts`: TypeScript in, a module with a default render function out. */
import type { LiveTransform } from '@showdeckjs/core';

const transform: LiveTransform = (code, tools) =>
  tools.evaluate(tools.transpile(code, { typescript: true }));

export default transform;
