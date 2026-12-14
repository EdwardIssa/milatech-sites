// Local preview server for the built site/ folder. node test/serve.mjs [port]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const port = Number(process.argv[2] || 8799);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.xml': 'application/xml', '.txt': 'text/plain' };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let fp = path.join(R, p === '/' ? 'index.html' : (path.extname(p) ? p : p + '.html'));
  if (!fp.startsWith(R) || !fs.existsSync(fp)) { fp = path.join(R, '404.html'); res.writeHead(404, { 'content-type': T['.html'] }); return res.end(fs.readFileSync(fp)); }
  res.writeHead(200, { 'content-type': T[path.extname(fp)] || 'application/octet-stream' });
  res.end(fs.readFileSync(fp));
}).listen(port, () => console.log('serving', R, 'on', port));
