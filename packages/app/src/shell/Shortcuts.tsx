import { useEffect, useState } from 'react';
import { Kbd } from './mdx/content-blocks.tsx';
import { isTyping } from './Search.tsx';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

const LIST: [keys: string[], what: string][] = [
  [['/', 'Ctrl+K'], strings.shortcutSearch],
  [['[', ']'], strings.shortcutPrevNext],
  [['t'], strings.shortcutTheme],
  [['?'], strings.shortcutHelp],
];

/** Page-wide keys, and the list of them that `?` opens. */
export function Shortcuts({ onToggleTheme }: { onToggleTheme: () => void }) {
  const ui = useUI();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || isTyping(e.target)) return;
      // An open dialog (search, this list) has the keys.
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return;
      const pager = (rel: 'prev' | 'next') =>
        document.querySelector<HTMLAnchorElement>(`[data-showdeck-page-footer] a[rel='${rel}']`);
      if (e.key === '?') setOpen(true);
      else if (e.key === 't') onToggleTheme();
      else if (e.key === '[') pager('prev')?.click();
      else if (e.key === ']') pager('next')?.click();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [onToggleTheme]);

  return (
    <ui.Dialog
      open={open}
      label={strings.shortcuts}
      onClose={() => {
        setOpen(false);
      }}
    >
      {open ? <ShortcutList /> : null}
    </ui.Dialog>
  );
}

function ShortcutList() {
  return (
    <>
      <h2 className={s.shortcutsTitle}>{strings.shortcuts}</h2>
      <dl className={s.shortcuts} data-showdeck-shortcuts>
        {LIST.map(([keys, what]) => (
          <div key={what} className={s.shortcut}>
            <dt>
              {keys.map((k, i) => (
                <span key={k}>
                  {i > 0 ? ` ${strings.or} ` : null}
                  <Kbd>{k}</Kbd>
                </span>
              ))}
            </dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
