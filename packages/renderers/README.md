# @showdeck/renderers

Internal. Mounts a deck module into the preview document. One adapter per kind, loaded on demand:

```ts
import { loadRenderer } from '@showdeck/renderers';

const create = await loadRenderer('react'); // RendererFactory
const renderer = create({ wrapper: ThemeProvider }); // one instance per mount
await renderer.mount(el, deckModule, { props, theme: 'dark', dir: 'rtl', emit });
renderer.update(newProps);
renderer.setEnv?.({ theme: 'light', dir: 'ltr' });
renderer.unmount();
```

| Kind    | Deck module                                            | Mount                                                                                                   |
| ------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `html`  | `{ html, scripts: (() => Promise<unknown>)[] }`        | Sets the markup, then runs the scripts in order. `update` applies control values to the target element. |
| `react` | `{ default: Component }`                               | `createRoot` inside the optional wrapper (`PreviewWrapperProps`). `update` and `setEnv` re-render.      |
| `dom`   | `{ default(mount, props) → cleanup?, update?(props) }` | Calls `default`; `update` calls the deck's `update` or re-runs it.                                      |

Control values reach Web Components through `applyToElement(el, values, schema)`: each control's
binding sets a property (default), an attribute (`bind: 'attr'`) or slot text
(`bind: 'slot'`). The target is `[data-showdeck-target]`, else the first custom element
(`findTarget`).

`isKnownKind(kind)` tells whether a renderer exists.
