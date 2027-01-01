/** Live editing of `.decks.tsx`: TypeScript and JSX in, a module with a default component out. */
import type { LiveTransform } from '@showdeckjs/core';

const transform: LiveTransform = (code, tools) =>
  tools.evaluate(tools.transpile(code, { typescript: true, jsx: true }));

export default transform;
