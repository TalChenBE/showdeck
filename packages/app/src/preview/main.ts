/**
 * The preview document (preview.html). Runs inside every preview iframe: loads the setup module,
 * then one deck variant, and mounts it with the renderer for its kind. Never assumes React.
 */
import config from 'virtual:showdeck/config';
import manifest from 'virtual:showdeck/manifest';
import { decks } from 'virtual:showdeck/loaders';
import { renderers } from 'virtual:showdeck/renderers';
import { wrappers } from 'virtual:showdeck/wrappers';
import apis from 'virtual:showdeck/api';
import {
  autoControls,
  defaultValues,
  eventNames,
  LiveImportError,
  LiveSyntaxError,
  parsePreviewParams,
  withDefaultBindings,
  type Direction,
  type ErrorPhase,
  type Renderer,
  type RendererFactory,
} from '@showdeckjs/core/runtime';
import { createPreviewBridge } from './bridge.ts';
import './preview.css';

const PREVIEW_RELOAD_EVENT = 'showdeck:preview-reload';
const DECK_UPDATED_EVENT = 'showdeck:deck-updated';
let currentVariantKey: string | undefined;

const html = document.documentElement;
const root = document.getElementById('root') as HTMLElement;
const params = parsePreviewParams(location.search);
const bridge = createPreviewBridge(params?.frameId);
html.dataset['sdLayout'] = params?.layout ?? 'padded';
let renderer: Renderer | undefined;

performance.setResourceTimingBufferSize(10_000);

function setState(state: 'loading' | 'ready' | 'error'): void {
  html.dataset['showdeckState'] = state;
}

function applyEnv(theme: string, dir: Direction): void {
  html.dataset['theme'] = theme;
  html.dir = dir;
}

/** The example toolbar's background: over the page's own, until it is cleared. */
function applyBackground(background: string | undefined): void {
  for (const el of [html, document.body]) {
    if (background) el.style.setProperty('background', background, 'important');
    else el.style.removeProperty('background');
  }
}

const HEADINGS: Record<ErrorPhase, string> = {
  load: 'Could not load this example',
  transpile: 'This code does not compile',
  runtime: 'This example threw an error',
};

function fail(phase: ErrorPhase, error: unknown): void {
  const err = error instanceof Error ? error : new Error(String(error));
  setState('error');
  const box = document.createElement('pre');
  box.className = 'sd-preview-error';
  box.setAttribute('role', 'alert');
  box.textContent = `${HEADINGS[phase]}:\n${err.message}`;
  root.replaceChildren(box);
  const payload: {
    message: string;
    stack?: string;
    phase: ErrorPhase;
    line?: number;
    column?: number;
  } = { message: err.message, phase };
  if (err.stack && phase !== 'transpile') payload.stack = err.stack;
  if (err instanceof LiveSyntaxError) {
    if (err.line !== undefined) payload.line = err.line;
    if (err.column !== undefined) payload.column = err.column;
  }
  bridge.send({ type: 'error', payload });
}

/** The live runner: the deck's code comes from the editor (`run-code`), once per page load. */
async function liveDeck(kind: string, variantKey: string): Promise<() => Promise<unknown>> {
  const [live, { createLiveTools }] = await Promise.all([
    import('virtual:showdeck/live'),
    import('@showdeckjs/live/runtime'),
  ]);
  const loadTransform = live.transforms[kind];
  if (!loadTransform) throw new Error(`The "${kind}" plugin does not support live editing.`);
  const transform = await loadTransform();
  const tools = createLiveTools({
    modules: live.modules,
    relative: live.relative[variantKey] ?? {},
  });
  const code = new Promise<string>((resolve) => {
    bridge.on('run-code', (payload) => {
      if (payload.kind === kind) resolve(payload.code);
    });
  });
  // Ready for code: the parent answers with run-code.
  bridge.send({ type: 'ready' });
  return async () => transform(await code, tools);
}

window.addEventListener('error', (e) => {
  bridge.send({ type: 'error', payload: { message: e.message, phase: 'runtime' } });
});
window.addEventListener('unhandledrejection', (e) => {
  const reason: unknown = e.reason;
  bridge.send({
    type: 'error',
    payload: {
      message: reason instanceof Error ? reason.message : String(reason),
      phase: 'runtime',
    },
  });
});

function observeHeight(): void {
  let last = -1;
  new ResizeObserver(() => {
    const height = Math.ceil(root.getBoundingClientRect().height);
    if (height === last) return;
    last = height;
    bridge.send({ type: 'resize', payload: { height } });
  }).observe(root);
}

async function main(): Promise<void> {
  if (!params) {
    fail(
      'load',
      new Error(
        'Missing preview parameters. Expected preview.html?p=<product>&c=<component>&d=<deck>.',
      ),
    );
    return;
  }
  const deck = manifest.examples[`${params.product}/${params.component}/${params.deck}`];
  if (!deck) {
    fail('load', new Error(`Unknown deck "${params.product}/${params.component}/${params.deck}".`));
    return;
  }
  const variant =
    deck.variants.find((v) => v.kind === params.variant) ??
    deck.variants.find((v) => v.kind === config.defaultKind) ??
    deck.variants[0];
  if (!variant) {
    fail('load', new Error(`Deck "${deck.key}" has no variants.`));
    return;
  }
  const theme = params.theme ?? config.preview.themes[0] ?? 'light';
  const dir = params.dir ?? config.preview.directions[0] ?? 'ltr';
  applyEnv(theme, dir);
  document.title = `${deck.title} · ${config.title}`;

  let mod: unknown;
  let factory: RendererFactory;
  let wrapper: unknown;
  let runCode: (() => Promise<unknown>) | undefined;
  try {
    await import('virtual:showdeck/preview-setup');
    if (params.live) runCode = await liveDeck(variant.kind, variant.key);
    const load = runCode ? () => Promise.resolve(undefined) : decks[variant.key];
    if (!load) throw new Error(`No loader for "${variant.key}".`);
    const loadRenderer = renderers[variant.kind];
    if (!loadRenderer)
      throw new Error(
        `No plugin renders "${variant.kind}" decks. Configured kinds: ${Object.keys(renderers).join(', ')}.`,
      );
    const loadWrapper = wrappers[variant.kind];
    [mod, factory, wrapper] = await Promise.all([
      load(),
      loadRenderer(),
      loadWrapper ? loadWrapper() : Promise.resolve(undefined),
    ]);
  } catch (e) {
    fail('load', e);
    return;
  }
  if (runCode) {
    try {
      mod = await runCode();
    } catch (e) {
      fail(e instanceof LiveSyntaxError || e instanceof LiveImportError ? 'transpile' : 'load', e);
      return;
    }
  }

  currentVariantKey = variant.key;
  try {
    renderer = factory(wrapper ? { wrapper } : {});
    const api = apis[`${deck.product}/${deck.component}`];
    // Explicit controls win; the generated ones cover `<Playground auto />`.
    const bindings = withDefaultBindings({ ...autoControls(api), ...variant.controls }, api);
    const ctx = {
      props: defaultValues(variant.controls),
      theme,
      dir,
      bindings,
      events: eventNames(api, variant.meta.events),
      emit: (event: { name: string; detail?: unknown; time: number }) => {
        bridge.send({ type: 'event', payload: event });
      },
    };
    await renderer.mount(root, mod, ctx);
  } catch (e) {
    fail('runtime', e);
    return;
  }

  bridge.on('set-env', ({ theme: t, dir: d, background }) => {
    applyEnv(t, d);
    applyBackground(background);
    renderer?.setEnv?.({ theme: t, dir: d });
  });
  bridge.on('set-props', (props) => {
    renderer?.update(props);
  });
  observeHeight();
  setState('ready');
  bridge.send(runCode ? { type: 'rendered' } : { type: 'ready' });
}

if (import.meta.hot) {
  // Sent by the plugin when a module only previews use changes: reload if this preview loaded it.
  import.meta.hot.on(PREVIEW_RELOAD_EVENT, (data: { urls: string[] }) => {
    const loaded = performance
      .getEntriesByType('resource')
      .map((entry) => new URL(entry.name).pathname);
    const hit = data.urls.some((url) => {
      const path = url.split('?')[0] ?? url;
      return loaded.some((p) => p.endsWith(path));
    });
    if (hit) location.reload();
  });
  // Sent by the deck loaders when an updated deck could not hot-swap in place.
  window.addEventListener(DECK_UPDATED_EVENT, (e) => {
    const keys = (e as CustomEvent<string[]>).detail;
    if (currentVariantKey && keys.includes(currentVariantKey)) location.reload();
  });
}

void main();
