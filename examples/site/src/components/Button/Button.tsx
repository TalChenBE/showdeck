import type { ReactNode } from 'react';
import './Button.css';

export interface ButtonProps {
  /** How much the button stands out. Use one `primary` per view. */
  variant?: 'primary' | 'secondary' | 'ghost';
  /** Height and padding. */
  size?: 'small' | 'medium' | 'large';
  /** Shows a spinner and ignores clicks, for actions that take a moment. */
  loading?: boolean;
  /** Can't be clicked. Prefer explaining why over disabling. */
  disabled?: boolean;
  /** Called when the button is clicked. */
  onClick?: () => void;
  /** The label: a verb, like "Save changes". */
  children: ReactNode;
}

/** A button that starts an action. */
export function Button({
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  onClick,
  children,
}: ButtonProps) {
  return (
    <button
      type="button"
      className={`spark-button spark-button--${variant} spark-button--${size}`}
      disabled={disabled}
      aria-busy={loading || undefined}
      onClick={loading ? undefined : onClick}
    >
      {loading ? <span className="spark-button__spinner" aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}
