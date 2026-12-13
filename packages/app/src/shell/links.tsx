import type { MouseEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { config } from './data.ts';
import s from './shell.module.css';

/**
 * UI adapters render plain `<a href>` links, so they don't depend on the router. This wrapper turns
 * same-app link clicks into client-side navigation.
 */
export function LinkInterceptor({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    const a = (e.target as Element).closest('a');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith(config.base)) return;
    if (/\.[a-z0-9]+$/i.test(url.pathname)) return; // files (preview.html, llms.txt, page.md)
    if (url.pathname === location.pathname && url.hash) return; // in-page anchors
    e.preventDefault();
    void navigate(`/${url.pathname.slice(config.base.length)}${url.search}${url.hash}`);
  };
  return (
    // Delegated click handling for the links inside; keyboard activation of a link also fires click.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div className={s.contents} onClick={onClick}>
      {children}
    </div>
  );
}
