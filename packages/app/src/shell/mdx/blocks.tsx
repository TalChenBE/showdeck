/** The product-layer MDX blocks: headings with ids, UseCase, DoDont, FeatureGrid, StatusBadge, Usage. */
import { Children, isValidElement, type ReactNode } from 'react';
import { deckKey, slugify, usageOf, type ComponentStatus } from '@showdeck/core';
import { CodeView } from '../CodePanel.tsx';
import { PreviewFrame } from '../PreviewFrame.tsx';
import { StatusBadge as Badge } from '../StatusBadge.tsx';
import { preferredKind, useChosenFramework } from '../framework-choice.ts';
import { getComponent, manifest, pickVariant, useApi } from '../data.ts';
import { useComponentScope } from '../scope.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

/** The text of a React node, for heading ids. */
function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

/** `##` and `###` get ids (the same ones the search index links to). */
export function H2({ children, id }: { children?: ReactNode; id?: string }) {
  return <h2 id={id ?? slugify(textOf(children))}>{children}</h2>;
}
export function H3({ children, id }: { children?: ReactNode; id?: string }) {
  return <h3 id={id ?? slugify(textOf(children))}>{children}</h3>;
}

/** `<StatusBadge />`: the page's status; `status="beta"` for any other. */
export function StatusBadge({ status }: { status?: ComponentStatus }) {
  const scope = useComponentScope();
  const own = scope ? getComponent(scope.product, scope.component)?.frontmatter.status : undefined;
  return <Badge status={status ?? own} />;
}

/** `<UseCase title="…">When and why to use it.</UseCase>` */
export function UseCase({ title, children }: { title?: string; children?: ReactNode }) {
  const ui = useUI();
  return (
    <div className={s.useCase} data-showdeck-use-case>
      <ui.Card title={title ?? strings.useCase}>
        <div className={s.blockBody}>{children}</div>
      </ui.Card>
    </div>
  );
}

interface GuidanceProps {
  /** A deck of the current component to show above the text. */
  example?: string;
  children?: ReactNode;
}

function Guidance({ tone, example, children }: GuidanceProps & { tone: 'do' | 'dont' }) {
  const ui = useUI();
  const scope = useComponentScope();
  const deck =
    example && scope
      ? manifest.examples[deckKey(scope.product, scope.component, example)]
      : undefined;
  const chosenKind = useChosenFramework();
  const variant = deck
    ? pickVariant(deck, preferredKind(deck.variants, chosenKind, undefined))
    : undefined;
  return (
    <div
      className={`${s.guidance ?? ''} ${tone === 'do' ? (s.guidanceDo ?? '') : (s.guidanceDont ?? '')}`}
      data-showdeck-guidance={tone}
    >
      <ui.Badge tone={tone === 'do' ? 'success' : 'danger'}>
        {tone === 'do' ? strings.doLabel : strings.dontLabel}
      </ui.Badge>
      {deck ? (
        <PreviewFrame
          product={deck.product}
          component={deck.component}
          deck={deck.id}
          {...(variant ? { variant: variant.kind } : {})}
          title={deck.title}
          height={deck.height}
        />
      ) : null}
      <div className={s.blockBody}>{children}</div>
    </div>
  );
}

export const Do = (props: GuidanceProps) => <Guidance tone="do" {...props} />;
export const Dont = (props: GuidanceProps) => <Guidance tone="dont" {...props} />;

/** `<DoDont><Do>…</Do><Dont>…</Dont></DoDont>`, or `<DoDont do="…" dont="…" />`. */
export function DoDont(props: { do?: ReactNode; dont?: ReactNode; children?: ReactNode }) {
  return (
    <div className={s.doDont} data-showdeck-do-dont>
      {props.do !== undefined ? <Do>{props.do}</Do> : null}
      {props.dont !== undefined ? <Dont>{props.dont}</Dont> : null}
      {props.children}
    </div>
  );
}

/** `<FeatureGrid><Feature title="…">…</Feature></FeatureGrid>`, or `items={[{ title, description }]}`. */
export function FeatureGrid(props: {
  items?: { title: string; description?: ReactNode }[];
  children?: ReactNode;
}) {
  return (
    <div className={s.featureGrid} data-showdeck-feature-grid>
      {props.items?.map((f) => (
        <Feature key={f.title} title={f.title}>
          {f.description}
        </Feature>
      ))}
      {Children.toArray(props.children)}
    </div>
  );
}

export function Feature({ title, children }: { title: string; children?: ReactNode }) {
  const ui = useUI();
  return (
    <ui.Card title={title}>
      <div className={s.blockBody}>{children}</div>
    </ui.Card>
  );
}

/** `<Usage />`: install and import snippets (package from frontmatter or product config). */
export function Usage({ component: other }: { component?: string }) {
  const scope = useComponentScope();
  const product = scope?.product ?? '';
  const id = other ?? scope?.component ?? '';
  const entry = getComponent(product, id);
  const api = useApi(`${product}/${id}`);
  if (!entry) return null;
  const usage = usageOf(
    entry,
    manifest.products.find((p) => p.id === product),
    api,
  );
  if (!usage.install && !usage.imports) return null;
  return (
    <section className={s.usage} aria-label={strings.usage} data-showdeck-usage={entry.key}>
      {usage.install ? (
        <CodeView code={usage.install} language="sh" label={strings.install} id="install" />
      ) : null}
      {usage.imports ? (
        <CodeView code={usage.imports} language="ts" label={strings.import} id="import" />
      ) : null}
    </section>
  );
}
