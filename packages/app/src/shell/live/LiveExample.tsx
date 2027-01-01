import { useEffect, useRef, useState } from 'react';
import type { LiveEditor } from '@showdeckjs/live';
import { encodeShare } from '@showdeckjs/live/share';
import { copyText } from '../CodePanel.tsx';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import { LiveRunner, type LiveError, type LiveRun } from './LiveRunner.tsx';
import s from '../shell.module.css';

export interface LiveExampleProps {
  product: string;
  component: string;
  deck: string;
  kind: string;
  title: string;
  language: string;
  fileName: string;
  /** The deck's source: what Reset goes back to. */
  original: string;
  /** Code to start from (a share link); default: `original`. */
  initial?: string;
  minHeight?: number;
  onClose: () => void;
}

const DEBOUNCE_MS = 300;

/** Edit mode of an example: CodeMirror on the source, re-rendered as you type. */
export function LiveExample(props: LiveExampleProps) {
  const ui = useUI();
  const { product, component, deck, kind, original } = props;
  const [run, setRun] = useState<LiveRun>({ id: 0, code: props.initial ?? original });
  const [error, setError] = useState<LiveError>();
  const [status, setStatus] = useState('');
  const [editorFailed, setEditorFailed] = useState<string>();
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<LiveEditor>(undefined);
  const code = useRef(props.initial ?? original);
  const startCode = useRef(props.initial ?? original);

  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    import('@showdeckjs/live/editor').then(
      ({ createEditor }) => {
        if (disposed || !host.current) return;
        editor.current = createEditor(host.current, {
          code: startCode.current,
          language: props.language,
          label: strings.editorOf(props.fileName),
          onChange(next) {
            code.current = next;
            clearTimeout(timer);
            timer = setTimeout(() => {
              setRun((r) => ({ id: r.id + 1, code: next }));
            }, DEBOUNCE_MS);
          },
        });
        editor.current.focus();
      },
      (e: unknown) => {
        if (!disposed) setEditorFailed(String(e));
      },
    );
    return () => {
      disposed = true;
      clearTimeout(timer);
      editor.current?.destroy();
      editor.current = undefined;
    };
  }, [props.language, props.fileName]);

  useEffect(() => {
    editor.current?.setError(error);
  }, [error]);

  useEffect(() => {
    if (!status) return;
    const t = setTimeout(() => {
      setStatus('');
    }, 2000);
    return () => {
      clearTimeout(t);
    };
  }, [status]);

  const copy = (text: string, done: string) => {
    copyText(text).then(
      () => {
        setStatus(done);
      },
      () => {
        setStatus(strings.copyFailed);
      },
    );
  };

  return (
    <div className={s.live} data-showdeck-live={`${product}/${component}/${deck}:${kind}`}>
      <div className={s.liveStage}>
        <LiveRunner
          product={product}
          component={component}
          deck={deck}
          kind={kind}
          title={props.title}
          run={run}
          onResult={setError}
          {...(props.minHeight === undefined ? {} : { minHeight: props.minHeight })}
        />
        {error ? (
          <div className={s.liveError} data-showdeck-live-error>
            <ui.Callout tone="danger">
              {strings.liveError(error.line)} {error.message}
            </ui.Callout>
          </div>
        ) : null}
      </div>
      <div className={s.liveToolbar} role="toolbar" aria-label={strings.editorTools}>
        <ui.Button
          variant="secondary"
          onClick={() => {
            editor.current?.setValue(original);
          }}
        >
          {strings.resetCode}
        </ui.Button>
        <ui.Button
          variant="secondary"
          onClick={() => {
            copy(code.current, strings.copied);
          }}
        >
          {strings.copyCode}
        </ui.Button>
        <ui.Button
          variant="secondary"
          onClick={() => {
            const url = new URL(location.href);
            url.hash = encodeShare({
              p: product,
              c: component,
              d: deck,
              v: kind,
              code: code.current,
            });
            history.replaceState(history.state, '', url);
            copy(url.href, strings.linkCopied);
          }}
        >
          {strings.shareCode}
        </ui.Button>
        <ui.Button variant="primary" onClick={props.onClose}>
          {strings.doneEditing}
        </ui.Button>
        <span className={s.liveStatus} role="status">
          {status}
        </span>
      </div>
      {editorFailed ? (
        <ui.Callout tone="danger">
          {strings.editorFailed} {editorFailed}
        </ui.Callout>
      ) : null}
      <div ref={host} className={s.liveEditor} />
    </div>
  );
}
