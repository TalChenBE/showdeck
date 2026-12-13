/** Lets React code use Spark's custom elements with type checking. */
import type { DetailedHTMLProps, HTMLAttributes, Ref } from 'react';
import type { SparkCounter } from './components/Counter/spark-counter.ts';

type ElementProps<Attrs> = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & Attrs;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'spark-counter': ElementProps<{
        value?: number | undefined;
        step?: number | undefined;
        min?: number | undefined;
        max?: number | undefined;
        ref?: Ref<SparkCounter>;
      }>;
    }
  }
}
