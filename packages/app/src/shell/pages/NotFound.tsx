import { ShellFrame } from '../ShellFrame.tsx';
import { href } from '../data.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

export function NotFound() {
  const ui = useUI();
  return (
    <ShellFrame>
      <div className={s.page}>
        <h1 className={s.title}>{strings.notFoundTitle}</h1>
        <p>{strings.notFoundBody}</p>
        <ui.Link href={href('/')}>{strings.backHome}</ui.Link>
      </div>
    </ShellFrame>
  );
}
