import { Badge } from '../../atoms/Badge/Badge';
import { Icon, type IconName } from '../../atoms/Icon/Icon';
import './SideNav.css';

export interface SideNavItem {
  label: string;
  href: string;
  icon: IconName;
  /** A count shown as a badge, e.g. unread items. */
  count?: number;
  current?: boolean;
}

export interface SideNavProps {
  items: SideNavItem[];
  /** A title above the list. */
  heading?: string;
  /** Read by screen readers as the navigation's name. */
  label?: string;
}

/** Icon + text + Badge, repeated: the main navigation of an app. */
export function SideNav({ items, heading, label = 'Sections' }: SideNavProps) {
  return (
    <nav className="vl-side-nav" aria-label={label}>
      {heading && <p className="vl-side-nav__heading">{heading}</p>}
      <ul className="vl-side-nav__list">
        {items.map((item) => (
          <li key={item.href}>
            <a
              href={item.href}
              className="vl-side-nav__link vl-focusable"
              aria-current={item.current ? 'page' : undefined}
            >
              <Icon name={item.icon} size={18} />
              <span className="vl-side-nav__label">{item.label}</span>
              {item.count !== undefined && item.count > 0 && (
                <Badge tone={item.current ? 'brand' : 'neutral'}>{item.count}</Badge>
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
