const FILES = __FILES__;
const SEC = {'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','x-frame-options':'SAMEORIGIN'};
export default { async fetch(req) {
  const url = new URL(req.url);
  let p = url.pathname;
  if (p.length > 1 && p.endsWith('/')) return Response.redirect(url.origin + p.replace(/\/+$/, '') + url.search, 301);
  if (p.endsWith('.html')) return Response.redirect(url.origin + (p === '/index.html' ? '/' : p.slice(0, -5)) + url.search, 301);
  const f = FILES[p];
  if (!f || p === '/404') { const nf = FILES['/404']; return new Response(nf.b, { status: 404, headers: { 'content-type': nf.t, ...SEC } }); }
  const cc = (p === '/app.js' || p === '/qr.js') ? 'public, max-age=3600' : 'public, max-age=3600';
  return new Response(f.b, { headers: { 'content-type': f.t, 'cache-control': cc, ...SEC } });
} };
