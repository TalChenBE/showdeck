import type { ReactNode } from 'react';
import './Card.css';

export interface CardProps {
  /** Card heading. */
  title: string;
  /** Adds a shadow to lift the card off the page. */
  elevated?: boolean;
  /** Actions shown at the end of the card. */
  footer?: ReactNode;
  /** Card body. */
  children?: ReactNode;
}

/** Groups related content and actions. */
export function Card({ title, elevated = false, footer, children }: CardProps) {
  return (
    <article className={`demo-card${elevated ? ' demo-card--elevated' : ''}`}>
      <h3 className="demo-card__title">{title}</h3>
      {children}
      {footer ? <footer className="demo-card__footer">{footer}</footer> : null}
    </article>
  );
}
