import type { ReactNode } from 'react';
import { Button } from '../../atoms/Button/Button';
import { Icon, type IconName } from '../../atoms/Icon/Icon';
import './Alert.css';

export interface AlertProps {
  /** Color and icon, by meaning. Danger and warning are announced right away. */
  tone?: 'info' | 'success' | 'warning' | 'danger';
  /** What happened, in a few words. */
  title: string;
  /** What to do next. */
  children?: ReactNode;
  /** An action, e.g. a Button. */
  action?: ReactNode;
  /** Shows a close button and is called when it is pressed. */
  onDismiss?: () => void;
}

const ICONS: Record<NonNullable<AlertProps['tone']>, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'warning',
  danger: 'warning',
};

/** Icon + text + Button: a message about the page or a task, shown inline. */
export function Alert({ tone = 'info', title, children, action, onDismiss }: AlertProps) {
  const urgent = tone === 'danger' || tone === 'warning';
  return (
    <div className={`vl-alert vl-alert--${tone}`} role={urgent ? 'alert' : 'status'}>
      <span className="vl-alert__icon">
        <Icon name={ICONS[tone]} size={20} />
      </span>
      <div className="vl-alert__body">
        <p className="vl-alert__title">{title}</p>
        {children !== undefined && <div className="vl-alert__text">{children}</div>}
        {action && <div className="vl-alert__action">{action}</div>}
      </div>
      {onDismiss && (
        <Button variant="ghost" size="sm" icon="x" aria-label="Dismiss" onClick={onDismiss} />
      )}
    </div>
  );
}
