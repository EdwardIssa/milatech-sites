const FILES = __FILES__;
// CSP added 2026-12-14 (audit fix): audited against what these pages actually load - inline scripts/styles, Google AdSense (multi-label hosts listed explicitly, a single-label wildcard does not match googleads.g.doubleclick.net), GA4/gtag hosts, jsDelivr (jsPDF, heic-to, MediaPipe bundle+WASM), storage.googleapis.com (MediaPipe models), 'wasm-unsafe-eval' 'unsafe-eval' for libheif/MediaPipe WebAssembly, blob: workers for the HEIC decoder. 'unsafe-eval' is required on the Image and Passport sites only: the libheif (heic-to) Emscripten worker evaluates strings as JS and HEIC decoding fails without it (verified live 2026-12-14). Enforced, same policy shape on all six Mila tool sites.
const SEC = {'content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' 'unsafe-eval' https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.g.doubleclick.net https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://www.google.com https://*.google.com https://*.gstatic.com https://static.cloudflareinsights.com https://*.adtrafficquality.google https://partner.googleadservices.com https://www.googletagservices.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://cdn.jsdelivr.net https://storage.googleapis.com https://*.google-analytics.com https://www.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.googletagmanager.com https://pagead2.googlesyndication.com https://*.doubleclick.net https://*.g.doubleclick.net https://*.googlesyndication.com https://*.google.com https://*.adtrafficquality.google https://cloudflareinsights.com; frame-src 'self' https://*.doubleclick.net https://*.g.doubleclick.net https://*.googlesyndication.com https://*.safeframe.googlesyndication.com https://www.google.com https://*.google.com https://*.adtrafficquality.google; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','x-frame-options':'SAMEORIGIN','permissions-policy':'camera=(), microphone=(), geolocation=()','strict-transport-security':'max-age=31536000'};
const enc = new TextEncoder();
function json(o, s = 200) { return new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEC } }); }
async function hmacHex(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(msg));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function safeEq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
export async function verifyStripeSig(body, header, secret, now = Math.floor(Date.now() / 1000), tol = 300) {
  if (!header || !secret) return false;
  let t = null; const v1 = [];
  for (const part of header.split(',')) { const i = part.indexOf('='); if (i < 0) continue; const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim(); if (k === 't') t = v; else if (k === 'v1') v1.push(v); }
  if (!t || !/^\d+$/.test(t) || !v1.length) return false;
  if (Math.abs(now - Number(t)) > tol) return false;
  const exp = await hmacHex(secret, t + '.' + body);
  return v1.some(s => safeEq(s, exp));
}
export function newKey() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = crypto.getRandomValues(new Uint8Array(16)); let s = '';
  for (let i = 0; i < 16; i++) { s += a[b[i] % 32]; if (i % 4 === 3 && i < 15) s += '-'; }
  return 'MILA-' + s;
}
const KEY_RE = /^MILA-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
const SESSION_RE = /^cs_(live|test)_[A-Za-z0-9]{10,200}$/;
export const SCHEMA = 'CREATE TABLE IF NOT EXISTS licenses (key TEXT PRIMARY KEY, session TEXT UNIQUE NOT NULL, payment_intent TEXT, email TEXT, amount INTEGER, currency TEXT, livemode INTEGER, event TEXT, created TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0)';
export async function handleWebhook(req, env) {
  const body = await req.text();
  const ok = await verifyStripeSig(body, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET);
  if (!ok) return json({ error: 'invalid signature' }, 400);
  let ev; try { ev = JSON.parse(body); } catch { return json({ error: 'invalid json' }, 400); }
  const o = (ev.data && ev.data.object) || {};
  if (ev.type === 'charge.refunded') {
    if (o.refunded === true && o.payment_intent) await env.DB.prepare('UPDATE licenses SET revoked = 1 WHERE payment_intent = ?').bind(o.payment_intent).run();
    return json({ received: true });
  }
  if (ev.type !== 'checkout.session.completed' && ev.type !== 'checkout.session.async_payment_succeeded') return json({ received: true, ignored: 'event type' });
  if (!o.id || o.payment_link !== env.PAYMENT_LINK_ID) return json({ received: true, ignored: 'other product' });
  if (o.payment_status !== 'paid' && o.payment_status !== 'no_payment_required') return json({ received: true, pending: true });
  const email = (o.customer_details && o.customer_details.email) || o.customer_email || null;
  await env.DB.prepare('INSERT INTO licenses (key, session, payment_intent, email, amount, currency, livemode, event, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(session) DO NOTHING')
    .bind(newKey(), o.id, o.payment_intent || null, email, o.amount_total ?? null, o.currency || null, ev.livemode ? 1 : 0, ev.id || null, new Date().toISOString()).run();
  return json({ received: true });
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    let p = url.pathname;
    if (p === '/api/stripe-webhook') { if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405); return handleWebhook(req, env); }
    if (p === '/api/verify') {
      const id = url.searchParams.get('session_id') || '';
      if (!SESSION_RE.test(id)) return json({ error: 'invalid session' }, 400);
      const row = await env.DB.prepare('SELECT key FROM licenses WHERE session = ? AND revoked = 0').bind(id).first();
      return row ? json({ paid: true, key: row.key }) : json({ paid: false }, 202);
    }
    if (p === '/api/license') {
      const key = (url.searchParams.get('key') || '').trim().toUpperCase();
      if (!KEY_RE.test(key)) return json({ valid: false });
      const row = await env.DB.prepare('SELECT 1 AS ok FROM licenses WHERE key = ? AND revoked = 0').bind(key).first();
      return json({ valid: !!row });
    }
    if (p === '/buy') { if (!env.PAYMENT_LINK_URL) return Response.redirect(url.origin + '/pro', 302); return new Response(null, { status: 303, headers: { location: env.PAYMENT_LINK_URL, 'cache-control': 'no-store' } }); }
    if (p.startsWith('/api/')) return json({ error: 'not found' }, 404);
    if (p.length > 1 && p.endsWith('/')) return Response.redirect(url.origin + p.replace(/\/+$/, '') + url.search, 301);
    if (p.endsWith('.html')) return Response.redirect(url.origin + (p === '/index.html' ? '/' : p.slice(0, -5)) + url.search, 301);
    const f = FILES[p];
    if (!f || p === '/404') { const nf = FILES['/404']; return new Response(nf.b, { status: 404, headers: { 'content-type': nf.t, ...SEC } }); }
    const cc = p === '/success' ? 'no-store' : (p.endsWith('.js') ? (url.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=300') : 'public, max-age=300');
    return new Response(f.b, { headers: { 'content-type': f.t, 'cache-control': cc, ...SEC } });
  }
};
