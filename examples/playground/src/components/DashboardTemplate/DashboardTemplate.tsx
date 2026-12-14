import { useId, useState, type ReactNode } from 'react';
import { Button } from '../Button/Button';
import './DashboardTemplate.css';

export interface DashboardTemplateProps {
  /** Across the top, usually the Header organism. */
  header: ReactNode;
  /** Down the side, usually SideNav. On narrow screens, a Menu button shows it. */
  nav: ReactNode;
  /** The page title. */
  title: ReactNode;
  /** Buttons next to the title, for the page's own actions. */
  actions?: ReactNode;
  /** The page content. */
  children: ReactNode;
}

/** Header across the top, navigation down the side, the page in the middle. */
export function DashboardTemplate({
  header,
  nav,
  title,
  actions,
  children,
}: DashboardTemplateProps) {
  const navId = useId();
  const [navOpen, setNavOpen] = useState(false);
  return (
    <div className="vl-dashboard">
      <div className="vl-dashboard__header">{header}</div>
      <div className="vl-dashboard__bar">
        <Button
          variant="ghost"
          size="sm"
          icon={navOpen ? 'x' : 'menu'}
          aria-expanded={navOpen}
          aria-controls={navId}
          onClick={() => {
            setNavOpen((open) => !open);
          }}
        >
          Menu
        </Button>
      </div>
      <aside id={navId} className={`vl-dashboard__nav${navOpen ? ' vl-dashboard__nav--open' : ''}`}>
        {nav}
      </aside>
      <main className="vl-dashboard__main">
        <div className="vl-dashboard__title-row">
          <h1 className="vl-dashboard__title">{title}</h1>
          {actions && <div className="vl-dashboard__actions">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
}
