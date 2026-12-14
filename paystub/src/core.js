// Mila Pay Stub core: 2026 payroll math (shared by the app, the tests and the build).
// Every constant below is an official 2026 figure with its source. Nothing here is guessed.
//  IRS Pub 15-T (2026) https://www.irs.gov/pub/irs-prior/p15t--2026.pdf : Worksheet 1A (Percentage Method for automated payroll systems)
//     and the 2026 annual Percentage Method tables (STANDARD and Form W-4 Step 2 Checkbox schedules), printed page 12.
//  IRS Pub 15 (2026) https://www.irs.gov/pub/irs-prior/p15--2026.pdf (section 2): Social Security 6.2% employee rate, wage base limit $184,500;
//     Medicare 1.45% (no wage cap); Additional Medicare Tax 0.9% on wages over $200,000 in a calendar year.
//  SSA https://www.ssa.gov/oact/cola/cbb.html : 2026 contribution and benefit base $184,500.
var MP = (function(){
  var YEAR = 2026;
  var SRC = {
    p15t: 'https://www.irs.gov/pub/irs-prior/p15t--2026.pdf',
    p15: 'https://www.irs.gov/pub/irs-prior/p15--2026.pdf',
    ssa: 'https://www.ssa.gov/oact/cola/cbb.html'
  };
  var SS_RATE = 0.062, SS_BASE = 184500, MED_RATE = 0.0145, ADDL_RATE = 0.009, ADDL_THRESH = 200000;
  var STEP1G = {mfj: 12900, single: 8600, hoh: 8600}; // Worksheet 1A line 1g: $12,900 married filing jointly, $8,600 otherwise
  var PERIODS = {weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12}; // Pub 15-T Table 3
  var FREQ_LABEL = {weekly: 'Weekly', biweekly: 'Every 2 weeks', semimonthly: 'Twice a month', monthly: 'Monthly'};
  // [column A (at least), column C (base tax), column D (percent)] per row; column B is the next row's A.
  var FED = {"std":{"mfj":[[0.0,0.0,0.0],[19300.0,0.0,10.0],[44100.0,2480.0,12.0],[120100.0,11600.0,22.0],[230700.0,35932.0,24.0],[422850.0,82048.0,32.0],[531750.0,116896.0,35.0],[788000.0,206583.5,37.0]],"single":[[0.0,0.0,0.0],[7500.0,0.0,10.0],[19900.0,1240.0,12.0],[57900.0,5800.0,22.0],[113200.0,17966.0,24.0],[209275.0,41024.0,32.0],[263725.0,58448.0,35.0],[648100.0,192979.25,37.0]],"hoh":[[0.0,0.0,0.0],[15550.0,0.0,10.0],[33250.0,1770.0,12.0],[83000.0,7740.0,22.0],[121250.0,16155.0,24.0],[217300.0,39207.0,32.0],[271750.0,56631.0,35.0],[656150.0,191171.0,37.0]]},"chk":{"mfj":[[0.0,0.0,0.0],[16100.0,0.0,10.0],[28500.0,1240.0,12.0],[66500.0,5800.0,22.0],[121800.0,17966.0,24.0],[217875.0,41024.0,32.0],[272325.0,58448.0,35.0],[400450.0,103291.75,37.0]],"single":[[0.0,0.0,0.0],[8050.0,0.0,10.0],[14250.0,620.0,12.0],[33250.0,2900.0,22.0],[60900.0,8983.0,24.0],[108938.0,20512.0,32.0],[136163.0,29224.0,35.0],[328350.0,96489.63,37.0]],"hoh":[[0.0,0.0,0.0],[12075.0,0.0,10.0],[20925.0,885.0,12.0],[45800.0,3870.0,22.0],[64925.0,8077.5,24.0],[112950.0,19603.5,32.0],[140175.0,28315.5,35.0],[332375.0,95585.5,37.0]]}};
  function num(v){ var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/[$,\s]/g, '')); return isFinite(n) ? n : 0; }
  function r2(n){ return Math.round((n + (n >= 0 ? 1 : -1) * Number.EPSILON * Math.max(1, Math.abs(n))) * 100) / 100; }
  function money(n){ var v = r2(n); return (v < 0 ? '-' : '') + '$' + Math.abs(v).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
  function qty(n){ return (Math.round(num(n) * 10000) / 10000).toLocaleString('en-US', {maximumFractionDigits: 4}); }
  function row(table, a){ var r = table[0]; for (var i = 0; i < table.length; i++) { if (a >= table[i][0]) r = table[i]; else break; } return r; }
  // Worksheet 1A, steps 1 to 4. wages = taxable wages this pay period (after pre-tax deductions that reduce income tax wages).
  function fedWithholding(o){
    var P = o.periods, f = (o.filing === 'mfj' || o.filing === 'hoh') ? o.filing : 'single', chk = !!o.step2;
    var L = {};
    L['1a'] = r2(Math.max(0, num(o.wages)));
    L['1b'] = P;
    L['1c'] = L['1a'] * P;
    L['1d'] = Math.max(0, num(o.s4a));
    L['1e'] = L['1c'] + L['1d'];
    L['1f'] = Math.max(0, num(o.s4b));
    L['1g'] = chk ? 0 : (f === 'mfj' ? STEP1G.mfj : STEP1G.single);
    L['1h'] = L['1f'] + L['1g'];
    L['1i'] = Math.max(0, L['1e'] - L['1h']);
    L['2a'] = L['1i'];
    var t = FED[chk ? 'chk' : 'std'][f], rw = row(t, L['2a']);
    L['2b'] = rw[0]; L['2c'] = rw[1]; L['2d'] = rw[2];
    L['2e'] = L['2a'] - L['2b'];
    L['2f'] = L['2e'] * L['2d'] / 100;
    L['2g'] = L['2c'] + L['2f'];
    L['2h'] = L['2g'] / P;
    L['3a'] = Math.max(0, num(o.s3));
    L['3b'] = L['3a'] / P;
    L['3c'] = Math.max(0, L['2h'] - L['3b']);
    L['4a'] = Math.max(0, num(o.s4c));
    L['4b'] = L['3c'] + L['4a'];
    return {amount: r2(L['4b']), lines: L};
  }
  function periodNoFromDate(freq, iso){
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return 1;
    var y = +m[1], mo = +m[2], d = +m[3];
    var doy = Math.round((Date.UTC(y, mo - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
    if (freq === 'weekly') return Math.min(52, Math.ceil(doy / 7));
    if (freq === 'biweekly') return Math.min(26, Math.ceil(doy / 14));
    if (freq === 'semimonthly') return (mo - 1) * 2 + (d <= 15 ? 1 : 2);
    return mo;
  }
  function addDays(iso, days){ var p = String(iso).split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2] + days)).toISOString().slice(0, 10); }
  function defaultPeriod(freq, payIso){
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payIso || '')) return {start: '', end: ''};
    var p = payIso.split('-').map(Number), y = p[0], mo = p[1], d = p[2];
    function pad(n){ return String(n).padStart(2, '0'); }
    if (freq === 'monthly') { var last = new Date(Date.UTC(y, mo, 0)).getUTCDate(); return {start: y + '-' + pad(mo) + '-01', end: y + '-' + pad(mo) + '-' + pad(last)}; }
    if (freq === 'semimonthly') { if (d <= 15) return {start: y + '-' + pad(mo) + '-01', end: y + '-' + pad(mo) + '-15'}; var l2 = new Date(Date.UTC(y, mo, 0)).getUTCDate(); return {start: y + '-' + pad(mo) + '-16', end: y + '-' + pad(mo) + '-' + pad(l2)}; }
    var span = freq === 'weekly' ? 7 : 14; return {start: addDays(payIso, -span + 1), end: payIso};
  }
  function fmtDate(iso){ if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''; var p = iso.split('-').map(Number); var M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return M[p[1]-1] + ' ' + p[2] + ', ' + p[0]; }
  var WIN = '\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178';
  function pdfSafe(s){ return String(s == null ? '' : s).replace(/[\u2010-\u2012]/g,'-').replace(/\u00a0/g,' ').replace(/[^\n\r\t\x20-\x7e\u00a0-\u00ff]/g, function(ch){ return WIN.indexOf(ch) >= 0 ? ch : '?'; }); }
  function blankState(){
    return {
      employer: '', erAddr: '', empName: '', eeAddr: '', empId: '', ssn4: '', position: '',
      freq: 'biweekly', start: '', end: '', payDate: '', periodNo: 1, stubNo: '', payMethod: '',
      payType: 'hourly', rate: '', hours: '', otHours: '', otMult: '1.5', salary: '',
      bonus: '', bonusLabel: 'Bonus / commission', other: '', otherLabel: 'Other taxable pay', reimb: '', reimbLabel: 'Expense reimbursement (not taxed)',
      taxMode: 'calc', ficaOn: true, filing: 'single', step2: false, s3: '', s4a: '', s4b: '', s4c: '',
      mFed: '', mSS: '', mMed: '',
      stateName: '', stateMode: 'none', stateVal: '', localName: '', localMode: 'none', localVal: '',
      deds: [],
      ytdMode: 'auto', yGross: '', yReimb: '', yFed: '', ySS: '', yMed: '', yState: '', yLocal: '', yFica: ''
    };
  }
  var KINDS = {s125: 'Pre-tax: reduces income tax, Social Security and Medicare wages (health premiums, HSA/FSA through a cafeteria plan)', pretax: 'Pre-tax: reduces income tax wages only (traditional 401(k), 403(b))', post: 'After-tax (Roth 401(k), garnishments, union dues, loan repayment)'};
  function compute(S){
    var P = PERIODS[S.freq] || 26, W = [];
    var n = Math.max(1, Math.min(P, Math.floor(num(S.periodNo)) || 1));
    var auto = S.ytdMode === 'auto', none = S.ytdMode === 'none', man = S.ytdMode === 'manual';
    var E = [], hourly = S.payType !== 'salary';
    var rate = Math.max(0, num(S.rate)), hrs = Math.max(0, num(S.hours)), oh = Math.max(0, num(S.otHours));
    var mult = String(S.otMult).trim() === '' ? 1.5 : Math.max(0, num(S.otMult));
    if (hourly) {
      E.push({d: 'Regular pay', rate: rate, hours: hrs, cur: r2(rate * hrs)});
      if (oh > 0) E.push({d: 'Overtime (' + qty(mult) + 'x)', rate: r2(rate * mult), hours: oh, cur: r2(rate * mult * oh)});
    } else {
      var sal = Math.max(0, num(S.salary));
      E.push({d: 'Salary (' + FREQ_LABEL[S.freq].toLowerCase() + ')', rate: null, hours: null, cur: r2(sal / P), annual: sal});
    }
    if (num(S.bonus) > 0) E.push({d: (S.bonusLabel || 'Bonus / commission'), rate: null, hours: null, cur: r2(num(S.bonus))});
    if (num(S.other) > 0) E.push({d: (S.otherLabel || 'Other taxable pay'), rate: null, hours: null, cur: r2(num(S.other))});
    var gross = r2(E.reduce(function(a, e){ return a + e.cur; }, 0));
    var reimb = r2(Math.max(0, num(S.reimb)));
    var D = (S.deds || []).filter(function(x){ return x && (num(x.val) > 0); }).map(function(x){
      var cur = x.mode === 'pct' ? r2(gross * Math.max(0, num(x.val)) / 100) : r2(Math.max(0, num(x.val)));
      return {d: x.name || 'Deduction', kind: x.kind || 'post', cur: cur, yPrior: num(x.ytd)};
    });
    var s125 = r2(D.filter(function(x){ return x.kind === 's125'; }).reduce(function(a, x){ return a + x.cur; }, 0));
    var pretax = r2(D.filter(function(x){ return x.kind === 'pretax'; }).reduce(function(a, x){ return a + x.cur; }, 0));
    var post = r2(D.filter(function(x){ return x.kind === 'post'; }).reduce(function(a, x){ return a + x.cur; }, 0));
    var fedWages = r2(Math.max(0, gross - s125 - pretax));
    var ficaWages = r2(Math.max(0, gross - s125));
    // prior YTD
    var pr = {gross: 0, reimb: 0, fed: 0, ss: 0, med: 0, state: 0, local: 0, fica: 0};
    var mode = S.taxMode === 'manual' || S.taxMode === 'none' ? S.taxMode : 'calc';
    var fc = null, fed = 0, ss = 0, med = 0, addl = 0, st = 0, lo = 0;
    function stTax(m, v){ if (m === 'pct') return r2(fedWages * Math.max(0, num(v)) / 100); if (m === 'amt') return r2(Math.max(0, num(v))); return 0; }
    if (mode === 'calc') {
      fc = fedWithholding({wages: fedWages, periods: P, filing: S.filing, step2: S.step2, s3: S.s3, s4a: S.s4a, s4b: S.s4b, s4c: S.s4c}); fed = fc.amount;
    } else if (mode === 'manual') { fed = r2(Math.max(0, num(S.mFed))); }
    if (auto) {
      pr.gross = r2((n - 1) * gross); pr.reimb = r2((n - 1) * reimb); pr.fica = r2((n - 1) * ficaWages);
    } else if (man) {
      pr.gross = r2(Math.max(0, num(S.yGross))); pr.reimb = r2(Math.max(0, num(S.yReimb)));
      pr.fica = String(S.yFica).trim() === '' ? pr.gross : r2(Math.max(0, num(S.yFica)));
    }
    if (mode === 'calc') {
      if (S.ficaOn !== false) {
        var room = Math.max(0, SS_BASE - pr.fica);
        ss = r2(Math.min(ficaWages, room) * SS_RATE);
        med = r2(ficaWages * MED_RATE);
        var over = Math.max(0, pr.fica + ficaWages - Math.max(ADDL_THRESH, pr.fica));
        addl = r2(Math.min(over, ficaWages) * ADDL_RATE);
      }
    } else if (mode === 'manual') { ss = r2(Math.max(0, num(S.mSS))); med = r2(Math.max(0, num(S.mMed))); }
    if (mode !== 'none') { st = stTax(S.stateMode, S.stateVal); lo = stTax(S.localMode, S.localVal); }
    // prior YTD for taxes
    if (auto) {
      pr.fed = r2((n - 1) * fed); pr.state = r2((n - 1) * st); pr.local = r2((n - 1) * lo);
      if (mode === 'calc' && S.ficaOn !== false) {
        pr.ss = r2(Math.min(pr.fica, SS_BASE) * SS_RATE); pr.med = r2(pr.fica * MED_RATE) + r2(Math.max(0, pr.fica - ADDL_THRESH) * ADDL_RATE);
        pr.med = r2(pr.med);
      } else { pr.ss = r2((n - 1) * ss); pr.med = r2((n - 1) * (med + addl)); }
    } else if (man) {
      pr.fed = r2(num(S.yFed)); pr.ss = r2(num(S.ySS)); pr.med = r2(num(S.yMed)); pr.state = r2(num(S.yState)); pr.local = r2(num(S.yLocal));
    }
    var medAll = r2(med + addl);
    var T = [];
    if (mode !== 'none') {
      T.push({k: 'fed', d: 'Federal income tax', cur: fed, ytd: pr.fed + fed});
      T.push({k: 'ss', d: 'Social Security (6.2%)', cur: ss, ytd: pr.ss + ss});
      T.push({k: 'med', d: addl > 0 ? 'Medicare (1.45%) + Additional Medicare (0.9%)' : 'Medicare (1.45%)', cur: medAll, ytd: pr.med + medAll});
      if (stTax(S.stateMode, S.stateVal) > 0 || st > 0) T.push({k: 'state', d: (S.stateName ? S.stateName + ' ' : '') + 'state income tax', cur: st, ytd: pr.state + st});
      if (lo > 0) T.push({k: 'local', d: (S.localName || 'Local / other tax'), cur: lo, ytd: pr.local + lo});
    }
    var taxes = r2(T.reduce(function(a, t){ return a + t.cur; }, 0));
    var deds = r2(s125 + pretax + post);
    var net = r2(gross + reimb - taxes - deds);
    // YTD
    var yEarn = E.map(function(e){ return auto ? r2(n * e.cur) : (none ? null : null); });
    var yDed = D.map(function(x){ return auto ? r2(n * x.cur) : (man ? r2(x.yPrior + x.cur) : null); });
    var ytd = null;
    if (!none) {
      var yg = r2(pr.gross + gross), yr = r2(pr.reimb + reimb), yt = r2(T.reduce(function(a, t){ return a + t.ytd; }, 0));
      var yd = auto ? r2(n * deds) : r2(D.reduce(function(a, x){ return a + x.yPrior + x.cur; }, 0));
      ytd = {gross: yg, reimb: yr, taxes: yt, deds: yd, net: r2(yg + yr - yt - yd), n: n};
    }
    if (!(gross > 0)) W.push('Enter pay (hours and rate, or a salary) to see the stub.');
    if (net < 0) W.push('Deductions and taxes are larger than pay, so net pay is negative. Check the amounts.');
    if (mode === 'calc' && S.ficaOn !== false && pr.fica + ficaWages > SS_BASE && ss < r2(ficaWages * SS_RATE)) W.push('Social Security stops at the $184,500 wage base for 2026, so it is reduced or zero this period.');
    return {P: P, n: n, mode: mode, earn: E.map(function(e, i){ return Object.assign({}, e, {ytd: yEarn[i]}); }), gross: gross, reimb: reimb, s125: s125, pretax: pretax, post: post,
      fedWages: fedWages, ficaWages: ficaWages, taxes: T, totalTaxes: taxes, deds: D.map(function(x, i){ return Object.assign({}, x, {ytd: yDed[i]}); }), totalDeds: deds, net: net, ytd: ytd,
      fed: fc, ss: ss, med: med, addl: addl, warnings: W, prior: pr};
  }
  // small CSV parser (quotes, commas, CRLF) for batch stubs
  function parseCSV(text){
    var rows = [], row = [], cur = '', q = false, s = String(text || '').replace(/^\uFEFF/, '');
    for (var i = 0; i < s.length; i++) { var c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(function(x){ return x.trim() !== ''; })) rows.push(row); row = []; }
      else cur += c; }
    row.push(cur); if (row.some(function(x){ return x.trim() !== ''; })) rows.push(row);
    return rows;
  }
  return {YEAR: YEAR, SRC: SRC, SS_RATE: SS_RATE, SS_BASE: SS_BASE, MED_RATE: MED_RATE, ADDL_RATE: ADDL_RATE, ADDL_THRESH: ADDL_THRESH, STEP1G: STEP1G, PERIODS: PERIODS, FREQ_LABEL: FREQ_LABEL, FED: FED, KINDS: KINDS,
    num: num, r2: r2, money: money, qty: qty, fedWithholding: fedWithholding, compute: compute, blankState: blankState, periodNoFromDate: periodNoFromDate, defaultPeriod: defaultPeriod, addDays: addDays, fmtDate: fmtDate, pdfSafe: pdfSafe, parseCSV: parseCSV};
})();
if (typeof module !== 'undefined') module.exports = MP;
