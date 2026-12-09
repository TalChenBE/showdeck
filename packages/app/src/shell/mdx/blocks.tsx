/** The product-layer MDX blocks: headings with ids, UseCase, DoDont, FeatureGrid, StatusBadge. */
import { Children, isValidElement, type ReactNode } from 'react';
import { deckKey, slugify, type ComponentStatus } from '@showdeck/core';
import { PreviewFrame } from '../PreviewFrame.tsx';
import { StatusBadge as Badge } from '../StatusBadge.tsx';
import { getComponent, manifest } from '../data.ts';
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
