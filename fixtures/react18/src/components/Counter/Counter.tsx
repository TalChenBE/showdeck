import { useState, version } from 'react';
import styles from './Counter.module.css';

export interface CounterProps {
  start?: number;
}

/** A component with state, used by decks (React 18) and by the shell's UI adapter (React 19). */
export function Counter({ start = 0 }: CounterProps) {
  const [count, setCount] = useState(start);
  return (
    <button
      type="button"
      className={styles['counter']}
      data-react={version}
      onClick={() => {
        setCount((c) => c + 1);
      }}
    >
      Count: {count}
    </button>
  );
}
