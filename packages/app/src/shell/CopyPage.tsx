import { useState } from 'react';
import { copyText } from './CodePanel.tsx';
import { config } from './data.ts';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

/** Copies the page as Markdown (the same file AI tools read from `llms.txt`). */
export function CopyPage({ product, component }: { product: string; component: string }) {
  const ui = useUI();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copy = async () => {
    const res = await fetch(`${config.base}${product}/${component}.md`);
    if (!res.ok) throw new Error(String(res.status));
    await copyText(await res.text());
  };
  return (
    <span className={s.copyPage} data-showdeck-copy-page>
      <ui.Button
        variant="ghost"
        onClick={() => {
          copy().then(
            () => {
              setStatus('copied');
            },
            () => {
              setStatus('failed');
            },
          );
        }}
      >
        {strings.copyPage}
      </ui.Button>
      <span role="status" className={status === 'idle' ? s.visuallyHidden : s.muted}>
        {status === 'copied' ? strings.copied : status === 'failed' ? strings.copyFailed : ''}
      </span>
    </span>
  );
}
