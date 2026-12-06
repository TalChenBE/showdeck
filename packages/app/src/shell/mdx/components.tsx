/**
 * The MDX building blocks. Phase 1 implements Example and Hero; the others render a reasonable
 * fallback until their phase. Users override any of them with `config.mdxComponents`.
 */
import type { ReactElement, ReactNode } from 'react';
import userComponents from 'virtual:showdeck/mdx-components';
import { config } from '../data.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import { Example, Hero, type ExampleProps } from './Example.tsx';

function Playground(props: ExampleProps) {
  // Phase 2 adds the controls panel; until then a playground renders as a plain example.
  return <Example {...props} />;
}

function PropsTable() {
  const ui = useUI();
  return config.dev ? <ui.Callout tone="info">{strings.apiComingSoon}</ui.Callout> : null;
}

function Passthrough({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

function StatusBadge({ status }: { status: 'stable' | 'beta' | 'experimental' | 'deprecated' }) {
  const ui = useUI();
  const tone =
    status === 'stable'
      ? 'success'
      : status === 'beta'
        ? 'info'
        : status === 'deprecated'
          ? 'danger'
          : 'warning';
  return <ui.Badge tone={tone}>{status}</ui.Badge>;
}

function MdxLink({ href, children }: { href?: string; children?: ReactNode }) {
  const ui = useUI();
  return <ui.Link href={href ?? '#'}>{children}</ui.Link>;
}

function MdxPre({ children }: { children?: ReactNode }) {
  const ui = useUI();
  const code = children as ReactElement<{ className?: string; children?: ReactNode }> | undefined;
  const text = typeof code?.props.children === 'string' ? code.props.children : '';
  const language = /language-(\S+)/.exec(code?.props.className ?? '')?.[1];
  return <ui.CodeBlock code={text.replace(/\n$/, '')} {...(language ? { language } : {})} />;
}

export const mdxComponents = {
  a: MdxLink,
  pre: MdxPre,
  Example,
  Hero,
  Playground,
  PropsTable,
  StatusBadge,
  DoDont: Passthrough,
  UseCase: Passthrough,
  FeatureGrid: Passthrough,
  ...userComponents,
};
