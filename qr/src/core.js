// Mila QR core: payload builders + QR encoding + SVG export. No network, no DOM.
// QR encoding uses the vendored QR Code Generator for JavaScript by Kazuhiko
// Arase (src/qrcode.js, MIT License, Copyright (c) 2009 Kazuhiko Arase) - a
// proven, deterministic encoder with UTF-8 byte mode. build.mjs prepends
// qrcode.js to the browser bundle; node tests load it into the global scope
// before importing this module. Everything else here is pure string/data
// logic, byte-deterministic for the same inputs.

const QG = typeof qrcode !== 'undefined' ? qrcode : (typeof globalThis !== 'undefined' ? globalThis.qrcode : null);
if (QG && QG.stringToBytesFuncs && QG.stringToBytesFuncs['UTF-8']) QG.stringToBytes = QG.stringToBytesFuncs['UTF-8'];

// ---------- shared helpers ----------
export function normalizeColor(v, dflt) {
  const s = String(v || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : dflt;
}
function cleanPhone(v) {
  const s = String(v || '').trim();
  const plus = s.startsWith('+') ? '+' : '';
  return plus + s.replace(/[^\d]/g, '');
}
function need(v, what) {
  const s = String(v || '').trim();
  if (!s) throw new Error(what + ' is required');
  return s;
}

// ---------- payload builders ----------
export function buildUrlPayload(raw) {
  let s = need(raw, 'A URL or text');
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s) && /^[^\s]+\.[^\s]{2,}$/.test(s)) s = 'https://' + s;
  return s;
}
export function buildTextPayload(raw) { return need(raw, 'Text'); }

function wifiEscape(s) { return String(s || '').replace(/([\\;,:"'])/g, '\\$1'); }
export function buildWifiPayload(o = {}) {
  const ssid = need(o.ssid, 'Wi-Fi network name (SSID)');
  const sec = ['WPA', 'WEP', 'nopass'].includes(o.security) ? o.security : 'WPA';
  let p = 'WIFI:T:' + sec + ';S:' + wifiEscape(ssid) + ';';
  if (sec !== 'nopass') p += 'P:' + wifiEscape(need(o.password, 'Wi-Fi password')) + ';';
  if (o.hidden) p += 'H:true;';
  return p + ';';
}

function vcardEscape(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,'); }
export function buildVCardPayload(o = {}) {
  const first = String(o.firstName || '').trim(), last = String(o.lastName || '').trim();
  const full = (String(o.fullName || '').trim()) || (first + ' ' + last).trim();
  if (!full) throw new Error('A contact name is required');
  const L = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + vcardEscape(last) + ';' + vcardEscape(first) + ';;;', 'FN:' + vcardEscape(full)];
  if (o.org) L.push('ORG:' + vcardEscape(o.org));
  if (o.title) L.push('TITLE:' + vcardEscape(o.title));
  if (o.phone) L.push('TEL;TYPE=CELL:' + cleanPhone(o.phone));
  if (o.email) L.push('EMAIL:' + String(o.email).trim());
  if (o.url) L.push('URL:' + String(o.url).trim());
  const adr = [o.street, o.city, o.region, o.zip, o.country].map(v => vcardEscape(String(v || '').trim()));
  if (adr.some(x => x)) L.push('ADR:;;' + adr.join(';'));
  L.push('END:VCARD');
  return L.join('\r\n');
}

export function buildEmailPayload(o = {}) {
  const to = need(o.to, 'An email address');
  const q = [];
  if (o.subject) q.push('subject=' + encodeURIComponent(String(o.subject)));
  if (o.body) q.push('body=' + encodeURIComponent(String(o.body)));
  return 'mailto:' + to + (q.length ? '?' + q.join('&') : '');
}
export function buildSmsPayload(o = {}) {
  const n = cleanPhone(need(o.phone, 'A phone number'));
  return 'SMSTO:' + n + ':' + String(o.message || '');
}
export function buildPhonePayload(o = {}) {
  return 'tel:' + cleanPhone(need(o.phone, 'A phone number'));
}
export const PAYLOAD_BUILDERS = { url: buildUrlPayload, text: buildTextPayload, wifi: buildWifiPayload, vcard: buildVCardPayload, email: buildEmailPayload, sms: buildSmsPayload, phone: buildPhonePayload };
export const FREE_TYPES = ['url', 'text'];
export const PRO_TYPES = ['wifi', 'vcard', 'email', 'sms', 'phone'];

// ---------- QR encoding (Arase qrcode-generator, typeNumber 0 = auto) ----------
export function encodeQr(text, eccName = 'M') {
  if (!QG) throw new Error('QR library not loaded');
  const s = String(text || '');
  if (!s) throw new Error('Nothing to encode');
  const ecc = ['L', 'M', 'Q', 'H'].includes(eccName) ? eccName : 'M';
  let qr;
  try { qr = QG(0, ecc); qr.addData(s, 'Byte'); qr.make(); }
  catch (e) { throw new Error('That content is too long for one QR code'); }
  const size = qr.getModuleCount(), modules = [];
  for (let y = 0; y < size; y++) { const row = []; for (let x = 0; x < size; x++) row.push(qr.isDark(y, x)); modules.push(row); }
  return { size, version: (size - 17) / 4, modules };
}

// ---------- SVG export ----------
export function qrToSvg(qr, opts = {}) {
  const fg = normalizeColor(opts.fg, '#000000'), bg = normalizeColor(opts.bg, '#ffffff');
  const border = opts.border == null ? 4 : Math.max(0, Math.min(16, opts.border | 0));
  const n = qr.size + border * 2;
  let d = '';
  for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) if (qr.modules[y][x]) d += 'M' + (x + border) + ',' + (y + border) + 'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" width="' + n * 10 + '" height="' + n * 10 + '"><rect width="100%" height="100%" fill="' + bg + '"/><path d="' + d + '" fill="' + fg + '"/></svg>\n';
}

const MilaCore = { normalizeColor, buildUrlPayload, buildTextPayload, buildWifiPayload, buildVCardPayload, buildEmailPayload, buildSmsPayload, buildPhonePayload, PAYLOAD_BUILDERS, FREE_TYPES, PRO_TYPES, encodeQr, qrToSvg };
if (typeof globalThis !== 'undefined') globalThis.MilaCore = MilaCore;
export default MilaCore;
