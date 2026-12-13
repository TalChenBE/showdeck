/**
 * General-purpose MDX blocks for guides and design-token pages: Callout, Tabs, Steps, Kbd,
 * ColorPalette and TokenTable. Built on the UI adapter and `--sd-*` tokens like the rest.
 */
import {
  Children,
  isValidElement,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

const TONES = {
  info: 'info',
  tip: 'info',
  note: 'info',
  warning: 'warning',
  danger: 'danger',
} as const;

/** `<Callout type="warning" title="Heads up">…</Callout>`; types: note, info, tip, warning, danger. */
export function Callout({
  type = 'note',
  title,
  children,
}: {
  type?: keyof typeof TONES;
  title?: ReactNode;
  children?: ReactNode;
}) {
  const ui = useUI();
  return (
    <div className={s.calloutBlock} data-showdeck-callout={type}>
      <ui.Callout tone={TONES[type]}>
        {title ? <strong className={s.calloutTitle}>{title}</strong> : null}
        {children}
      </ui.Callout>
    </div>
  );
}

/** One panel of `<Tabs>`. */
export function Tab({ children }: { label: string; children?: ReactNode }) {
  return <>{children}</>;
}

/** `<Tabs><Tab label="npm">…</Tab><Tab label="pnpm">…</Tab></Tabs>`. */
export function Tabs({ children, label }: { children?: ReactNode; label?: string }) {
  const ui = useUI();
  const tabs = Children.toArray(children).filter(
    (c): c is ReactElement<{ label: string; children?: ReactNode }> =>
      isValidElement<{ label?: unknown }>(c) && typeof c.props.label === 'string',
  );
  const [selected, setSelected] = useState(0);
  const current = tabs[selected] ?? tabs[0];
  if (!current) return null;
  return (
    <div className={s.tabsBlock} data-showdeck-tabs>
      <ui.Tabs
        label={label ?? strings.tabs}
        items={tabs.map((t, i) => ({ id: String(i), label: t.props.label }))}
        value={String(tabs.indexOf(current))}
        onChange={(id) => {
          setSelected(Number(id));
        }}
      />
      <div role="tabpanel" aria-label={current.props.label} className={s.tabsPanel}>
        {current.props.children}
      </div>
    </div>
  );
}

/** One step of `<Steps>`. */
export function Step({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <li className={s.step}>
      <p className={s.stepTitle}>{title}</p>
      {children}
    </li>
  );
}

/** `<Steps><Step title="Install">…</Step><Step title="Configure">…</Step></Steps>`. */
export function Steps({ children }: { children?: ReactNode }) {
  return (
    <ol className={s.steps} data-showdeck-steps>
      {children}
    </ol>
  );
}

/** `<Kbd>Ctrl+K</Kbd>`: each key of a shortcut in its own key cap. */
export function Kbd({ children }: { children?: ReactNode }) {
  if (typeof children !== 'string') return <kbd className={s.kbd}>{children}</kbd>;
  const keys = children.split('+').map((k) => k.trim());
  return (
    <kbd className={s.kbdCombo}>
      {keys.map((k, i) => (
        <span key={i}>
          {i > 0 ? '+' : null}
          <kbd className={s.kbd}>{k}</kbd>
        </span>
      ))}
    </kbd>
  );
}

type Tokens = Record<string, string> | { name: string; value: string; description?: string }[];

const entries = (tokens: Tokens) =>
  Array.isArray(tokens)
    ? tokens
    : Object.entries(tokens).map(([name, value]) => ({ name, value, description: undefined }));

/** `<ColorPalette colors={{ primary: '#6d28d9', 'gray-100': '#f1f3f5' }} />`: swatches. */
export function ColorPalette({ colors, title }: { colors: Tokens; title?: string }) {
  return (
    <figure className={s.palette} data-showdeck-palette>
      {title ? <figcaption className={s.paletteTitle}>{title}</figcaption> : null}
      <ul className={s.swatches}>
        {entries(colors).map((c) => (
          <li key={c.name} className={s.swatch}>
            <span className={s.swatchColor} style={{ background: c.value }} aria-hidden="true" />
            <span className={s.swatchName}>{c.name}</span>
            <code className={s.swatchValue}>{c.value}</code>
          </li>
        ))}
      </ul>
    </figure>
  );
}

type TokenKind = 'color' | 'space' | 'radius' | 'shadow' | 'font' | 'none';

function TokenPreview({ kind, value }: { kind: TokenKind; value: string }) {
  const style: CSSProperties =
    kind === 'color'
      ? { background: value }
      : kind === 'space'
        ? { inlineSize: value, blockSize: '0.75rem', background: 'var(--sd-color-accent)' }
        : kind === 'radius'
          ? { borderRadius: value }
          : kind === 'shadow'
            ? { boxShadow: value }
            : {};
  if (kind === 'none') return null;
  if (kind === 'font') return <span style={{ font: value }}>Aa</span>;
  return <span className={s.tokenPreview} data-kind={kind} style={style} aria-hidden="true" />;
}

/**
 * `<TokenTable tokens={{ '--space-1': '4px' }} kind="space" />`: name, value and a preview
 * (`color`, `space`, `radius`, `shadow`, `font`; `none` for no preview).
 */
export function TokenTable({
  tokens,
  kind = 'none',
  label,
}: {
  tokens: Tokens;
  kind?: TokenKind;
  label?: string;
}) {
  const ui = useUI();
  const list = entries(tokens);
  const described = list.some((t) => t.description);
  return (
    <div data-showdeck-token-table>
      <ui.Table
        label={label ?? strings.tokens}
        columns={[
          { id: 'name', label: strings.apiName },
          { id: 'value', label: strings.tokenValue },
          ...(kind === 'none' ? [] : [{ id: 'preview', label: strings.tokenPreview }]),
          ...(described ? [{ id: 'description', label: strings.apiDescription }] : []),
        ]}
        rows={list.map((t) => ({
          name: <code className={s.apiCode}>{t.name}</code>,
          value: <code className={s.apiCode}>{t.value}</code>,
          preview: <TokenPreview kind={kind} value={t.value} />,
          description: t.description,
        }))}
      />
    </div>
  );
}
