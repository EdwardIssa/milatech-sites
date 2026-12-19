(function(){
'use strict';
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var LS = { get: function(k, d){ try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } }, set: function(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }, del: function(k){ try { localStorage.removeItem(k); } catch(e){} } };
var proKey = LS.get('ps_pro_key', null);
var pro = !!proKey;
var root = $('#app');
var preset = (root && root.getAttribute('data-preset')) || 'default';
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function today(){ var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
var FREE_TPL = {classic: 1, simple: 1};

/* ---------- ads only for free users ---------- */
if (!pro && window.PS_ADS) { var a = document.createElement('script'); a.async = true; a.crossOrigin = 'anonymous'; a.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3173775162505932'; document.head.appendChild(a); }
if (proKey) {
  fetch('/api/license?key=' + encodeURIComponent(proKey)).then(function(r){ return r.json(); }).then(function(j){ if (j && j.valid === false) { LS.del('ps_pro_key'); location.reload(); } }).catch(function(){});
}
$$('[data-pro-state]').forEach(function(el){ el.textContent = pro ? 'Pro is active on this browser' : el.textContent; });
/* Buyer-source capture (2026-12-18): first-touch referrer HOST + utm_* from the landing
   URL, plus a random per-session id, kept in sessionStorage only (no cookie, no IP,
   no full referrer URL, no stub content). session_id rides to Stripe as client_reference_id via /buy. */
var mtSrc = (function(){
  var out = { referrer_host: null, utm_source: null, utm_medium: null, utm_campaign: null, session_id: null };
  try {
    var ss = window.sessionStorage;
    var sid = null;
    try { sid = ss.getItem('mt_sid'); } catch (_) {}
    if (!sid || !/^[A-Za-z0-9_-]{8,80}$/.test(sid) || sid.indexOf('ps_') !== 0) {
      var hex = '';
      if (window.crypto && crypto.getRandomValues) { var b = new Uint8Array(16); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2); }
      else { for (var j = 0; j < 32; j++) hex += '0123456789abcdef'[Math.floor(Math.random() * 16)]; }
      sid = 'ps_' + hex;
      try { ss.setItem('mt_sid', sid); } catch (_) {}
    }
    out.session_id = sid;
    var stored = null;
    try { stored = JSON.parse(ss.getItem('mt_src') || 'null'); } catch (_) {}
    if (stored && typeof stored === 'object') {
      out.referrer_host = stored.referrer_host || null;
      out.utm_source = stored.utm_source || null;
      out.utm_medium = stored.utm_medium || null;
      out.utm_campaign = stored.utm_campaign || null;
    } else {
      try { if (document.referrer) { var rh = new URL(document.referrer).hostname; if (rh && rh !== location.hostname) out.referrer_host = rh; } } catch (_) {}
      try {
        var q = new URLSearchParams(location.search);
        out.utm_source = q.get('utm_source') || null;
        out.utm_medium = q.get('utm_medium') || null;
        out.utm_campaign = q.get('utm_campaign') || null;
      } catch (_) {}
      try { ss.setItem('mt_src', JSON.stringify({ referrer_host: out.referrer_host, utm_source: out.utm_source, utm_medium: out.utm_medium, utm_campaign: out.utm_campaign })); } catch (_) {}
      try { if (out.referrer_host) ss.setItem('mt_ref', out.referrer_host); } catch (_) {}
      try { if (out.utm_source || out.utm_medium || out.utm_campaign) ss.setItem('mt_utm', JSON.stringify({ utm_source: out.utm_source, utm_medium: out.utm_medium, utm_campaign: out.utm_campaign })); } catch (_) {}
    }
  } catch (_) {}
  return out;
})();
function mtrack(e){ try { var b = JSON.stringify({ e: e, p: location.pathname, referrer_host: mtSrc.referrer_host, utm_source: mtSrc.utm_source, utm_medium: mtSrc.utm_medium, utm_campaign: mtSrc.utm_campaign, session_id: mtSrc.session_id }); if (navigator.sendBeacon) { navigator.sendBeacon('/api/event', new Blob([b], { type: 'text/plain' })); } else { fetch('/api/event', { method: 'POST', body: b, headers: { 'content-type': 'text/plain' }, keepalive: true }).catch(function(){}); } } catch (_) {} }
document.addEventListener('click', function(e){ var el = e.target; while (el && el !== document) { if (el.tagName === 'A') { var h = el.getAttribute('href') || ''; var isBuy = false; try { isBuy = el.pathname === '/buy'; } catch (_) {} if (!isBuy) isBuy = (h === '/buy' || h.slice(-4) === '/buy'); if (isBuy) { mtrack('pro_clicked'); if (mtSrc.session_id) { try { el.setAttribute('href', '/buy?client_reference_id=' + encodeURIComponent(mtSrc.session_id)); } catch (_) {} } } break; } el = el.parentNode; } });
var fnlObsViewed = false;
if (!root) return;
/* ---------- funnel: tool_started + completion panel ---------- */
var fnlStarted = false;
function fnlStart(){ if (fnlStarted) return; fnlStarted = true; mtrack('tool_started'); }
root.addEventListener('input', fnlStart);
root.addEventListener('change', fnlStart);
var fnlPanel = document.createElement('div');
fnlPanel.className = 'fnl-panel'; fnlPanel.hidden = true; fnlPanel.setAttribute('role', 'status');
fnlPanel.innerHTML = '<button type="button" class="fnl-x" aria-label="Close">&times;</button>' +
  '<p class="fnl-title">Your pay stub PDF is ready.</p>' +
  '<p class="fnl-sub">Mila Pay Stub Pro adds:</p>' +
  '<ul class="ticks fnl-list"><li>Modern, Minimal and Bold templates</li><li>Your logo and brand color</li><li>No &quot;Made with Mila Pay Stub&quot; footer</li><li>Saved employees</li><li>Batch stubs from a spreadsheet (ZIP of PDFs)</li><li>Pay stub history on your device</li><li>No ads</li></ul>' +
  '<p class="fnl-price">Pro is a one-time $9.</p>' +
  '<div class="fnl-row"><a class="btn fnl-buy" href="/buy">Get Pro</a><button type="button" class="ghost fnl-again">Make another</button></div>';
var fnlActions = $('.actions', root);
if (fnlActions && fnlActions.parentNode) fnlActions.parentNode.insertBefore(fnlPanel, fnlActions.nextSibling); else root.appendChild(fnlPanel);
$('.fnl-x', fnlPanel).addEventListener('click', function(){ fnlPanel.hidden = true; });
$('.fnl-again', fnlPanel).addEventListener('click', function(){ fnlPanel.hidden = true; window.scrollTo({ top: root.offsetTop - 70, behavior: 'smooth' }); });
function fnlComplete(title){
  mtrack('tool_completed');
  if (pro) return;
  if (title) $('.fnl-title', fnlPanel).textContent = title;
  fnlPanel.hidden = false;
  mtrack('pro_viewed');
  try { fnlPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
}
var fnlUpsellEl = document.querySelector('.procta');
if (fnlUpsellEl && 'IntersectionObserver' in window) {
  var fnlObs = new IntersectionObserver(function(es){ es.forEach(function(en){ if (en.isIntersecting && !fnlObsViewed) { fnlObsViewed = true; mtrack('pro_viewed'); fnlObs.disconnect(); } }); }, { threshold: 0.35 });
  fnlObs.observe(fnlUpsellEl);
}

/* ---------- state ---------- */
function blank(){
  var S = MP.blankState(), last = LS.get('ps_last', {});
  S.payDate = today(); var pp = MP.defaultPeriod(S.freq, S.payDate); S.start = pp.start; S.end = pp.end; S.periodNo = MP.periodNoFromDate(S.freq, S.payDate);
  ['employer','erAddr','freq','payMethod','taxMode','filing','stateName','stateMode','stateVal','localName','localMode','localVal','template','color','paper','logo','logoW','logoH'].forEach(function(k){ if (last[k] !== undefined && last[k] !== null) S[k] = last[k]; });
  if (last.freq) { pp = MP.defaultPeriod(S.freq, S.payDate); S.start = pp.start; S.end = pp.end; S.periodNo = MP.periodNoFromDate(S.freq, S.payDate); }
  S.template = S.template || 'classic'; S.color = S.color || '#0f766e'; S.paper = S.paper || (/^en-US|^en-CA|^es-MX/.test(navigator.language || '') ? 'letter' : 'a4');
  if (preset === 'selfemployed') { S.taxMode = 'manual'; S.payType = 'salary'; S.ytdMode = 'auto'; }
  if (preset === 'household') { S.payType = 'hourly'; S.freq = last.freq || 'weekly'; pp = MP.defaultPeriod(S.freq, S.payDate); S.start = pp.start; S.end = pp.end; S.periodNo = MP.periodNoFromDate(S.freq, S.payDate); }
  S.id = null; return S;
}
var S = LS.get('ps_draft', null);
if (!S || !S.freq || (!S.dirty && preset !== 'default')) S = blank();
S = Object.assign(MP.blankState(), S);
if (!pro) { S.logo = null; if (!FREE_TPL[S.template]) S.template = 'classic'; }
var touched = {period: !!(S.dirty && S.start)};
function R(){ return MP.compute(S); }

/* ---------- bind plain fields ---------- */
var fields = $$('[data-k]');
function fill(){
  fields.forEach(function(el){ var k = el.getAttribute('data-k'); var v = S[k];
    if (el.type === 'checkbox') el.checked = !!v; else el.value = v == null ? '' : v; });
  $$('[data-seg]').forEach(function(g){ var k = g.getAttribute('data-seg'); $$('button', g).forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-v') === String(S[k])); }); });
  $$('#tpls button').forEach(function(b){ b.classList.toggle('on', b.dataset.t === S.template); });
  $('#logo-prev').innerHTML = S.logo ? '<img alt="Your logo" src="' + S.logo + '">' : '';
  $('#logo-clear').style.display = S.logo ? '' : 'none';
  renderDeds(); applyShow(); render();
}
function applyShow(){ $$('[data-show]').forEach(function(el){ var parts = el.getAttribute('data-show').split(/\s*\|\|\s*/), ok = false;
  parts.forEach(function(p){ var m = /^(\w+)(!?=)(.*)$/.exec(p); if (!m) return; var cur = String(S[m[1]]); var eq = cur === m[3]; if (m[2] === '=' ? eq : !eq) ok = true; });
  el.hidden = !ok; }); }
var saveT;
function persist(){ LS.set('ps_draft', S);
  LS.set('ps_last', {employer: S.employer, erAddr: S.erAddr, freq: S.freq, payMethod: S.payMethod, taxMode: S.taxMode, filing: S.filing, stateName: S.stateName, stateMode: S.stateMode, stateVal: S.stateVal, localName: S.localName, localMode: S.localMode, localVal: S.localVal, template: S.template, color: S.color, paper: S.paper, logo: S.logo, logoW: S.logoW, logoH: S.logoH}); }
function save(){ S.dirty = true; clearTimeout(saveT); saveT = setTimeout(persist, 250); }
window.addEventListener('pagehide', function(){ if (S.dirty) { clearTimeout(saveT); persist(); } });
function onPeriodChange(){ if (touched.period) return; var pp = MP.defaultPeriod(S.freq, S.payDate); S.start = pp.start; S.end = pp.end; var s = $('[data-k=start]'), e = $('[data-k=end]'); if (s) s.value = S.start; if (e) e.value = S.end; }
fields.forEach(function(el){ var k = el.getAttribute('data-k'); var ev = (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'date') ? 'change' : 'input';
  function h(){ S[k] = el.type === 'checkbox' ? el.checked : el.value;
    if (k === 'start' || k === 'end') touched.period = true;
    if (k === 'freq' || k === 'payDate') { onPeriodChange(); if (!touched.n) { S.periodNo = MP.periodNoFromDate(S.freq, S.payDate); var n = $('[data-k=periodNo]'); if (n) n.value = S.periodNo; } }
    if (k === 'periodNo') touched.n = true;
    applyShow(); save(); render(); }
  el.addEventListener(ev, h); if (ev === 'change' && el.type !== 'checkbox' && el.tagName !== 'SELECT') el.addEventListener('input', h); });
$$('[data-seg]').forEach(function(g){ var k = g.getAttribute('data-seg'); $$('button', g).forEach(function(b){ b.addEventListener('click', function(){ S[k] = b.getAttribute('data-v'); if (k === 'payType' && S.payType === 'salary' && !S.salary) {} fill(); save(); }); }); });

/* ---------- deductions ---------- */
var QUICK = {k401: {name: '401(k) contribution', kind: 'pretax', mode: 'pct', val: '5'}, health: {name: 'Health insurance', kind: 's125', mode: 'amt', val: ''}, dental: {name: 'Dental / vision', kind: 's125', mode: 'amt', val: ''}, hsa: {name: 'HSA contribution', kind: 's125', mode: 'amt', val: ''}, roth: {name: 'Roth 401(k)', kind: 'post', mode: 'pct', val: ''}, garn: {name: 'Wage garnishment', kind: 'post', mode: 'amt', val: ''}, other: {name: '', kind: 'post', mode: 'amt', val: ''}};
function renderDeds(){
  var box = $('#deds'); box.innerHTML = '';
  S.deds.forEach(function(d, i){
    var row = document.createElement('div'); row.className = 'ded';
    row.innerHTML = '<input class="dn" aria-label="Deduction ' + (i+1) + ' name" placeholder="Name" value="' + esc(d.name) + '">' +
      '<select class="dk" aria-label="Deduction ' + (i+1) + ' type"><option value="s125">Pre-tax (all payroll taxes)</option><option value="pretax">Pre-tax (income tax only)</option><option value="post">After-tax</option></select>' +
      '<span class="pair"><input class="dv" inputmode="decimal" aria-label="Deduction ' + (i+1) + ' amount" placeholder="0.00" value="' + esc(d.val) + '"><select class="dm" aria-label="Deduction ' + (i+1) + ' amount type"><option value="amt">$</option><option value="pct">% of gross</option></select></span>' +
      '<input class="dy" inputmode="decimal" aria-label="Deduction ' + (i+1) + ' year-to-date before this stub" placeholder="YTD before" value="' + esc(d.ytd || '') + '" data-show="ytdMode=manual">' +
      '<button type="button" class="x" aria-label="Remove deduction ' + (i+1) + '">&times;</button>';
    $('.dk', row).value = d.kind; $('.dm', row).value = d.mode;
    $('.dn', row).addEventListener('input', function(e){ d.name = e.target.value; save(); render(); });
    $('.dk', row).addEventListener('change', function(e){ d.kind = e.target.value; save(); render(); });
    $('.dv', row).addEventListener('input', function(e){ d.val = e.target.value; save(); render(); });
    $('.dm', row).addEventListener('change', function(e){ d.mode = e.target.value; save(); render(); });
    $('.dy', row).addEventListener('input', function(e){ d.ytd = e.target.value; save(); render(); });
    $('.x', row).addEventListener('click', function(){ S.deds.splice(i, 1); save(); renderDeds(); applyShow(); render(); });
    box.appendChild(row);
  });
  $('#deds-empty').hidden = S.deds.length > 0;
}
$$('#quick button').forEach(function(b){ b.addEventListener('click', function(){ S.deds.push(Object.assign({ytd: ''}, QUICK[b.dataset.q])); save(); renderDeds(); applyShow(); render(); var ins = $$('#deds .dv'); (ins[ins.length-1] || {focus: function(){}}).focus(); }); });

/* ---------- pro gates ---------- */
function upsell(why){ $('#up-why').textContent = why || 'This is a Pro feature.'; $('#upsell').hidden = false; $('#up-buy').focus(); }
$$('[data-close]').forEach(function(b){ b.addEventListener('click', function(){ b.closest('.modal').hidden = true; }); });
$$('.modal').forEach(function(m){ m.addEventListener('click', function(e){ if (e.target === m) m.hidden = true; }); });
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') $$('.modal').forEach(function(m){ m.hidden = true; }); });
$$('#tpls button').forEach(function(b){ b.addEventListener('click', function(){ if (!FREE_TPL[b.dataset.t] && !pro) return upsell('The ' + b.textContent.trim() + ' template is part of Pro.'); S.template = b.dataset.t; save(); fill(); }); });
$('#f-color').addEventListener('click', function(e){ if (!pro) { e.preventDefault(); upsell('Brand colors are part of Pro.'); } });
$('#logo-btn').addEventListener('click', function(){ if (!pro) return upsell('Adding your logo is part of Pro.'); $('#logo-file').click(); });
$('#logo-clear').addEventListener('click', function(){ S.logo = null; save(); fill(); });
$('#logo-file').addEventListener('change', function(e){
  var f = e.target.files && e.target.files[0]; if (!f) return;
  if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(f.type)) { alert('Please choose a PNG, JPG, WEBP or SVG image.'); return; }
  var rd = new FileReader(); rd.onload = function(){ var img = new Image(); img.onload = function(){
    var max = 600, w = img.naturalWidth || 300, h = img.naturalHeight || 150, k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
    S.logo = c.toDataURL('image/jpeg', 0.9); S.logoW = w; S.logoH = h; save(); fill(); }; img.src = rd.result; }; rd.readAsDataURL(f); e.target.value = '';
});
if (pro) { $$('.lock').forEach(function(l){ l.remove(); }); $$('.pro-only-cta').forEach(function(l){ l.hidden = true; }); }

/* ---------- saved employees (Pro) ---------- */
var EMP_KEYS = ['empName','eeAddr','empId','ssn4','position','payType','rate','hours','otHours','otMult','salary','freq','payMethod','filing','step2','s3','s4a','s4b','s4c','stateName','stateMode','stateVal','taxMode','ficaOn'];
$('#emps-btn').addEventListener('click', function(){
  if (!pro) return upsell('Saved employees are part of Pro.');
  var list = LS.get('ps_emps', []); var ul = $('#emps-list'); ul.innerHTML = '';
  if (!list.length) ul.innerHTML = '<p class="muted">No saved employees yet. Fill in the employee and pay details, then press Save current employee.</p>';
  list.forEach(function(c, i){ var li = document.createElement('div'); li.className = 'li'; li.innerHTML = '<button type="button" class="use">' + esc(c.empName || 'Employee') + '<small>' + esc(c.position || '') + (c.payType === 'salary' ? ' &middot; salary' : (c.rate ? ' &middot; $' + esc(c.rate) + '/hr' : '')) + '</small></button><button type="button" class="x" aria-label="Delete employee">&times;</button>';
    $('.use', li).addEventListener('click', function(){ EMP_KEYS.forEach(function(k){ if (c[k] !== undefined) S[k] = c[k]; }); S.deds = JSON.parse(JSON.stringify(c.deds || [])); S.hours = ''; S.otHours = ''; var pp = MP.defaultPeriod(S.freq, S.payDate); if (!touched.period) { S.start = pp.start; S.end = pp.end; } save(); fill(); $('#emps').hidden = true; });
    $('.x', li).addEventListener('click', function(){ list.splice(i, 1); LS.set('ps_emps', list); $('#emps-btn').click(); });
    ul.appendChild(li); });
  $('#emps').hidden = false;
});
$('#emp-save').addEventListener('click', function(){ if (!(S.empName || '').trim()) { alert('Enter the employee name first.'); return; } var c = {deds: JSON.parse(JSON.stringify(S.deds))}; EMP_KEYS.forEach(function(k){ c[k] = S[k]; });
  var list = LS.get('ps_emps', []).filter(function(x){ return x.empName !== c.empName; }); list.unshift(c); LS.set('ps_emps', list.slice(0, 300)); $('#emps-btn').click(); });
function saveHistory(){ if (!pro) return; var h = LS.get('ps_hist', []); if (!S.id) S.id = Date.now().toString(36); var r = R(); var rec = JSON.parse(JSON.stringify(S)); rec.net = r.net; rec.gross = r.gross; rec.saved = new Date().toISOString(); h = h.filter(function(x){ return x.id !== S.id; }); h.unshift(rec); try { LS.set('ps_hist', h.slice(0, 300)); } catch(e){} }
$('#hist-btn').addEventListener('click', function(){
  if (!pro) return upsell('Pay stub history is part of Pro.');
  var h = LS.get('ps_hist', []); var ul = $('#hist-list'); ul.innerHTML = '';
  if (!h.length) ul.innerHTML = '<p class="muted">Nothing here yet. Every stub you download is saved here on this device.</p>';
  h.forEach(function(r, i){ var li = document.createElement('div'); li.className = 'li'; li.innerHTML = '<button type="button" class="use">' + esc(r.empName || 'Employee') + ' &middot; ' + esc(MP.money(r.net || 0)) + ' net<small>' + esc(MP.fmtDate(r.payDate)) + ' &middot; ' + esc(r.employer || '') + '</small></button><button type="button" class="x" aria-label="Delete">&times;</button>';
    $('.use', li).addEventListener('click', function(){ S = Object.assign(MP.blankState(), r); touched.period = true; save(); fill(); $('#hist').hidden = true; });
    $('.x', li).addEventListener('click', function(){ if (!confirm('Delete this stub from history?')) return; h.splice(i, 1); LS.set('ps_hist', h); $('#hist-btn').click(); });
    ul.appendChild(li); });
  $('#hist').hidden = false;
});
$('#new-btn').addEventListener('click', function(){ if (S.dirty && !confirm('Start a new pay stub? Your current one will be cleared' + (pro ? ' (downloaded ones stay in History).' : '.'))) return; S = blank(); touched = {period: false}; LS.set('ps_draft', S); fill(); window.scrollTo({top: root.offsetTop - 70, behavior: 'smooth'}); });

/* ---------- stub model (used by preview and PDF) ---------- */
function lines(s){ return String(s || '').split('\n').map(function(x){ return x.trim(); }).filter(Boolean); }
function digits4(s){ var d = String(s || '').replace(/\D/g, ''); return d.slice(-4); }
function model(St, Rr){
  var ytdOn = St.ytdMode !== 'none', m = {ytdOn: ytdOn};
  m.employer = (St.employer || '').trim(); m.employerAddr = lines(St.erAddr);
  m.empName = (St.empName || '').trim();
  m.period = [['Pay date', MP.fmtDate(St.payDate)], ['Pay period', MP.fmtDate(St.start) + (St.end ? ' - ' + MP.fmtDate(St.end) : '')], ['Frequency', MP.FREQ_LABEL[St.freq]]];
  if (St.stubNo) m.period.push(['Stub no.', St.stubNo]);
  m.details = [];
  if (St.empId) m.details.push(['Employee ID', St.empId]);
  if (digits4(St.ssn4).length === 4) m.details.push(['SSN', 'XXX-XX-' + digits4(St.ssn4)]);
  if (St.position) m.details.push(['Job title', St.position]);
  m.details.push(['Pay type', St.payType === 'salary' ? 'Salary' : 'Hourly' + (MP.num(St.rate) ? ' (' + MP.money(MP.num(St.rate)) + '/hr)' : '')]);
  if (St.payMethod) m.details.push(['Payment', St.payMethod]);
  m.earn = Rr.earn.map(function(e){ return [e.d, e.rate == null ? '' : MP.money(e.rate), e.hours == null ? '' : MP.qty(e.hours), MP.money(e.cur), ytdOn ? (e.ytd == null ? '' : MP.money(e.ytd)) : '']; });
  if (Rr.reimb > 0) m.earn.push([St.reimbLabel || 'Expense reimbursement (not taxed)', '', '', MP.money(Rr.reimb), '']);
  m.earnTot = ['Gross pay' + (Rr.reimb > 0 ? ' + reimbursements' : ''), '', '', MP.money(Rr.gross + Rr.reimb), ytdOn && Rr.ytd ? MP.money(Rr.ytd.gross + Rr.ytd.reimb) : ''];
  m.tax = Rr.taxes.map(function(t){ return [t.d, MP.money(t.cur), ytdOn ? MP.money(t.ytd) : '']; });
  m.taxTot = ['Total taxes', MP.money(Rr.totalTaxes), ytdOn && Rr.ytd ? MP.money(Rr.ytd.taxes) : ''];
  var KL = {s125: 'pre-tax', pretax: 'pre-tax', post: 'after-tax'};
  m.ded = Rr.deds.map(function(d){ return [d.d + ' (' + KL[d.kind] + ')', MP.money(d.cur), ytdOn && d.ytd != null ? MP.money(d.ytd) : '']; });
  m.dedTot = ['Total deductions', MP.money(Rr.totalDeds), ytdOn && Rr.ytd ? MP.money(Rr.ytd.deds) : ''];
  m.sum = [['Gross pay', MP.money(Rr.gross + Rr.reimb), ytdOn && Rr.ytd ? MP.money(Rr.ytd.gross + Rr.ytd.reimb) : ''], ['Taxes', MP.money(Rr.totalTaxes), ytdOn && Rr.ytd ? MP.money(Rr.ytd.taxes) : ''], ['Deductions', MP.money(Rr.totalDeds), ytdOn && Rr.ytd ? MP.money(Rr.ytd.deds) : ''], ['Net pay', MP.money(Rr.net), ytdOn && Rr.ytd ? MP.money(Rr.ytd.net) : '']];
  return m;
}

/* ---------- live preview ---------- */
function td(v, c){ return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(v) + '</td>'; }
function render(){
  var Rr = R(), m = model(S, Rr), sheet = $('#sheet'), tpl = (!pro && !FREE_TPL[S.template]) ? 'classic' : S.template;
  sheet.className = 'sheet ps tpl-' + tpl + ' paper-' + S.paper; sheet.style.setProperty('--ac', pro ? (S.color || '#0f766e') : '#0f766e');
  $('#r-gross').textContent = MP.money(Rr.gross + Rr.reimb); $('#r-tax').textContent = MP.money(Rr.totalTaxes); $('#r-ded').textContent = MP.money(Rr.totalDeds); $('#r-net').textContent = MP.money(Rr.net);
  var wb = $('#warn'); wb.innerHTML = Rr.warnings.map(function(w){ return '<p>' + esc(w) + '</p>'; }).join(''); wb.hidden = !Rr.warnings.length;
  var y = m.ytdOn;
  var h = '<div class="p-head"><div class="p-from">' + (pro && S.logo ? '<img class="p-logo" alt="" src="' + S.logo + '">' : '') + '<div><b>' + (esc(m.employer) || '<span class="ph">Employer name</span>') + '</b>' + m.employerAddr.map(function(x){ return '<br>' + esc(x); }).join('') + '</div></div>' +
    '<div class="p-title"><div class="p-doc">PAY STUB</div><table class="p-meta">' + m.period.map(function(r){ return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table></div></div>';
  h += '<div class="p-two"><div><div class="p-lbl">Employee</div><b>' + (esc(m.empName) || '<span class="ph">Employee name</span>') + '</b>' + lines(S.eeAddr || '').map(function(x){ return '<br>' + esc(x); }).join('') + '</div><div><div class="p-lbl">Details</div><table class="p-meta l">' + m.details.map(function(r){ return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table></div></div>';
  h += '<table class="p-tbl"><thead><tr><th>Earnings</th><th>Rate</th><th>Hours</th><th>Current</th>' + (y ? '<th>YTD</th>' : '') + '</tr></thead><tbody>' + m.earn.map(function(r){ return '<tr>' + td(r[0]) + td(r[1]) + td(r[2]) + td(r[3]) + (y ? td(r[4]) : '') + '</tr>'; }).join('') + '<tr class="tot">' + td(m.earnTot[0]) + td('') + td('') + td(m.earnTot[3]) + (y ? td(m.earnTot[4]) : '') + '</tr></tbody></table>';
  if (m.tax.length) h += '<table class="p-tbl"><thead><tr><th>Taxes withheld</th><th>Current</th>' + (y ? '<th>YTD</th>' : '') + '</tr></thead><tbody>' + m.tax.map(function(r){ return '<tr>' + td(r[0]) + td(r[1]) + (y ? td(r[2]) : '') + '</tr>'; }).join('') + '<tr class="tot">' + td(m.taxTot[0]) + td(m.taxTot[1]) + (y ? td(m.taxTot[2]) : '') + '</tr></tbody></table>';
  if (m.ded.length) h += '<table class="p-tbl"><thead><tr><th>Deductions</th><th>Current</th>' + (y ? '<th>YTD</th>' : '') + '</tr></thead><tbody>' + m.ded.map(function(r){ return '<tr>' + td(r[0]) + td(r[1]) + (y ? td(r[2]) : '') + '</tr>'; }).join('') + '<tr class="tot">' + td(m.dedTot[0]) + td(m.dedTot[1]) + (y ? td(m.dedTot[2]) : '') + '</tr></tbody></table>';
  h += '<div class="p-sum">' + m.sum.map(function(r, i){ return '<div class="' + (i === 3 ? 'net' : '') + '"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b>' + (y ? '<small>YTD ' + esc(r[2]) + '</small>' : '') + '</div>'; }).join('') + '</div>';
  if (!pro) h += '<div class="p-brand">Made with Mila Pay Stub &middot; paystub.milatech.tech</div>';
  sheet.innerHTML = h;
  // show the math
  var fc = Rr.fed, mt = $('#math'); var o = '';
  if (Rr.mode === 'calc' && fc) { var L = fc.lines; var rw = [['1a', 'Taxable wages this pay period', L['1a']], ['1c', 'x ' + L['1b'] + ' pay periods = annual wages', L['1c']], ['1e', '+ Form W-4 Step 4(a) other income', L['1e']], ['1h', '- Step 4(b) deductions + standard amount ($' + L['1g'].toLocaleString('en-US') + ')', L['1h']], ['1i', 'Adjusted annual wage amount', L['1i']], ['2b', 'Bracket starts at', L['2b']], ['2c', 'Base tax for bracket', L['2c']], ['2d', 'Percent over bracket start', null, L['2d'] + '%'], ['2g', 'Annual tentative withholding', L['2g']], ['2h', '/ ' + L['1b'] + ' = per pay period', L['2h']], ['3c', 'After W-4 Step 3 credits', L['3c']], ['4b', '+ Step 4(c) extra = federal withholding', L['4b']]];
    o += '<table class="math">' + rw.map(function(r){ return '<tr><td>' + r[0] + '</td><td>' + esc(r[1]) + '</td><td>' + (r[2] == null ? esc(r[3]) : esc(MP.money(r[2]))) + '</td></tr>'; }).join('') + '</table>';
    o += '<p class="small">Social Security: ' + MP.money(Rr.ficaWages) + ' x 6.2% (wage base limit $184,500) = ' + MP.money(Rr.ss) + '. Medicare: ' + MP.money(Rr.ficaWages) + ' x 1.45% = ' + MP.money(Rr.med) + (Rr.addl > 0 ? ', plus Additional Medicare ' + MP.money(Rr.addl) : '') + '.</p>';
  } else o = '<p class="small">Taxes are ' + (Rr.mode === 'none' ? 'not withheld' : 'the amounts you entered') + '.</p>';
  mt.innerHTML = o;
}

/* ---------- PDF ---------- */
function hex(c){ var m = /^#?([0-9a-f]{6})$/i.exec(c || ''); var n = parseInt(m ? m[1] : '4f46e5', 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function drawStub(doc, St, Rr, first){
  var P = MP.pdfSafe, m = model(St, Rr), y0 = m.ytdOn;
  var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 44, Rx = W - M, y = M;
  var tpl = (pro && St.template) ? St.template : (FREE_TPL[St.template] ? St.template : 'classic'), ac = pro ? hex(St.color) : hex('#0f766e');
  var ink = [28,31,38], mute = [110,116,132], rule = [226,229,238];
  function tc(a){ doc.setTextColor(a[0], a[1], a[2]); }
  function font(st, sz){ doc.setFont('helvetica', st); doc.setFontSize(sz); }
  var band = tpl === 'modern', bold = tpl === 'bold', minimal = tpl === 'minimal', simple = tpl === 'simple';
  var logoW = 0, logoH = 0; if (pro && St.logo) { var lw0 = St.logoW || 300, lh0 = St.logoH || 150, k0 = Math.min(150 / lw0, 50 / lh0); logoW = lw0 * k0; logoH = lh0 * k0; }
  var el = m.employerAddr, fromH = (logoH ? logoH + 8 : 0) + 20 + el.length * 12.5;
  var bandH = Math.max(100, fromH + 28);
  if (band) { doc.setFillColor(ac[0], ac[1], ac[2]); doc.rect(0, 0, W, bandH + M - 20, 'F'); }
  if (bold) { doc.setFillColor(ink[0], ink[1], ink[2]); doc.rect(0, 0, W, 14, 'F'); doc.setFillColor(ac[0], ac[1], ac[2]); doc.rect(0, 14, W, 5, 'F'); y = M + 8; }
  var inBand = band;
  var titleC = band ? [255,255,255] : (minimal ? ac : (bold ? ac : (simple ? ink : [60,64,80])));
  font('bold', bold ? 28 : 24); tc(titleC); doc.text('PAY STUB', Rx, y + 20, {align: 'right'});
  var my = y + 38; font('normal', 9.5);
  m.period.forEach(function(r){ tc(band ? [225,228,255] : mute); doc.text(P(r[0]), Rx - 150, my, {align: 'right'}); tc(band ? [255,255,255] : ink); doc.text(P(r[1]), Rx, my, {align: 'right'}); my += 13; });
  var fy = y;
  if (logoH) { try { doc.addImage(St.logo, 'JPEG', M, fy, logoW, logoH); } catch(e){} fy += logoH + 8; }
  font('bold', bold ? 17 : 14); tc(band ? [255,255,255] : (bold ? ink : ink)); doc.text(doc.splitTextToSize(P(m.employer || 'Employer'), 270)[0], M, fy + 14); fy += 20;
  font('normal', 9.5); el.forEach(function(x){ doc.splitTextToSize(P(x), 270).forEach(function(s){ tc(band ? [225,228,255] : mute); doc.text(s, M, fy + 10); fy += 12.5; }); });
  y = Math.max(fy, my, band ? bandH + M - 20 : 0) + 22;
  if (!band && !simple) { doc.setDrawColor(rule[0], rule[1], rule[2]); doc.setLineWidth(0.8); doc.line(M, y - 12, Rx, y - 12); }
  // employee + details
  var lblC = (tpl === 'classic' || simple) ? mute : ac;
  font('bold', 8); tc(lblC); doc.text('EMPLOYEE', M, y); var ey = y + 14;
  font('bold', 11.5); tc(ink); doc.text(doc.splitTextToSize(P(m.empName || 'Employee'), 240)[0], M, ey); ey += 14;
  font('normal', 9.5); tc(mute); lines(St.eeAddr).forEach(function(x){ doc.splitTextToSize(P(x), 240).forEach(function(s){ doc.text(s, M, ey); ey += 12.5; }); });
  font('bold', 8); tc(lblC); doc.text('DETAILS', M + 290, y); var dy = y + 14; font('normal', 9.5);
  m.details.forEach(function(r){ tc(mute); doc.text(P(r[0]), M + 290, dy); tc(ink); doc.text(doc.splitTextToSize(P(r[1]), 150)[0], Rx, dy, {align: 'right'}); dy += 13; });
  y = Math.max(ey, dy) + 12;
  function headFill(){ if (tpl === 'classic') { doc.setFillColor(243,244,250); return [80,86,104]; } if (tpl === 'modern') { doc.setFillColor(ac[0], ac[1], ac[2]); return [255,255,255]; } if (bold) { doc.setFillColor(ink[0], ink[1], ink[2]); return [255,255,255]; } return null; }
  function newPage(){ doc.addPage(); y = M + 6; }
  function table(cols, head, rows, tot){
    // cols: [{x, align, w}] ; head: strings ; rows: arrays
    var need = 26 + 17 * (rows.length + 1); if (y + 26 + 17 * 2 > H - 60) newPage();
    function th(){ var hc = headFill(); if (hc) { doc.rect(M, y - 12, Rx - M, 20, 'F'); } else if (minimal) { doc.setDrawColor(ac[0], ac[1], ac[2]); doc.setLineWidth(1.2); doc.line(M, y + 8, Rx, y + 8); } else { doc.setDrawColor(ink[0], ink[1], ink[2]); doc.setLineWidth(0.9); doc.line(M, y + 8, Rx, y + 8); }
      font('bold', 8.5); tc(hc || (minimal ? ac : ink)); head.forEach(function(h, i){ if (h !== '') doc.text(P(h).toUpperCase(), cols[i].align === 'right' ? cols[i].x : cols[i].x + (hc ? 6 : 0), y + 1, {align: cols[i].align === 'right' ? 'right' : 'left'}); }); y += 22; }
    th();
    rows.forEach(function(r){ if (y > H - 70) { newPage(); th(); }
      font('normal', 9.5); tc(ink); r.forEach(function(v, i){ if (v === '' || v == null) return; var s = i === 0 ? doc.splitTextToSize(P(v), cols[0].w)[0] : P(v); doc.text(s, cols[i].align === 'right' ? cols[i].x : cols[i].x + 6, y, {align: cols[i].align === 'right' ? 'right' : 'left'}); });
      doc.setDrawColor(rule[0], rule[1], rule[2]); doc.setLineWidth(0.5); doc.line(M, y + 6, Rx, y + 6); y += 17; });
    font('bold', 9.5); tc(ink); tot.forEach(function(v, i){ if (v === '' || v == null) return; doc.text(P(v), cols[i].align === 'right' ? cols[i].x : cols[i].x + 6, y, {align: cols[i].align === 'right' ? 'right' : 'left'}); }); y += 26;
  }
  var cE = y0 ? [{x: M, w: 235}, {x: Rx - 235, align: 'right'}, {x: Rx - 180, align: 'right'}, {x: Rx - 95, align: 'right'}, {x: Rx - 6, align: 'right'}] : [{x: M, w: 280}, {x: Rx - 235, align: 'right'}, {x: Rx - 150, align: 'right'}, {x: Rx - 6, align: 'right'}];
  if (y0) table(cE, ['Earnings', 'Rate', 'Hours', 'Current', 'YTD'], m.earn, m.earnTot); else table(cE, ['Earnings', 'Rate', 'Hours', 'Current'], m.earn.map(function(r){ return r.slice(0, 4); }), m.earnTot.slice(0, 4));
  var c2 = y0 ? [{x: M, w: 330}, {x: Rx - 100, align: 'right'}, {x: Rx - 6, align: 'right'}] : [{x: M, w: 380}, {x: Rx - 6, align: 'right'}];
  function t2(title, rows, tot){ if (!rows.length) return; if (y0) table(c2, [title, 'Current', 'YTD'], rows, tot); else table(c2, [title, 'Current'], rows.map(function(r){ return r.slice(0, 2); }), tot.slice(0, 2)); }
  t2('Taxes withheld', m.tax, m.taxTot); t2('Deductions', m.ded, m.dedTot);
  // summary
  if (y + 92 > H - 50) newPage();
  var bw = (Rx - M - 24) / 4, bx = M;
  m.sum.forEach(function(r, i){ var isNet = i === 3, bh = y0 ? 62 : 50;
    if (isNet) { if (band) doc.setFillColor(ac[0], ac[1], ac[2]); else if (bold) doc.setFillColor(ink[0], ink[1], ink[2]); else if (simple) doc.setFillColor(255,255,255); else if (minimal) doc.setFillColor(255,255,255); else doc.setFillColor(243,244,250); doc.setDrawColor(minimal ? ac[0] : ink[0], minimal ? ac[1] : ink[1], minimal ? ac[2] : ink[2]); doc.setLineWidth(simple || minimal ? 1.2 : 0); doc.roundedRect(bx, y, bw, bh, 4, 4, (simple || minimal) ? 'FD' : 'F'); }
    else { doc.setDrawColor(rule[0], rule[1], rule[2]); doc.setLineWidth(0.8); doc.roundedRect(bx, y, bw, bh, 4, 4, 'S'); }
    var onDark = isNet && (band || bold);
    font('bold', 8); tc(onDark ? [235,237,255] : mute); doc.text(P(r[0]).toUpperCase(), bx + 10, y + 16);
    font('bold', isNet ? 15 : 13); tc(onDark ? (bold ? ac : [255,255,255]) : (isNet && minimal ? ac : ink)); doc.text(P(r[1]), bx + 10, y + 36);
    if (y0) { font('normal', 8); tc(onDark ? [220,224,250] : mute); doc.text('YTD ' + P(r[2]), bx + 10, y + 51); }
    bx += bw + 8; });
  y += (y0 ? 62 : 50) + 14;
  if (Rr.reimb > 0) { font('normal', 8.5); tc(mute); doc.text('Gross pay above includes ' + P(MP.money(Rr.reimb)) + ' of non-taxable reimbursements.', M, y); y += 12; }
  return doc;
}
function footers(doc, first){
  var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 44, n = doc.getNumberOfPages();
  for (var p = 1; p <= n; p++) { doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(150,155,170);
    if (!pro) doc.text('Made with Mila Pay Stub  -  paystub.milatech.tech', M, H - 26);
    doc.setTextColor(150,155,170); if (n > 1) doc.text('Page ' + p + ' of ' + n, W - M, H - 26, {align: 'right'}); }
}
function newDoc(title){ var J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error('PDF engine not loaded'); var d = new J({unit: 'pt', format: S.paper === 'a4' ? 'a4' : 'letter'}); d.setProperties({title: title, creator: 'Mila Pay Stub (paystub.milatech.tech)'}); return d; }
function buildPDF(St){ St = St || S; var Rr = MP.compute(St); var d = newDoc('Pay stub ' + (St.empName || '') + ' ' + St.payDate); drawStub(d, St, Rr); footers(d); return d; }
function fname(St){ return ('Pay-stub-' + ((St || S).empName || 'employee') + '-' + ((St || S).payDate || today())).replace(/[^A-Za-z0-9._-]+/g, '-') + '.pdf'; }
function ready(){ var Rr = R(); if (!(S.employer || '').trim() || !(S.empName || '').trim()) return 'Enter the employer name and the employee name first.'; if (!(Rr.gross > 0)) return 'Enter the pay (hours and rate, or a salary) first.'; return ''; }
function afterExport(){ saveHistory(); LS.set('ps_draft', S); }
function ensurePDF(cb){ if (window.jspdf) return cb(); var b = $('#dl-btn'); b.disabled = true; b.textContent = 'Preparing PDF...'; var s = document.createElement('script'); s.src = window.PS_JSPDF; s.integrity = window.PS_JSPDF_SRI; s.crossOrigin = 'anonymous';
  s.onload = function(){ b.disabled = false; b.textContent = 'Download PDF'; cb(); }; s.onerror = function(){ b.disabled = false; b.textContent = 'Download PDF'; alert('Could not load the PDF engine. Check your connection and try again, or use Print and choose Save as PDF.'); }; document.head.appendChild(s); }
$('#dl-btn').addEventListener('click', function(){ var why = ready(); if (why) { alert(why); return; } ensurePDF(function(){ try { var d = buildPDF(S); d.save(fname(S)); afterExport(); fnlComplete('Your pay stub PDF is ready.'); } catch(e){ alert('Sorry, the PDF could not be created: ' + e.message); } }); });
$('#print-btn').addEventListener('click', function(){ var why = ready(); if (why) { alert(why); return; } afterExport(); fnlComplete('Your pay stub is ready to print.'); window.print(); });

/* ---------- batch stubs (Pro) ---------- */
function crc32(u){ var t = crc32.t; if (!t) { t = crc32.t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } }
  var crc = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) crc = t[(crc ^ u[i]) & 255] ^ (crc >>> 8); return (crc ^ 0xFFFFFFFF) >>> 0; }
function zipStore(files){ // store-only ZIP
  var enc = new TextEncoder(), parts = [], cd = [], off = 0;
  function u16(v){ return [v & 255, (v >>> 8) & 255]; } function u32(v){ return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  files.forEach(function(f){ var nm = enc.encode(f.name), c = crc32(f.data), d = new Date(), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var lh = new Uint8Array([0x50,0x4b,3,4].concat(u16(20), u16(0x0800), u16(0), u16(tm), u16(dt), u32(c), u32(f.data.length), u32(f.data.length), u16(nm.length), u16(0))); parts.push(lh, nm, f.data);
    cd.push(new Uint8Array([0x50,0x4b,1,2].concat(u16(20), u16(20), u16(0x0800), u16(0), u16(tm), u16(dt), u32(c), u32(f.data.length), u32(f.data.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
    off += lh.length + nm.length + f.data.length; });
  var cdSize = cd.reduce(function(a, x){ return a + x.length; }, 0);
  var end = new Uint8Array([0x50,0x4b,5,6].concat(u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(off), u16(0)));
  return new Blob(parts.concat(cd, [end]), {type: 'application/zip'});
}
function dl(blob, name){ var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); }, 2000); }
var CSV_COLS = ['name','employee_id','address','job_title','pay_type','rate','salary','hours','overtime_hours','filing_status','step2_checked','step3_credits','step4a_other_income','step4b_deductions','step4c_extra','state_tax_percent','bonus'];
var CSV_SAMPLE = 'Jordan Lee,E-101,12 Oak St | Springfield IL 62704,Barista,hourly,18.50,,80,4,single,,,,,,3.5,\nSam Rivera,E-102,98 Pine Ave | Springfield IL 62704,Office manager,salary,,62000,,,mfj,,4000,,,,3.5,250\n';
function norm(h){ return String(h || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
var ALIAS = {name: 'name', employeename: 'name', employeeid: 'employee_id', id: 'employee_id', address: 'address', jobtitle: 'job_title', title: 'job_title', position: 'job_title', paytype: 'pay_type', type: 'pay_type', rate: 'rate', hourlyrate: 'rate', salary: 'salary', annualsalary: 'salary', hours: 'hours', overtimehours: 'overtime_hours', othours: 'overtime_hours', filingstatus: 'filing_status', filing: 'filing_status', step2checked: 'step2_checked', step2: 'step2_checked', step3credits: 'step3_credits', step3: 'step3_credits', step4aotherincome: 'step4a_other_income', step4a: 'step4a_other_income', step4bdeductions: 'step4b_deductions', step4b: 'step4b_deductions', step4cextra: 'step4c_extra', step4c: 'step4c_extra', statetaxpercent: 'state_tax_percent', statepercent: 'state_tax_percent', bonus: 'bonus'};
function batchFromCSV(text){
  var rows = MP.parseCSV(text); if (rows.length < 2) throw new Error('Add a header row and at least one employee.');
  var head = rows[0].map(function(h){ return ALIAS[norm(h)] || ''; }); if (head.indexOf('name') < 0) throw new Error('The CSV needs a "name" column.');
  var out = [];
  rows.slice(1, 201).forEach(function(r){ var o = {}; head.forEach(function(k, i){ if (k) o[k] = (r[i] || '').trim(); }); if (!o.name) return;
    var St = JSON.parse(JSON.stringify(S)); St.empName = o.name; St.eeAddr = (o.address || '').split('|').map(function(x){ return x.trim(); }).join('\n'); St.empId = o.employee_id || ''; St.position = o.job_title || '';
    var sal = o.pay_type ? /^s/i.test(o.pay_type) : (!o.rate && !!o.salary); St.payType = sal ? 'salary' : 'hourly';
    St.rate = o.rate || ''; St.salary = o.salary || ''; St.hours = o.hours || ''; St.otHours = o.overtime_hours || ''; St.bonus = o.bonus || '';
    var f = (o.filing_status || '').toLowerCase(); St.filing = /^(m|j)|mfj|joint/.test(f) && !/separat/.test(f) ? 'mfj' : (/^h/.test(f) ? 'hoh' : 'single'); St.step2 = /^(1|y|true|x)/i.test(o.step2_checked || '');
    St.s3 = o.step3_credits || ''; St.s4a = o.step4a_other_income || ''; St.s4b = o.step4b_deductions || ''; St.s4c = o.step4c_extra || '';
    if (o.state_tax_percent) { St.stateMode = 'pct'; St.stateVal = o.state_tax_percent; }
    St.ssn4 = ''; St.stubNo = '';
    var Rr = MP.compute(St); out.push({St: St, R: Rr, bad: Rr.gross > 0 ? '' : 'No pay entered'}); });
  if (!out.length) throw new Error('No employees found.');
  return out;
}
var batch = [];
function openBatch(){ if (!pro) return upsell('Batch pay stubs are part of Pro.'); $('#batch-out').innerHTML = ''; $('#batch-go').hidden = true; $('#batch').hidden = false; }
$('#batch-btn').addEventListener('click', openBatch);
$('#batch-tpl').addEventListener('click', function(){ dl(new Blob([CSV_COLS.join(',') + '\n' + CSV_SAMPLE], {type: 'text/csv'}), 'pay-stub-batch-template.csv'); });
$('#batch-file').addEventListener('change', function(e){ var f = e.target.files && e.target.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function(){ $('#batch-text').value = rd.result; $('#batch-run').click(); }; rd.readAsText(f); e.target.value = ''; });
$('#batch-run').addEventListener('click', function(){
  var out = $('#batch-out'); out.innerHTML = ''; $('#batch-go').hidden = true;
  if (!(S.employer || '').trim()) { out.innerHTML = '<p class="msg err">Enter the employer name in the form first. Batch stubs use your employer, pay period, deductions and tax settings.</p>'; return; }
  try { batch = batchFromCSV($('#batch-text').value); } catch(e){ out.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; return; }
  out.innerHTML = '<table class="bt"><thead><tr><th>Employee</th><th>Gross</th><th>Net</th></tr></thead><tbody>' + batch.map(function(b){ return '<tr><td>' + esc(b.St.empName) + (b.bad ? ' <em class="err">' + esc(b.bad) + '</em>' : '') + '</td><td>' + esc(MP.money(b.R.gross)) + '</td><td>' + esc(MP.money(b.R.net)) + '</td></tr>'; }).join('') + '</tbody></table>';
  $('#batch-go').hidden = false;
});
function goodBatch(){ return batch.filter(function(b){ return !b.bad; }); }
$('#batch-pdf').addEventListener('click', function(){ ensurePDF(function(){ var g = goodBatch(); if (!g.length) return; var d = newDoc('Pay stubs ' + S.payDate); g.forEach(function(b, i){ if (i) d.addPage(); drawStub(d, b.St, b.R); }); d.save('Pay-stubs-' + (S.payDate || today()) + '.pdf'); LS.set('ps_draft', S); fnlComplete('Your pay stubs PDF is ready.'); }); });
$('#batch-zip').addEventListener('click', function(){ ensurePDF(function(){ var g = goodBatch(); if (!g.length) return; var files = [], used = {};
  g.forEach(function(b){ var d = newDoc('Pay stub ' + b.St.empName); drawStub(d, b.St, b.R); footers(d); var nm = fname(b.St); if (used[nm]) { used[nm]++; nm = nm.replace(/\.pdf$/, '-' + used[nm] + '.pdf'); } else used[nm] = 1; files.push({name: nm, data: new Uint8Array(d.output('arraybuffer'))}); });
  dl(zipStore(files), 'Pay-stubs-' + (S.payDate || today()) + '.zip'); fnlComplete('Your pay stubs ZIP is ready.'); }); });
$('#batch-pdf').addEventListener('click', function(){}, {once: false});

/* ---------- init ---------- */
fill();
setTimeout(function(){ if (!window.jspdf) { var l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = window.PS_JSPDF; l.crossOrigin = 'anonymous'; l.integrity = window.PS_JSPDF_SRI; document.head.appendChild(l); } }, 1500);
window.__PS = {S: function(){ return S; }, set: function(o){ Object.assign(S, o); fill(); }, buildPDF: buildPDF, R: R, model: model, zipStore: zipStore, batchFromCSV: batchFromCSV, drawStub: drawStub, newDoc: newDoc, footers: footers};
})();
