/** The MDX building blocks. Users override any of them with `config.mdxComponents`. */
import type { ReactElement, ReactNode } from 'react';
import userComponents from 'virtual:showdeck/mdx-components';
import { CodeView } from '../CodePanel.tsx';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import { Example, Hero } from './Example.tsx';
import { Playground } from './Playground.tsx';
import { PropsTable } from './PropsTable.tsx';
import {
  Callout,
  ColorPalette,
  Kbd,
  Step,
  Steps,
  Tab,
  Tabs,
  TokenTable,
} from './content-blocks.tsx';
import {
  Do,
  DoDont,
  Dont,
  Feature,
  FeatureGrid,
  H2,
  H3,
  StatusBadge,
  Usage,
  UseCase,
} from './blocks.tsx';

function MdxLink({ href, children }: { href?: string; children?: ReactNode }) {
  const ui = useUI();
  return <ui.Link href={href ?? '#'}>{children}</ui.Link>;
}

function MdxPre({ children }: { children?: ReactNode }) {
  const code = children as ReactElement<{ className?: string; children?: ReactNode }> | undefined;
  const text = typeof code?.props.children === 'string' ? code.props.children : '';
  const language = /language-(\S+)/.exec(code?.props.className ?? '')?.[1];
  return (
    <CodeView
      code={text.replace(/\n$/, '')}
      label={strings.codeIn(language ?? 'text')}
      title={strings.code}
      {...(language ? { language } : {})}
    />
  );
}

export const mdxComponents = {
  a: MdxLink,
  pre: MdxPre,
  Example,
  Hero,
  Playground,
  PropsTable,
  h2: H2,
  h3: H3,
  StatusBadge,
  UseCase,
  DoDont,
  Do,
  Dont,
  FeatureGrid,
  Feature,
  Usage,
  Callout,
  Tabs,
  Tab,
  Steps,
  Step,
  Kbd,
  ColorPalette,
  TokenTable,
  ...userComponents,
};
