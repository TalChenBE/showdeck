/**
 * A plain static file server that behaves like GitHub Pages and GitLab Pages: serves `<dir>`
 * under `<base>`, `<folder>/index.html` for folders, and `404.html` (status 404) for anything else.
 * No rewrites: deep links work only because the build writes 404.html.
 * Usage: node scripts/static-server.ts <dir> <base> <port>
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const [dir = 'dist', base = '/', port = '8080'] = process.argv.slice(2);
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.map': 'application/json',
  '.woff2': 'font/woff2',
};

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (!url.pathname.startsWith(base)) {
    res.writeHead(404).end('Not under base');
    return;
  }
  const rel = normalize(decodeURIComponent(url.pathname.slice(base.length))).replace(
    /^(\.\.[/\\])+/,
    '',
  );
  let file = join(dir, rel);
  let status = 200;
  if (!existsSync(file) || statSync(file).isDirectory()) {
    const index = join(file, 'index.html');
    if (existsSync(index)) file = index;
    else {
      // Like GitHub Pages and GitLab Pages: no rewrites, just 404.html with a 404 status.
      file = join(dir, '404.html');
      status = 404;
      if (!existsSync(file)) {
        res.writeHead(404).end('Not found');
        return;
      }
    }
  }
  res.writeHead(status, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(Number(port), () => {
  console.log(`static server: http://localhost:${port}${base}`);
});
