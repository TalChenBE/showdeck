import type { ReactNode } from 'react';
import type { ApiMember, ComponentApi } from '@showdeckjs/core';
import { config, useApi } from '../data.ts';
import { useComponentScope } from '../scope.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

export interface PropsTableProps {
  /** Another component's API; default: the page's component. */
  component?: string;
  product?: string;
}

const code = (text: string | undefined): ReactNode =>
  text ? <code className={s.apiCode}>{text}</code> : null;

/** An empty default reads as "none", not as a missing cell. */
const defaultCell = (text: string | undefined): ReactNode =>
  text ? code(text) : <span className={s.muted}>—</span>;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={s.apiSection}>
      <h3 className={s.panelTitle}>{title}</h3>
      {children}
    </div>
  );
}

function MembersTable({ title, members }: { title: string; members: ApiMember[] }) {
  const ui = useUI();
  if (members.length === 0) return null;
  return (
    <Section title={title}>
      <ui.Table
        label={title}
        columns={[
          { id: 'name', label: strings.apiName },
          { id: 'type', label: strings.apiType },
          { id: 'default', label: strings.apiDefault },
          { id: 'description', label: strings.apiDescription },
        ]}
        rows={members.map((m) => ({
          name: (
            <>
              {code(m.name)}
              {m.required ? <span className={s.required}> {strings.apiRequired}</span> : null}
            </>
          ),
          type: code(m.type),
          default: defaultCell(m.default),
          description: m.description ?? '',
        }))}
      />
    </Section>
  );
}

function NamedTable({
  title,
  rows,
  withType,
  withDefault,
}: {
  title: string;
  rows: { name: string; type?: string; default?: string; description?: string }[];
  withType?: boolean;
  withDefault?: boolean;
}) {
  const ui = useUI();
  if (rows.length === 0) return null;
  return (
    <Section title={title}>
      <ui.Table
        label={title}
        columns={[
          { id: 'name', label: strings.apiName },
          ...(withType ? [{ id: 'type', label: strings.apiType }] : []),
          ...(withDefault ? [{ id: 'default', label: strings.apiDefault }] : []),
          { id: 'description', label: strings.apiDescription },
        ]}
        rows={rows.map((r) => ({
          name: code(r.name || strings.defaultSlot),
          type: code(r.type),
          default: defaultCell(r.default),
          description: r.description ?? '',
        }))}
      />
    </Section>
  );
}

export function ApiTables({ api }: { api: ComponentApi }) {
  const by = (kind: ApiMember['kind']) => api.members.filter((m) => m.kind === kind);
  return (
    <div className={s.api} data-showdeck-api="">
      <MembersTable title={strings.apiProps} members={by('prop')} />
      <MembersTable title={strings.apiAttributes} members={by('attribute')} />
      <MembersTable title={strings.apiProperties} members={by('property')} />
      <NamedTable title={strings.apiEvents} rows={api.events} withType />
      <NamedTable title={strings.apiSlots} rows={api.slots} />
      <NamedTable title={strings.apiCssParts} rows={api.cssParts} />
      <NamedTable title={strings.apiCssProperties} rows={api.cssProperties} withDefault />
    </div>
  );
}

/** The component's API: props or attributes and properties, events, slots, CSS parts and properties. */
export function PropsTable(props: PropsTableProps) {
  const ui = useUI();
  const scope = useComponentScope();
  const product = props.product ?? scope?.product ?? '';
  const component = props.component ?? scope?.component ?? '';
  const api = useApi(`${product}/${component}`);
  if (!api) {
    return config.dev ? <ui.Callout tone="info">{strings.noApi}</ui.Callout> : null;
  }
  return (
    <section aria-label={strings.apiOf(component)}>
      <h2 id="api">{strings.api}</h2>
      <ApiTables api={api} />
    </section>
  );
}
