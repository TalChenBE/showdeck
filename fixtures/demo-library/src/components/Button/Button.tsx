import type { ReactNode } from 'react';
import './Button.css';

export interface ButtonProps {
  /** Visual style. */
  variant?: 'primary' | 'secondary' | 'ghost';
  /** Size of the button. */
  size?: 'sm' | 'md' | 'lg';
  /** Disables the button. */
  disabled?: boolean;
  /** Button type attribute. */
  type?: 'button' | 'submit' | 'reset';
  /** Called when the button is clicked. */
  onClick?: () => void;
  /** Button label. */
  children: ReactNode;
}

/** A button for primary and secondary actions. */
export function Button({
  variant = 'primary',
  size = 'md',
  disabled = false,
  type = 'button',
  onClick,
  children,
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`demo-button demo-button--${variant} demo-button--${size}`}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
