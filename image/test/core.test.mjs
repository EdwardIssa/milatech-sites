// node test/core.test.mjs  -> offline checks of core.js (targets, names, ZIP, PDF)
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url); const MI = require('../src/core.js');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
ok(MI.targetBytes(200, 'KB') === 200000, 'target kb'); ok(MI.targetBytes(1, 'MB') === 1000000, 'target mb'); ok(MI.targetBytes(-1, 'KB') === 0, 'neg');
ok(MI.labelTarget(1000000) === '1 MB' && MI.labelTarget(200000) === '200 KB', 'labels');
ok(MI.applyPattern('{name}-{kb}kb', { name: 'IMG_1.HEIC', index: 1, bytes: 199001, ext: 'jpg' }) === 'IMG_1-200kb.jpg', 'pattern');
ok(MI.applyPattern('photo-{nnn}-{target}', { name: 'a.png', index: 7, target: 50000, ext: 'webp' }) === 'photo-007-50kb.webp', 'pattern2');
ok(MI.applyPattern('../{name}', { name: 'x.jpg', index: 1, ext: 'jpg' }).indexOf('/') < 0, 'no slash');
const used = {}; ok(MI.uniqueName('a.jpg', used) === 'a.jpg' && MI.uniqueName('a.jpg', used) === 'a (2).jpg', 'unique');
ok(MI.isHeicName('IMG.HEIC') && MI.isHeicName('x', 'image/heif') && !MI.isHeicName('a.jpg', 'image/jpeg'), 'heic name');
const heic = fs.readFileSync(new URL('./samples/example.heic', import.meta.url)); ok(MI.isHeicBytes(heic.subarray(0, 16)), 'heic magic');
const jpg = fs.readFileSync(new URL('./samples/photo_4032.jpg', import.meta.url)); ok(!MI.isHeicBytes(jpg.subarray(0, 16)), 'jpg not heic');
ok(MI.crc32(new TextEncoder().encode('123456789')) === 0xCBF43926, 'crc32');
ok(MI.nextScale(1, 400000, 100000) < 0.5, 'scale');
const zip = MI.makeZip([{ name: 'dir/a.jpg', data: new Uint8Array(jpg), date: new Date(2025, 5, 1, 10, 30) }, { name: 'report.csv', data: new TextEncoder().encode(MI.csvRow(['a,b', 'c"d'])), date: new Date() }]);
fs.writeFileSync(new URL('./_t.zip', import.meta.url), zip);
const pdf = MI.jpegsToPdf([{ data: new Uint8Array(jpg), w: 4032, h: 3024 }, { data: new Uint8Array(jpg), w: 4032, h: 3024 }]);
fs.writeFileSync(new URL('./_t.pdf', import.meta.url), pdf);
const py = execFileSync('python', ['-c', "import zipfile,sys,hashlib\nz=zipfile.ZipFile(sys.argv[1]);print(z.testzip(), z.namelist(), z.getinfo('dir/a.jpg').date_time, len(z.read('dir/a.jpg')), z.read('report.csv'))", new URL('./_t.zip', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')]).toString().trim();
ok(py.startsWith("None ['dir/a.jpg', 'report.csv'] (2025, 6, 1, 10, 30, 0) " + jpg.length) && py.includes('"a,b","c""d"'), 'zip valid: ' + py);
let pdfOk = '';
try { pdfOk = execFileSync('python', ['-c', "import sys\nfrom pypdf import PdfReader\nr=PdfReader(sys.argv[1]);print(len(r.pages), r.pages[0].mediabox.width, r.pages[0].mediabox.height)", new URL('./_t.pdf', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')]).toString().trim(); } catch (e) { pdfOk = 'ERR ' + String(e.stderr || e).slice(0, 200); }
ok(pdfOk === '2 4032 3024', 'pdf valid: ' + pdfOk);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
