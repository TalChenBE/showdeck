import { useMemo, useState } from 'react';
import {
  autoControls,
  componentDefaults,
  deckKey,
  toHtml,
  toJsx,
  withDefaultBindings,
  type ComponentApi,
  type ControlValues,
  type ControlsSchema,
} from '@showdeck/core';
import { chooseFramework, preferredKind, useChosenFramework } from '../framework-choice.ts';
import { CodeView, useSource } from '../CodePanel.tsx';
import { PreviewFrame } from '../PreviewFrame.tsx';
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
  /** Initial variant, until the reader picks a framework. */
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

/** The generated code tabs: one per variant kind that has a snippet generator. */
function GeneratedCode({
  kinds,
  initial,
  api,
  component,
  markup,
  values,
  schema,
}: {
  kinds: string[];
  initial: string;
  api: ComponentApi | undefined;
  component: string;
  markup: string | undefined;
  values: ControlValues;
  schema: ControlsSchema;
}) {
  const ui = useUI();
  const [chosen, setChosen] = useState<string>();
  const kind = kinds.find((k) => k === chosen) ?? (kinds.includes(initial) ? initial : kinds[0]);
  if (!kind) return null;
  const info = kindInfo(kind);
  const tag = api?.tagName ?? targetTag(markup);
  // Leave out only what the component does anyway, so the code matches the preview.
  const defaults = componentDefaults(schema, api);
  const code =
    info.snippet === 'html'
      ? tag
        ? toHtml(tag, values, schema, defaults)
        : strings.noTarget
      : toJsx(api?.exportName ?? api?.tagName ?? pascal(component), values, schema, defaults);
  return (
    <div className={s.generated}>
      {kinds.length > 1 ? (
        <ui.Tabs
          label={strings.generatedCode}
          value={kind}
          onChange={setChosen}
          items={kinds.map((k) => ({ id: k, label: kindInfo(k).label }))}
        />
      ) : null}
      <div
        role={kinds.length > 1 ? 'tabpanel' : undefined}
        aria-label={kinds.length > 1 ? strings.codeIn(info.label) : undefined}
      >
        <CodeView
          code={code}
          language={info.language}
          label={strings.generatedCodeIn(info.label)}
          id={`generated:${kind}`}
        />
      </div>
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
  const chosenKind = useChosenFramework();
  const kind = deck ? preferredKind(deck.variants, chosenKind, props.variant) : undefined;
  const api = useApi(`${product}/${component}`);
  const variant = deck ? pickVariant(deck, kind) : undefined;
  const schema = useMemo(
    () => withDefaultBindings(variant?.controls ?? (props.auto ? autoControls(api) : {}), api),
    [variant, props.auto, api],
  );
  const controls = useControls(schema, variant?.key ?? '');
  const snippetKinds = (deck?.variants ?? []).map((v) => v.kind).filter((k) => kindInfo(k).snippet);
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
          onChange={chooseFramework}
          items={deck.variants.map((v) => ({ id: v.kind, label: kindInfo(v.kind).label }))}
        />
      ) : null}
      <div
        role={deck.variants.length > 1 ? 'tabpanel' : undefined}
        aria-label={deck.variants.length > 1 ? strings.exampleIn(framework) : undefined}
        className={s.playground}
      >
        <PreviewFrame
          product={product}
          component={component}
          deck={deck.id}
          variant={variant.kind}
          title={deck.title}
          height={deck.height}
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
      {snippetKinds.length > 0 ? (
        <GeneratedCode
          kinds={snippetKinds}
          initial={variant.kind}
          api={api}
          component={component}
          markup={markup}
          values={controls.values}
          schema={schema}
        />
      ) : null}
      <EventsPanel events={controls.events} onClear={controls.clearEvents} />
    </section>
  );
}
