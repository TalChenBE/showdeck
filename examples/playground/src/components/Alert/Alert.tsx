import type { ReactNode } from 'react';
import './Alert.css';

export interface AlertProps {
  /** Color, by meaning. Danger and warning are announced right away by screen readers. */
  tone?: 'info' | 'success' | 'warning' | 'danger';
  /** Bold first line. */
  title: string;
  /** More detail under the title. */
  children?: ReactNode;
  /** Shows a close button and is called when it is pressed. */
  onDismiss?: () => void;
}

/** A message about the page or a task, shown inline. */
export function Alert({ tone = 'info', title, children, onDismiss }: AlertProps) {
  const urgent = tone === 'danger' || tone === 'warning';
  return (
    <div className={`acme-alert acme-alert--${tone}`} role={urgent ? 'alert' : 'status'}>
      <div className="acme-alert__body">
        <p className="acme-alert__title">{title}</p>
        {children !== undefined && <p className="acme-alert__text">{children}</p>}
      </div>
      {onDismiss && (
        <button
          type="button"
          className="acme-alert__close"
          aria-label="Dismiss"
          onClick={onDismiss}
        >
          ×
        </button>
      )}
    </div>
  );
}
