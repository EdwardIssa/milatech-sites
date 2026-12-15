// node test/core.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = path.join(R, 'test', '_core.mjs');
fs.writeFileSync(tmp, fs.readFileSync(path.join(R, 'src', 'core.js')));
const C = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('PASS', name); };

ok('font sets: 8 free + 12 pro, all listed with flags', () => {
  assert.equal(C.FONTS_FREE.length, 8);
  assert.equal(C.FONTS_PRO.length, 12);
  const all = C.allFonts(false);
  assert.equal(all.length, 20);
  assert.equal(all.filter(f => f.pro).length, 12);
  assert.equal(all.filter(f => !f.pro).length, 8);
  assert.equal(new Set(all.map(f => f.family)).size, 20);
});
ok('isProFont / fontByFamily', () => {
  assert.equal(C.isProFont('Great Vibes'), false);
  assert.equal(C.isProFont('Alex Brush'), true);
  assert.equal(C.isProFont('No Such Font'), false);
  assert.equal(C.fontByFamily('Caveat').style.length > 0, true);
  assert.equal(C.fontByFamily('Nope'), null);
});
ok('googleFontsUrl covers every family once, display=swap', () => {
  const u = C.googleFontsUrl();
  assert.ok(u.startsWith('https://fonts.googleapis.com/css2?family='));
  assert.ok(u.endsWith('&display=swap'));
  for (const f of C.allFonts(true)) assert.ok(u.includes('family=' + f.family.replace(/ /g, '+')), f.family);
});
ok('normalizeName trims, collapses, caps at 60', () => {
  assert.equal(C.normalizeName('  Ada   Lovelace '), 'Ada Lovelace');
  assert.equal(C.normalizeName(''), '');
  assert.equal(C.normalizeName(null), '');
  assert.equal(C.normalizeName('x'.repeat(90)).length, 60);
});
ok('normalizeColor validates hex with fallback', () => {
  assert.equal(C.normalizeColor('#AABBCC'), '#aabbcc');
  assert.equal(C.normalizeColor('blue'), '#1a1a2e');
  assert.equal(C.normalizeColor('#12345'), '#1a1a2e');
  assert.equal(C.normalizeColor(42, '#010203'), '#010203');
});
ok('clampSlant / clampSize bounds', () => {
  assert.equal(C.clampSlant(45), 30); assert.equal(C.clampSlant(-45), -30); assert.equal(C.clampSlant(7), 7); assert.equal(C.clampSlant('x'), 0);
  assert.equal(C.clampSize(10), 40); assert.equal(C.clampSize(500), 200); assert.equal(C.clampSize(96), 96);
});
ok('planExport: free PNG 2x, SVG gated, Pro hi-res 4x', () => {
  assert.deepEqual(C.planExport({ pro: false, format: 'png' }), { allowed: true, format: 'png', scale: 2, hiRes: false });
  const svgFree = C.planExport({ pro: false, format: 'svg' });
  assert.equal(svgFree.allowed, false); assert.equal(svgFree.reason, 'pro-svg');
  assert.deepEqual(C.planExport({ pro: true, format: 'svg' }), { allowed: true, format: 'svg', scale: 2, hiRes: false });
  assert.deepEqual(C.planExport({ pro: true, format: 'png', hiRes: true }), { allowed: true, format: 'png', scale: 4, hiRes: true });
  assert.deepEqual(C.planExport({ pro: false, format: 'png', hiRes: true }), { allowed: true, format: 'png', scale: 2, hiRes: false });
});
ok('canDraw is Pro only', () => { assert.equal(C.canDraw(false), false); assert.equal(C.canDraw(true), true); });
ok('chaikin preserves endpoints and multiplies points', () => {
  const pts = [{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 0 }];
  const s1 = C.chaikin(pts, 1);
  assert.deepEqual(s1[0], { x: 0, y: 0 });
  assert.deepEqual(s1[s1.length - 1], { x: 20, y: 0 });
  assert.equal(s1.length, 6); // 2 + 2*(n-1)
  const s2 = C.chaikin(pts, 2);
  assert.equal(s2.length, 12);
  assert.deepEqual(C.chaikin([{ x: 1, y: 1 }], 2), [{ x: 1, y: 1 }]);
  assert.deepEqual(C.chaikin([], 2), []);
});
ok('chaikin smoothing shortens a zigzag path (corner cutting)', () => {
  const zig = []; for (let i = 0; i <= 10; i++) zig.push({ x: i * 10, y: i % 2 ? 20 : 0 });
  assert.ok(C.pathLength(C.chaikin(zig, 2)) < C.pathLength(zig));
});
ok('midpointSegments shape', () => {
  assert.deepEqual(C.midpointSegments([]), []);
  const one = C.midpointSegments([{ x: 3, y: 4 }]);
  assert.equal(one.length, 1); assert.equal(one[0].dot, true);
  const segs = C.midpointSegments([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }]);
  assert.equal(segs.length, 3);
  assert.deepEqual(segs[0], { move: { x: 0, y: 0 } });
  assert.deepEqual(segs[1].quad, { x: 10, y: 0 });
  assert.deepEqual(segs[1].to, { x: 15, y: 0 });
  assert.deepEqual(segs[2], { line: { x: 20, y: 0 } });
});
ok('pathLength euclidean', () => {
  assert.equal(C.pathLength([{ x: 0, y: 0 }, { x: 3, y: 4 }]), 5);
  assert.equal(C.pathLength([]), 0);
});
ok('escapeXml escapes all five', () => {
  assert.equal(C.escapeXml('<a & "b">'), '&lt;a &amp; &quot;b&quot;&gt;');
});
ok('svgSignature deterministic, carries text/family/color, escapes, clamps', () => {
  const a = C.svgSignature({ text: 'Ada Lovelace', family: 'Caveat', size: 96, color: '#112233', slant: 10 });
  assert.equal(a, C.svgSignature({ text: 'Ada Lovelace', family: 'Caveat', size: 96, color: '#112233', slant: 10 }));
  assert.ok(a.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(a.includes('>Ada Lovelace</text>'));
  assert.ok(a.includes('font-family="Caveat, cursive"'));
  assert.ok(a.includes('fill="#112233"'));
  assert.ok(a.includes('skewX(-10)'));
  const evil = C.svgSignature({ text: '<b>&', family: 'Caveat' });
  assert.ok(evil.includes('&lt;b&gt;&amp;'));
  const bad = C.svgSignature({ text: 'X', family: 'Forged Font', color: 'red', slant: 99 });
  assert.ok(bad.includes('font-family="Great Vibes, cursive"'));
  assert.ok(bad.includes('fill="#1a1a2e"'));
  assert.ok(bad.includes('skewX(-30)'));
});
console.log('core OK:', n, 'checks');
