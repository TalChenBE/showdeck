import { useMemo, useState } from 'react';
import {
  autoControls,
  componentDefaults,
  deckKey,
  toDom,
  toHtml,
  toJsx,
  withDefaultBindings,
  type ComponentApi,
  type ControlValues,
  type ControlsSchema,
} from '@showdeckjs/core';
import { CodeView, useSource } from '../CodePanel.tsx';
import { PreviewWithToolbar } from '../PreviewToolbar.tsx';
import { ControlsPanel } from '../controls/ControlsPanel.tsx';
import { EventsPanel } from '../controls/EventsPanel.tsx';
import { useControls } from '../controls/use-controls.ts';
import { config, getComponent, href, kindInfo, manifest, pickVariant, useApi } from '../data.ts';
import { useComponentScope } from '../scope.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

export interface PlaygroundProps {
  /** Deck id, relative to the current component. */
  id?: string;
  component?: string;
  product?: string;
  /** Initial variant. */
  variant?: string;
  /** Build the controls from the component's API when the deck exports none. */
  auto?: boolean;
}

/** Tag of the element controls apply to: `data-showdeck-target`, else the first custom element. */
export function targetTag(markup: string | undefined): string | undefined {
  if (!markup) return undefined;
  const marked = /<([a-zA-Z][\w-]*)\b[^>]*\bdata-showdeck-target\b/.exec(markup);
  if (marked) return marked[1];
  return /<([a-z][a-z\d]*-[a-z\d-]*)[\s/>]/.exec(markup)?.[1];
}

const pascal = (id: string) =>
  id.replace(/(^|-)([a-z\d])/g, (_, __: string, c: string) => c.toUpperCase());

/**
 * The code for the current control values, in the framework picked in the playground's tabs.
 * A framework without a generator shows the HTML code.
 */
function GeneratedCode({
  kind: picked,
  kinds,
  api,
  component,
  markup,
  values,
  schema,
}: {
  kind: string;
  kinds: string[];
  api: ComponentApi | undefined;
  component: string;
  markup: string | undefined;
  values: ControlValues;
  schema: ControlsSchema;
}) {
  const kind = kindInfo(picked).snippet
    ? picked
    : kinds.find((k) => kindInfo(k).snippet === 'html');
  if (!kind) return null;
  const info = kindInfo(kind);
  const tag = api?.tagName ?? targetTag(markup);
  // Leave out only what the component does anyway, so the code matches the preview.
  const defaults = componentDefaults(schema, api);
  const code =
    info.snippet === 'jsx'
      ? toJsx(api?.exportName ?? api?.tagName ?? pascal(component), values, schema, defaults)
      : !tag
        ? strings.noTarget
        : info.snippet === 'dom'
          ? toDom(tag, values, schema, defaults)
          : toHtml(tag, values, schema, defaults);
  return (
    <div className={s.generated}>
      <CodeView
        code={code}
        language={info.language}
        label={strings.generatedCodeIn(info.label)}
        id={`generated:${kind}`}
      />
    </div>
  );
}

export function Playground(props: PlaygroundProps) {
  const ui = useUI();
  const scope = useComponentScope();
  const product = props.product ?? scope?.product ?? '';
  const component = props.component ?? scope?.component ?? '';
  const id = props.id ?? '';
  const deck = manifest.examples[deckKey(product, component, id)];
  const [kind, setKind] = useState(props.variant);
  const api = useApi(`${product}/${component}`);
  const variant = deck ? pickVariant(deck, kind) : undefined;
  const schema = useMemo(
    () => withDefaultBindings(variant?.controls ?? (props.auto ? autoControls(api) : {}), api),
    [variant, props.auto, api],
  );
  const controls = useControls(schema, variant?.key ?? '');
  const htmlVariant = deck?.variants.find((v) => kindInfo(v.kind).snippet === 'html');
  const markup = useSource(api?.tagName ? undefined : htmlVariant?.key);

  if (!deck || !variant) {
    const comp = getComponent(product, component);
    const available = comp?.decks.map((k) => k.slice(k.lastIndexOf('/') + 1)) ?? [];
    return (
      <ui.Callout tone="danger">
        {strings.unknownDeck(`${product}/${component}/${id}`, available)}
      </ui.Callout>
    );
  }
  const headingId = `sd-playground-${deck.key.replace(/[^a-zA-Z0-9]/g, '-')}`;
  const framework = kindInfo(variant.kind).label;

  return (
    <section className={s.example} aria-labelledby={headingId} data-showdeck-playground={deck.key}>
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
      {deck.description ? <p className={s.exampleDescription}>{deck.description}</p> : null}
      {deck.variants.length > 1 ? (
        <ui.Tabs
          label={strings.framework}
          value={variant.kind}
          onChange={setKind}
          items={deck.variants.map((v) => ({ id: v.kind, label: kindInfo(v.kind).label }))}
        />
      ) : null}
      <div
        role={deck.variants.length > 1 ? 'tabpanel' : undefined}
        aria-label={deck.variants.length > 1 ? strings.exampleIn(framework) : undefined}
        className={s.playground}
      >
        <PreviewWithToolbar
          product={product}
          component={component}
          deck={deck.id}
          variant={variant.kind}
          title={deck.title}
          height={deck.height}
          {...(deck.layout ? { layout: deck.layout } : {})}
          minHeight={96}
          values={controls.values}
          onEvent={controls.onEvent}
        />
        <ControlsPanel
          schema={schema}
          values={controls.values}
          onChange={controls.set}
          onReset={controls.reset}
        />
      </div>
      <GeneratedCode
        kind={variant.kind}
        kinds={deck.variants.map((v) => v.kind)}
        api={api}
        component={component}
        markup={markup}
        values={controls.values}
        schema={schema}
      />
      <EventsPanel events={controls.events} onClear={controls.clearEvents} />
    </section>
  );
}
