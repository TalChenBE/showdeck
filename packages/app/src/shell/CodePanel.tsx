import { useEffect, useState } from 'react';
import { kindInfo, loadSource, onSourcesChange } from './data.ts';
import { useHighlighted } from './highlight.tsx';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

export async function copyText(text: string): Promise<void> {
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

/** A code block with a Copy button. */
export function CodeView({
  code,
  language,
  label,
  title,
  id,
}: {
  code: string;
  language?: string;
  /** Accessible name. */
  label: string;
  /** Visible heading, e.g. the file name; default: `label`. */
  title?: string;
  /** `data-showdeck-code`, for tests. */
  id?: string;
}) {
  const ui = useUI();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const highlighted = useHighlighted(code, language);

  useEffect(() => {
    if (status === 'idle') return;
    const t = setTimeout(() => {
      setStatus('idle');
    }, 2000);
    return () => {
      clearTimeout(t);
    };
  }, [status]);

  const copy = (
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
  );

  return (
    <div className={s.code} data-showdeck-code={id}>
      <ui.CodeBlock
        code={code}
        label={label}
        title={title ?? label}
        actions={copy}
        {...(language ? { language } : {})}
      >
        {highlighted}
      </ui.CodeBlock>
      <span className={s.visuallyHidden} role="status">
        {status === 'copied' ? strings.copied : status === 'failed' ? strings.copyFailed : ''}
      </span>
    </div>
  );
}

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
  const code = useSource(variantKey);
  if (code === undefined) return <p className={s.muted}>{strings.loading}</p>;
  const fileName = file.slice(file.lastIndexOf('/') + 1);
  return (
    <CodeView
      code={code}
      language={kindInfo(kind).language}
      label={strings.sourceOf(fileName)}
      title={fileName}
      id={variantKey}
    />
  );
}

/** A deck variant's raw source; follows edits in dev. */
export function useSource(variantKey: string | undefined): string | undefined {
  const [state, setState] = useState<{ key?: string; code?: string }>({});
  useEffect(() => {
    if (!variantKey) return;
    let live = true;
    const load = () => {
      loadSource(variantKey).then(
        (code) => {
          if (live) setState({ key: variantKey, code });
        },
        (e: unknown) => {
          if (live) setState({ key: variantKey, code: `// ${String(e)}` });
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
  return state.key === variantKey ? state.code : undefined;
}
