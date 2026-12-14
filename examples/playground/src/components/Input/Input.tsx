import type { InputHTMLAttributes } from 'react';
import './Input.css';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Draws the error style and sets `aria-invalid`. Say what is wrong next to it. */
  invalid?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/** A one-line text box. Give it a label: on its own, or inside a `FormField`. */
export function Input({ invalid = false, size = 'md', className, ...rest }: InputProps) {
  return (
    <input
      className={`vl-input vl-focusable vl-input--${size}${className ? ` ${className}` : ''}`}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}
