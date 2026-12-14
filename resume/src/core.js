// Mila Resume core helpers (shared by app and tests)
var MR = (function(){
  var WIN = '\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178';
  function pdfSafe(s){ return String(s == null ? '' : s).replace(/[\u2010-\u2012]/g,'-').replace(/\u00a0/g,' ').replace(/[\u25cf\u25aa\u25a0\u2219\u00b7]/g,'\u2022').replace(/[^\n\r\t\x20-\x7e\u00a0-\u00ff]/g, function(ch){ return WIN.indexOf(ch) >= 0 ? ch : '?'; }); }
  function lines(s){ return String(s == null ? '' : s).split('\n').map(function(x){ return x.replace(/^\s*(?:[-*\u2022\u25cf\u25aa]|\d+[.)])\s+/, '').trim(); }).filter(Boolean); }
  function paras(s){ return String(s == null ? '' : s).split(/\n\s*\n/).map(function(p){ return p.replace(/\s*\n\s*/g, ' ').trim(); }).filter(Boolean); }
  function skills(s){ return String(s == null ? '' : s).split(/[,\n;]+/).map(function(x){ return x.trim(); }).filter(Boolean); }
  function range(a, b, cur){ a = String(a || '').trim(); b = cur ? 'Present' : String(b || '').trim(); if (a && b) return a + ' \u2013 ' + b; return a || b; }
  function contact(p){ return [p.email, p.phone, p.location, p.link1, p.link2].map(function(x){ return String(x || '').trim(); }).filter(Boolean); }
  function words(s){ var m = String(s || '').trim().match(/\S+/g); return m ? m.length : 0; }
  function blank(d){ // true when a section entry has no content
    return !Object.keys(d).some(function(k){ return k !== 'id' && k !== 'cur' && String(d[k] || '').trim(); }); }
  function fileName(name, kind){ var n = String(name || '').trim().replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, ''); return (n ? n + '-' : '') + (kind === 'letter' ? 'Cover-Letter' : 'Resume') + '.pdf'; }
  return {pdfSafe: pdfSafe, lines: lines, paras: paras, skills: skills, range: range, contact: contact, words: words, blank: blank, fileName: fileName};
})();
if (typeof module !== 'undefined') module.exports = MR;
