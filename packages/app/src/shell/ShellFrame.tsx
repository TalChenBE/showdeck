import { useCallback, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { brand } from 'virtual:showdeck/ui';
import { siteBlocks } from './blocks.ts';
import { config, href, manifest } from './data.ts';
import { LinkInterceptor } from './links.tsx';
import { Search } from './Search.tsx';
import { Shortcuts } from './Shortcuts.tsx';
import { ShellThemeContext, useShellThemeState } from './shell-theme.tsx';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

export function ShellFrame({ sidebar, children }: { sidebar?: ReactNode; children: ReactNode }) {
  const ui = useUI();
  const [theme, setTheme] = useShellThemeState();
  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, [setTheme]);
  const { pathname } = useLocation();
  const logo = theme === 'dark' ? brand.logoDark : brand.logo;
  const header = (
    <>
      <a className={s.brand} href={href('/')}>
        {logo ? (
          // The title next to it names the link; alone, the logo does.
          <img className={s.logo} src={logo} alt={brand.showTitle ? '' : config.title} />
        ) : null}
        {brand.showTitle || !logo ? config.title : null}
      </a>
      <div className={s.headerNav}>
        {/* Hidden on narrow screens: the menu and the home page list the products. */}
        <span className={s.headerLinks}>
          {manifest.pages[0] ? (
            <ui.Link href={href(`/pages/${manifest.pages[0].slug}`)}>{strings.guides}</ui.Link>
          ) : null}
          {/* One product: the home page is its gallery, so a link to it would repeat home. */}
          {config.products.length < 2
            ? null
            : config.products.map((p) => (
                <ui.Link key={p.id} href={href(`/${p.id}`)}>
                  {p.name}
                </ui.Link>
              ))}
          {config.devRoutes ? <ui.Link href={href('/dev')}>{strings.devMode}</ui.Link> : null}
        </span>
        {ui.HeaderActions ? <ui.HeaderActions blocks={siteBlocks} base={config.base} /> : null}
        <Search />
        <ui.IconButton
          icon={theme === 'dark' ? 'sun' : 'moon'}
          label={theme === 'dark' ? strings.shellThemeToLight : strings.shellThemeToDark}
          onClick={toggleTheme}
        />
        <Shortcuts onToggleTheme={toggleTheme} />
      </div>
    </>
  );
  return (
    <ShellThemeContext value={theme}>
      <LinkInterceptor>
        <ui.AppShell header={header} sidebar={sidebar} path={pathname}>
          {children}
          {ui.Footer ? (
            <div className={s.footerSlot} data-showdeck-footer>
              <ui.Footer blocks={siteBlocks} base={config.base} />
            </div>
          ) : null}
        </ui.AppShell>
      </LinkInterceptor>
    </ShellThemeContext>
  );
}
