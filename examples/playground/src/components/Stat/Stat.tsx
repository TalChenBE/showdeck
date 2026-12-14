import { Badge } from '../Badge/Badge';
import { Icon, type IconName } from '../Icon/Icon';
import './Stat.css';

export interface StatProps {
  /** What is measured. */
  label: string;
  /** The number, already formatted: "12,480", "$4.2k", "98%". */
  value: string;
  /** Change since the last period, in percent. Up is good unless `upIsBad`. */
  change?: number;
  /** For numbers where going up is bad, like errors or churn. */
  upIsBad?: boolean;
  icon?: IconName;
}

/** Icon + label + value + Badge: one number that matters. */
export function Stat({ label, value, change, upIsBad = false, icon }: StatProps) {
  const good = change === undefined || change === 0 ? undefined : change > 0 !== upIsBad;
  return (
    <div className="vl-stat">
      <div className="vl-stat__head">
        {icon && (
          <span className="vl-stat__icon">
            <Icon name={icon} size={18} />
          </span>
        )}
        <span className="vl-stat__label">{label}</span>
      </div>
      <div className="vl-stat__row">
        <span className="vl-stat__value">{value}</span>
        {change !== undefined && (
          <Badge tone={good === undefined ? 'neutral' : good ? 'success' : 'danger'}>
            <span aria-hidden="true">{change > 0 ? '↑' : change < 0 ? '↓' : '→'}</span>{' '}
            <span className="vl-visually-hidden">
              {change > 0 ? 'Up' : change < 0 ? 'Down' : 'No change,'}
            </span>{' '}
            {Math.abs(change)}%
            {good !== undefined && (
              <span className="vl-visually-hidden">, {good ? 'good' : 'bad'}</span>
            )}
          </Badge>
        )}
      </div>
    </div>
  );
}
