import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { config, href } from './data.ts';
import { LinkInterceptor } from './links.tsx';
import { Search } from './Search.tsx';
import { ShellThemeContext, useShellThemeState } from './shell-theme.tsx';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

export function ShellFrame({ sidebar, children }: { sidebar?: ReactNode; children: ReactNode }) {
  const ui = useUI();
  const [theme, setTheme] = useShellThemeState();
  const { pathname } = useLocation();
  const header = (
    <>
      <a className={s.brand} href={href('/')}>
        {config.title}
      </a>
      <div className={s.headerNav}>
        {/* Hidden on narrow screens: the menu and the home page list the products. */}
        <span className={s.headerLinks}>
          {config.products.map((p) => (
            <ui.Link key={p.id} href={href(`/${p.id}`)}>
              {p.name}
            </ui.Link>
          ))}
          {config.devRoutes ? <ui.Link href={href('/dev')}>{strings.devMode}</ui.Link> : null}
        </span>
        <Search />
        <ui.IconButton
          icon={theme === 'dark' ? 'sun' : 'moon'}
          label={theme === 'dark' ? strings.shellThemeToLight : strings.shellThemeToDark}
          onClick={() => {
            setTheme(theme === 'dark' ? 'light' : 'dark');
          }}
        />
      </div>
    </>
  );
  return (
    <ShellThemeContext value={theme}>
      <LinkInterceptor>
        <ui.AppShell header={header} sidebar={sidebar} path={pathname}>
          {children}
        </ui.AppShell>
      </LinkInterceptor>
    </ShellThemeContext>
  );
}
