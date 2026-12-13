import { useState, version } from 'react';
import type { ShowdeckUIAdapter } from 'showdeck';
import { Counter } from '../src/components/Counter/Counter';

/** Overrides one component: proves user code with hooks runs on the shell's React. */
const ui: ShowdeckUIAdapter = {
  Badge: ({ children }) => {
    const [label] = useState(() => `shell React ${version}`);
    return (
      <span data-custom-badge={version} title={label}>
        {children} <Counter start={1} />
      </span>
    );
  },
};

export default ui;
