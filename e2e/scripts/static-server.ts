/**
 * A plain static file server, standing in for any static host: serves `<dir>` under `<base>`,
 * and index.html for unknown paths without an extension (client-side routes).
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
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (extname(rel) !== '') {
      res.writeHead(404).end('Not found');
      return;
    }
    file = join(dir, 'index.html');
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(Number(port), () => {
  console.log(`static server: http://localhost:${port}${base}`);
});
