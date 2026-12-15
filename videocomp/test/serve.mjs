// Local preview server for the built site/ folder. node test/serve.mjs [port]
// Serves the production CSP/HSTS headers (copied from worker_tpl.js) so the
// browser e2e exercises the ffmpeg engine under the real policy.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const port = Number(process.argv[2] || 8799);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.xml': 'application/xml', '.txt': 'text/plain' };
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.g.doubleclick.net https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://www.google.com https://*.google.com https://*.gstatic.com https://static.cloudflareinsights.com https://*.adtrafficquality.google https://partner.googleadservices.com https://www.googletagservices.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https:; media-src 'self' blob: data:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://cdn.jsdelivr.net https://storage.googleapis.com https://*.google-analytics.com https://www.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.googletagmanager.com https://pagead2.googlesyndication.com https://*.doubleclick.net https://*.g.doubleclick.net https://*.googlesyndication.com https://*.google.com https://*.adtrafficquality.google https://cloudflareinsights.com; frame-src 'self' https://*.doubleclick.net https://*.g.doubleclick.net https://*.googlesyndication.com https://*.safeframe.googlesyndication.com https://www.google.com https://*.google.com https://*.adtrafficquality.google; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
const H = { 'content-security-policy': CSP, 'strict-transport-security': 'max-age=31536000; includeSubDomains', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let fp = path.join(R, p === '/' ? 'index.html' : (path.extname(p) ? p : p + '.html'));
  if (!fp.startsWith(R) || !fs.existsSync(fp)) { fp = path.join(R, '404.html'); res.writeHead(404, { ...H, 'content-type': T['.html'] }); return res.end(fs.readFileSync(fp)); }
  res.writeHead(200, { ...H, 'content-type': T[path.extname(fp)] || 'application/octet-stream' });
  res.end(fs.readFileSync(fp));
}).listen(port, () => console.log('serving', R, 'on', port));
