/**
 * The MDX building blocks. Blocks of later phases render a reasonable
 * fallback until their phase. Users override any of them with `config.mdxComponents`.
 */
import type { ReactElement, ReactNode } from 'react';
import userComponents from 'virtual:showdeck/mdx-components';
import { useUI } from '../ui-context.tsx';
import { Example, Hero } from './Example.tsx';
import { Playground } from './Playground.tsx';
import { PropsTable } from './PropsTable.tsx';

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
