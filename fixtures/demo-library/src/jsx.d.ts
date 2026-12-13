/** Lets React decks use the library's custom elements with type checking. */
import type { DetailedHTMLProps, HTMLAttributes, Ref } from 'react';
import type { DemoToggle } from './components/Toggle/demo-toggle';

type ElementProps<Attrs> = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & Attrs;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'demo-toggle': ElementProps<{ checked?: boolean; disabled?: boolean; ref?: Ref<DemoToggle> }>;
      'demo-date-input': ElementProps<{
        value?: string;
        min?: string;
        max?: string;
        locale?: string;
        disabled?: boolean;
      }>;
    }
  }
}
