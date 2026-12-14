import PP from '../src/core.js'; import assert from 'node:assert/strict';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// every spec: outPx aspect matches the print aspect, sources exist, ranges sane
for (const s of PP.SPECS) {
  ok(s.sources.length >= 1 && s.sources.every(x => /^https:\/\//.test(x.url)), s.id + ' sources');
  const ar = s.outPx[0] / s.outPx[1], pr = s.printMM[0] / s.printMM[1]; ok(Math.abs(ar - pr) / pr < 0.003, s.id + ' aspect ' + ar + ' vs ' + pr);
  if (s.headFrac) ok(s.headFrac[0] < s.headFrac[1] && s.headFrac[1] < 0.95, s.id + ' head range');
  const t = PP.headTarget(s); if (s.headFrac) ok(t >= s.headFrac[0] && t <= s.headFrac[1], s.id + ' target in range');
  ok(PP.topMargin(s) > 0 && PP.topMargin(s) + t < 1, s.id + ' margins fit');
}
// synthetic faces (tilted, off-center, any scale): auto crop must hit the target head size, center the head, and keep it in frame
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const s of PP.SPECS) for (let i = 0; i < 40; i++) {
  const W = 1500 + rnd() * 2500, H = 1500 + rnd() * 2500, a = (rnd() - 0.5) * 0.35, head = 300 + rnd() * 900;
  const c = [W * (0.3 + 0.4 * rnd()), H * (0.35 + 0.3 * rnd())], up = PP.rot(0, -head, a), eye = PP.rot(0, -head * 0.4, a), half = PP.rot(head * 0.15, 0, a);
  const face = { chin: c, crown: [c[0] + up[0], c[1] + up[1]], eyeL: [c[0] + eye[0] - half[0], c[1] + eye[1] - half[1]], eyeR: [c[0] + eye[0] + half[0], c[1] + eye[1] + half[1]] };
  const st = PP.autoCrop(s, face, W, H); const m = PP.measure(s, st, face, W, H);
  ok(Math.abs(m.headFrac - PP.headTarget(s)) < 1e-6, s.id + ' head frac ' + m.headFrac);
  ok(Math.abs(m.tiltDeg) < 1e-6, s.id + ' level'); ok(Math.abs(m.centerOffsetFrac) < 0.001, s.id + ' centered ' + m.centerOffsetFrac);
  if (s.eyeMinFromBottomFrac == null) ok(Math.abs(m.topPx - PP.topMargin(s) * s.outPx[1]) < 1e-6, s.id + ' top margin');
  const ck = PP.checks(s, m); const bad = ck.filter(x => !x.ok && x.id !== 'cover'); ok(bad.length === 0, s.id + ' checks ' + JSON.stringify(bad));
}
// toOut/fromOut round trip
{ const st = { scale: 0.37, angle: 0.2, cx: 900, cy: 1100 }; const p = [1234, 777]; const q = PP.toOut(st, 600, 600, p); const r = PP.fromOut(st, 600, 600, q); ok(Math.hypot(r[0] - p[0], r[1] - p[1]) < 1e-6, 'roundtrip'); }
// sheet layouts (mm)
const L = (sid, id) => PP.layout(PP.sheet(sid).mm, PP.spec(id).printMM, 0);
ok(L('4x6', 'us-passport').count === 6 && L('4x6', 'us-passport').gap === 0, 'US 2x2 on 4x6 = 6 edge to edge');
ok(L('4x6', 'uk-passport').count === 8, 'UK 35x45 on 4x6 = 8: ' + L('4x6', 'uk-passport').count);
ok(L('4x6', 'canada-passport').count === 4, 'Canada 50x70 on 4x6 = 4: ' + L('4x6', 'canada-passport').count);
ok(L('a4', 'uk-passport').count >= 20, 'A4 35x45: ' + L('a4', 'uk-passport').count);
for (const sh of PP.SHEETS) for (const s of PP.SPECS) { const l = PP.layout(sh.mm, s.printMM, 0); ok(l && l.count >= 1, sh.id + ' ' + s.id); const sl = PP.slots(l); ok(sl.length === l.count, 'slots'); const last = sl[sl.length - 1]; ok(last.x + l.w <= l.sw + 1e-6 && last.y + l.h <= l.sh + 1e-6 && sl[0].x >= -1e-6 && sl[0].y >= -1e-6, 'inside sheet ' + sh.id + ' ' + s.id); }
// JPEG dpi: with JFIF, and without (inserted)
const jf = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xFF, 0xD9]);
let o = PP.jpegSetDpi(jf, 300); const d = PP.jpegDpi(o); ok(d.units === 1 && d.x === 300 && d.y === 300 && o.length === jf.length, 'jfif dpi');
const nj = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE1, 0, 4, 0, 0, 0xFF, 0xD9]); o = PP.jpegSetDpi(nj, 600); ok(PP.jpegDpi(o).x === 600 && o[0] === 0xFF && o[1] === 0xD8 && o.length === nj.length + 18, 'jfif insert');
console.log('core tests passed:', n);
