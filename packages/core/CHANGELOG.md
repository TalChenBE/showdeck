# @showdeckjs/core

## 0.1.0

### Minor Changes

- ba7298f: First public release: the Showdeck CLI, the Vite plugin, the React and HTML plugins, live editing,
  and create-showdeck.

### Patch Changes

- 3478ba4: Layout slots (`HomePage`, `Footer`, `HeaderActions`) get `base`, the site's base URL, to start
  links and iframe URLs with. Relative URLs break when the address has no trailing slash.
