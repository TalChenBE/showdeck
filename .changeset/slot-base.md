---
'@showdeckjs/core': patch
'@showdeckjs/app': patch
---

Layout slots (`HomePage`, `Footer`, `HeaderActions`) get `base`, the site's base URL, to start
links and iframe URLs with. Relative URLs break when the address has no trailing slash.
