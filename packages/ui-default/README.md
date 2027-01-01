# @showdeckjs/ui-default

Internal. The default UI adapter: every component of the `ShowdeckUI` interface, styled with
CSS modules and `--sd-*` tokens. It is bundled into the prebuilt shell (`ui-default.js`,
`shell.css`) and has no React peer of its own. The shell never imports it directly; it reaches the active
adapter through `useUI()`, and a user adapter (`config.ui`) may replace any subset.

```ts
import { defaultUI } from '@showdeckjs/ui-default';
import '@showdeckjs/ui-default/tokens.css';
```

- **Tokens:** `tokens.css` defines `--sd-color-*`, `--sd-space-*`, `--sd-radius-*`,
  `--sd-font-*`, `--sd-shadow-*` and a few layout sizes, for `[data-sd-theme='light']` and
  `[data-sd-theme='dark']`. Override them to rebrand without an
  adapter.
- **RTL:** logical properties only (`margin-inline-start`, `inset-inline-end`…); the lint step
  rejects physical ones.
- **Keyboard:** `NavTree` follows the WAI-ARIA tree pattern (roving tabindex, arrows mirrored in
  RTL, Home/End, type-ahead). `Tabs` follows the tabs pattern with
  automatic activation. `AppShell` has a skip link to `#sd-main`.
- **Additions to the spec interface:** `CodeBlock`, `Dialog`, `TextField.type`, and `label` on
  `NavTree` and `Tabs`.
