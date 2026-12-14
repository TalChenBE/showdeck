import type { ReactNode } from 'react';
import './Badge.css';

export type Tone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger';

export interface BadgeProps {
  /** Color, by meaning. */
  tone?: Tone;
  /** A strong filled style, for the one badge that must stand out. */
  solid?: boolean;
  /** Shows a dot before the text, for live states like "Online". */
  dot?: boolean;
  /** One or two words. */
  children: ReactNode;
}

/** A short label for a status, a category or a count. */
export function Badge({ tone = 'neutral', solid = false, dot = false, children }: BadgeProps) {
  return (
    <span className={`vl-badge vl-badge--${tone}${solid ? ' vl-badge--solid' : ''}`}>
      {dot && <span className="vl-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}
