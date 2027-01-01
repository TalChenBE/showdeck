import { useState } from 'react';
import { previewUrl, type Direction } from '@showdeckjs/core';
import { config } from './data.ts';
import { PreviewFrame, type PreviewFrameProps } from './PreviewFrame.tsx';
import { useFollowedPreviewTheme } from './shell-theme.tsx';
import { strings } from './strings.ts';
import { useUI } from './ui-context.tsx';
import s from './shell.module.css';

const next = <T,>(list: readonly T[], current: T): T =>
  list[(list.indexOf(current) + 1) % list.length] ?? current;

/**
 * An example's own preview settings: theme, direction, background, width, and a button that
 * opens the example alone in a new tab. Each button steps to the next value; its label says the
 * value now. Settings only appear when the config offers a choice.
 */
export function PreviewWithToolbar(props: PreviewFrameProps) {
  const ui = useUI();
  const { themes, directions, backgrounds, viewports } = config.preview;
  const followed = useFollowedPreviewTheme() ?? themes[0] ?? 'light';
  const [theme, setTheme] = useState<string>();
  const [dir, setDir] = useState<Direction>();
  const [background, setBackground] = useState('');
  const [viewport, setViewport] = useState('');

  const shownTheme = theme ?? followed;
  const shownDir = dir ?? directions[0] ?? 'ltr';
  const backgroundNames = ['', ...Object.keys(backgrounds)];
  const viewportNames = ['', ...Object.keys(viewports)];
  const width = viewport ? viewports[viewport] : undefined;

  const env = {
    ...(theme ? { theme } : {}),
    ...(dir ? { dir } : {}),
    ...(background ? { background: backgrounds[background] ?? '' } : {}),
    ...(width ? { width } : {}),
  };

  return (
    <div className={s.stage}>
      <div
        className={s.previewToolbar}
        role="toolbar"
        aria-label={strings.previewSettings}
        data-showdeck-preview-toolbar
      >
        {themes.length > 1 ? (
          <ui.IconButton
            icon={shownTheme === 'dark' ? 'sun' : 'moon'}
            label={strings.previewThemeIs(shownTheme)}
            onClick={() => {
              setTheme(next(themes, shownTheme));
            }}
          />
        ) : null}
        {directions.length > 1 ? (
          <ui.IconButton
            icon={shownDir === 'rtl' ? 'ltr' : 'rtl'}
            label={strings.previewDirectionIs(shownDir)}
            onClick={() => {
              setDir(next(directions, shownDir));
            }}
          />
        ) : null}
        {backgroundNames.length > 1 ? (
          <ui.IconButton
            icon="background"
            label={strings.previewBackgroundIs(background || strings.defaultBackground)}
            onClick={() => {
              setBackground(next(backgroundNames, background));
            }}
          />
        ) : null}
        {viewportNames.length > 1 ? (
          <ui.IconButton
            icon="viewport"
            label={strings.previewWidthIs(
              width ? `${viewport} (${String(width)}px)` : strings.fullWidth,
            )}
            onClick={() => {
              setViewport(next(viewportNames, viewport));
            }}
          />
        ) : null}
        <ui.IconButton
          icon="external"
          label={strings.openInNewTab}
          onClick={() => {
            const layout = props.layout ?? config.preview.layout;
            const url = previewUrl(config.base, {
              product: props.product,
              component: props.component,
              deck: props.deck,
              ...(props.variant ? { variant: props.variant } : {}),
              theme: shownTheme,
              dir: shownDir,
              ...(layout === 'padded' ? {} : { layout }),
            });
            window.open(url, '_blank', 'noopener');
          }}
        />
      </div>
      <PreviewFrame {...props} {...env} />
    </div>
  );
}
