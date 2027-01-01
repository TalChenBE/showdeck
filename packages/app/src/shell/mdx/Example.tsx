import { useState } from 'react';
import { deckKey } from '@showdeckjs/core';
import { decodeShare } from '@showdeckjs/live/share';
import { CodePanel, useSource } from '../CodePanel.tsx';
import { LiveExample } from '../live/LiveExample.tsx';
import { PreviewFrame } from '../PreviewFrame.tsx';
import { PreviewWithToolbar } from '../PreviewToolbar.tsx';
import { config, getComponent, href, kindInfo, manifest, pickVariant } from '../data.ts';
import { useComponentScope } from '../scope.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

export interface ExampleProps {
  /** Deck id, relative to the current component. */
  id?: string;
  /** Alias of `id` (accepted on `<Hero>`). */
  example?: string;
  /** Reach a deck of another component. */
  component?: string;
  product?: string;
  /** Initial variant (`html`, `react`, `dom`). */
  variant?: string;
  /** Hide the code panel. */
  hideCode?: boolean;
  /** Bigger, borderless-looking preview without code: the top-of-page hero. */
  hero?: boolean;
}

export function Example(props: ExampleProps) {
  const ui = useUI();
  const scope = useComponentScope();
  const product = props.product ?? scope?.product ?? '';
  const component = props.component ?? scope?.component ?? '';
  const id = props.id ?? props.example ?? '';
  const deck = manifest.examples[deckKey(product, component, id)];
  const [kind, setKind] = useState(props.variant);
  // Edit mode; `initial` is code from a share link.
  const [editing, setEditing] = useState<{ initial?: string }>();
  // A share link for this example: its code runs only once the reader chooses to (Run).
  const [shared, setShared] = useState(() => {
    const data = decodeShare(location.hash);
    return data && data.p === product && data.c === component && data.d === id ? data : undefined;
  });
  const variantKey = deck ? pickVariant(deck, kind)?.key : undefined;
  const source = useSource(editing || shared ? variantKey : undefined);

  if (!deck) {
    const comp = getComponent(product, component);
    const available = comp?.decks.map((k) => k.slice(k.lastIndexOf('/') + 1)) ?? [];
    return (
      <ui.Callout tone="danger">
        {strings.unknownDeck(`${product}/${component}/${id}`, available)}
      </ui.Callout>
    );
  }
  const variant = pickVariant(deck, kind);
  if (!variant) return null;
  const headingId = `sd-example-${deck.key.replace(/[^a-zA-Z0-9]/g, '-')}`;
  const info = kindInfo(variant.kind);
  const framework = info.label;
  const fileName = variant.file.slice(variant.file.lastIndexOf('/') + 1);
  const canEdit = info.live && !props.hero;
  // Tabs only where there is code to compare. A preview without code shows the `variant` prop's
  // framework, else the default one.
  const showCode = !props.hideCode && !props.hero;
  const tabs = deck.variants.length > 1 && (showCode || editing !== undefined);
  // The hero is a picture of the component, not a workbench: no toolbar.
  const Preview = props.hero ? PreviewFrame : PreviewWithToolbar;

  return (
    <section
      className={s.example}
      data-showdeck-example={deck.key}
      aria-labelledby={props.hero ? undefined : headingId}
      aria-label={props.hero ? deck.title : undefined}
    >
      {props.hero ? null : (
        <div className={s.exampleHeader}>
          <h3 id={headingId} className={s.exampleTitle}>
            {deck.title}
          </h3>
          <span className={s.exampleActions}>
            {canEdit && !editing ? (
              <ui.Button
                variant="ghost"
                onClick={() => {
                  setEditing({});
                }}
              >
                {strings.editExample}
              </ui.Button>
            ) : null}
            {config.dev ? (
              <ui.Link href={href(`/dev/${product}/${component}/${deck.id}?v=${variant.kind}`)}>
                {strings.openInDevMode}
              </ui.Link>
            ) : null}
          </span>
        </div>
      )}
      {deck.description && !props.hero ? (
        <p className={s.exampleDescription}>{deck.description}</p>
      ) : null}
      {tabs ? (
        <ui.Tabs
          label={strings.framework}
          value={variant.kind}
          onChange={(k) => {
            setKind(k);
            setEditing(undefined);
          }}
          items={deck.variants.map((v) => ({
            id: v.kind,
            label: kindInfo(v.kind).label,
          }))}
        />
      ) : null}
      <div
        role={tabs ? 'tabpanel' : undefined}
        aria-label={tabs ? strings.exampleIn(framework) : undefined}
      >
        {shared && canEdit ? (
          <div className={s.shareGuard} data-showdeck-share-guard>
            <ui.Callout tone="info">
              {strings.sharedCode}{' '}
              <ui.Button
                variant="primary"
                onClick={() => {
                  setKind(shared.v);
                  setEditing({ initial: shared.code });
                  setShared(undefined);
                }}
              >
                {strings.runShared}
              </ui.Button>{' '}
              <ui.Button
                variant="ghost"
                onClick={() => {
                  setShared(undefined);
                }}
              >
                {strings.dismiss}
              </ui.Button>
            </ui.Callout>
          </div>
        ) : null}
        {editing && canEdit ? (
          source === undefined ? (
            <p className={s.muted}>{strings.loading}</p>
          ) : (
            <LiveExample
              key={variant.key}
              product={product}
              component={component}
              deck={deck.id}
              kind={variant.kind}
              title={deck.title}
              language={info.language}
              fileName={fileName}
              original={source}
              {...(editing.initial === undefined ? {} : { initial: editing.initial })}
              onClose={() => {
                setEditing(undefined);
              }}
            />
          )
        ) : (
          <div className={s.example}>
            <Preview
              product={product}
              component={component}
              deck={deck.id}
              variant={variant.kind}
              title={deck.title}
              height={deck.height}
              {...(deck.layout ? { layout: deck.layout } : {})}
              hero={props.hero ?? false}
              minHeight={props.hero ? 160 : 48}
            />
            {showCode ? (
              <CodePanel variantKey={variant.key} kind={variant.kind} file={variant.file} />
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}

export function Hero(props: ExampleProps) {
  return <Example {...props} hero />;
}
