import type { ReactNode } from 'react';
import './DashboardTemplate.css';

export interface DashboardTemplateProps {
  /** Across the top, usually the Header organism. */
  header: ReactNode;
  /** Down the side, usually SideNav. Hidden on narrow screens. */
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
  return (
    <div className="vl-dashboard">
      <div className="vl-dashboard__header">{header}</div>
      <aside className="vl-dashboard__nav">{nav}</aside>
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
