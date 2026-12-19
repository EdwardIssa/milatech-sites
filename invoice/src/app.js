(function(){
'use strict';
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var LS = { get: function(k, d){ try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } }, set: function(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }, del: function(k){ try { localStorage.removeItem(k); } catch(e){} } };
var PRO_URL = window.MI_PRO_URL || '/pro';
var proKey = LS.get('mi_pro_key', null);
var pro = !!proKey;
var root = $('#app');
var defType = (root && root.getAttribute('data-type')) || 'Invoice';
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function today(){ var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
var PREFIX = {Invoice:'INV-', Estimate:'EST-', Quote:'QUO-', Receipt:'RCT-'};
function blank(type){
  var t = today(); var last = LS.get('mi_last', {});
  return { type: type, number: LS.get('mi_next_' + type, (PREFIX[type] || 'INV-') + '0001'), issue: t, due: type === 'Receipt' ? '' : MI.addDays(t, type === 'Invoice' ? 14 : 30), po: '',
    currency: last.currency || 'USD', paper: last.paper || (/^en-US|^en-CA|^es-MX/.test(navigator.language || '') ? 'letter' : 'a4'),
    from: last.from || '', to: '', ship: '', items: [{d:'', q:1, r:''}], discType: 'pct', disc: '', taxLabel: last.taxLabel || 'Tax', taxRate: last.taxRate || '', shipping: '', paid: type === 'Receipt' ? 'full' : '',
    notes: '', terms: last.terms || '', template: last.template || 'classic', color: last.color || '#4f46e5', logo: last.logo || null, id: null };
}
var S = LS.get('mi_draft', null);
if (!S || (S.type !== defType && !S.dirty)) S = blank(defType);
if (!pro) { S.logo = null; if (S.template !== 'classic') S.template = 'classic'; }

/* ---------- ads only for free users ---------- */
if (!pro && window.MI_ADS) { var a = document.createElement('script'); a.async = true; a.crossOrigin = 'anonymous'; a.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3173775162505932'; document.head.appendChild(a); }
if (proKey) {
  fetch('/api/license?key=' + encodeURIComponent(proKey)).then(function(r){ return r.json(); }).then(function(j){ if (j && j.valid === false) { LS.del('mi_pro_key'); location.reload(); } }).catch(function(){});
}
$$('[data-pro-state]').forEach(function(el){ el.textContent = pro ? 'Pro is active on this browser' : el.textContent; });
/* Buyer-source capture (2026-12-18): first-touch referrer HOST + utm_* from the landing
   URL, plus a random per-session id, kept in sessionStorage only (no cookie, no IP,
   no full referrer URL). session_id rides to Stripe as client_reference_id via /buy. */
var mtSrc = (function(){
  var out = { referrer_host: null, utm_source: null, utm_medium: null, utm_campaign: null, session_id: null };
  try {
    var ss = window.sessionStorage;
    var sid = null;
    try { sid = ss.getItem('mt_sid'); } catch (_) {}
    if (!sid || !/^[A-Za-z0-9_-]{8,80}$/.test(sid)) {
      var hex = '';
      if (window.crypto && crypto.getRandomValues) { var b = new Uint8Array(16); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2); }
      else { for (var j = 0; j < 32; j++) hex += '0123456789abcdef'[Math.floor(Math.random() * 16)]; }
      sid = 'inv_' + hex;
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

/* ---------- build editor ---------- */
/* ---------- funnel: tool_started + completion panel ---------- */
var fnlStarted = false;
function fnlStart(){ if (fnlStarted) return; fnlStarted = true; mtrack('tool_started'); }
root.addEventListener('input', fnlStart);
root.addEventListener('change', fnlStart);
var fnlPanel = document.createElement('div');
fnlPanel.className = 'fnl-panel'; fnlPanel.hidden = true; fnlPanel.setAttribute('role', 'status');
fnlPanel.innerHTML = '<button type="button" class="fnl-x" aria-label="Close">&times;</button>' +
  '<p class="fnl-title">Your invoice PDF is ready.</p>' +
  '<p class="fnl-sub">Mila Invoice Pro adds:</p>' +
  '<ul class="ticks fnl-list"><li>Your logo on every invoice, estimate and receipt</li><li>Modern and Minimal templates, in your brand color</li><li>No &quot;Made with Mila Invoice&quot; footer</li><li>Saved clients and invoice history</li><li>No ads</li></ul>' +
  '<p class="fnl-price">Pro is a one-time $9.</p>' +
  '<div class="fnl-row"><a class="btn fnl-buy" href="/buy">Get Pro</a><button type="button" class="ghost fnl-again">Make another</button></div>';
var fnlActions = $('.actions', root);
if (fnlActions && fnlActions.parentNode) fnlActions.parentNode.insertBefore(fnlPanel, fnlActions.nextSibling); else root.appendChild(fnlPanel);
$('.fnl-x', fnlPanel).addEventListener('click', function(){ fnlPanel.hidden = true; });
$('.fnl-again', fnlPanel).addEventListener('click', function(){ fnlPanel.hidden = true; window.scrollTo({ top: root.offsetTop - 70, behavior: 'smooth' }); var f = $('#f-number'); if (f) f.focus(); });
function fnlComplete(kind){
  mtrack('tool_completed');
  if (pro) return;
  var noun = (S.type || 'Invoice').toLowerCase();
  $('.fnl-title', fnlPanel).textContent = kind === 'print' ? 'Your ' + noun + ' is ready to print.' : 'Your ' + noun + ' PDF is ready.';
  fnlPanel.hidden = false;
  mtrack('pro_viewed');
  try { fnlPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
}
var fnlUpsellEl = document.querySelector('.procta');
if (fnlUpsellEl && 'IntersectionObserver' in window) {
  var fnlObs = new IntersectionObserver(function(es){ es.forEach(function(en){ if (en.isIntersecting && !fnlObsViewed) { fnlObsViewed = true; mtrack('pro_viewed'); fnlObs.disconnect(); } }); }, { threshold: 0.35 });
  fnlObs.observe(fnlUpsellEl);
}
var curSel = $('#f-currency');
Object.keys(MI.CUR).forEach(function(c){ var o = document.createElement('option'); o.value = c; o.textContent = c + ' (' + MI.CUR[c][0].trim() + ')'; curSel.appendChild(o); });
function paid(t){ return S.paid === 'full' ? t.total : MI.round(Math.max(MI.num(S.paid), 0), t.d); }
function T(){ var st = Object.assign({}, S); var t0 = MI.totals(Object.assign(st, {paid: 0})); var t = MI.totals(Object.assign({}, S, {paid: S.paid === 'full' ? t0.total : S.paid})); return t; }
var fields = ['number','currency','issue','due','po','paper','from','to','ship','discType','disc','taxLabel','taxRate','shipping','notes','terms','color'];
function fill(){
  fields.forEach(function(k){ var el = $('#f-' + k); if (el) el.value = S[k] == null ? '' : S[k]; });
  $('#f-paid').value = S.paid === 'full' ? '' : S.paid; $('#f-paidfull').checked = S.paid === 'full'; $('#f-paid').disabled = S.paid === 'full';
  $$('#types button').forEach(function(b){ b.classList.toggle('on', b.dataset.t === S.type); });
  $$('#tpls button').forEach(function(b){ b.classList.toggle('on', b.dataset.t === S.template); });
  $('#l-due').style.display = S.type === 'Receipt' ? 'none' : '';
  $('#l-due span').textContent = S.type === 'Invoice' ? 'Due date' : 'Valid until';
  $('#paidrow').style.display = '';
  $('#logo-prev').innerHTML = S.logo ? '<img alt="Your logo" src="' + S.logo + '">' : '';
  $('#logo-clear').style.display = S.logo ? '' : 'none';
  renderItems(); render();
}
function renderItems(){
  var box = $('#items'); box.innerHTML = '';
  S.items.forEach(function(it, i){
    var row = document.createElement('div'); row.className = 'item';
    row.innerHTML = '<textarea rows="1" class="d" placeholder="Description of item or service" aria-label="Item ' + (i+1) + ' description">' + esc(it.d) + '</textarea>' +
      '<label class="sm">Qty<input class="q" inputmode="decimal" value="' + esc(it.q) + '"></label>' +
      '<label class="sm">Rate<input class="r" inputmode="decimal" placeholder="0.00" value="' + esc(it.r) + '"></label>' +
      '<div class="amt" aria-label="Amount"></div>' +
      '<button type="button" class="x" title="Remove item" aria-label="Remove item ' + (i+1) + '">&times;</button>';
    $('.d', row).addEventListener('input', function(e){ it.d = e.target.value; autoH(e.target); save(); render(); });
    $('.q', row).addEventListener('input', function(e){ it.q = e.target.value; save(); render(); });
    $('.r', row).addEventListener('input', function(e){ it.r = e.target.value; save(); render(); });
    $('.x', row).addEventListener('click', function(){ S.items.splice(i, 1); if (!S.items.length) S.items.push({d:'', q:1, r:''}); save(); renderItems(); render(); });
    box.appendChild(row); setTimeout(function(){ autoH($('.d', row)); }, 0);
  });
}
function autoH(t){ t.style.height = 'auto'; t.style.height = Math.max(44, t.scrollHeight + 2) + 'px'; }
var saveT;
function save(){ S.dirty = true; clearTimeout(saveT); saveT = setTimeout(function(){ LS.set('mi_draft', S); LS.set('mi_last', {currency: S.currency, paper: S.paper, from: S.from, taxLabel: S.taxLabel, taxRate: S.taxRate, terms: S.terms, template: S.template, color: S.color, logo: S.logo}); }, 250); }
fields.forEach(function(k){ var el = $('#f-' + k); if (!el) return; el.addEventListener('input', function(){ S[k] = el.value; if (k === 'currency') renderItems(); save(); render(); }); });
$('#f-paid').addEventListener('input', function(e){ S.paid = e.target.value; save(); render(); });
$('#f-paidfull').addEventListener('change', function(e){ S.paid = e.target.checked ? 'full' : ''; $('#f-paid').disabled = e.target.checked; $('#f-paid').value = ''; save(); render(); });
$$('#types button').forEach(function(b){ b.addEventListener('click', function(){
  var old = S.type; S.type = b.dataset.t;
  if (S.number === LS.get('mi_next_' + old, (PREFIX[old]) + '0001') || S.number === (PREFIX[old] + '0001')) S.number = LS.get('mi_next_' + S.type, PREFIX[S.type] + '0001');
  if (S.type === 'Receipt') { S.due = ''; if (!S.paid) S.paid = 'full'; } else { if (!S.due) S.due = MI.addDays(S.issue || today(), S.type === 'Invoice' ? 14 : 30); if (S.paid === 'full') S.paid = ''; }
  save(); fill(); }); });
$('#add-item').addEventListener('click', function(){ S.items.push({d:'', q:1, r:''}); save(); renderItems(); render(); var ds = $$('#items .d'); ds[ds.length-1].focus(); });

/* ---------- pro gates ---------- */
function upsell(why){ $('#up-why').textContent = why || 'This is a Pro feature.'; $('#upsell').hidden = false; $('#up-buy').focus(); }
$$('[data-close]').forEach(function(b){ b.addEventListener('click', function(){ b.closest('.modal').hidden = true; }); });
$$('.modal').forEach(function(m){ m.addEventListener('click', function(e){ if (e.target === m) m.hidden = true; }); });
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') $$('.modal').forEach(function(m){ m.hidden = true; }); });
$$('#tpls button').forEach(function(b){ b.addEventListener('click', function(){ if (b.dataset.t !== 'classic' && !pro) return upsell('The ' + b.textContent.trim() + ' template is part of Pro.'); S.template = b.dataset.t; save(); fill(); }); });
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

/* ---------- saved clients + history (Pro) ---------- */
$('#clients-btn').addEventListener('click', function(){
  if (!pro) return upsell('Saved clients are part of Pro.');
  var list = LS.get('mi_clients', []); var m = $('#clients'); var ul = $('#clients-list'); ul.innerHTML = '';
  if (!list.length) ul.innerHTML = '<p class="muted">No saved clients yet. Fill in "Bill to" and press Save current client.</p>';
  list.forEach(function(c, i){ var li = document.createElement('div'); li.className = 'li'; li.innerHTML = '<button type="button" class="use">' + esc(c.split('\n')[0] || 'Client') + '<small>' + esc(c.split('\n').slice(1).join(', ')) + '</small></button><button type="button" class="x" aria-label="Delete client">&times;</button>';
    $('.use', li).addEventListener('click', function(){ S.to = c; save(); fill(); m.hidden = true; });
    $('.x', li).addEventListener('click', function(){ list.splice(i, 1); LS.set('mi_clients', list); $('#clients-btn').click(); });
    ul.appendChild(li); });
  m.hidden = false;
});
$('#client-save').addEventListener('click', function(){ var c = (S.to || '').trim(); if (!c) { alert('Fill in "Bill to" first.'); return; } var list = LS.get('mi_clients', []); if (list.indexOf(c) < 0) list.unshift(c); LS.set('mi_clients', list.slice(0, 200)); $('#clients-btn').click(); });
function saveHistory(){ if (!pro) return; var h = LS.get('mi_hist', []); if (!S.id) S.id = Date.now().toString(36); var t = T(); var rec = JSON.parse(JSON.stringify(S)); rec.total = t.total; rec.saved = new Date().toISOString(); h = h.filter(function(x){ return x.id !== S.id; }); h.unshift(rec); try { LS.set('mi_hist', h.slice(0, 300)); } catch(e){} }
$('#hist-btn').addEventListener('click', function(){
  if (!pro) return upsell('Invoice history is part of Pro.');
  var h = LS.get('mi_hist', []); var ul = $('#hist-list'); ul.innerHTML = '';
  if (!h.length) ul.innerHTML = '<p class="muted">Nothing here yet. Every document you download is saved here on this device.</p>';
  h.forEach(function(r, i){ var li = document.createElement('div'); li.className = 'li'; li.innerHTML = '<button type="button" class="use">' + esc(r.type + ' ' + r.number) + ' &middot; ' + esc(MI.money(r.total || 0, r.currency)) + '<small>' + esc((r.to || '').split('\n')[0]) + ' &middot; ' + esc(MI.fmtDate(r.issue)) + '</small></button><button type="button" class="x" aria-label="Delete">&times;</button>';
    $('.use', li).addEventListener('click', function(){ S = r; save(); fill(); $('#hist').hidden = true; });
    $('.x', li).addEventListener('click', function(){ if (!confirm('Delete ' + r.type + ' ' + r.number + ' from history?')) return; h.splice(i, 1); LS.set('mi_hist', h); $('#hist-btn').click(); });
    ul.appendChild(li); });
  $('#hist').hidden = false;
});
$('#new-btn').addEventListener('click', function(){ if (S.dirty && !confirm('Start a new ' + S.type.toLowerCase() + '? Your current one will be cleared' + (pro ? ' (downloaded ones stay in My invoices).' : '.'))) return; var type = S.type; S = blank(type); LS.set('mi_draft', S); fill(); window.scrollTo({top: root.offsetTop - 70, behavior: 'smooth'}); });

/* ---------- live preview ---------- */
function lines(s){ return String(s || '').split('\n').map(function(x){ return x.trim(); }).filter(Boolean); }
function block(s){ var l = lines(s); if (!l.length) return ''; return '<b>' + esc(l[0]) + '</b>' + l.slice(1).map(function(x){ return '<br>' + esc(x); }).join(''); }
function render(){
  var t = T(), c = S.currency, sheet = $('#sheet');
  $$('#items .item').forEach(function(row, i){ $('.amt', row).textContent = MI.money(t.lines[i] || 0, c); });
  $('#t-sub').textContent = MI.money(t.subtotal, c); $('#t-total').textContent = MI.money(t.total, c); $('#t-bal').textContent = MI.money(t.balance, c);
  $('#t-bal-l').textContent = S.type === 'Receipt' ? 'Balance' : (S.type === 'Invoice' ? 'Balance due' : 'Total');
  var color = pro ? (S.color || '#4f46e5') : '#4f46e5';
  sheet.className = 'sheet tpl-' + S.template + ' paper-' + S.paper; sheet.style.setProperty('--ac', color);
  var meta = [['#', S.number], ['Date', MI.fmtDate(S.issue)]];
  if (S.type !== 'Receipt' && S.due) meta.push([S.type === 'Invoice' ? 'Due' : 'Valid until', MI.fmtDate(S.due)]);
  if (S.po) meta.push(['Reference', S.po]);
  var h = '<div class="s-head"><div class="s-from">' + (pro && S.logo ? '<img class="s-logo" alt="" src="' + S.logo + '">' : '') + '<div>' + (block(S.from) || '<span class="ph">Your business</span>') + '</div></div>' +
    '<div class="s-title"><div class="s-doc">' + esc(S.type.toUpperCase()) + '</div><table class="s-meta">' + meta.map(function(m){ return '<tr><td>' + esc(m[0]) + '</td><td>' + esc(m[1]) + '</td></tr>'; }).join('') + '</table></div></div>';
  h += '<div class="s-parties"><div><div class="s-lbl">' + (S.type === 'Receipt' ? 'Received from' : 'Bill to') + '</div>' + (block(S.to) || '<span class="ph">Client name</span>') + '</div>' + (lines(S.ship).length ? '<div><div class="s-lbl">Ship to</div>' + block(S.ship) + '</div>' : '') + '</div>';
  h += '<table class="s-items"><thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>';
  S.items.forEach(function(it, i){ if (!String(it.d).trim() && !MI.num(it.r)) return; h += '<tr><td>' + esc(it.d).replace(/\n/g, '<br>') + '</td><td>' + esc(MI.qty(it.q)) + '</td><td>' + esc(MI.money(MI.num(it.r), c)) + '</td><td>' + esc(MI.money(t.lines[i], c)) + '</td></tr>'; });
  h += '</tbody></table><table class="s-tot"><tr><td>Subtotal</td><td>' + MI.money(t.subtotal, c) + '</td></tr>';
  if (t.discount) h += '<tr><td>Discount' + (S.discType === 'pct' ? ' (' + MI.qty(S.disc) + '%)' : '') + '</td><td>-' + MI.money(t.discount, c) + '</td></tr>';
  if (t.tax) h += '<tr><td>' + esc(S.taxLabel || 'Tax') + ' (' + MI.qty(S.taxRate) + '%)</td><td>' + MI.money(t.tax, c) + '</td></tr>';
  if (t.shipping) h += '<tr><td>Shipping</td><td>' + MI.money(t.shipping, c) + '</td></tr>';
  h += '<tr class="s-grand"><td>Total</td><td>' + MI.money(t.total, c) + '</td></tr>';
  if (t.paid) h += '<tr><td>Amount paid</td><td>-' + MI.money(t.paid, c) + '</td></tr>';
  if (S.type !== 'Estimate' && S.type !== 'Quote') h += '<tr class="s-bal"><td>' + (S.type === 'Receipt' ? 'Balance' : 'Balance due') + '</td><td>' + MI.money(t.balance, c) + '</td></tr>';
  h += '</table>';
  if (S.type === 'Receipt' && t.balance <= 0 && t.total > 0) h += '<div class="s-paid">PAID</div>';
  if (lines(S.notes).length) h += '<div class="s-note"><div class="s-lbl">Notes</div>' + esc(S.notes).replace(/\n/g, '<br>') + '</div>';
  if (lines(S.terms).length) h += '<div class="s-note"><div class="s-lbl">' + (S.type === 'Invoice' ? 'Terms & payment' : 'Terms') + '</div>' + esc(S.terms).replace(/\n/g, '<br>') + '</div>';
  if (!pro) h += '<div class="s-brand">Made with Mila Invoice &middot; invoice.milatech.tech</div>';
  sheet.innerHTML = h;
}

/* ---------- PDF ---------- */
function hex(c){ var m = /^#?([0-9a-f]{6})$/i.exec(c || ''); var n = parseInt(m ? m[1] : '4f46e5', 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function buildPDF(){
  var J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error('PDF engine not loaded');
  var t = T(), c = S.currency, P = MI.pdfSafe, money = function(n){ return P(MI.money(n, c)); };
  var doc = new J({unit: 'pt', format: S.paper === 'a4' ? 'a4' : 'letter'});
  var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 48, R = W - M, y = M;
  var tpl = pro ? S.template : 'classic', ac = pro ? hex(S.color) : hex('#4f46e5'), ink = [28,31,38], mute = [110,116,132], line = [226,229,238];
  doc.setProperties({title: S.type + ' ' + S.number, creator: 'Mila Invoice (invoice.milatech.tech)'});
  function tc(a){ doc.setTextColor(a[0], a[1], a[2]); }
  function font(st, sz){ doc.setFont('helvetica', st); doc.setFontSize(sz); }
  var modern = tpl === 'modern';
  var meta = [['No.', S.number], ['Date', MI.fmtDate(S.issue)]];
  if (S.type !== 'Receipt' && S.due) meta.push([S.type === 'Invoice' ? 'Due' : 'Valid until', MI.fmtDate(S.due)]);
  if (S.po) meta.push(['Reference', S.po]);
  var fl = lines(S.from), logoW = 0, logoH = 0;
  if (pro && S.logo) { var lw0 = S.logoW || 300, lh0 = S.logoH || 150, k0 = Math.min(150 / lw0, 54 / lh0); logoW = lw0 * k0; logoH = lh0 * k0; }
  font('normal', 9.5);
  var fromH = (logoH ? logoH + 10 : 0) + (fl.length ? 18 + fl.slice(1).reduce(function(a, x){ return a + doc.splitTextToSize(P(x), 250).length * 12.5; }, 0) : 0);
  var bandH = Math.max(108, y + fromH + 14, y + 40 + 13 * (meta.length - 1) + 22);
  if (modern) { doc.setFillColor(ac[0], ac[1], ac[2]); doc.rect(0, 0, W, bandH, 'F'); }
  var titleC = modern ? [255,255,255] : (tpl === 'minimal' ? ac : [60,64,80]);
  font('bold', 26); tc(titleC); doc.text(P(S.type.toUpperCase()), R, y + 22, {align: 'right'});
  var my = y + 40; font('normal', 9.5);
  meta.forEach(function(m){ tc(modern ? [225,228,255] : mute); doc.text(P(m[0]), R - 110, my, {align: 'right'}); tc(modern ? [255,255,255] : ink); doc.text(P(m[1]), R, my, {align: 'right'}); my += 13; });
  var fy = y;
  if (logoH) { try { doc.addImage(S.logo, 'JPEG', M, fy, logoW, logoH); } catch(e){} fy += logoH + 10; }
  if (fl.length) { font('bold', 13); tc(modern ? [255,255,255] : ink); doc.text(doc.splitTextToSize(P(fl[0]), 250)[0], M, fy + 12); fy += 18;
    font('normal', 9.5); fl.slice(1).forEach(function(x){ doc.splitTextToSize(P(x), 250).forEach(function(s){ tc(modern ? [225,228,255] : mute); doc.text(s, M, fy + 10); fy += 12.5; }); }); }
  y = Math.max(fy, my, modern ? bandH : 0) + 22;
  // parties
  function party(label, s, x, w){ var yy = y; font('bold', 8); tc(tpl === 'classic' ? mute : ac); doc.text(label.toUpperCase(), x, yy); yy += 14; var l = lines(s);
    l.forEach(function(v, i){ font(i ? 'normal' : 'bold', i ? 9.5 : 11); tc(i ? mute : ink); doc.splitTextToSize(P(v), w).forEach(function(q){ doc.text(q, x, yy); yy += i ? 12.5 : 14; }); }); return yy; }
  var py = party(S.type === 'Receipt' ? 'Received from' : 'Bill to', S.to, M, 230);
  if (lines(S.ship).length) py = Math.max(py, party('Ship to', S.ship, M + 260, 200));
  y = py + 20;
  // items table
  var cQ = R - 200, cR = R - 110, dW = cQ - M - 26;
  function th(){ if (tpl === 'classic') { doc.setFillColor(243,244,250); doc.rect(M, y - 13, R - M, 22, 'F'); } else if (tpl === 'modern') { doc.setFillColor(ac[0], ac[1], ac[2]); doc.rect(M, y - 13, R - M, 22, 'F'); } else { doc.setDrawColor(ac[0], ac[1], ac[2]); doc.setLineWidth(1.2); doc.line(M, y + 9, R, y + 9); }
    font('bold', 8.5); tc(tpl === 'modern' ? [255,255,255] : (tpl === 'minimal' ? ac : [80,86,104])); doc.text('DESCRIPTION', M + 8, y + 1); doc.text('QTY', cQ, y + 1, {align: 'right'}); doc.text('RATE', cR, y + 1, {align: 'right'}); doc.text('AMOUNT', R - 8, y + 1, {align: 'right'}); y += 24; }
  th();
  S.items.forEach(function(it, i){ if (!String(it.d).trim() && !MI.num(it.r)) return;
    font('normal', 10); var dl = doc.splitTextToSize(P(it.d || ''), dW); if (!dl.length) dl = [''];
    var rh = dl.length * 13 + 9; if (y + rh > H - 70) { doc.addPage(); y = M + 10; th(); font('normal', 10); }
    tc(ink); doc.text(dl, M + 8, y); doc.text(P(MI.qty(it.q)), cQ, y, {align: 'right'}); doc.text(money(MI.num(it.r)), cR, y, {align: 'right'}); doc.text(money(t.lines[i]), R - 8, y, {align: 'right'});
    y += rh - 4; doc.setDrawColor(line[0], line[1], line[2]); doc.setLineWidth(0.6); doc.line(M, y - 9, R, y - 9); y += 4; });
  // totals
  var rows = [['Subtotal', money(t.subtotal)]];
  if (t.discount) rows.push(['Discount' + (S.discType === 'pct' ? ' (' + MI.qty(S.disc) + '%)' : ''), '-' + money(t.discount)]);
  if (t.tax) rows.push([P(S.taxLabel || 'Tax') + ' (' + MI.qty(S.taxRate) + '%)', money(t.tax)]);
  if (t.shipping) rows.push(['Shipping', money(t.shipping)]);
  rows.push(['Total', money(t.total), 'g']);
  if (t.paid) rows.push(['Amount paid', '-' + money(t.paid)]);
  if (S.type !== 'Estimate' && S.type !== 'Quote') rows.push([S.type === 'Receipt' ? 'Balance' : 'Balance due', money(t.balance), 'b']);
  if (y + rows.length * 20 + 20 > H - 60) { doc.addPage(); y = M + 10; }
  y += 8; var lx = R - 220;
  rows.forEach(function(r){ if (r[2] === 'b') { doc.setFillColor(tpl === 'classic' ? 243 : ac[0], tpl === 'classic' ? 244 : ac[1], tpl === 'classic' ? 250 : ac[2]); doc.rect(lx - 8, y - 14, R - lx + 8, 24, 'F'); font('bold', 12); tc(tpl === 'classic' ? ink : [255,255,255]); }
    else if (r[2] === 'g') { font('bold', 11); tc(ink); } else { font('normal', 10); tc(mute); }
    doc.text(P(r[0]), lx, y + 2); doc.text(r[1], R - 8, y + 2, {align: 'right'}); y += r[2] === 'b' ? 30 : 20; });
  if (S.type === 'Receipt' && t.balance <= 0 && t.total > 0) { font('bold', 22); doc.setTextColor(22,163,74); doc.text('PAID', M, y - 20); }
  // notes / terms
  function note(label, s){ if (!lines(s).length) return; y += 8; var tl = doc.splitTextToSize(P(s), R - M); if (y + 16 + tl.length * 12.5 > H - 50) { doc.addPage(); y = M + 10; }
    font('bold', 8); tc(tpl === 'classic' ? mute : ac); doc.text(label.toUpperCase(), M, y); y += 14; font('normal', 9.5); tc([60,64,80]);
    tl.forEach(function(q){ if (y > H - 50) { doc.addPage(); y = M + 10; } doc.text(q, M, y); y += 12.5; }); y += 6; }
  note('Notes', S.notes); note(S.type === 'Invoice' ? 'Terms & payment' : 'Terms', S.terms);
  // footer
  var n = doc.getNumberOfPages();
  for (var p = 1; p <= n; p++) { doc.setPage(p); font('normal', 8); tc([150,155,170]);
    if (n > 1) doc.text('Page ' + p + ' of ' + n, R, H - 26, {align: 'right'});
    if (!pro) doc.text('Made with Mila Invoice  -  invoice.milatech.tech', M, H - 26); }
  return doc;
}
function fname(){ return (S.type + '-' + (S.number || 'document')).replace(/[^A-Za-z0-9._-]+/g, '-') + '.pdf'; }
function afterExport(){ saveHistory(); if (S.number === LS.get('mi_next_' + S.type, PREFIX[S.type] + '0001')) LS.set('mi_next_' + S.type, MI.nextNumber(S.number)); LS.set('mi_draft', S); }
function ensurePDF(cb){ if (window.jspdf) return cb(); var b = $('#dl-btn'); b.disabled = true; b.textContent = 'Preparing PDF...'; var s = document.createElement('script'); s.src = window.MI_JSPDF; s.integrity = window.MI_JSPDF_SRI; s.crossOrigin = 'anonymous';
  s.onload = function(){ b.disabled = false; b.textContent = 'Download PDF'; cb(); }; s.onerror = function(){ b.disabled = false; b.textContent = 'Download PDF'; alert('Could not load the PDF engine. Check your connection and try again, or use Print and choose Save as PDF.'); }; document.head.appendChild(s); }
$('#dl-btn').addEventListener('click', function(){ ensurePDF(function(){ try { var d = buildPDF(); d.save(fname()); afterExport(); fnlComplete('pdf'); if (window.gtagEv) window.gtagEv('pdf'); } catch(e){ alert('Sorry, the PDF could not be created: ' + e.message); } }); });
$('#print-btn').addEventListener('click', function(){ afterExport(); window.print(); fnlComplete('print'); });
setTimeout(function(){ if (!window.jspdf) { var l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = window.MI_JSPDF; l.crossOrigin = 'anonymous'; l.integrity = window.MI_JSPDF_SRI; document.head.appendChild(l); } }, 1500);
fill();
window.__MI = {S: function(){ return S; }, buildPDF: buildPDF, T: T};
})();
