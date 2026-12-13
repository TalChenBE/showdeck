import type { ReactNode } from 'react';
import './Badge.css';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface BadgeProps {
  /** Color, by meaning. */
  tone?: Tone;
  /** Filled background instead of an outline. */
  solid?: boolean;
  /** Badge text. Keep it to one or two words. */
  children: ReactNode;
}

/** A short label for a status or a count. */
export function Badge({ tone = 'neutral', solid = false, children }: BadgeProps) {
  const className = `acme-badge acme-badge--${tone}${solid ? ' acme-badge--solid' : ''}`;
  return (
    <span className={className}>
      <span>{children}</span>
    </span>
  );
}
