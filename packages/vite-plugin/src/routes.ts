import type { Manifest } from '@showdeckjs/core';

/**
 * One `index.html` per page of the site, for static hosts: `valence/button/index.html` answers
 * `/valence/button/` with the shell, which then routes on the client.
 *
 * 404.html already covers deep links on a host of its own, but a host serves a single 404.html.
 * With these copies, several Showdeck sites can share one host (a site at `/` and another at
 * `/playground/` on GitHub Pages), and every page answers 200 instead of 404.
 */
export function routeHtmlFiles(manifest: Manifest): string[] {
  const routes = new Set<string>();
  for (const product of manifest.products) routes.add(product.id);
  for (const key of Object.keys(manifest.components)) routes.add(key);
  for (const page of manifest.pages) routes.add(`pages/${page.slug}`);
  return [...routes].map((route) => `${route}/index.html`);
}
