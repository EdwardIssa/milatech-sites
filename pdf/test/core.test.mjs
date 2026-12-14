import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const require = createRequire(import.meta.url); const MP = require('../src/core.js');
const P = (s, n, o) => MP.parseSpec(s, n, o);
// ranges
assert.deepEqual(P('1-3, 5', 10).pages, [0, 1, 2, 4]);
assert.deepEqual(P('8-', 10).pages, [7, 8, 9]);
assert.deepEqual(P('-3', 10).pages, [0, 1, 2]);
assert.deepEqual(P('1 – 3 ; 7', 10).pages, [0, 1, 2, 6], 'en dash, spaces, semicolons');
assert.deepEqual(P('odd', 5).pages, [0, 2, 4]); assert.deepEqual(P('even', 5).pages, [1, 3]);
assert.deepEqual(P('last', 7).pages, [6]); assert.deepEqual(P('2-last', 4).pages, [1, 2, 3]);
assert.deepEqual(P('5-3', 6).pages, [4, 3, 2], 'reverse range');
assert.deepEqual(P('3,1,3,2', 5).pages, [2, 0, 2, 1], 'typed order kept');
assert.deepEqual(P('3,1,3,2', 5, { unique: true }).pages, [0, 1, 2], 'unique sorts');
assert.deepEqual(P('', 3, { empty: 'all' }).pages, [0, 1, 2]); assert.deepEqual(P('  ', 3, { empty: 'none' }).pages, []);
assert.equal(P('', 3).ok, false);
assert.equal(P('0', 5).ok, false); assert.match(P('12', 10).error, /Page 12 does not exist: this PDF has 10 pages/); assert.match(P('1-11', 10).error, /Page 11/);
assert.equal(P('abc', 5).ok, false); assert.match(P('2', 1).error, /1 page\./);
assert.equal(MP.fmtPages([0, 1, 2, 4, 6, 7]), '1-3,5,7-8'); assert.equal(MP.fmtPages([2, 0, 1]), '3,1-2');
// split plans
let r = MP.planSplit(10, { mode: 'ranges', spec: '1-3, 4-6, 7-' }); assert.equal(r.outputs.length, 3); assert.deepEqual(r.outputs[2].pages, [6, 7, 8, 9]);
r = MP.planSplit(10, { mode: 'ranges', spec: '1-3, 9', combine: true }); assert.equal(r.outputs.length, 1); assert.deepEqual(r.outputs[0].pages, [0, 1, 2, 8]);
r = MP.planSplit(7, { mode: 'every', every: 3 }); assert.deepEqual(r.outputs.map(o => o.pages.length), [3, 3, 1]);
r = MP.planSplit(4, { mode: 'each' }); assert.equal(r.outputs.length, 4);
assert.equal(MP.planSplit(4, { mode: 'every', every: 0 }).ok, false); assert.equal(MP.planSplit(4, { mode: 'ranges', spec: '5' }).ok, false);
r = MP.planBookmarks(12, [{ title: 'Ch 2', page: 5 }, { title: 'Ch 1', page: 2 }, { title: 'Ch 3', page: 9 }, { title: 'dup', page: 9 }]);
assert.deepEqual(r.outputs.map(o => o.pages.length), [2, 3, 4, 3]); assert.equal(r.outputs[0].title, 'Front'); assert.equal(r.outputs[3].title, 'Ch 3');
assert.equal(MP.planBookmarks(5, []).ok, false); assert.equal(MP.planBookmarks(5, [{ title: 'x', page: 9 }]).ok, false);
const sn = MP.splitNames('My Doc', MP.planSplit(20, { mode: 'every', every: 5 }).outputs, 'every'); assert.equal(sn[0].name, 'My Doc-01-pages-1-5.pdf'); assert.equal(sn[3].pages.length, 5);
assert.equal(MP.splitNames('a', MP.planSplit(3, { mode: 'each' }).outputs, 'each')[1].name, 'a-02-page-2.pdf');
const bn = MP.splitNames('a', MP.planBookmarks(6, [{ title: 'Intro/One?', page: 0 }, { title: 'Intro/One?', page: 3 }]).outputs, 'bookmarks'); assert.equal(new Set(bn.map(x => x.name)).size, 2); assert.ok(!/[\/?]/.test(bn[0].name.replace('.pdf', '')));
// rotation / keep / reorder
assert.deepEqual(MP.rotateBy([0, 0, 90], [0, 2], 270), [270, 0, 0]); assert.equal(MP.normRot(-90), 270); assert.equal(MP.normRot(450), 90);
assert.deepEqual(MP.planKeep(5, { 1: 1, 3: 1 }), [0, 2, 4]);
assert.equal(MP.reorderCheck(3, [2, 0, 1]).ok, true); assert.match(MP.reorderCheck(3, [0, 0, 1]).error, /twice/); assert.match(MP.reorderCheck(3, [0, 1]).error, /Page 3 is missing/);
// free limits
assert.match(MP.freeCheck('merge', 5, { name: 'a.pdf', size: 10 }), /up to 5/); assert.equal(MP.freeCheck('merge', 4, { name: 'a.pdf', size: 10 }), '');
assert.match(MP.freeCheck('rotate', 1, { name: 'a.pdf', size: 10 }), /one PDF at a time/); assert.match(MP.freeCheck('merge', 0, { name: 'big.pdf', size: 26e6 }), /25\.0 MB/);
assert.equal(MP.baseName('C:\\x\\My File.PDF'), 'My File'); assert.equal(MP.cleanName('a/b:c?.pdf'), 'a-b-c-.pdf'); assert.equal(MP.fmtBytes(1500000), '1.50 MB');
const used = {}; assert.equal(MP.uniqueName('a.pdf', used), 'a.pdf'); assert.equal(MP.uniqueName('a.pdf', used), 'a (2).pdf');
// zip
const z = MP.makeZip([{ name: 'a.txt', data: new TextEncoder().encode('hello') }, { name: 'ü.pdf', data: new Uint8Array(1000).fill(7) }]);
assert.equal(MP.crc32(new TextEncoder().encode('123456789')), 0xCBF43926); assert.equal(z[0], 0x50); assert.ok(z.length > 1100);
console.log('core OK');
