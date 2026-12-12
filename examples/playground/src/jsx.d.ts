/** Lets React code use Acme UI's custom elements with type checking. Ships with the library. */
import type { DetailedHTMLProps, HTMLAttributes, Ref } from 'react';
import type { AcmeRating } from './components/Rating/acme-rating';

type ElementProps<Attrs> = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & Attrs;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'acme-rating': ElementProps<{
        value?: number | undefined;
        max?: number | undefined;
        readonly?: boolean | undefined;
        ref?: Ref<AcmeRating>;
      }>;
    }
  }
}
