import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from '../Icon/Icon';
import './Button.css';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** How much attention the button asks for. One `primary` per view. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  /** An icon before the text. */
  icon?: IconName;
  /** An icon after the text, e.g. `arrow-right` for "next". */
  iconEnd?: IconName;
  /** Shows a spinner and blocks clicks, keeping the button's width. */
  loading?: boolean;
  /** Fills the width of its container. */
  block?: boolean;
  /** The text. For an icon-only button, leave it out and set `aria-label`. */
  children?: ReactNode;
}

/** Starts an action. The most used atom in Valence. */
export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconEnd,
  loading = false,
  block = false,
  type = 'button',
  disabled,
  children,
  className,
  ...rest
}: ButtonProps) {
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18;
  const classes = [
    'vl-button',
    'vl-focusable',
    `vl-button--${variant}`,
    `vl-button--${size}`,
    block && 'vl-button--block',
    loading && 'vl-button--loading',
    children === undefined && 'vl-button--icon-only',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled === true || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <span className="vl-button__spinner" aria-hidden="true" />}
      <span className="vl-button__content">
        {icon && <Icon name={icon} size={iconSize} />}
        {children}
        {iconEnd && <Icon name={iconEnd} size={iconSize} />}
      </span>
    </button>
  );
}
