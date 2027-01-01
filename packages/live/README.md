# @showdeckjs/live

The live editor. Internal: the shell and the preview document use it; plugins only need the
types in `@showdeckjs/core` (`LiveTransform`, `LiveTools`).

| Entry                      | Document                        | Contents                                                                                           |
| -------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------- |
| `@showdeckjs/live/runtime` | preview (`preview.html?live=1`) | `createLiveTools(registry)`: sucrase transpile, module evaluation from Blob URLs, import rewriting |
| `@showdeckjs/live/editor`  | shell, loaded on the first Edit | `createEditor(parent, options)`: CodeMirror 6 styled with the `--sd-*` tokens                      |
| `@showdeckjs/live/share`   | shell                           | `encodeShare`, `decodeShare`: `#live=<lz-string>` links                                            |

## How a run works

1. The shell creates a hidden iframe on `preview.html?…&live=1` for the edited example.
2. The preview loads the setup module, the kind's renderer and its live transform from
   `virtual:showdeck/live`, then sends `ready`.
3. The shell sends `run-code` with the code. The transform turns it into the deck module; the
   renderer mounts it; the preview sends `rendered` (or `error` with `phase: 'transpile'` and a
   line and column).
4. On `rendered` the shell shows the new iframe and drops the old one. On `error` it keeps the
   old one and shows the error.

## Imports

`evaluate` finds imports with es-module-lexer and points each allowed specifier at a small shim
module (a Blob URL) that re-exports the already loaded module from a global map. So default,
named, namespace and dynamic imports keep their syntax. Allowed: `live.modules`, the plugins'
`liveModules`, and the relative imports of the original deck, which the Vite plugin resolves per
deck when it generates `virtual:showdeck/live`.
