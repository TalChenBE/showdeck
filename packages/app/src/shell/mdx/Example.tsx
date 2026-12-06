import { useState } from 'react';
import { deckKey } from '@showdeck/core';
import { CodePanel } from '../CodePanel.tsx';
import { PreviewFrame } from '../PreviewFrame.tsx';
import { config, getComponent, href, manifest } from '../data.ts';
import { useComponentScope } from '../scope.ts';
import { frameworkLabel, strings } from '../strings.ts';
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

  if (!deck) {
    const comp = getComponent(product, component);
    const available = comp?.decks.map((k) => k.slice(k.lastIndexOf('/') + 1)) ?? [];
    return (
      <ui.Callout tone="danger">
        {strings.unknownDeck(`${product}/${component}/${id}`, available)}
      </ui.Callout>
    );
  }
  const variant = deck.variants.find((v) => v.kind === kind) ?? deck.variants[0];
  if (!variant) return null;
  const headingId = `sd-example-${deck.key.replace(/[^a-zA-Z0-9]/g, '-')}`;
  const framework = frameworkLabel[variant.kind] ?? variant.kind;

  return (
    <section
      className={s.example}
      aria-labelledby={props.hero ? undefined : headingId}
      aria-label={props.hero ? deck.title : undefined}
    >
      {props.hero ? null : (
        <div className={s.exampleHeader}>
          <h3 id={headingId} className={s.exampleTitle}>
            {deck.title}
          </h3>
          {config.dev ? (
            <span className={s.exampleActions}>
              <ui.Link href={href(`/dev/${product}/${component}/${deck.id}?v=${variant.kind}`)}>
                {strings.openInDevMode}
              </ui.Link>
            </span>
          ) : null}
        </div>
      )}
      {deck.description && !props.hero ? (
        <p className={s.exampleDescription}>{deck.description}</p>
      ) : null}
      {deck.variants.length > 1 ? (
        <ui.Tabs
          label={strings.framework}
          value={variant.kind}
          onChange={setKind}
          items={deck.variants.map((v) => ({
            id: v.kind,
            label: frameworkLabel[v.kind] ?? v.kind,
          }))}
        />
      ) : null}
      <div
        role={deck.variants.length > 1 ? 'tabpanel' : undefined}
        aria-label={deck.variants.length > 1 ? strings.exampleIn(framework) : undefined}
      >
        <div className={s.example}>
          <PreviewFrame
            product={product}
            component={component}
            deck={deck.id}
            variant={variant.kind}
            title={deck.title}
            height={deck.height}
            hero={props.hero ?? false}
            minHeight={props.hero ? 160 : 48}
          />
          {props.hideCode || props.hero ? null : (
            <CodePanel variantKey={variant.key} kind={variant.kind} file={variant.file} />
          )}
        </div>
      </div>
    </section>
  );
}

export function Hero(props: ExampleProps) {
  return <Example {...props} hero />;
}
