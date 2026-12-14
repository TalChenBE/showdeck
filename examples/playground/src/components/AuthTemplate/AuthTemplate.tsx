import type { ReactNode } from 'react';
import './AuthTemplate.css';

export interface AuthTemplateProps {
  /** The brand panel: a quote, a picture, what's new. Hidden on narrow screens. */
  aside: ReactNode;
  /** The form. */
  children: ReactNode;
  /** Small print under the form: terms, a language picker. */
  footer?: ReactNode;
}

/**
 * The layout of every sign-in, sign-up and reset page: a brand panel and a form, side by side.
 * A template is structure only: it decides *where* things go, the page decides *what*.
 */
export function AuthTemplate({ aside, children, footer }: AuthTemplateProps) {
  return (
    <div className="vl-auth">
      <aside className="vl-auth__aside">{aside}</aside>
      <main className="vl-auth__main">
        <div className="vl-auth__content">{children}</div>
        {footer && <footer className="vl-auth__footer">{footer}</footer>}
      </main>
    </div>
  );
}
