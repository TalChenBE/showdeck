import type { LabelHTMLAttributes, ReactNode } from 'react';
import './Label.css';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  /** Adds a marker (hidden from screen readers, which hear the input's `required`). */
  required?: boolean;
  children: ReactNode;
}

/** The name of a form control. Pair it with an input through `htmlFor`. */
export function Label({ required = false, children, className, ...rest }: LabelProps) {
  return (
    <label className={`vl-label${className ? ` ${className}` : ''}`} {...rest}>
      {children}
      {required && (
        <span className="vl-label__required" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}
