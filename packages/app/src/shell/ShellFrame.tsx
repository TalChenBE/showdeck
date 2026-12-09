import { useEffect, useState, type ReactNode } from 'react';
import { config, href } from './data.ts';
import { LinkInterceptor } from './links.tsx';
import { Search } from './Search.tsx';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

const THEME_KEY = 'showdeck:shell-theme';

function initialTheme(): 'light' | 'dark' {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** The shell's light/dark theme. Separate from the preview theme (spec: two theming concerns). */
function useShellTheme() {
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => {
    document.documentElement.dataset['sdTheme'] = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);
  return [theme, setTheme] as const;
}

export function ShellFrame({ sidebar, children }: { sidebar?: ReactNode; children: ReactNode }) {
  const ui = useUI();
  const [theme, setTheme] = useShellTheme();
  const header = (
    <>
      <a className={s.brand} href={href('/')}>
        {config.title}
      </a>
      <div className={s.headerNav}>
        {config.products.map((p) => (
          <ui.Link key={p.id} href={href(`/${p.id}`)}>
            {p.name}
          </ui.Link>
        ))}
        {config.devRoutes ? <ui.Link href={href('/dev')}>{strings.devMode}</ui.Link> : null}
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
    <LinkInterceptor>
      <ui.AppShell header={header} sidebar={sidebar}>
        {children}
      </ui.AppShell>
    </LinkInterceptor>
  );
}
