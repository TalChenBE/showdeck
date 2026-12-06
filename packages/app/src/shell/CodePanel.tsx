import { useEffect, useState } from 'react';
import { loadSource, onSourcesChange } from './data.ts';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

async function copyText(text: string): Promise<void> {
  // navigator.clipboard only exists in secure contexts (https, localhost); a dev server opened
  // through a LAN address needs the fallback.
  if (window.isSecureContext && 'clipboard' in navigator) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- the only option outside secure contexts
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('copy failed');
}

const LANGUAGE: Record<string, string> = { html: 'html', react: 'tsx', dom: 'ts' };

/** The deck's own source file, byte for byte (D2), with a Copy button. */
export function CodePanel({
  variantKey,
  kind,
  file,
}: {
  variantKey: string;
  kind: string;
  file: string;
}) {
  const ui = useUI();
  const [code, setCode] = useState<string>();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    let live = true;
    const load = () => {
      loadSource(variantKey).then(
        (text) => {
          if (live) setCode(text);
        },
        (e: unknown) => {
          if (live) setCode(`// ${String(e)}`);
        },
      );
    };
    load();
    const off = onSourcesChange(load);
    return () => {
      live = false;
      off();
    };
  }, [variantKey]);

  useEffect(() => {
    if (status === 'idle') return;
    const t = setTimeout(() => {
      setStatus('idle');
    }, 2000);
    return () => {
      clearTimeout(t);
    };
  }, [status]);

  if (code === undefined) return <p className={s.muted}>{strings.loading}</p>;
  const fileName = file.slice(file.lastIndexOf('/') + 1);
  return (
    <div className={s.code} data-showdeck-code={variantKey}>
      <ui.CodeBlock
        code={code}
        language={LANGUAGE[kind] ?? kind}
        label={strings.sourceOf(fileName)}
      />
      <div className={s.copy}>
        <ui.IconButton
          icon={status === 'copied' ? 'check' : 'copy'}
          label={strings.copyCode}
          onClick={() => {
            copyText(code).then(
              () => {
                setStatus('copied');
              },
              () => {
                setStatus('failed');
              },
            );
          }}
        />
      </div>
      <span className={s.visuallyHidden} role="status">
        {status === 'copied' ? strings.copied : status === 'failed' ? strings.copyFailed : ''}
      </span>
    </div>
  );
}
