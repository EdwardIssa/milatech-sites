const FILES = __FILES__;
const MILA_POLL_BLOCK = '<aside class="mila-poll" style="max-width:720px;margin:28px auto;padding:18px 20px;border:1px solid #ddd3fa;border-radius:16px;background:linear-gradient(92deg,#f4efff,#e9fbff);color:#1c1a26;text-align:left"><div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.6">Today on MILA, the free polling app</div><p style="font-size:19px;font-weight:700;margin:8px 0 10px">Before the game, tailgating first or heading straight to your seat?</p><p style="margin:0 0 12px"><span style="display:inline-block;border:1.5px solid #7A25F4;color:#7A25F4;border-radius:999px;padding:3px 14px;margin:0 8px 6px 0;font-weight:600">Tailgate first</span><span style="display:inline-block;border:1.5px solid #7A25F4;color:#7A25F4;border-radius:999px;padding:3px 14px;margin:0 0 6px 0;font-weight:600">Straight to my seat</span></p><p style="margin:0 0 12px">Settle it on MILA, free.</p><a href="https://apps.apple.com/us/app/mila-polls/id6831794707" style="display:inline-block;background:#7A25F4;color:#fff;text-decoration:none;font-weight:700;border-radius:999px;padding:9px 18px;margin:0 10px 6px 0">Get MILA on the App Store</a><a href="https://app.milatech.tech/p/ef8c9bc5-da83-4048-b224-42e62dc6e1ba" style="display:inline-block;color:#7A25F4;font-weight:600;margin-bottom:6px">Vote on this poll</a></aside>';
const MILA_SKIP = new Set(['/success', '/activate', '/recover', '/404']);
// CSP added 2026-12-14 (audit fix): audited against what these pages actually load - inline scripts/styles, Google AdSense (multi-label hosts listed explicitly, a single-label wildcard does not match googleads.g.doubleclick.net), GA4/gtag hosts, jsDelivr (jsPDF, heic-to, MediaPipe bundle+WASM), storage.googleapis.com (MediaPipe models), 'wasm-unsafe-eval' 'unsafe-eval' for libheif/MediaPipe WebAssembly, blob: workers for the HEIC decoder; Passport also needs blob: in script-src because MediaPipe tasks-vision loads its WASM loader as a blob: script (verified live 2026-12-14). 'unsafe-eval' is required on the Image and Passport sites only: the libheif (heic-to) Emscripten worker evaluates strings as JS and HEIC decoding fails without it (verified live 2026-12-14). Enforced, same policy shape on all six Mila tool sites.
const SEC = {'content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' 'unsafe-eval' blob: https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.g.doubleclick.net https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://www.google.com https://*.google.com https://*.gstatic.com https://static.cloudflareinsights.com https://*.adtrafficquality.google https://partner.googleadservices.com https://www.googletagservices.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://cdn.jsdelivr.net https://storage.googleapis.com https://*.google-analytics.com https://www.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.googletagmanager.com https://pagead2.googlesyndication.com https://*.doubleclick.net https://*.g.doubleclick.net https://*.googlesyndication.com https://*.google.com https://*.adtrafficquality.google https://cloudflareinsights.com; frame-src 'self' https://*.doubleclick.net https://*.g.doubleclick.net https://*.googlesyndication.com https://*.safeframe.googlesyndication.com https://www.google.com https://*.google.com https://*.adtrafficquality.google; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','x-frame-options':'SAMEORIGIN','permissions-policy':'camera=(self), microphone=(), geolocation=()','strict-transport-security':'max-age=31536000'};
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
// Buyer-source capture (2026-12-18): funnel_events gains referrer_host/utm_*/session_id.
// Self-migrating so a fresh DB works and the live table upgrades in place; cached per isolate.
let funnelReady = null, funnelDb = null;
async function ensureFunnel(db) {
  if (funnelDb !== db) { funnelDb = db; funnelReady = null; }
  if (!funnelReady) {
    funnelReady = (async () => {
      await db.prepare('CREATE TABLE IF NOT EXISTS funnel_events (id INTEGER PRIMARY KEY AUTOINCREMENT, site TEXT NOT NULL, event TEXT NOT NULL, page TEXT, ts TEXT NOT NULL, referrer_host TEXT, utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, session_id TEXT)').run();
      const cols = await db.prepare('PRAGMA table_info(funnel_events)').all();
      const have = new Set(((cols && cols.results) || []).map(r => r.name));
      for (const c of ['referrer_host', 'utm_source', 'utm_medium', 'utm_campaign', 'session_id']) {
        if (!have.has(c)) await db.prepare('ALTER TABLE funnel_events ADD COLUMN ' + c + ' TEXT').run();
      }
    })().catch(e => { funnelReady = null; throw e; });
  }
  return funnelReady;
}
function cleanHost(v) { if (typeof v !== 'string') return null; const s = v.trim().toLowerCase().slice(0, 120); return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/.test(s) ? s : null; }
function cleanUtm(v) { if (typeof v !== 'string') return null; const s = v.replace(/[\u0000-\u001f\u007f<>"']/g, '').trim().slice(0, 120); return s || null; }
function cleanSid(v) { if (typeof v !== 'string') return null; const s = v.trim().slice(0, 80); return /^[A-Za-z0-9_-]+$/.test(s) ? s : null; }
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
export function keyEmailText(key) {
  return 'Here is your Mila Passport Pro license key.\n\n' +
    'Your license key:\n' + key + '\n\n' +
    'Switch Pro on in any browser:\n' +
    '1. Go to https://passport.milatech.tech/activate\n' +
    '2. Paste your key and click Activate.\n\n' +
    'Pro is a one-time payment, no subscription. Every Pro purchase comes with a 14-day money-back guarantee: if it is not right for you, just reply to this email for a full refund.\n\n' +
    'Questions? Email us at edward@milatech.tech.\n\n- Mila Tech';
}
export function keyEmailHtml(key) {
  const url = 'https://passport.milatech.tech/activate';
  return '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1c1a26;padding:24px">' +
    '<p style="font-size:20px;font-weight:700;margin:0 0 4px">Mila Tech</p>' +
    '<p style="margin:0 0 18px;color:#555">Here is your Mila Passport Pro license key.</p>' +
    '<p style="margin:0 0 6px">Your license key:</p>' +
    '<p style="font-family:Consolas,Menlo,monospace;font-size:18px;font-weight:700;letter-spacing:1px;background:#f4f1ff;border:1px solid #ddd3fa;border-radius:10px;padding:12px 14px;margin:0 0 18px">' + key + '</p>' +
    '<p style="margin:0 0 6px">Switch Pro on in any browser:</p>' +
    '<p style="margin:0 0 18px">1. Go to <a href="' + url + '">' + url + '</a><br>2. Paste your key and click Activate.</p>' +
    '<p style="margin:0 0 18px;color:#555">Pro is a one-time payment, no subscription. Every Pro purchase comes with a 14-day money-back guarantee: if it is not right for you, just reply to this email for a full refund.</p>' +
    '<p style="color:#555">Questions? Email us at <a href="mailto:edward@milatech.tech">edward@milatech.tech</a>.</p>' +
    '<p style="color:#555">- Mila Tech</p></div>';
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
    if (p === '/buy') {
      if (!env.PAYMENT_LINK_URL) return Response.redirect(url.origin + '/pro', 302);
      const ref = url.searchParams.get('client_reference_id') || '';
      let loc = env.PAYMENT_LINK_URL;
      if (/^[A-Za-z0-9_-]{1,120}$/.test(ref)) loc += (loc.includes('?') ? '&' : '?') + 'client_reference_id=' + encodeURIComponent(ref);
      return new Response(null, { status: 303, headers: { location: loc, 'cache-control': 'no-store' } });
    }
    if (p === '/api/recover') {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
  let d; try { const t = await req.text(); if (t.length > 512) return json({ error: 'too large' }, 413); d = JSON.parse(t); } catch { return json({ error: 'invalid json' }, 400); }
  const email = d && typeof d.email === 'string' ? d.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return json({ error: 'invalid email' }, 400);
  const ip = req.headers.get('cf-connecting-ip') || '';
  const since = new Date(Date.now() - 3600e3).toISOString();
  try {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS recover_log (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, ip TEXT, ts TEXT NOT NULL)').run();
    const byEmail = await env.DB.prepare('SELECT COUNT(*) AS c FROM recover_log WHERE email = ? AND ts > ?').bind(email, since).first();
    const byIp = ip ? await env.DB.prepare('SELECT COUNT(*) AS c FROM recover_log WHERE ip = ? AND ts > ?').bind(ip, since).first() : { c: 0 };
    if ((byEmail && byEmail.c >= 3) || (byIp && byIp.c >= 10)) return json({ error: 'too many requests, try again later' }, 429);
    await env.DB.prepare('INSERT INTO recover_log (email, ip, ts) VALUES (?, ?, ?)').bind(email, ip, new Date().toISOString()).run();
  } catch { return json({ error: 'store failed' }, 500); }
  const generic = { ok: true, message: 'If a Pro purchase matches that email, your license key is on its way to that inbox.' };
  const row = await env.DB.prepare('SELECT key FROM licenses WHERE lower(email) = ? AND revoked = 0 ORDER BY created DESC LIMIT 1').bind(email).first();
  if (!row) return json(generic);
  if (env.RESEND_API_KEY) {
    try {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ from: 'Mila Tech <keys@milatech.tech>', to: [email], reply_to: 'edward@milatech.tech', subject: 'Your Mila Passport Pro license key', text: keyEmailText(row.key), html: keyEmailHtml(row.key) }) });
      if (!r.ok) console.error('recover send failed', r.status);
    } catch (e) { console.error('recover send error', String(e).slice(0, 200)); }
    return json(generic);
  }
  return json({ ok: true, key: row.key, message: 'Here is your license key.' });
}
    if (p === '/api/event') {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
  let d; try { const t = await req.text(); if (t.length > 2048) return json({ error: 'too large' }, 413); d = JSON.parse(t); } catch { return json({ error: 'invalid json' }, 400); }
  const EV = new Set(['tool_started', 'tool_completed', 'pro_viewed', 'pro_clicked']);
  if (!d || !EV.has(d.e)) return json({ error: 'invalid event' }, 400);
  const page = typeof d.p === 'string' ? d.p.slice(0, 200) : '';
  try {
    await ensureFunnel(env.DB);
    await env.DB.prepare('INSERT INTO funnel_events (site, event, page, ts, referrer_host, utm_source, utm_medium, utm_campaign, session_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind('passport', d.e, page, new Date().toISOString(), cleanHost(d.referrer_host), cleanUtm(d.utm_source), cleanUtm(d.utm_medium), cleanUtm(d.utm_campaign), cleanSid(d.session_id)).run();
  } catch { return json({ error: 'store failed' }, 500); }
  return json({ ok: true });
}
    if (p.startsWith('/api/')) return json({ error: 'not found' }, 404);
    if (p.length > 1 && p.endsWith('/')) return Response.redirect(url.origin + p.replace(/\/+$/, '') + url.search, 301);
    if (p.endsWith('.html')) return Response.redirect(url.origin + (p === '/index.html' ? '/' : p.slice(0, -5)) + url.search, 301);
    const f = FILES[p];
    if (!f || p === '/404') { const nf = FILES['/404']; return new Response(nf.b, { status: 404, headers: { 'content-type': nf.t, ...SEC } }); }
    const cc = p === '/success' ? 'no-store' : (p.endsWith('.js') ? (url.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=300') : 'public, max-age=300');
    let milaB = f.b;
    if (f.t.indexOf('text/html') === 0 && !MILA_SKIP.has(p) && milaB.indexOf('mila-poll') < 0 && milaB.indexOf('</body>') > -1) milaB = milaB.replace('</body>', MILA_POLL_BLOCK + '</body>');
    return new Response(milaB, { headers: { 'content-type': f.t, 'cache-control': cc, ...SEC } });
  }
};
