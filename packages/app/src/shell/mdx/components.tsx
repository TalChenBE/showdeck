/** The MDX building blocks. Users override any of them with `config.mdxComponents`. */
import type { ReactElement, ReactNode } from 'react';
import userComponents from 'virtual:showdeck/mdx-components';
import { CodeView } from '../CodePanel.tsx';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';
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

/** Code from a prop, e.g. a file imported with `?raw`: `<Code code={src} title="Button.tsx" />`. */
export function Code({
  code,
  language,
  title,
  fold = true,
}: {
  code: string;
  language?: string;
  title?: string;
  fold?: boolean;
}) {
  return (
    <CodeView
      code={code.replace(/\n$/, '')}
      label={title ?? strings.codeIn(language ?? 'text')}
      title={title ?? strings.code}
      fold={fold}
      {...(language ? { language } : {})}
    />
  );
}

/** A Markdown table: scrolls on its own when wider than the page, and keyboard users can scroll it. */
function MdxTable({ children }: { children?: ReactNode }) {
  return (
    // Scrollable regions must be keyboard-focusable (axe: scrollable-region-focusable).
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div className={s.mdxTable} role="region" aria-label={strings.table} tabIndex={0}>
      <table>{children}</table>
    </div>
  );
}

export const mdxComponents = {
  a: MdxLink,
  pre: MdxPre,
  table: MdxTable,
  Code,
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
