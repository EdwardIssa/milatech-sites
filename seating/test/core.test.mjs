// node test/core.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = path.join(R, 'test', '_core.mjs');
fs.writeFileSync(tmp, fs.readFileSync(path.join(R, 'src', 'core.js')));
const C = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('PASS', name); };

ok('create + addTable defaults and ids', () => {
  const c = C.createChart('Party');
  const t = C.addTable(c, {});
  assert.equal(t.shape, 'round'); assert.equal(t.seats, 8); assert.equal(t.label, 'Table 1');
  const t2 = C.addTable(c, { shape: 'rect', seats: 6, label: 'Head table' });
  assert.equal(t2.seats, 6); assert.notEqual(t.id, t2.id);
  assert.equal(C.totalSeats(c), 14);
});
ok('clampSeats bounds', () => {
  assert.equal(C.clampSeats(0), 1); assert.equal(C.clampSeats(999), C.MAX_SEATS_PER_TABLE); assert.equal(C.clampSeats(7.6), 8);
});
ok('round seat positions: count and circle geometry', () => {
  const pos = C.seatPositions({ shape: 'round', seats: 8 });
  assert.equal(pos.length, 8);
  for (const p of pos) { const d = Math.hypot(p.x - 0.5, p.y - 0.5); assert.ok(Math.abs(d - 0.66) < 1e-9, 'on circle'); }
  assert.ok(Math.abs(pos[0].y - (0.5 - 0.66)) < 1e-9, 'first seat at top');
});
ok('rect seat positions: top/bottom split', () => {
  const pos = C.seatPositions({ shape: 'rect', seats: 7 });
  assert.equal(pos.length, 7);
  assert.equal(pos.filter(p => p.y < 0).length, 4);
  assert.equal(pos.filter(p => p.y > 1).length, 3);
  const pos2 = C.seatPositions({ shape: 'rect', seats: 10 });
  assert.equal(pos2.filter(p => p.y < 0).length, 5);
});
ok('parseNameList trims, dedupes case-insensitively', () => {
  assert.deepEqual(C.parseNameList(' Ann \nBob\nann\n\n  \nCid '), ['Ann', 'Bob', 'Cid']);
});
ok('parseCSV: plain, quoted commas, name header', () => {
  assert.deepEqual(C.parseCSV('Ann\nBob'), ['Ann', 'Bob']);
  assert.deepEqual(C.parseCSV('Name,Table\n"Smith, Ann",1\nBob,2'), ['Smith, Ann', 'Bob']);
  assert.deepEqual(C.parseCSV('x,Guest Name\ny,Zoe'), ['Zoe']);
  assert.deepEqual(C.parseCSV('a,"say ""hi"""\nZed,2'), ['a', 'Zed']);
});
ok('assign, displace, swap, unassign', () => {
  const c = C.createChart('x'); const t = C.addTable(c, { seats: 2 });
  const a = C.addGuest(c, 'Ann'), b = C.addGuest(c, 'Bob');
  assert.equal(C.assignSeat(c, a.id, t.id, 0), true);
  assert.equal(C.guestAt(c, t.id, 0).name, 'Ann');
  assert.equal(C.assignSeat(c, b.id, t.id, 0), true); // displaces Ann
  assert.equal(C.guestAt(c, t.id, 0).name, 'Bob');
  assert.equal(C.findGuest(c, a.id).tableId, null);
  C.assignSeat(c, a.id, t.id, 1);
  assert.equal(C.assignSeat(c, a.id, t.id, 0, true), true); // swap
  assert.equal(C.guestAt(c, t.id, 0).name, 'Ann');
  assert.equal(C.guestAt(c, t.id, 1).name, 'Bob');
  C.unassign(c, a.id); assert.equal(C.seatedCount(c), 1);
  assert.equal(C.assignSeat(c, a.id, t.id, 5), false); // out of range
  assert.equal(C.assignSeat(c, 'nope', t.id, 0), false);
});
ok('removeTable unseats its guests; setTableSeats shrinks safely', () => {
  const c = C.createChart('x'); const t = C.addTable(c, { seats: 4 });
  const a = C.addGuest(c, 'Ann'); C.assignSeat(c, a.id, t.id, 3);
  C.setTableSeats(c, t.id, 2); assert.equal(C.findGuest(c, a.id).tableId, null);
  C.assignSeat(c, a.id, t.id, 1); C.removeTable(c, t.id);
  assert.equal(C.findGuest(c, a.id).tableId, null); assert.equal(c.tables.length, 0);
});
ok('free seat limit: 30 ok, 31 blocked, pro unlimited', () => {
  const c = C.createChart('x');
  C.addTable(c, { seats: 10 }); C.addTable(c, { seats: 10 }); C.addTable(c, { seats: 10 });
  assert.equal(C.seatLimitOk(c, false), true);
  assert.equal(C.seatLimitOk(c, false, 1), false);
  assert.equal(C.seatLimitOk(c, true, 500), true);
  assert.equal(C.FREE_SEAT_LIMIT, 30);
});
ok('autoAssign fills in order and reports count', () => {
  const c = C.createChart('x'); const t = C.addTable(c, { seats: 3 });
  C.addGuests(c, ['A', 'B', 'C', 'D']);
  assert.equal(C.autoAssign(c), 3);
  assert.equal(C.unseated(c).length, 1);
  assert.equal(C.autoAssign(c), 0);
});
ok('serialize round-trip; deserialize rejects junk and fixes bad seats', () => {
  const c = C.createChart('Gala'); const t = C.addTable(c, { shape: 'rect', seats: 4, label: 'Head' });
  const a = C.addGuest(c, 'Ann'); C.assignSeat(c, a.id, t.id, 2);
  const back = C.deserialize(C.serialize(c));
  assert.equal(back.title, 'Gala'); assert.equal(back.tables[0].label, 'Head');
  assert.equal(C.guestAt(back, back.tables[0].id, 2).name, 'Ann');
  assert.equal(C.deserialize('not json'), null);
  assert.equal(C.deserialize('{"tables":{}}'), null);
  const bad = JSON.parse(C.serialize(c)); bad.guests[0].seat = 99;
  const fixed = C.deserialize(JSON.stringify(bad));
  assert.equal(fixed.guests[0].tableId, null);
});
ok('summary lines list tables, seats and unseated', () => {
  const c = C.createChart('Gala'); const t = C.addTable(c, { seats: 2, label: 'T1' });
  const a = C.addGuest(c, 'Ann'); C.addGuest(c, 'Bob'); C.assignSeat(c, a.id, t.id, 0);
  const lines = C.summaryLines(c);
  assert.ok(lines.some(l => l.includes('T1') && l.includes('2 seats')));
  assert.ok(lines.some(l => l === '  Seat 1: Ann'));
  assert.ok(lines.some(l => l === '  Seat 2: (empty)'));
  assert.ok(lines.some(l => l.startsWith('Not seated yet (1): Bob')));
});
ok('buildPdf: valid structure, xref offsets, multi-page', () => {
  const lines = ['Title', '']; for (let i = 0; i < 120; i++) lines.push('Line ' + i + ' with (parens) and \\ slash');
  const pdf = C.buildPdf(lines, 'My (Chart)');
  const s = new TextDecoder().decode(pdf);
  assert.ok(s.startsWith('%PDF-1.4'));
  assert.ok(s.includes('/Count 3'), 'three pages for 122 lines');
  assert.ok(s.includes('\\(Chart\\)'), 'title escaped');
  const xrefAt = Number(s.match(/startxref\n(\d+)/)[1]);
  assert.ok(s.slice(xrefAt).startsWith('xref'), 'startxref points at xref');
  const m = s.match(/1 0 obj/); const off = Number(s.slice(xrefAt).split('\n')[3].slice(0, 10));
  assert.equal(off, m.index, 'object 1 offset correct');
  assert.ok(s.endsWith('%%EOF'));
});
ok('wrapLine wraps long lines', () => {
  const w = C.wrapLine('word '.repeat(40).trim(), 50);
  assert.ok(w.length >= 4); assert.ok(w.every(l => l.length <= 50));
});
console.log('core OK:', n, 'checks');
