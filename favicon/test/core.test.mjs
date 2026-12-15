// node test/core.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = path.join(R, 'test', '_core.mjs');
fs.writeFileSync(tmp, fs.readFileSync(path.join(R, 'src', 'core.js')));
const C = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('PASS', name); };
const pngFor = (size, text) => C.pngEncode(size, size, C.renderTextPixels(text || 'M', size, { bg: '#4f46e5', fg: '#ffffff' }));

ok('crc32 known vector', () => assert.equal(C.crc32(new TextEncoder().encode('123456789')), 0xCBF43926));
ok('png encode: dimensions read back for every pack size', () => {
  for (const p of C.PACK) { const png = pngFor(p.size); const d = C.pngDimensions(png); assert.equal(d.width, p.size, p.name); assert.equal(d.height, p.size, p.name); assert.equal(png[1], 80); }
});
ok('png encode rejects bad buffer', () => assert.throws(() => C.pngEncode(4, 4, new Uint8Array(10))));
ok('ICO: header, count and embedded PNG layers are valid', () => {
  const ico = C.buildICO({ 16: pngFor(16), 32: pngFor(32), 48: pngFor(48) });
  assert.equal(ico[2], 1); // type = icon
  const entries = C.parseICO(ico);
  assert.equal(entries.length, 3);
  assert.deepEqual(entries.map(e => e.width), [16, 32, 48]);
  for (const e of entries) { const layer = ico.subarray(e.offset, e.offset + e.bytes); const d = C.pngDimensions(layer); assert.equal(d.width, e.width); assert.equal(d.height, e.height); }
});
ok('ICO: single-size input still builds', () => { const e = C.parseICO(C.buildICO({ 32: pngFor(32) })); assert.equal(e.length, 1); assert.equal(e[0].width, 32); });
ok('ICO: empty input throws', () => assert.throws(() => C.buildICO({})));
ok('ZIP: store round-trips names, sizes and CRCs', () => {
  const files = [{ name: 'favicon.ico', data: C.buildICO({ 16: pngFor(16), 32: pngFor(32), 48: pngFor(48) }) }, { name: 'site.webmanifest', data: new TextEncoder().encode(C.buildManifest({ name: 'Test' })) }];
  const zip = C.zipStore(files); const list = C.zipList(zip);
  assert.deepEqual(list.map(f => f.name), ['favicon.ico', 'site.webmanifest']);
  for (let i = 0; i < files.length; i++) { assert.equal(list[i].size, files[i].data.length); assert.equal(list[i].crc, C.crc32(files[i].data)); assert.deepEqual(zip.subarray(list[i].dataOffset, list[i].dataOffset + list[i].size), files[i].data); }
});
ok('manifest: name, theme and both android icons', () => {
  const m = JSON.parse(C.buildManifest({ name: 'My Shop', theme: '#112233', bg: '#ffffff' }));
  assert.equal(m.name, 'My Shop'); assert.equal(m.theme_color, '#112233'); assert.equal(m.display, 'standalone');
  assert.deepEqual(m.icons.map(i => i.sizes), ['192x192', '512x512']);
});
ok('manifest: maskable icon only when requested', () => {
  const plain = JSON.parse(C.buildManifest({ name: 'X' })); assert.ok(!plain.icons.some(i => i.purpose === 'maskable'));
  const pro = JSON.parse(C.buildManifest({ name: 'X', maskable: true })); assert.ok(pro.icons.some(i => i.purpose === 'maskable' && i.sizes === '512x512'));
});
ok('snippet: links ico, pngs, touch icon, manifest, theme', () => {
  const s = C.htmlSnippet({ theme: '#445566' });
  for (const frag of ['favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon', 'site.webmanifest', '#445566']) assert.ok(s.includes(frag), frag);
});
ok('text rendering is deterministic', () => {
  const a = C.renderTextPixels('AB', 64, { bg: '#123456', fg: '#ffffff' });
  const b = C.renderTextPixels('AB', 64, { bg: '#123456', fg: '#ffffff' });
  assert.deepEqual(a, b);
  const pngA = C.pngEncode(64, 64, a); assert.equal(C.crc32(pngA), C.crc32(C.pngEncode(64, 64, b)));
});
ok('text rendering differs by letter and draws foreground', () => {
  const a = C.renderTextPixels('A', 48, {}), b = C.renderTextPixels('B', 48, {});
  assert.notDeepEqual(a, b);
  let fg = 0; for (let i = 0; i < a.length; i += 4) if (a[i] === 255 && a[i + 1] === 255 && a[i + 2] === 255) fg++;
  assert.ok(fg > 20, 'foreground pixels drawn: ' + fg);
});
ok('initialsFrom rules', () => { assert.equal(C.initialsFrom('Mila Tech'), 'MT'); assert.equal(C.initialsFrom('mila'), 'MI'); assert.equal(C.initialsFrom(''), 'M'); assert.equal(C.initialsFrom('a b c'), 'AC'); });
ok('normalizeColor validates hex', () => { assert.equal(C.normalizeColor('#AABBCC'), '#aabbcc'); assert.equal(C.normalizeColor('red'), '#4f46e5'); assert.equal(C.normalizeColor('#12345'), '#4f46e5'); });
ok('padPixels keeps size and centers artwork', () => {
  const src = C.renderSolidPixels(100, '#ff0000'); const out = C.padPixels(src, 100, '#ffffff');
  assert.equal(out.length, src.length);
  const at = (x, y) => [...out.subarray((y * 100 + x) * 4, (y * 100 + x) * 4 + 3)];
  assert.deepEqual(at(50, 50), [255, 0, 0]); assert.deepEqual(at(1, 1), [255, 255, 255]);
});
ok('SVG text export is deterministic and carries colors + label', () => {
  const a = C.svgForText('mt', { bg: '#112233', fg: '#ffffff' }); assert.equal(a, C.svgForText('MT', { bg: '#112233', fg: '#ffffff' }));
  assert.ok(a.includes('<svg') && a.includes('#112233') && a.includes('>MT</text>'));
});
ok('SVG emoji export carries the emoji', () => { const s = C.svgForEmoji('🚀', { bg: '#000000' }); assert.ok(s.includes('🚀') && s.includes('#000000')); });
ok('planPack: free list vs pro list', () => {
  const free = C.planPack({}); assert.ok(free.includes('favicon.ico') && free.includes('site.webmanifest') && !free.includes('favicon.svg'));
  const pro = C.planPack({ pro: true }); for (const f of ['favicon.svg', 'maskable-512x512.png', 'og-image.png', 'twitter-card.png', 'social-square.png']) assert.ok(pro.includes(f), f);
});
console.log('core OK:', n, 'checks');
