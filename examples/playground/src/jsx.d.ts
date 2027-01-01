/** Lets React code use Valence's custom elements with type checking. Ships with the library. */
import type { DetailedHTMLProps, HTMLAttributes, Ref } from 'react';
import type { VlRating } from './components/Rating/vl-rating';

type ElementProps<Attrs> = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & Attrs;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'vl-rating': ElementProps<{
        value?: number | undefined;
        max?: number | undefined;
        readonly?: boolean | undefined;
        ref?: Ref<VlRating>;
      }>;
    }
  }
}
