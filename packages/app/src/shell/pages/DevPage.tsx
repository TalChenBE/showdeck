import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { withDefaultBindings, type Direction, type NavItem } from '@showdeckjs/core';
import { ControlsPanel } from '../controls/ControlsPanel.tsx';
import { EventsPanel } from '../controls/EventsPanel.tsx';
import { useControls } from '../controls/use-controls.ts';
import { PreviewFrame } from '../PreviewFrame.tsx';
import { ShellFrame } from '../ShellFrame.tsx';
import { initialTheme, previewThemeFor } from '../shell-theme.tsx';
import {
  componentsOf,
  config,
  decksOf,
  href,
  kindInfo,
  manifest,
  pickVariant,
  useApi,
} from '../data.ts';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import { NotFound } from './NotFound.tsx';
import s from '../shell.module.css';

/** Dev mode: every component and deck in a sidebar, one deck on a clean canvas. */
export function DevPage() {
  const ui = useUI();
  const navigate = useNavigate();
  const { product, component, deck } = useParams();
  const [search, setSearch] = useSearchParams();
  const entry = manifest.examples[`${product ?? ''}/${component ?? ''}/${deck ?? ''}`];
  const variant = entry ? pickVariant(entry, search.get('v')) : undefined;
  const api = useApi(`${product ?? ''}/${component ?? ''}`);
  const schema = useMemo(() => withDefaultBindings(variant?.controls, api), [variant, api]);
  const controls = useControls(schema, variant?.key ?? '');
  const { themes, directions, viewports, backgrounds } = config.preview;
  // Starts at the site's theme when the previews have it; then the toolbar decides.
  const [theme, setTheme] = useState(() => previewThemeFor(initialTheme()) ?? themes[0] ?? 'light');
  const [dir, setDir] = useState<Direction>(directions[0] ?? 'ltr');
  const [viewport, setViewport] = useState('');
  const [background, setBackground] = useState('');
  const width = viewport ? viewports[viewport] : undefined;

  const items: NavItem[] = manifest.products.map((p) => ({
    id: `p:${p.id}`,
    label: p.name,
    children: componentsOf(p.id).map((c) => ({
      id: `c:${p.id}/${c.id}`,
      label: c.title,
      children: decksOf(c).map((d) => ({
        id: `/dev/${p.id}/${c.id}/${d.id}`,
        label: d.title,
        href: href(`/dev/${p.id}/${c.id}/${d.id}`),
      })),
    })),
  }));

  if (!product || !component || !deck) {
    const first = Object.values(manifest.examples)[0];
    return first ? (
      <Navigate replace to={`/dev/${first.product}/${first.component}/${first.id}`} />
    ) : (
      <NotFound />
    );
  }
  if (!entry || !variant) return <NotFound />;
  const hasControls = Object.keys(schema).length > 0;

  const sidebar = (
    <ui.NavTree
      items={items}
      label={strings.components}
      activeId={`/dev/${product}/${component}/${deck}`}
      onSelect={(id) => {
        void navigate(id);
      }}
    />
  );

  return (
    <ShellFrame sidebar={sidebar}>
      <div className={s.devCanvas}>
        <div className={s.exampleHeader}>
          <h1 className={s.exampleTitle}>{entry.title}</h1>
          <span className={s.exampleActions}>
            <ui.Link href={href(`/${product}/${component}`)}>{strings.viewDocs}</ui.Link>
          </span>
        </div>
        {entry.variants.length > 1 ? (
          <ui.Tabs
            label={strings.framework}
            value={variant.kind}
            onChange={(kind) => {
              setSearch({ v: kind }, { replace: true });
            }}
            items={entry.variants.map((v) => ({
              id: v.kind,
              label: kindInfo(v.kind).label,
            }))}
          />
        ) : null}
        <div className={s.devToolbar} role="toolbar" aria-label={strings.previewSettings}>
          {themes.length > 1 ? (
            <ui.Select
              label={strings.theme}
              value={theme}
              options={themes.map((t) => ({ value: t, label: t }))}
              onChange={setTheme}
            />
          ) : null}
          {directions.length > 1 ? (
            <ui.Select
              label={strings.direction}
              value={dir}
              options={directions.map((d) => ({ value: d, label: d.toUpperCase() }))}
              onChange={(d) => {
                setDir(d === 'rtl' ? 'rtl' : 'ltr');
              }}
            />
          ) : null}
          {Object.keys(viewports).length > 0 ? (
            <ui.Select
              label={strings.viewport}
              value={viewport}
              options={[
                { value: '', label: strings.fullWidth },
                ...Object.entries(viewports).map(([name, px]) => ({
                  value: name,
                  label: `${name} (${String(px)}px)`,
                })),
              ]}
              onChange={setViewport}
            />
          ) : null}
          {Object.keys(backgrounds).length > 0 ? (
            <ui.Select
              label={strings.background}
              value={background}
              options={[
                { value: '', label: strings.defaultBackground },
                ...Object.keys(backgrounds).map((name) => ({ value: name, label: name })),
              ]}
              onChange={setBackground}
            />
          ) : null}
        </div>
        <PreviewFrame
          key={variant.key}
          theme={theme}
          dir={dir}
          {...(width === undefined ? {} : { width })}
          {...(background ? { background: backgrounds[background] ?? '' } : {})}
          product={product}
          component={component}
          deck={deck}
          variant={variant.kind}
          title={entry.title}
          height={entry.height}
          {...(entry.layout ? { layout: entry.layout } : {})}
          minHeight={192}
          lazy={false}
          values={controls.values}
          onEvent={controls.onEvent}
        />
        {hasControls ? (
          <section aria-label={strings.controls} className={s.devPanel}>
            <h2 className={s.panelTitle}>{strings.controls}</h2>
            <ControlsPanel
              schema={schema}
              values={controls.values}
              onChange={controls.set}
              onReset={controls.reset}
            />
          </section>
        ) : null}
        <EventsPanel events={controls.events} onClear={controls.clearEvents} />
      </div>
    </ShellFrame>
  );
}
