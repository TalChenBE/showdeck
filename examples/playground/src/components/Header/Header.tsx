import { useId, useState } from 'react';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { SearchField } from '../SearchField/SearchField';
import { Logo } from './Logo';
import './Header.css';

export interface HeaderLink {
  label: string;
  href: string;
  current?: boolean;
}

export interface HeaderProps {
  /** The product name next to the logo. */
  product?: string;
  links?: HeaderLink[];
  /** The signed-in person. Without one, a "Sign in" button shows. */
  user?: { name: string; src?: string };
  /** Unread notifications. Shows a dot on the bell. */
  notifications?: number;
  onSearch?: (query: string) => void;
}

/**
 * Logo + navigation + SearchField + Button + Avatar: the top bar of every Valence app. It reflows
 * by its own width (a container query), so it works in a sidebar layout or full width.
 */
export function Header({
  product = 'Valence',
  links = [],
  user,
  notifications = 0,
  onSearch,
}: HeaderProps) {
  const navId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="vl-header">
      <div className="vl-header__inner">
        <a className="vl-header__brand vl-focusable" href="#top">
          <Logo />
          <span>{product}</span>
        </a>
        {links.length > 0 && (
          <Button
            className="vl-header__menu"
            variant="ghost"
            icon={menuOpen ? 'x' : 'menu'}
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls={navId}
            onClick={() => {
              setMenuOpen((open) => !open);
            }}
          />
        )}
        {links.length > 0 && (
          <nav
            id={navId}
            className={`vl-header__nav${menuOpen ? ' vl-header__nav--open' : ''}`}
            aria-label="Main"
          >
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="vl-header__link vl-focusable"
                aria-current={link.current ? 'page' : undefined}
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}
        <div className="vl-header__search">
          <SearchField placeholder="Search…" {...(onSearch ? { onSearch } : {})} />
        </div>
        <div className="vl-header__actions">
          {user ? (
            <>
              <span className="vl-header__bell">
                <Button
                  variant="ghost"
                  icon="bell"
                  aria-label={
                    notifications > 0
                      ? `Notifications, ${String(notifications)} unread`
                      : 'Notifications'
                  }
                />
                {notifications > 0 && <span className="vl-header__dot" aria-hidden="true" />}
              </span>
              <Avatar name={user.name} size="sm" {...(user.src ? { src: user.src } : {})} />
            </>
          ) : (
            <Button size="sm">Sign in</Button>
          )}
        </div>
      </div>
    </header>
  );
}
