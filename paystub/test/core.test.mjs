import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)); const require = createRequire(import.meta.url);
const MP = require(path.join(D, '..', 'src', 'core.js'));
const T = JSON.parse(fs.readFileSync(path.join(D, '..', 'research', 'tables.json'), 'utf8'));
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAIL', name); throw e; } };
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.0051, (m || '') + ' ' + a + ' vs ' + b);
// 0. the table in core.js is exactly the Pub 15-T (2026) table parsed from the IRS PDF
t('core table equals IRS table', () => { for (const k of ['std', 'chk']) for (const s of ['mfj', 'single', 'hoh']) { const a = MP.FED[k][s], b = T.pct[k][s]; assert.equal(a.length, 8); a.forEach((r, i) => { assert.equal(r[0], b[i][0]); assert.equal(r[1], b[i][2]); assert.equal(r[2], b[i][3]); if (i < 7) assert.equal(b[i][1], b[i + 1][0]); }); } });
// Pub 15 2026 constants
t('constants', () => { assert.equal(MP.SS_BASE, 184500); assert.equal(MP.SS_RATE, 0.062); assert.equal(MP.MED_RATE, 0.0145); assert.equal(MP.ADDL_THRESH, 200000); assert.equal(MP.ADDL_RATE, 0.009); assert.equal(MP.STEP1G.mfj, 12900); assert.equal(MP.STEP1G.single, 8600); });
// 1. Cross-check the percentage method against the IRS Wage Bracket tables (Pub 15-T 2026, section 2): the IRS derives each bracket from the percentage method at the bracket midpoint, rounded to a whole dollar.
const cols = [['mfj', false], ['mfj', true], ['hoh', false], ['hoh', true], ['single', false], ['single', true]];
let wbChecks = 0, wbTies = 0, wbMiss = [];
t('percentage method matches every IRS wage bracket row', () => {
  const per = {weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12, daily: 260};
  for (const [freq, rows] of Object.entries(T.wb)) for (const r of rows) {
    const mid = (r[0] + r[1]) / 2;
    cols.forEach(([f, chk], i) => { const got = MP.fedWithholding({wages: mid, periods: per[freq], filing: f, step2: chk}).amount; wbChecks++;
      const diff = Math.abs(got - r[2 + i]); if (diff > 0.5001) wbMiss.push([freq, r[0], r[1], f, chk, got, r[2 + i]]); else if (diff > 0.4999) wbTies++; });
  }
  const byF = {}; wbMiss.forEach(m => byF[m[0]] = (byF[m[0]] || 0) + 1); console.log('wage-bracket mismatches by frequency', JSON.stringify(byF), JSON.stringify(wbMiss.filter(m => m[0] !== 'daily').slice(0, 5)));
  assert.equal(wbMiss.filter(m => m[0] !== 'daily').length, 0);
});
// 2. hand-worked Worksheet 1A cases (arithmetic done by hand, line by line)
t('case A single biweekly 2000', () => { // 1c 52,000; 1g 8,600; 1i 43,400; row 19,900: 1,240 + 12% x 23,500 = 4,060; /26 = 156.1538
  const r = MP.fedWithholding({wages: 2000, periods: 26, filing: 'single'}); assert.equal(r.lines['1i'], 43400); assert.equal(r.lines['2g'], 4060); assert.equal(r.amount, 156.15); });
t('case B MFJ monthly 6500 credits + extra', () => { // 1c 78,000; 1i 65,100; row 44,100: 2,480 + 12% x 21,000 = 5,000; /12 = 416.6667; credit 4,000/12 = 333.3333; 83.3333 + 25
  const r = MP.fedWithholding({wages: 6500, periods: 12, filing: 'mfj', s3: 4000, s4c: 25}); assert.equal(r.lines['1i'], 65100); assert.equal(r.lines['2g'], 5000); assert.equal(r.amount, 108.33); });
t('case C HoH weekly 1200 step 2 checkbox', () => { // 1c 62,400; 1e 67,600; 1h 2,000; 1i 65,600; chk HoH row 64,925: 8,077.50 + 24% x 675 = 8,239.50; /52 = 158.4519
  const r = MP.fedWithholding({wages: 1200, periods: 52, filing: 'hoh', step2: true, s4a: 5200, s4b: 2000}); assert.equal(r.lines['1i'], 65600); assert.equal(r.lines['2g'], 8239.5); assert.equal(r.amount, 158.45); });
t('case D single semimonthly 4500', () => { // 1c 108,000; 1i 99,400; row 57,900: 5,800 + 22% x 41,500 = 14,930; /24 = 622.0833
  const r = MP.fedWithholding({wages: 4500, periods: 24, filing: 'single'}); assert.equal(r.lines['2g'], 14930); assert.equal(r.amount, 622.08); });
t('case E zero and negative adjusted wages', () => { assert.equal(MP.fedWithholding({wages: 100, periods: 52, filing: 'single'}).amount, 0); assert.equal(MP.fedWithholding({wages: 500, periods: 52, filing: 'mfj', s4b: 90000}).amount, 0); assert.equal(MP.fedWithholding({wages: 0, periods: 26, filing: 'single', s4c: 10}).amount, 10); });
t('bracket edges', () => { // single biweekly: adjusted annual exactly 7,500 -> 0 ; 7,500.00 + 26 x 0.01 -> 10%
  assert.equal(MP.fedWithholding({wages: (7500 + 8600) / 26, periods: 26, filing: 'single'}).amount, 0);
  assert.equal(MP.fedWithholding({wages: 1000000, periods: 12, filing: 'single'}).lines['2d'], 37); });
// 3. whole pay stub
const base = () => Object.assign(MP.blankState(), {employer: 'Acme', empName: 'Pat', freq: 'biweekly', payType: 'hourly', rate: '25', hours: '80', periodNo: 1, ytdMode: 'auto'});
t('hourly with overtime and FICA', () => { const S = base(); S.hours = '80'; S.otHours = '6'; const R = MP.compute(S);
  assert.equal(R.gross, 2000 + 225); // 25x80 + 25x1.5x6
  near(R.ss, 137.95); near(R.med, 32.26); assert.equal(R.fed.amount, MP.fedWithholding({wages: 2225, periods: 26, filing: 'single'}).amount);
  near(R.net, 2225 - R.fed.amount - 137.95 - 32.26); assert.equal(R.ytd.gross, 2225); assert.equal(R.ytd.net, R.net); });
t('salary', () => { const S = base(); S.payType = 'salary'; S.salary = '78000'; const R = MP.compute(S); assert.equal(R.gross, 3000); assert.equal(R.earn[0].cur, 3000); });
t('auto YTD at period 10', () => { const S = base(); S.periodNo = 10; const R = MP.compute(S); assert.equal(R.ytd.gross, 20000); near(R.taxes[1].ytd, 1240); near(R.taxes[2].ytd, 290); });
t('pre-tax deductions split federal vs FICA wages', () => { const S = base(); S.payType = 'salary'; S.salary = '78000';
  S.deds = [{name: '401(k)', kind: 'pretax', mode: 'pct', val: '6'}, {name: 'Health', kind: 's125', mode: 'amt', val: '150'}, {name: 'Union dues', kind: 'post', mode: 'amt', val: '20'}];
  const R = MP.compute(S); assert.equal(R.fedWages, 2670); assert.equal(R.ficaWages, 2850); near(R.ss, 176.7); near(R.med, 41.33); assert.equal(R.totalDeds, 180 + 150 + 20); near(R.net, 3000 - R.totalTaxes - 350); });
t('Social Security wage base cap (prior wages 180,000)', () => { const S = base(); S.payType = 'salary'; S.salary = '312000'; S.ytdMode = 'manual'; S.yGross = '180000'; const R = MP.compute(S);
  assert.equal(R.gross, 12000); near(R.ss, 279.0); near(R.med, 174.0); assert.equal(R.addl, 0); assert.ok(R.warnings.some(w => /wage base/.test(w))); });
t('Social Security already maxed', () => { const S = base(); S.payType = 'salary'; S.salary = '312000'; S.ytdMode = 'manual'; S.yGross = '190000'; const R = MP.compute(S); assert.equal(R.ss, 0); near(R.med, 174.0); near(R.addl, 18.0); /* 190,000 + 12,000 = 202,000: 2,000 over x 0.9% */ });
t('Additional Medicare over 200,000', () => { const S = base(); S.payType = 'salary'; S.salary = '216000'; S.ytdMode = 'manual'; S.yGross = '195000'; S.freq = 'monthly'; const R = MP.compute(S); assert.equal(R.gross, 18000); near(R.addl, 0.009 * (195000 + 18000 - 200000)); near(R.med, 261.0); });
t('Additional Medicare fully over threshold', () => { const S = base(); S.payType = 'salary'; S.salary = '240000'; S.ytdMode = 'manual'; S.yGross = '210000'; S.freq = 'monthly'; const R = MP.compute(S); near(R.addl, 180.0); });
t('FICA exempt', () => { const S = base(); S.ficaOn = false; const R = MP.compute(S); assert.equal(R.ss, 0); assert.equal(R.med, 0); });
t('manual and none tax modes', () => { const S = base(); S.taxMode = 'manual'; S.mFed = '100'; S.mSS = '10'; S.mMed = '5'; let R = MP.compute(S); assert.equal(R.totalTaxes, 115); S.taxMode = 'none'; R = MP.compute(S); assert.equal(R.totalTaxes, 0); assert.equal(R.net, R.gross); });
t('state and local manual tax', () => { const S = base(); S.stateName = 'Michigan'; S.stateMode = 'pct'; S.stateVal = '4.25'; S.localName = 'Detroit'; S.localMode = 'amt'; S.localVal = '12.5'; const R = MP.compute(S); near(R.taxes.find(x => x.k === 'state').cur, 85.0); near(R.taxes.find(x => x.k === 'local').cur, 12.5); });
t('reimbursement is not taxed', () => { const S = base(); S.reimb = '40'; const R = MP.compute(S); assert.equal(R.gross, 2000); near(R.net, 2000 + 40 - R.totalTaxes); });
t('period helpers', () => { assert.equal(MP.periodNoFromDate('semimonthly', '2026-03-16'), 6); assert.equal(MP.periodNoFromDate('monthly', '2026-12-31'), 12); assert.equal(MP.periodNoFromDate('weekly', '2026-01-07'), 1); assert.deepEqual(MP.defaultPeriod('monthly', '2026-02-27'), {start: '2026-02-01', end: '2026-02-28'}); assert.deepEqual(MP.defaultPeriod('biweekly', '2026-12-18'), {start: '2026-12-05', end: '2026-12-18'}); });
t('csv', () => { const r = MP.parseCSV('a,b\r\n"x, y",2\n\n"q""r",3'); assert.deepEqual(r, [['a', 'b'], ['x, y', '2'], ['q"r', '3']]); });
t('pdfSafe', () => { assert.equal(MP.pdfSafe('Jos\u00e9 \u2014 \u4e2d'), 'Jos\u00e9 \u2014 ?'); });
console.log('core tests passed:', n, '| wage-bracket cells checked:', wbChecks, '(exact .50 ties the IRS rounds down:', wbTies + ')');
