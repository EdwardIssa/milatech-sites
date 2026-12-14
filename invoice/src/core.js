// Mila Invoice core math + formatting (shared by app and tests)
var MI = (function(){
  var CUR = {USD:['$',2],EUR:['\u20ac',2],GBP:['\u00a3',2],CAD:['CA$',2],AUD:['A$',2],NZD:['NZ$',2],JPY:['\u00a5',0],CHF:['CHF ',2],MXN:['MX$',2],SGD:['S$',2],ZAR:['R',2],SEK:['SEK ',2],INR:['INR ',2],BRL:['R$',2],PHP:['PHP ',2],AED:['AED ',2]};
  function num(v){ var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g,'')); return isFinite(n) ? n : 0; }
  function dec(c){ return (CUR[c] || CUR.USD)[1]; }
  function round(n, d){ var f = Math.pow(10, d); return Math.round((n + (n >= 0 ? 1 : -1) * Number.EPSILON * Math.max(1, Math.abs(n))) * f) / f; }
  function totals(st){
    var d = dec(st.currency);
    var lines = (st.items || []).map(function(it){ return round(num(it.q) * num(it.r), d); });
    var subtotal = round(lines.reduce(function(a,b){ return a + b; }, 0), d);
    var dv = num(st.disc), discount;
    if (st.discType === 'pct') discount = round(subtotal * Math.min(Math.max(dv, 0), 100) / 100, d);
    else discount = round(Math.min(Math.max(dv, 0), Math.max(subtotal, 0)), d);
    var taxable = round(subtotal - discount, d);
    var tax = round(taxable * Math.max(num(st.taxRate), 0) / 100, d);
    var shipping = round(Math.max(num(st.shipping), 0), d);
    var total = round(taxable + tax + shipping, d);
    var paid = round(Math.max(num(st.paid), 0), d);
    var balance = round(total - paid, d);
    return {lines: lines, subtotal: subtotal, discount: discount, tax: tax, shipping: shipping, total: total, paid: paid, balance: balance, d: d};
  }
  function money(n, c){
    var cur = CUR[c] || CUR.USD, d = cur[1];
    var s = Math.abs(round(n, d)).toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
    return (n < 0 && round(n, d) !== 0 ? '-' : '') + cur[0] + s;
  }
  function qty(n){ var v = round(num(n), 4); return v.toLocaleString('en-US', {maximumFractionDigits: 4}); }
  function nextNumber(s){
    var m = String(s || '').match(/^(.*?)(\d+)(\D*)$/);
    if (!m) return (s ? s + '-' : 'INV-') + '0002';
    var n = String(parseInt(m[2], 10) + 1); while (n.length < m[2].length) n = '0' + n;
    return m[1] + n + m[3];
  }
  function addDays(iso, days){ var p = String(iso).split('-').map(Number); var t = new Date(Date.UTC(p[0], p[1]-1, p[2] + days)); return t.toISOString().slice(0,10); }
  function fmtDate(iso){ if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''; var p = iso.split('-').map(Number); var M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return M[p[1]-1] + ' ' + p[2] + ', ' + p[0]; }
  // Replace characters the built-in PDF fonts (WinAnsi) cannot draw
  var WIN = '\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178';
  function pdfSafe(s){ return String(s == null ? '' : s).replace(/[\u2010-\u2012]/g,'-').replace(/\u00a0/g,' ').replace(/[^\n\r\t\x20-\x7e\u00a0-\u00ff]/g, function(ch){ return WIN.indexOf(ch) >= 0 ? ch : '?'; }); }
  return {CUR: CUR, num: num, dec: dec, round: round, totals: totals, money: money, qty: qty, nextNumber: nextNumber, addDays: addDays, fmtDate: fmtDate, pdfSafe: pdfSafe};
})();
if (typeof module !== 'undefined') module.exports = MI;
