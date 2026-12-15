// Mila QR core tests: payload builders, QR structure against known geometry, SVG, determinism.
// node test/core.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)), R = path.join(D, '..');
vm.runInThisContext(fs.readFileSync(path.join(R, 'src', 'qrcode.js'), 'utf8'));
const C = (await import(pathToFileURL(path.join(R, 'src', 'core.js')).href)).default;
const steps = []; const ok = (n, c) => { assert.ok(c, n); steps.push(n); };

// payload builders
ok('url keeps scheme', C.buildUrlPayload('https://a.b/c') === 'https://a.b/c');
ok('url adds https to bare domain', C.buildUrlPayload('example.com/menu') === 'https://example.com/menu');
ok('text passthrough', C.buildTextPayload('  hello world ') === 'hello world');
ok('wifi wpa exact', C.buildWifiPayload({ ssid: 'Home;Net', password: 'p@ss:word', security: 'WPA' }) === 'WIFI:T:WPA;S:Home\\;Net;P:p@ss\\:word;;');
ok('wifi open omits password', C.buildWifiPayload({ ssid: 'Cafe', security: 'nopass' }) === 'WIFI:T:nopass;S:Cafe;;');
ok('wifi hidden flag', C.buildWifiPayload({ ssid: 'H', password: 'x', hidden: true }).includes('H:true;'));
const vc = C.buildVCardPayload({ firstName: 'Jane', lastName: 'Doe', org: 'Acme, Inc', phone: '+1 (248) 555-1234', email: 'j@x.com' });
ok('vcard framing', vc.startsWith('BEGIN:VCARD\r\nVERSION:3.0') && vc.endsWith('END:VCARD'));
ok('vcard N and FN', vc.includes('N:Doe;Jane;;;') && vc.includes('FN:Jane Doe'));
ok('vcard phone cleaned', vc.includes('TEL;TYPE=CELL:+12485551234'));
ok('vcard org escaped', vc.includes('ORG:Acme\\, Inc'));
ok('email payload exact', C.buildEmailPayload({ to: 'a@b.com', subject: 'Hi there', body: 'Line 1\nLine 2' }) === 'mailto:a@b.com?subject=Hi%20there&body=Line%201%0ALine%202');
ok('sms payload', C.buildSmsPayload({ phone: '+1 248-555-1234', message: 'Hi' }) === 'SMSTO:+12485551234:Hi');
ok('phone payload', C.buildPhonePayload({ phone: '(248) 555-1234' }) === 'tel:2485551234');
ok('type lists', C.FREE_TYPES.join() === 'url,text' && C.PRO_TYPES.join() === 'wifi,vcard,email,sms,phone');

// QR structure: "HELLO WORLD" at ECC M is a version-1 code (21x21)
const qr = C.encodeQr('HELLO WORLD', 'M');
ok('v1 size 21', qr.size === 21 && qr.version === 1);
const m = qr.modules;
ok('finder TL dark corners', m[0][0] === true && m[0][6] === true && m[6][0] === true);
ok('finder TL inner light + core', m[1][1] === false && m[2][2] === true);
ok('separators light', m[0][7] === false && m[7][0] === false && m[7][7] === false);
ok('finder TR + BL', m[0][qr.size - 1] === true && m[qr.size - 1][0] === true);
ok('timing pattern', m[6][8] === true && m[6][9] === false);
const qr2 = C.encodeQr('HELLO WORLD', 'M');
ok('deterministic', JSON.stringify(qr2.modules) === JSON.stringify(m));
const big = C.encodeQr('https://example.com/' + 'menu/'.repeat(40), 'M');
ok('longer content, bigger code', big.size > 21 && big.version > 1);
const uni = C.encodeQr('WIFI:T:WPA;S:Café;P:päss;;', 'M');
ok('utf8 payload encodes', uni.size >= 21);

// SVG export
const svg = C.qrToSvg(qr, { fg: '#112233', bg: '#ffffff' });
ok('svg framing', svg.startsWith('<svg') && svg.includes('viewBox="0 0 29 29"'));
ok('svg colors', svg.includes('fill="#112233"') && svg.includes('fill="#ffffff"'));
ok('svg has module path', /<path d="M\d+,\d+h1v1h-1z/.test(svg));

// colors + errors
ok('color normalize', C.normalizeColor('#AABBCC', '#000') === '#aabbcc' && C.normalizeColor('red', '#010203') === '#010203');
assert.throws(() => C.buildWifiPayload({ password: 'x' }), /SSID/); steps.push('wifi ssid required');
assert.throws(() => C.encodeQr(''), /Nothing/); steps.push('empty payload rejected');
assert.throws(() => C.encodeQr('x'.repeat(3000)), /too long/); steps.push('oversize payload rejected');
console.log('core OK: ' + steps.length + ' checks');
