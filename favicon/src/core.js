// Mila Favicon core: pure icon-pack logic. No network, no DOM, no deps.
// PNG bytes come from canvas in the browser; here we provide a dependency-free
// PNG encoder (stored DEFLATE blocks), a multi-size ICO encoder/decoder, a
// STORE-method ZIP writer/reader, manifest + HTML snippet builders, a tiny
// 5x7 bitmap font renderer for text/initials icons, and deterministic SVG
// export. Everything is byte-deterministic for the same inputs.

export const PACK = [
  { name: 'favicon-16x16.png', size: 16 },
  { name: 'favicon-32x32.png', size: 32 },
  { name: 'favicon-48x48.png', size: 48 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'android-chrome-192x192.png', size: 192 },
  { name: 'android-chrome-512x512.png', size: 512 }
];
export const ICO_SIZES = [16, 32, 48];
export const SOCIAL = [
  { name: 'og-image.png', w: 1200, h: 630 },
  { name: 'twitter-card.png', w: 1200, h: 600 },
  { name: 'social-square.png', w: 1080, h: 1080 }
];

// ---------- CRC32 / Adler32 ----------
const CRC_TABLE = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(bytes) { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
export function adler32(bytes) { let a = 1, b = 0; for (let i = 0; i < bytes.length; i++) { a = (a + bytes[i]) % 65521; b = (b + a) % 65521; } return ((b << 16) | a) >>> 0; }
function u32be(n) { return new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]); }
function concat(parts) { let len = 0; for (const p of parts) len += p.length; const out = new Uint8Array(len); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; }

// ---------- PNG encoder (RGBA, filter 0, stored DEFLATE) ----------
export function pngEncode(width, height, rgba) {
  if (rgba.length !== width * height * 4) throw new Error('pixel buffer size mismatch');
  const raw = new Uint8Array((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) { raw[y * (width * 4 + 1)] = 0; raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1); }
  // zlib stream: header 0x78 0x01 + stored blocks + adler32
  const blocks = []; let off = 0;
  while (true) { const chunk = raw.subarray(off, off + 65535); const last = off + chunk.length >= raw.length; const hdr = new Uint8Array(5); hdr[0] = last ? 1 : 0; hdr[1] = chunk.length & 255; hdr[2] = (chunk.length >> 8) & 255; const nl = (~chunk.length) & 0xFFFF; hdr[3] = nl & 255; hdr[4] = (nl >> 8) & 255; blocks.push(hdr, chunk); off += chunk.length; if (last) break; }
  const zdata = concat([new Uint8Array([0x78, 0x01]), ...blocks, u32be(adler32(raw))]);
  const chunk = (type, data) => { const td = concat([new TextEncoder().encode(type), data]); return concat([u32be(data.length), td, u32be(crc32(td))]); };
  const ihdr = new Uint8Array(13); const dv = new DataView(ihdr.buffer); dv.setUint32(0, width); dv.setUint32(4, height); ihdr[8] = 8; ihdr[9] = 6;
  return concat([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zdata), chunk('IEND', new Uint8Array(0))]);
}
export function pngDimensions(bytes) {
  if (bytes.length < 33 || bytes[0] !== 137 || bytes[1] !== 80 || bytes[2] !== 78 || bytes[3] !== 71) throw new Error('not a PNG');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: dv.getUint32(16), height: dv.getUint32(20) };
}

// ---------- ICO ----------
export function buildICO(pngBySize) {
  const sizes = ICO_SIZES.filter(s => pngBySize[s]);
  if (!sizes.length) throw new Error('no ICO sizes supplied');
  const head = new Uint8Array(6); const hv = new DataView(head.buffer); hv.setUint16(2, 1, true); hv.setUint16(4, sizes.length, true);
  const entries = []; const blobs = []; let offset = 6 + 16 * sizes.length;
  for (const s of sizes) { const png = pngBySize[s]; const e = new Uint8Array(16); const ev = new DataView(e.buffer); e[0] = s >= 256 ? 0 : s; e[1] = s >= 256 ? 0 : s; ev.setUint16(4, 1, true); ev.setUint16(6, 32, true); ev.setUint32(8, png.length, true); ev.setUint32(12, offset, true); entries.push(e); blobs.push(png); offset += png.length; }
  return concat([head, ...entries, ...blobs]);
}
export function parseICO(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint16(0, true) !== 0 || dv.getUint16(2, true) !== 1) throw new Error('not an ICO');
  const count = dv.getUint16(4, true); const out = [];
  for (let i = 0; i < count; i++) { const o = 6 + 16 * i; out.push({ width: bytes[o] || 256, height: bytes[o + 1] || 256, bytes: dv.getUint32(o + 8, true), offset: dv.getUint32(o + 12, true) }); }
  return out;
}

// ---------- ZIP (STORE) ----------
export function zipStore(files) {
  const enc = new TextEncoder(); const locals = [], centrals = []; let offset = 0;
  for (const f of files) { const name = enc.encode(f.name); const crc = crc32(f.data);
    const lh = new Uint8Array(30); const lv = new DataView(lh.buffer); lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(8, 0, true); lv.setUint32(14, crc, true); lv.setUint32(18, f.data.length, true); lv.setUint32(22, f.data.length, true); lv.setUint16(26, name.length, true);
    locals.push(lh, name, f.data);
    const ch = new Uint8Array(46); const cv = new DataView(ch.buffer); cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint32(16, crc, true); cv.setUint32(20, f.data.length, true); cv.setUint32(24, f.data.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true);
    centrals.push(ch, name); offset += lh.length + name.length + f.data.length; }
  const cdSize = centrals.reduce((a, p) => a + p.length, 0);
  const end = new Uint8Array(22); const ev = new DataView(end.buffer); ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
  return concat([...locals, ...centrals, end]);
}
export function zipList(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); const out = []; let i = 0;
  while (i + 30 <= bytes.length && dv.getUint32(i, true) === 0x04034b50) { const nl = dv.getUint16(i + 26, true), el = dv.getUint16(i + 28, true), size = dv.getUint32(i + 18, true); const name = new TextDecoder().decode(bytes.subarray(i + 30, i + 30 + nl)); out.push({ name, size, crc: dv.getUint32(i + 14, true), dataOffset: i + 30 + nl + el }); i += 30 + nl + el + size; }
  return out;
}

// ---------- Colors / initials ----------
export function normalizeColor(v, fallback = '#4f46e5') { const s = String(v || '').trim(); return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback; }
export function hexToRgba(hex, a = 255) { const h = normalizeColor(hex, '#000000'); return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), a]; }
export function initialsFrom(text) { const parts = String(text || '').trim().split(/\s+/).filter(Boolean); if (!parts.length) return 'M'; if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase(); return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase(); }

// ---------- 5x7 bitmap font (A-Z 0-9 plus . & ! ?) ----------
const GLYPHS = {
A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 10001 11110 10001 10001 11110',C:'01110 10001 10000 10000 10000 10001 01110',D:'11100 10010 10001 10001 10001 10010 11100',E:'11111 10000 10000 11110 10000 10000 11111',F:'11111 10000 10000 11110 10000 10000 10000',G:'01110 10001 10000 10111 10001 10001 01111',H:'10001 10001 10001 11111 10001 10001 10001',I:'01110 00100 00100 00100 00100 00100 01110',J:'00111 00010 00010 00010 00010 10010 01100',K:'10001 10010 10100 11000 10100 10010 10001',L:'10000 10000 10000 10000 10000 10000 11111',M:'10001 11011 10101 10101 10001 10001 10001',N:'10001 11001 10101 10011 10001 10001 10001',O:'01110 10001 10001 10001 10001 10001 01110',P:'11110 10001 10001 11110 10000 10000 10000',Q:'01110 10001 10001 10001 10101 10010 01101',R:'11110 10001 10001 11110 10100 10010 10001',S:'01111 10000 10000 01110 00001 00001 11110',T:'11111 00100 00100 00100 00100 00100 00100',U:'10001 10001 10001 10001 10001 10001 01110',V:'10001 10001 10001 10001 10001 01010 00100',W:'10001 10001 10001 10101 10101 10101 01010',X:'10001 01010 00100 00100 00100 01010 10001',Y:'10001 01010 00100 00100 00100 00100 00100',Z:'11111 00001 00010 00100 01000 10000 11111',
'0':'01110 10001 10011 10101 11001 10001 01110','1':'00100 01100 00100 00100 00100 00100 01110','2':'01110 10001 00001 00110 01000 10000 11111','3':'11110 00001 00001 01110 00001 00001 11110','4':'00010 00110 01010 10010 11111 00010 00010','5':'11111 10000 11110 00001 00001 10001 01110','6':'00110 01000 10000 11110 10001 10001 01110','7':'11111 00001 00010 00100 01000 01000 01000','8':'01110 10001 10001 01110 10001 10001 01110','9':'01110 10001 10001 01111 00001 00010 01100',
'.':'00000 00000 00000 00000 00000 01100 01100','!':'00100 00100 00100 00100 00100 00000 00100','?':'01110 10001 00001 00110 00100 00000 00100','&':'01100 10010 10100 01000 10101 10010 01101','-':'00000 00000 00000 01110 00000 00000 00000','+':'00000 00100 00100 01110 00100 00100 00000'};
export function glyphFor(ch) { return GLYPHS[String(ch || '').toUpperCase()] || GLYPHS['?']; }

// Render a text/initials icon to RGBA pixels (deterministic, used by tests and
// as the Node-side reference for the browser canvas rendering).
export function renderTextPixels(text, size, opts = {}) {
  const bg = hexToRgba(normalizeColor(opts.bg, '#4f46e5')); const fg = hexToRgba(normalizeColor(opts.fg, '#ffffff'));
  const px = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) px.set(bg, i * 4);
  const label = String(text || 'M').toUpperCase().slice(0, 2);
  const glyphW = 5, glyphH = 7, gap = 1; const totalW = label.length * glyphW + (label.length - 1) * gap;
  const scale = Math.max(1, Math.floor((size * 0.62) / Math.max(totalW, glyphH)));
  const wpx = totalW * scale, hpx = glyphH * scale; const x0 = Math.floor((size - wpx) / 2), y0 = Math.floor((size - hpx) / 2);
  for (let ci = 0; ci < label.length; ci++) { const rows = glyphFor(label[ci]).split(' ');
    for (let r = 0; r < glyphH; r++) for (let c = 0; c < glyphW; c++) { if (rows[r][c] !== '1') continue;
      for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) { const x = x0 + ci * (glyphW + gap) * scale + c * scale + dx, y = y0 + r * scale + dy; if (x < size && y < size) px.set(fg, (y * size + x) * 4); } } }
  return px;
}
export function renderSolidPixels(size, hex) { const px = new Uint8Array(size * size * 4); const c = hexToRgba(hex); for (let i = 0; i < size * size; i++) px.set(c, i * 4); return px; }

// Padded (maskable-safe) variant: artwork scaled into the center 80% on bg.
export function padPixels(src, size, bgHex) {
  const out = new Uint8Array(size * size * 4); const bg = hexToRgba(normalizeColor(bgHex, '#ffffff'));
  for (let i = 0; i < size * size; i++) out.set(bg, i * 4);
  const inner = Math.floor(size * 0.8), off = Math.floor((size - inner) / 2);
  for (let y = 0; y < inner; y++) for (let x = 0; x < inner; x++) { const sx = Math.floor(x * size / inner), sy = Math.floor(y * size / inner); out.set(src.subarray((sy * size + sx) * 4, (sy * size + sx) * 4 + 4), ((y + off) * size + (x + off)) * 4); }
  return out;
}

// ---------- Manifest / snippet / SVG ----------
export function buildManifest(opts = {}) {
  const name = String(opts.name || 'My Site').slice(0, 45); const short = String(opts.shortName || name).slice(0, 12);
  const icons = [ { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' }, { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' } ];
  if (opts.maskable) icons.push({ src: '/maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' });
  return JSON.stringify({ name, short_name: short, icons, theme_color: normalizeColor(opts.theme, '#ffffff'), background_color: normalizeColor(opts.bg, '#ffffff'), display: 'standalone', start_url: '/' }, null, 2) + '\n';
}
export function htmlSnippet(opts = {}) {
  return ['<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="shortcut icon" href="/favicon.ico">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">',
    '<meta name="theme-color" content="' + normalizeColor(opts.theme, '#ffffff') + '">'].join('\n');
}
function escXml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
export function svgForText(text, opts = {}) {
  const bg = normalizeColor(opts.bg, '#4f46e5'), fg = normalizeColor(opts.fg, '#ffffff'), label = escXml(String(text || 'M').toUpperCase().slice(0, 2));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="18" fill="' + bg + '"/><text x="50" y="68" font-family="Arial,Helvetica,sans-serif" font-size="52" font-weight="700" fill="' + fg + '" text-anchor="middle">' + label + '</text></svg>\n';
}
export function svgForEmoji(emoji, opts = {}) {
  const bg = normalizeColor(opts.bg, '#ffffff');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="18" fill="' + bg + '"/><text x="50" y="72" font-size="64" text-anchor="middle">' + escXml(String(emoji || '⭐')) + '</text></svg>\n';
}
export function planPack(opts = {}) {
  const files = ['favicon.ico', ...PACK.map(p => p.name), 'site.webmanifest'];
  if (opts.pro) { files.push('favicon.svg', 'maskable-512x512.png', 'android-chrome-512-dark.png', ...SOCIAL.map(s => s.name)); }
  return files;
}
const MilaCore = { PACK, ICO_SIZES, SOCIAL, crc32, adler32, pngEncode, pngDimensions, buildICO, parseICO, zipStore, zipList, normalizeColor, hexToRgba, initialsFrom, glyphFor, renderTextPixels, renderSolidPixels, padPixels, buildManifest, htmlSnippet, svgForText, svgForEmoji, planPack };
if (typeof globalThis !== 'undefined') globalThis.MilaCore = MilaCore;
export default MilaCore;
