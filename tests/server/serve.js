// Dependency-free static file server for the browser tests (Node built-ins only).
//
//   node tests/server/serve.js <port> [prefix]
//
// Serves the repository root. With a prefix such as /sub/path/, files are served ONLY under
// that prefix and everything else answers 404, so a root-absolute URL in the site fails here
// exactly as it would on a GitHub Pages repository subpath. /healthz always answers 200.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const port = Number(process.argv[2]);
let prefix = process.argv[3] ?? '/';
if (!prefix.startsWith('/')) prefix = `/${prefix}`;
if (!prefix.endsWith('/')) prefix = `${prefix}/`;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body);
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/healthz') return send(res, 200, 'ok');
  let path;
  try {
    path = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, 'bad request');
  }
  if (!path.startsWith(prefix)) return send(res, 404, 'not found');
  let file = normalize(join(ROOT, path.slice(prefix.length)));
  if (file !== ROOT.slice(0, -1) && !file.startsWith(ROOT)) return send(res, 403, 'forbidden');
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    send(res, 200, body, TYPES[extname(file)] ?? 'application/octet-stream');
  } catch {
    send(res, 404, 'not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`serving ${ROOT.split(sep).slice(-2).join(sep)} on ${port} under ${prefix}`);
});
