// Mila PDF browser app. Everything runs on this device: PDFs are read, edited and saved in the browser, never uploaded.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, del: function (k) { try { localStorage.removeItem(k); } catch (e) {} } };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var proKey = LS.get('mp_pro_key', null), pro = !!proKey;
  // Ads: real AdSense, free users only, loaded here so Pro users never download it.
  if (!pro && window.MP_ADS) {
    if (!document.querySelector('script[src*="adsbygoogle.js"]')) { var ad = document.createElement('script'); ad.async = true; ad.crossOrigin = 'anonymous'; ad.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3173775162505932'; document.head.appendChild(ad); }
    $$('ins.adsbygoogle').forEach(function (slot) { if (slot.getAttribute('data-adsbygoogle-status') || (slot.nextElementSibling && slot.nextElementSibling.tagName === 'SCRIPT' && slot.nextElementSibling.textContent.indexOf('adsbygoogle') > -1)) return; try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {} });
  } else $$('ins.adsbygoogle').forEach(function (x) { x.remove(); });
  document.documentElement.classList.toggle('is-pro', pro);
  /* Buyer-source capture (2026-12-18): first-touch referrer HOST + utm_* from the landing
     URL, plus a random per-session id, kept in sessionStorage only (no cookie, no IP,
     no full referrer URL). session_id rides to Stripe as client_reference_id via /buy. */
  var mtSrc = (function(){
    var out = { referrer_host: null, utm_source: null, utm_medium: null, utm_campaign: null, session_id: null };
    try {
      var ss = window.sessionStorage;
      var sid = null;
      try { sid = ss.getItem('mt_sid'); } catch (_) {}
      if (!sid || !/^[A-Za-z0-9_-]{8,80}$/.test(sid) || sid.indexOf('pdf_') !== 0) {
        var hex = '';
        if (window.crypto && crypto.getRandomValues) { var b = new Uint8Array(16); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2); }
        else { for (var j = 0; j < 32; j++) hex += '0123456789abcdef'[Math.floor(Math.random() * 16)]; }
        sid = 'pdf_' + hex;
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
  var fnlStarted = false, fnlProSeen = false;
  function fnlStart(){ if (fnlStarted) return; fnlStarted = true; mtrack('tool_started'); }
  function fnlProViewed(){ if (fnlProSeen) return; fnlProSeen = true; mtrack('pro_viewed'); }
  (function(){ var t = document.querySelector('.ticks'); if (t && 'IntersectionObserver' in window) { var o = new IntersectionObserver(function(es){ es.forEach(function(en){ if (en.isIntersecting) { fnlProViewed(); o.disconnect(); } }); }, { threshold: 0.35 }); o.observe(t); } })();

  if (proKey) fetch('/api/license?key=' + encodeURIComponent(proKey)).then(function (r) { return r.json(); }).then(function (j) { if (j && j.valid === false) { LS.del('mp_pro_key'); location.reload(); } }).catch(function () {});
  // upsell modal
  var modal = $('#upsell');
  function upsell(why) { if (pro || !modal) return; $('#up-why').textContent = why || ''; modal.hidden = false; fnlProViewed(); var b = $('#up-buy'); if (b) b.focus(); }
  if (modal) { modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('.mx')) modal.hidden = true; }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') modal.hidden = true; }); }
  var root = $('#app'); if (!root) return;
  var MP = window.MP, TOOL = root.getAttribute('data-tool');
  var S = { files: [], seq: 0, busy: false, items: null, split: { mode: 'ranges', spec: '', every: 5, combine: false }, result: null, urls: [] };
  window.__MP = { S: S, MP: MP };
  // ---- libraries (self-hosted, loaded on demand) ----
  var libP = {};
  function loadScript(src) { if (libP[src]) return libP[src]; libP[src] = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { delete libP[src]; rej(new Error('Could not load ' + src + '. Check your connection and reload the page.')); }; document.head.appendChild(s); }); return libP[src]; }
  function needLib() { return loadScript(window.MP_LIB); }
  function needPdfjs() { return loadScript(window.MP_PDFJS).then(function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = window.MP_PDFJS_WORKER; }); }
  var tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
  // ---- layout ----
  var LOCK = '<span class="lock">PRO</span>';
  root.innerHTML =
    '<div class="drop" id="drop"><div class="dz"><b>' + (TOOL === 'merge' ? 'Drop PDFs here' : 'Drop a PDF here') + '</b><span>or</span></div><div class="dzb"><button id="pick" type="button">' + (TOOL === 'merge' ? 'Choose PDF files' : 'Choose a PDF') + '</button></div>' +
    '<small>' + (TOOL === 'merge' ? 'Free: up to ' + MP.FREE.maxFiles + ' PDFs per merge, ' + MP.fmtBytes(MP.FREE.maxBytes) + ' each' : 'Free: one PDF at a time, up to ' + MP.fmtBytes(MP.FREE.maxBytes)) + '. Nothing is uploaded.</small>' +
    '<input type="file" id="file" accept="application/pdf,.pdf" multiple hidden></div>' +
    '<div id="msgs" aria-live="polite"></div><div id="files"></div><div id="panel"></div><div id="grid" class="grid" hidden></div><div id="act" class="actbar" hidden></div><div id="out" aria-live="polite"></div>' +
    '<p class="privacy">🔒 Your PDFs are processed on your device and never uploaded. <a href="/guides/is-it-safe-to-merge-pdf-online">How to check</a></p>';
  var el = { drop: $('#drop'), file: $('#file'), msgs: $('#msgs'), files: $('#files'), panel: $('#panel'), grid: $('#grid'), act: $('#act'), out: $('#out') };
  /* Completion-moment Pro panel (2026-12-18): shown after the free output is delivered,
     unlocks verbatim from /pro, suppressed for Pro users. */
  var fnlPanel = document.createElement('div');
  fnlPanel.className = 'fnl-panel'; fnlPanel.hidden = true; fnlPanel.setAttribute('role', 'status');
  fnlPanel.innerHTML = '<button type="button" class="fnl-x" aria-label="Close">&times;</button>' +
    '<p class="fnl-title">Your PDF is ready.</p>' +
    '<p class="fnl-sub">Mila PDF Pro adds:</p>' +
    '<ul class="ticks fnl-list"><li>No file count or size limits (free: up to 5 files to merge, one file per other tool, 25 MB each, 12 parts per split)</li><li>Batch mode: apply the same split, rotate, delete, extract or reverse to many PDFs at once, one ZIP out</li><li>Real page thumbnails with drag and drop reordering, including across files in the merge page view</li><li>Split every N pages, and split by bookmarks with bookmark-named parts</li><li>No ads</li></ul>' +
    '<p class="fnl-price">Pro is a one-time $9.</p>' +
    '<div class="fnl-row"><a class="btn primary fnl-buy" href="/buy">Get Pro</a><button type="button" class="btn fnl-again">Make another</button></div>';
  
  fnlPanel.querySelector('.fnl-x').addEventListener('click', function(){ fnlPanel.hidden = true; });
  fnlPanel.querySelector('.fnl-again').addEventListener('click', function(){ fnlPanel.hidden = true; resetAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  function fnlComplete(){
    mtrack('tool_completed');
    if (pro) return;
    el.out.appendChild(fnlPanel); fnlPanel.hidden = false;
    fnlProViewed();
    try { fnlPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
  }

  // preload the editing library while the visitor picks files, so it also works once the connection drops
  needLib().catch(function () {});
  $('#pick').addEventListener('click', function (e) { e.stopPropagation(); el.file.click(); });
  el.drop.addEventListener('click', function (e) { if (e.target === el.drop || e.target.closest('.dz')) el.file.click(); });
  el.file.addEventListener('change', function () { var l = Array.prototype.slice.call(el.file.files); el.file.value = ''; addFiles(l); });
  ['dragenter', 'dragover'].forEach(function (t) { el.drop.addEventListener(t, function (e) { e.preventDefault(); el.drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { el.drop.addEventListener(t, function (e) { e.preventDefault(); el.drop.classList.remove('over'); }); });
  el.drop.addEventListener('drop', function (e) { var l = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []); if (l.length) addFiles(l); });
  // ---- messages ----
  function say(kind, html) { var d = document.createElement('div'); d.className = 'note ' + kind; d.innerHTML = html; el.msgs.appendChild(d); return d; }
  function clearMsgs() { el.msgs.textContent = ''; }
  var proLink = ' <a href="/pro">See Pro</a>';
  // ---- adding files ----
  async function addFiles(list) { if (list && list.length) fnlStart();
    if (S.busy || !list.length) return;
    clearMsgs(); clearResult();
    try { await needLib(); } catch (e) { say('err', esc(e.message)); return; }
    S.busy = true;
    for (var k = 0; k < list.length; k++) {
      var f = list[k];
      if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') { say('err', '<b>' + esc(f.name) + '</b> is not a PDF file.'); continue; }
      if (!pro) { var why = MP.freeCheck(TOOL, S.files.length, f); if (why) { say('warn', esc(why) + proLink); if (/Pro/.test(why)) upsell(why); continue; } }
      var it = { id: ++S.seq, name: f.name, size: f.size, range: '', th: {} };
      var note = say('info', 'Reading <b>' + esc(f.name) + '</b>…'); await tick();
      try {
        var buf = await f.arrayBuffer();
        var u = new Uint8Array(buf, 0, Math.min(2048, buf.byteLength)), hs = ''; for (var q = 0; q < u.length; q++) hs += String.fromCharCode(u[q]);
        if (hs.indexOf('%PDF-') < 0) throw { kind: 'nopdf' };
        var doc = await PDFLib.PDFDocument.load(buf, { updateMetadata: false, throwOnInvalidObject: false });
        it.buf = buf; it.doc = doc; it.n = doc.getPageCount();
        if (!it.n) throw { kind: 'empty' };
        S.files.push(it); note.remove();
      } catch (e) {
        note.remove();
        if (e && (e.kind === 'nopdf')) say('err', '<b>' + esc(f.name) + '</b> does not look like a PDF.');
        else if (e && e.kind === 'empty') say('err', '<b>' + esc(f.name) + '</b> has no pages.');
        else if ((window.PDFLib && e instanceof PDFLib.EncryptedPDFError) || /encrypt/i.test(String(e && e.message))) say('err', '<b>' + esc(f.name) + '</b> is password-protected, so it was not added (editing it would corrupt it). Open it in your PDF viewer or browser, choose Print, then Save as PDF to make an unprotected copy, and add that copy.');
        else say('err', '<b>' + esc(f.name) + '</b> could not be read. It may be damaged or not a real PDF. (' + esc(String(e && e.message || e).slice(0, 120)) + ')');
      }
    }
    S.busy = false; filesChanged();
  }
  function removeFile(id) { S.files = S.files.filter(function (f) { return f.id !== id; }); clearResult(); filesChanged(); }
  function resetAll() { S.files = []; S.items = null; clearMsgs(); clearResult(); filesChanged(); }
  function filesChanged() {
    S.items = null; el.grid.hidden = true; el.grid.innerHTML = '';
    renderFiles(); renderPanel();
  }
  // ---- page info ----
  function pageInfo(f) {
    if (f.pi) return f.pi;
    f.pi = f.doc.getPages().map(function (p) {
      var b = p.getCropBox ? p.getCropBox() : p.getSize(), r = Math.round(p.getRotation().angle / 90) * 90; r = MP.normRot(r);
      var w = b.width, h = b.height; if (r % 180) { var t = w; w = h; h = t; }
      return { w: w, h: h };
    });
    return f.pi;
  }
  // ---- building PDFs ----
  async function buildPdf(parts) {
    var out = await PDFLib.PDFDocument.create({ updateMetadata: false }), by = {}, placed = new Array(parts.length), order = [];
    parts.forEach(function (p, k) { var g = by[p.f.id]; if (!g) { g = by[p.f.id] = { f: p.f, idx: [], pos: [] }; order.push(g); } g.idx.push(p.i); g.pos.push(k); });
    for (var g = 0; g < order.length; g++) { var copied = await out.copyPages(order[g].f.doc, order[g].idx); order[g].pos.forEach(function (k, j) { placed[k] = copied[j]; }); await tick(); }
    placed.forEach(function (pg, k) { if (parts[k].rot) pg.setRotation(PDFLib.degrees(MP.normRot(Math.round(pg.getRotation().angle / 90) * 90 + parts[k].rot))); out.addPage(pg); });
    out.setProducer('Mila PDF (pdf.milatech.tech)'); out.setCreator('Mila PDF');
    return out.save({ useObjectStreams: true });
  }
  function toParts(f, pages) { return pages.map(function (p) { return { f: f, i: p.i, rot: p.rot || 0 }; }); }
  // outs: [{name, parts}]
  async function runOutputs(outs, zipName) {
    if (S.busy) return; S.busy = true; clearResult(); setBusy(true, 'Working…');
    var done = [], t0 = Date.now(), checks = [];
    try {
      for (var k = 0; k < outs.length; k++) {
        setBusy(true, outs.length > 1 ? 'Building file ' + (k + 1) + ' of ' + outs.length + '…' : 'Building your PDF…'); await tick();
        var bytes = await buildPdf(outs[k].parts), ck = '';
        if (bytes.length <= 80e6) { var re = await PDFLib.PDFDocument.load(bytes, { updateMetadata: false }); ck = re.getPageCount() === outs[k].parts.length ? 'ok' : 'mismatch'; if (ck === 'mismatch') throw new Error('Self-check failed: the result has ' + re.getPageCount() + ' pages, expected ' + outs[k].parts.length + '. Nothing was downloaded.'); }
        done.push({ name: outs[k].name, data: bytes, pages: outs[k].parts.length, checked: ck === 'ok' });
      }
      var one = done.length === 1, blob, fname, extra = '';
      if (one) { blob = new Blob([done[0].data], { type: 'application/pdf' }); fname = done[0].name; }
      else {
        setBusy(true, 'Making the ZIP…'); await tick();
        blob = new Blob([MP.makeZip(done.map(function (d) { return { name: d.name, data: d.data, date: new Date() }; }))], { type: 'application/zip' }); fname = zipName || 'mila-pdf-files.zip';
      }
      var url = URL.createObjectURL(blob); S.urls.push(url);
      S.result = { name: fname, size: blob.size, files: done.map(function (d) { return { name: d.name, pages: d.pages, size: d.data.length }; }), secs: (Date.now() - t0) / 1000, checked: done.every(function (d) { return d.checked; }) };
      showResult(url, fname, blob.size, done);
      var a = document.createElement('a'); a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove(); fnlComplete();
    } catch (e) { say('err', esc(e && e.message ? e.message : String(e))); }
    S.busy = false; setBusy(false);
  }
  function setBusy(b, text) {
    $$('#app button, #app input, #app select').forEach(function (x) { if (b) { if (!x.disabled) { x.disabled = true; x.setAttribute('data-bz', '1'); } } else if (x.getAttribute('data-bz')) { x.disabled = false; x.removeAttribute('data-bz'); } });
    var s = $('#spin'); if (b) { if (!s) { s = document.createElement('div'); s.id = 'spin'; s.className = 'busy'; el.out.prepend(s); } s.innerHTML = '<span class="spin"></span> ' + esc(text); } else if (s) s.remove();
  }
  function clearResult() { el.out.textContent = ''; S.result = null; S.urls.splice(0).forEach(function (u) { URL.revokeObjectURL(u); }); }
  function showResult(url, name, size, done) {
    var h = '<div class="result"><div><b class="good">Done.</b> <span id="r-name">' + esc(name) + '</span> · ' + MP.fmtBytes(size) + (done.length > 1 ? ' · ' + done.length + ' PDFs inside' : ' · ' + done[0].pages + ' page' + (done[0].pages === 1 ? '' : 's')) + '</div>';
    if (done.every(function (d) { return d.checked; })) h += '<div class="small">Checked: every result was re-opened and the page count matches.</div>';
    if (done.length > 1) h += '<ul class="parts">' + done.slice(0, 60).map(function (d) { return '<li>' + esc(d.name) + ' <span class="muted">' + d.pages + ' page' + (d.pages === 1 ? '' : 's') + ', ' + MP.fmtBytes(d.data.length) + '</span></li>'; }).join('') + (done.length > 60 ? '<li class="muted">and ' + (done.length - 60) + ' more</li>' : '') + '</ul>';
    h += '<a class="btn" id="r-dl" href="' + url + '" download="' + esc(name) + '">Download again</a> <button class="ghost" type="button" id="r-new">Start over</button>';
    if (!pro) h += '<p class="small">Free covers one job at a time. <a href="/pro">Pro</a> adds batches, page thumbnails with drag and drop, split every N pages or by bookmark, large files and no ads.</p>';
    el.out.innerHTML = h + '</div>';
    $('#r-new').addEventListener('click', resetAll);
  }
  // ---- file list ----
  function renderFiles() {
    if (!S.files.length) { el.files.innerHTML = ''; return; }
    if (TOOL === 'merge') {
      el.files.innerHTML = '<ol class="fl2" id="fl2">' + S.files.map(function (f, k) {
        return '<li class="fc" data-id="' + f.id + '"' + (pro ? ' draggable="true"' : '') + '><span class="grip' + (pro ? '' : ' off') + '" title="' + (pro ? 'Drag to reorder' : 'Use the arrows to reorder') + '">⠿</span><div class="fi"><b>' + esc(f.name) + '</b><span class="meta">' + f.n + ' page' + (f.n === 1 ? '' : 's') + ' · ' + MP.fmtBytes(f.size) + '</span></div>' +
          '<label class="rg">Pages<input class="frange" data-id="' + f.id + '" value="' + esc(f.range) + '" placeholder="All (or 1-3, 5, 8-)" autocomplete="off" spellcheck="false" aria-label="Pages to use from ' + esc(f.name) + '"></label>' +
          '<div class="mv"><button type="button" class="ic" data-up="' + f.id + '" aria-label="Move up"' + (k === 0 ? ' disabled' : '') + '>↑</button><button type="button" class="ic" data-down="' + f.id + '" aria-label="Move down"' + (k === S.files.length - 1 ? ' disabled' : '') + '>↓</button><button type="button" class="ic x" data-rm="' + f.id + '" aria-label="Remove ' + esc(f.name) + '">✕</button></div></li>';
      }).join('') + '</ol>';
    } else if (S.files.length === 1) {
      var f1 = S.files[0];
      el.files.innerHTML = '<div class="onefile"><div class="fi"><b>' + esc(f1.name) + '</b><span class="meta">' + f1.n + ' page' + (f1.n === 1 ? '' : 's') + ' · ' + MP.fmtBytes(f1.size) + '</span></div><button type="button" class="ghost" data-rm="' + f1.id + '">Change file</button></div>';
    } else {
      el.files.innerHTML = '<ol class="fl2">' + S.files.map(function (f) { return '<li class="fc" data-id="' + f.id + '"><div class="fi"><b>' + esc(f.name) + '</b><span class="meta">' + f.n + ' page' + (f.n === 1 ? '' : 's') + ' · ' + MP.fmtBytes(f.size) + '</span></div><div class="mv"><button type="button" class="ic x" data-rm="' + f.id + '" aria-label="Remove ' + esc(f.name) + '">✕</button></div></li>'; }).join('') + '</ol>';
    }
  }
  el.files.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || S.busy) return;
    var id = +(b.getAttribute('data-rm') || b.getAttribute('data-up') || b.getAttribute('data-down')); if (!id) return;
    if (b.hasAttribute('data-rm')) return removeFile(id);
    var i = S.files.findIndex(function (f) { return f.id === id; }), j = b.hasAttribute('data-up') ? i - 1 : i + 1;
    if (j < 0 || j >= S.files.length) return; var t = S.files[i]; S.files[i] = S.files[j]; S.files[j] = t; clearResult(); filesChanged();
  });
  el.files.addEventListener('input', function (e) { var inp = e.target.closest('.frange'); if (!inp) return; var f = S.files.find(function (x) { return x.id === +inp.getAttribute('data-id'); }); if (f) { f.range = inp.value; clearResult(); updateMergeInfo(); } });
  // drag to reorder files (Pro)
  var dragFile = null;
  el.files.addEventListener('dragstart', function (e) { var li = e.target.closest && e.target.closest('.fc'); if (!li || !pro) return; dragFile = +li.getAttribute('data-id'); li.classList.add('drag'); try { e.dataTransfer.setData('text/plain', 'f' + dragFile); e.dataTransfer.effectAllowed = 'move'; } catch (x) {} });
  el.files.addEventListener('dragend', function () { dragFile = null; $$('.fc.drag').forEach(function (x) { x.classList.remove('drag'); }); });
  el.files.addEventListener('dragover', function (e) { if (dragFile && e.target.closest('.fc')) e.preventDefault(); });
  el.files.addEventListener('drop', function (e) {
    var li = e.target.closest('.fc'); if (!li || dragFile == null) return; e.preventDefault();
    var to = +li.getAttribute('data-id'), a = S.files.findIndex(function (f) { return f.id === dragFile; }), b = S.files.findIndex(function (f) { return f.id === to; });
    if (a < 0 || b < 0 || a === b) return; var m = S.files.splice(a, 1)[0]; S.files.splice(b, 0, m); dragFile = null; clearResult(); filesChanged();
  });
  // ---- tool panels ----
  function renderPanel() {
    el.panel.innerHTML = ''; el.act.hidden = true; el.act.innerHTML = '';
    if (!S.files.length) return;
    if (TOOL === 'merge') return panelMerge();
    if (S.files.length > 1) return panelBatch();
    if (TOOL === 'split') return panelSplit();
    return panelPages();
  }
  function actButton(label, fn, hint) {
    el.act.hidden = false; el.act.innerHTML = '<button type="button" class="big" id="go">' + esc(label) + '</button>' + (hint ? '<span class="hint" id="hint">' + hint + '</span>' : '');
    $('#go').addEventListener('click', fn);
  }
  // merge
  function mergeParts() {
    var parts = [];
    for (var k = 0; k < S.files.length; k++) {
      var f = S.files[k], r = MP.parseSpec(f.range, f.n, { empty: 'all' });
      if (!r.ok) return { error: f.name + ': ' + r.error };
      r.pages.forEach(function (i) { parts.push({ f: f, i: i, rot: 0 }); });
    }
    return { parts: parts };
  }
  function updateMergeInfo() {
    var h = $('#hint'); if (!h || S.items) return; var m = mergeParts(); h.innerHTML = m.error ? '<span class="bad">' + esc(m.error) + '</span>' : 'Result: ' + m.parts.length + ' page' + (m.parts.length === 1 ? '' : 's');
    var g = $('#go'); if (g) g.disabled = !!m.error || !m.parts.length;
  }
  function panelMerge() {
    el.panel.innerHTML = '<div class="row tools"><button type="button" class="ghost" id="arr">Arrange pages with thumbnails' + LOCK + '</button><span class="small">' + (S.files.length < 2 ? 'Add at least one more PDF to merge.' : 'Order the files above (↑ ↓' + (pro ? ' or drag' : '') + '). Leave Pages empty to use every page.') + '</span></div>';
    $('#arr').addEventListener('click', function () { if (!pro) return upsell('Page thumbnails with drag and drop reordering across files are part of Pro.'); openGrid(); });
    mergeAct();
  }
  function mergeAct() {
    actButton('Merge ' + S.files.length + ' PDF' + (S.files.length === 1 ? '' : 's'), function () {
      var parts;
      if (S.items) { parts = S.items.filter(function (x) { return !x.del; }).map(function (x) { return { f: x.f, i: x.i, rot: x.rot }; }); if (!parts.length) return say('err', 'Every page was removed. Keep at least one page.'); }
      else { var m = mergeParts(); if (m.error) return say('err', esc(m.error)); parts = m.parts; }
      if (!parts.length) return say('err', 'There are no pages to merge.');
      clearMsgs(); runOutputs([{ name: 'merged.pdf', parts: parts }]);
    }, '');
    if (S.files.length < 2 && !S.items) $('#go').disabled = false;
    updateMergeInfo();
  }
  // ---- page tiles (rotate / delete / reorder / extract, and the Pro page view for merge) ----
  function itemsFor(files, useRanges) {
    var out = [];
    files.forEach(function (f) { var pi = pageInfo(f), idx = useRanges ? MP.parseSpec(f.range, f.n, { empty: 'all' }).pages : pi.map(function (_, i) { return i; }); idx.forEach(function (i) { out.push({ f: f, i: i, rot: 0, del: false, sel: false, key: ++S.seq }); }); });
    return out;
  }
  function panelPages() {
    var f = S.files[0]; S.items = itemsFor([f], false);
    var h = '';
    if (TOOL === 'rotate') h = '<div class="row"><label>Pages<select id="rsel"><option value="all">All pages</option><option value="odd">Odd pages</option><option value="even">Even pages</option><option value="custom">Custom range</option></select></label><label id="rcw" hidden>Range<input id="rrange" placeholder="e.g. 2-5, 8" autocomplete="off"></label></div><div class="btns"><button type="button" data-rot="90">⟳ Rotate right</button><button type="button" data-rot="270">⟲ Rotate left</button><button type="button" data-rot="180">Rotate 180°</button><button type="button" class="ghost" id="rreset">Reset</button></div><p class="small">Or turn single pages with the arrows on each page.</p>';
    else if (TOOL === 'delete') h = '<label class="wide">Pages to delete<input id="spec" placeholder="e.g. 2, 5-7, last" autocomplete="off" spellcheck="false"></label><p class="small">Type pages or click them below. Click a marked page to keep it again.</p>';
    else if (TOOL === 'extract') h = '<label class="wide">Pages to extract<input id="spec" placeholder="e.g. 1-3, 7, 10-" autocomplete="off" spellcheck="false"></label><div class="seg2"><label class="rd"><input type="radio" name="em" value="one" checked> One PDF with these pages</label><label class="rd"><input type="radio" name="em" value="each"> A separate PDF per page (ZIP)</label></div><p class="small">Type pages or click them below. Pages keep their original order.</p>';
    else if (TOOL === 'reorder') h = '<label class="wide">Page order<input id="spec" autocomplete="off" spellcheck="false" aria-describedby="ohelp"></label><div class="btns"><button type="button" class="ghost" id="oapply">Apply order</button><button type="button" class="ghost" id="orev">Reverse</button><button type="button" class="ghost" id="oreset">Reset</button></div><p class="small" id="ohelp">' + (pro ? 'Drag pages to move them, use ◀ ▶, or type the new order (every page once, for example 3,1-2,4).' : 'Move pages with ◀ ▶ or type the new order (every page once, for example 3,1-2,4). Pro adds thumbnails and drag and drop.') + '</p>';
    if (!pro && TOOL !== 'merge') h += '<div class="note pro-note">Pages show their number and shape. <button type="button" class="linkish" id="thumbs">Page thumbnails' + LOCK + '</button> show the real page content.</div>';
    el.panel.innerHTML = h;
    var t = $('#thumbs'); if (t) t.addEventListener('click', function () { upsell('Real page thumbnails and drag and drop are part of Pro.'); });
    bindPanelPages(); renderGrid(); pageAct();
  }
  function selIdx(items, test) { var o = []; items.forEach(function (x, k) { if (test(x)) o.push(k); }); return o; }
  function bindPanelPages() {
    var spec = $('#spec');
    if (TOOL === 'delete' || TOOL === 'extract') {
      spec.addEventListener('input', function () {
        var key = TOOL === 'delete' ? 'del' : 'sel', n = S.items.length, r = MP.parseSpec(spec.value, n, { empty: 'none', unique: true });
        var bad = $('#specerr'); if (bad) bad.remove();
        if (!r.ok) { var d = document.createElement('div'); d.id = 'specerr'; d.className = 'bad small'; d.textContent = r.error; spec.parentNode.appendChild(d); return; }
        S.items.forEach(function (x) { x[key] = false; }); r.pages.forEach(function (i) { S.items[i][key] = true; }); paintTiles(); pageAct(); clearResult();
      });
    }
    if (TOOL === 'rotate') {
      var sel = $('#rsel'); sel.addEventListener('change', function () { $('#rcw').hidden = sel.value !== 'custom'; });
      $$('[data-rot]').forEach(function (b) { b.addEventListener('click', function () {
        var n = S.items.length, r = sel.value === 'custom' ? MP.parseSpec($('#rrange').value, n, { unique: true }) : MP.parseSpec(sel.value, n, { unique: true });
        if (!r.ok) return say('err', esc(r.error)); clearMsgs();
        var d = +b.getAttribute('data-rot'); r.pages.forEach(function (i) { S.items[i].rot = MP.normRot(S.items[i].rot + d); }); paintTiles(); pageAct(); clearResult();
      }); });
      $('#rreset').addEventListener('click', function () { S.items.forEach(function (x) { x.rot = 0; }); paintTiles(); pageAct(); clearResult(); });
    }
    if (TOOL === 'reorder') {
      var syncSpec = function () { spec.value = MP.fmtPages(S.items.map(function (x) { return x.i; })); };
      syncSpec(); S.syncOrder = syncSpec;
      $('#oapply').addEventListener('click', function () {
        var n = S.items.length, r = MP.parseSpec(spec.value, n, {}); if (!r.ok) return say('err', esc(r.error));
        var c = MP.reorderCheck(n, r.pages); if (!c.ok) return say('err', esc(c.error));
        clearMsgs(); var byI = {}; S.items.forEach(function (x) { byI[x.i] = x; }); S.items = r.pages.map(function (i) { return byI[i]; }); renderGrid(); pageAct(); clearResult();
      });
      $('#orev').addEventListener('click', function () { S.items.reverse(); renderGrid(); syncSpec(); pageAct(); clearResult(); });
      $('#oreset').addEventListener('click', function () { S.items.sort(function (a, b) { return a.i - b.i; }); renderGrid(); syncSpec(); pageAct(); clearResult(); });
    }
  }
  function pageAct() {
    var items = S.items, f = S.files[0] || (items && items[0] && items[0].f), base = f ? MP.baseName(f.name) : 'document';
    if (TOOL === 'rotate') { var turned = items.filter(function (x) { return x.rot; }).length; actButton('Rotate and download PDF', function () { if (!turned) return say('err', 'Turn at least one page first. Use the buttons above or the arrows on a page.'); clearMsgs(); runOutputs([{ name: MP.cleanName(base) + '-rotated.pdf', parts: items.map(function (x) { return { f: x.f, i: x.i, rot: x.rot }; }) }]); }, turned ? turned + ' page' + (turned === 1 ? '' : 's') + ' turned' : 'No pages turned yet'); }
    else if (TOOL === 'delete') { var dn = items.filter(function (x) { return x.del; }).length; actButton('Delete pages and download PDF', function () { if (!dn) return say('err', 'Pick the pages to delete first: type them above or click them.'); if (dn >= items.length) return say('err', 'That would delete every page. Keep at least one.'); clearMsgs(); runOutputs([{ name: MP.cleanName(base) + '-pages-removed.pdf', parts: items.filter(function (x) { return !x.del; }).map(function (x) { return { f: x.f, i: x.i, rot: 0 }; }) }]); }, dn ? dn + ' to delete, ' + (items.length - dn) + ' left' : 'No pages marked yet'); }
    else if (TOOL === 'extract') { var sn = items.filter(function (x) { return x.sel; }).length; actButton('Extract pages', function () {
      var picked = items.filter(function (x) { return x.sel; }); if (!picked.length) return say('err', 'Pick the pages to extract first: type them above or click them.'); clearMsgs();
      var each = ($('input[name=em]:checked') || {}).value === 'each';
      if (each) { if (!pro && picked.length > MP.FREE.maxParts) { say('warn', 'Free makes up to ' + MP.FREE.maxParts + ' separate PDFs at a time. Pick fewer pages or ' + '<a href="/pro">see Pro</a>.'); return upsell('Free makes up to ' + MP.FREE.maxParts + ' separate files at a time.'); } runOutputs(picked.map(function (x) { return { name: MP.cleanName(base) + '-page-' + (x.i + 1) + '.pdf', parts: [{ f: x.f, i: x.i, rot: 0 }] }; }), MP.cleanName(base) + '-pages.zip'); }
      else runOutputs([{ name: MP.cleanName(base) + '-pages-' + (MP.fmtPages(picked.map(function (x) { return x.i; })).replace(/,/g, '_').slice(0, 60)) + '.pdf', parts: picked.map(function (x) { return { f: x.f, i: x.i, rot: 0 }; }) }]);
    }, sn ? sn + ' of ' + items.length + ' pages picked' : 'No pages picked yet'); }
    else if (TOOL === 'reorder') { var moved = items.some(function (x, k) { return x.i !== k; }); actButton('Save reordered PDF', function () { if (!moved) return say('err', 'The order has not changed yet. Move a page first.'); clearMsgs(); runOutputs([{ name: MP.cleanName(base) + '-reordered.pdf', parts: items.map(function (x) { return { f: x.f, i: x.i, rot: 0 }; }) }]); }, moved ? 'New order: ' + esc(MP.fmtPages(items.map(function (x) { return x.i; })).slice(0, 80)) : 'Order unchanged'); }
  }
  // ---- grid ----
  var BOX = 112;
  function tileDims(x) { var p = pageInfo(x.f)[x.i], w = p.w, h = p.h, k = BOX / Math.max(w, h), W = w * k, H = h * k; return { W: W, H: H, bw: x.rot % 180 ? H : W, bh: x.rot % 180 ? W : H }; }
  function tileHTML(x, k) {
    var d = tileDims(x), btn = '', n = x.i + 1, cls = 'tile' + (x.del ? ' del' : '') + (x.sel ? ' sel' : '');
    var showFile = TOOL === 'merge' && S.files.length > 1;
    if (TOOL === 'rotate' || TOOL === 'merge') btn += '<button type="button" class="ic" data-t="rl" aria-label="Rotate page ' + n + ' left">⟲</button><button type="button" class="ic" data-t="rr" aria-label="Rotate page ' + n + ' right">⟳</button>';
    if (TOOL === 'reorder' || TOOL === 'merge') btn += '<button type="button" class="ic" data-t="ml" aria-label="Move page ' + n + ' earlier">◀</button><button type="button" class="ic" data-t="mr" aria-label="Move page ' + n + ' later">▶</button>';
    if (TOOL === 'merge') btn += '<button type="button" class="ic x" data-t="rm" aria-label="Remove page ' + n + ' from the result">✕</button>';
    var mark = TOOL === 'delete' ? '<span class="mk">✕</span>' : TOOL === 'extract' ? '<span class="mk">✓</span>' : '';
    return '<div class="' + cls + '" data-k="' + k + '" data-key="' + x.key + '"' + (pro && (TOOL === 'reorder' || TOOL === 'merge') ? ' draggable="true"' : '') + '><div class="pv" style="width:' + d.bw.toFixed(0) + 'px;height:' + d.bh.toFixed(0) + 'px"><div class="pi" style="width:' + d.W.toFixed(0) + 'px;height:' + d.H.toFixed(0) + 'px;transform:translate(-50%,-50%) rotate(' + x.rot + 'deg)"></div>' + mark + '</div><div class="pn">' + n + (x.rot ? ' <em>' + x.rot + '°</em>' : '') + '</div>' + (showFile ? '<div class="pf" title="' + esc(x.f.name) + '">' + esc(x.f.name) + '</div>' : '') + (btn ? '<div class="tb">' + btn + '</div>' : '') + '</div>';
  }
  function renderGrid() {
    var items = S.items; el.grid.hidden = false;
    if (items.length > 2000) say('warn', 'This PDF has ' + items.length + ' pages. Tiles load as you scroll.');
    el.grid.innerHTML = items.map(tileHTML).join('');
    if (pro) observeThumbs();
  }
  function paintTiles() { // refresh without losing scroll or rebuilding thumbnails
    $$('.tile', el.grid).forEach(function (t) {
      var x = S.items[+t.getAttribute('data-k')]; if (!x) return;
      t.classList.toggle('del', !!x.del); t.classList.toggle('sel', !!x.sel);
      var d = tileDims(x), pv = $('.pv', t), pi = $('.pi', t); pv.style.width = d.bw.toFixed(0) + 'px'; pv.style.height = d.bh.toFixed(0) + 'px';
      pi.style.transform = 'translate(-50%,-50%) rotate(' + x.rot + 'deg)'; $('.pn', t).innerHTML = (x.i + 1) + (x.rot ? ' <em>' + x.rot + '°</em>' : '');
    });
  }
  function syncSpecFromFlags() { var spec = $('#spec'); if (!spec || (TOOL !== 'delete' && TOOL !== 'extract')) return; var key = TOOL === 'delete' ? 'del' : 'sel'; spec.value = MP.fmtPages(S.items.map(function (x, k) { return x[key] ? k : -1; }).filter(function (k) { return k >= 0; })); var e = $('#specerr'); if (e) e.remove(); }
  el.grid.addEventListener('click', function (e) {
    if (S.busy) return;
    var tile = e.target.closest('.tile'); if (!tile) return; var k = +tile.getAttribute('data-k'), x = S.items[k], b = e.target.closest('button');
    clearResult();
    if (b) {
      var t = b.getAttribute('data-t');
      if (t === 'rl' || t === 'rr') { x.rot = MP.normRot(x.rot + (t === 'rl' ? 270 : 90)); paintTiles(); }
      else if (t === 'ml' || t === 'mr') { var j = t === 'ml' ? k - 1 : k + 1; if (j < 0 || j >= S.items.length) return; var tmp = S.items[k]; S.items[k] = S.items[j]; S.items[j] = tmp; renderGrid(); if (S.syncOrder) S.syncOrder(); }
      else if (t === 'rm') { x.del = true; S.items = S.items.filter(function (y) { return !y.del; }); renderGrid(); }
      pageActOrMerge(); return;
    }
    if (TOOL === 'delete') { x.del = !x.del; paintTiles(); syncSpecFromFlags(); pageAct(); }
    else if (TOOL === 'extract') { x.sel = !x.sel; paintTiles(); syncSpecFromFlags(); pageAct(); }
  });
  function pageActOrMerge() { if (TOOL === 'merge') { var h = $('#hint'); if (h) h.textContent = 'Result: ' + S.items.length + ' pages'; } else pageAct(); }
  // Pro: drag tiles (also across files in the merge page view)
  var dragKey = null;
  el.grid.addEventListener('dragstart', function (e) { var t = e.target.closest && e.target.closest('.tile'); if (!t || !pro) return; dragKey = t.getAttribute('data-key'); t.classList.add('drag'); try { e.dataTransfer.setData('text/plain', 'p' + dragKey); e.dataTransfer.effectAllowed = 'move'; } catch (x) {} });
  el.grid.addEventListener('dragend', function () { dragKey = null; $$('.tile.drag', el.grid).forEach(function (t) { t.classList.remove('drag'); }); $$('.tile.over', el.grid).forEach(function (t) { t.classList.remove('over'); }); });
  el.grid.addEventListener('dragover', function (e) { if (dragKey == null) return; var t = e.target.closest('.tile'); if (!t) return; e.preventDefault(); $$('.tile.over', el.grid).forEach(function (x) { x.classList.remove('over'); }); t.classList.add('over'); });
  el.grid.addEventListener('drop', function (e) {
    var t = e.target.closest('.tile'); if (!t || dragKey == null) return; e.preventDefault();
    var from = S.items.findIndex(function (x) { return String(x.key) === dragKey; }), to = +t.getAttribute('data-k'); dragKey = null;
    if (from < 0 || from === to) return; var m = S.items.splice(from, 1)[0]; S.items.splice(to, 0, m); clearResult(); renderGrid(); if (S.syncOrder) S.syncOrder(); pageActOrMerge();
  });
  // merge page view (Pro)
  function openGrid() {
    var m = mergeParts(); if (m.error) return say('err', esc(m.error));
    S.items = itemsFor(S.files, true); if (!S.items.length) return say('err', 'There are no pages to arrange.');
    clearMsgs(); el.files.hidden = true;
    el.panel.innerHTML = '<div class="row tools"><button type="button" class="ghost" id="back">← Back to files</button><span class="small">Drag pages (or use ◀ ▶) to put them in any order across all your files. ⟲ ⟳ turn a page, ✕ drops it.</span></div>';
    $('#back').addEventListener('click', function () { S.items = null; el.files.hidden = false; el.grid.hidden = true; el.grid.innerHTML = ''; renderPanel(); });
    renderGrid(); mergeAct(); $('#hint').textContent = 'Result: ' + S.items.length + ' pages';
  }
  // thumbnails (Pro): pdf.js renders each page small, only when it scrolls into view
  var io = null, thumbQ = Promise.resolve();
  function pdfjsDoc(f) { if (f.pj) return f.pj; f.pj = needPdfjs().then(function () { return window.pdfjsLib.getDocument({ data: new Uint8Array(f.buf.slice(0)), isEvalSupported: false }).promise; }); return f.pj; }
  function observeThumbs() {
    if (io) io.disconnect();
    io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (!en.isIntersecting) return; io.unobserve(en.target); var key = en.target.getAttribute('data-key'); thumbQ = thumbQ.then(function () { return renderThumb(en.target, key); }).catch(function () {}); }); }, { rootMargin: '300px' });
    $$('.tile', el.grid).forEach(function (t) { io.observe(t); });
  }
  async function renderThumb(tile, key) {
    if (!tile.isConnected) return; var x = S.items.find(function (y) { return String(y.key) === key; }); if (!x) return;
    var pi = $('.pi', tile); if (!pi) return;
    var cached = x.f.th[x.i]; if (!cached) {
      var pj = await pdfjsDoc(x.f), page = await pj.getPage(x.i + 1), v0 = page.getViewport({ scale: 1 }), k = (BOX * 2) / Math.max(v0.width, v0.height), v = page.getViewport({ scale: k });
      var c = document.createElement('canvas'); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height); var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport: v }).promise; page.cleanup(); cached = x.f.th[x.i] = c.toDataURL('image/jpeg', 0.72);
    }
    pi.style.backgroundImage = 'url(' + cached + ')'; pi.classList.add('has');
  }
  // ---- split ----
  function panelSplit() {
    var f = S.files[0], sp = S.split;
    el.panel.innerHTML = '<div class="modes" role="radiogroup" aria-label="How to split">' +
      '<label class="mode"><input type="radio" name="sm" value="ranges"><span><b>By page ranges</b><small>Each range becomes its own PDF</small></span></label>' +
      '<label class="mode"><input type="radio" name="sm" value="each"><span><b>Every page</b><small>One PDF per page</small></span></label>' +
      '<label class="mode"><input type="radio" name="sm" value="every"><span><b>Every N pages' + LOCK + '</b><small>Equal parts, like 10 pages each</small></span></label>' +
      '<label class="mode"><input type="radio" name="sm" value="bookmarks"><span><b>By bookmarks' + LOCK + '</b><small>One PDF per top-level bookmark</small></span></label></div>' +
      '<div id="sopts"></div><div id="splan"></div>';
    $$('input[name=sm]').forEach(function (r) { r.checked = r.value === sp.mode; r.addEventListener('change', function () {
      if ((r.value === 'every' || r.value === 'bookmarks') && !pro) { upsell(r.value === 'every' ? 'Splitting every N pages is part of Pro.' : 'Splitting by bookmarks is part of Pro.'); r.checked = false; $$('input[name=sm]').forEach(function (q) { q.checked = q.value === sp.mode; }); return; }
      sp.mode = r.value; renderSplitOpts(); updateSplit();
    }); });
    renderSplitOpts(); updateSplit();
  }
  function renderSplitOpts() {
    var sp = S.split, o = $('#sopts'), h = '';
    if (sp.mode === 'ranges') h = '<label class="wide">Split at these page ranges<input id="sspec" value="' + esc(sp.spec) + '" placeholder="e.g. 1-3, 4-6, 7-" autocomplete="off" spellcheck="false"></label><label class="rd"><input type="checkbox" id="scomb"' + (sp.combine ? ' checked' : '') + '> Put all these pages into one PDF instead</label><p class="small">Separate ranges with commas. Use 8- for page 8 to the end, last for the final page.</p>';
    else if (sp.mode === 'every') h = '<label class="wide">Pages per part<input id="severy" type="number" min="1" step="1" value="' + esc(sp.every) + '"></label>';
    else if (sp.mode === 'bookmarks') h = '<p class="small" id="bmnote">Reading bookmarks…</p>';
    o.innerHTML = h;
    var a = $('#sspec'); if (a) a.addEventListener('input', function () { sp.spec = a.value; updateSplit(); });
    var c = $('#scomb'); if (c) c.addEventListener('change', function () { sp.combine = c.checked; updateSplit(); });
    var e = $('#severy'); if (e) e.addEventListener('input', function () { sp.every = e.value; updateSplit(); });
  }
  async function splitPlanFor(f) {
    var sp = S.split, o = { mode: sp.mode, spec: sp.spec, every: sp.every, combine: sp.combine };
    if (sp.mode === 'bookmarks') { if (!f.bms) { try { f.bms = await readBookmarks(f); } catch (e) { f.bms = []; f.bmErr = true; } } o.bookmarks = f.bms; }
    var r = MP.planSplit(f.n, o); if (!r.ok) return r;
    return { ok: true, outs: MP.splitNames(MP.baseName(f.name), r.outputs, sp.mode) };
  }
  async function readBookmarks(f) {
    var pj = await pdfjsDoc(f), ol = await pj.getOutline(), out = [];
    if (!ol) return out;
    for (var k = 0; k < ol.length; k++) {
      try { var d = ol[k].dest; if (typeof d === 'string') d = await pj.getDestination(d); if (!d) continue; var idx = (d[0] && typeof d[0] === 'object') ? await pj.getPageIndex(d[0]) : d[0]; if (typeof idx === 'number') out.push({ title: ol[k].title, page: idx }); } catch (e) {}
    }
    return out;
  }
  var splitTok = 0;
  async function updateSplit() {
    var f = S.files[0], tok = ++splitTok, plan = $('#splan'); if (!plan) return;
    var r = await splitPlanFor(f); if (tok !== splitTok) return;
    var bn = $('#bmnote'); if (bn) bn.textContent = f.bms && f.bms.length ? 'Found ' + f.bms.length + ' top-level bookmark' + (f.bms.length === 1 ? '' : 's') + '.' : 'No bookmarks found in this PDF.';
    if (!r.ok) { plan.innerHTML = S.split.mode === 'ranges' && !S.split.spec.trim() ? '<p class="small">Enter the ranges above to see the parts.</p>' : '<p class="bad">' + esc(r.error) + '</p>'; actButton('Split PDF', function () { say('err', esc(r.error)); }, ''); $('#go').disabled = true; return; }
    var outs = r.outs; S.splitOuts = outs;
    plan.innerHTML = '<div class="plan2"><b>' + outs.length + ' PDF' + (outs.length === 1 ? '' : 's') + ' will be made</b><ul>' + outs.slice(0, 12).map(function (o) { return '<li>' + esc(o.name) + ' <span class="muted">' + o.pages.length + ' page' + (o.pages.length === 1 ? '' : 's') + '</span></li>'; }).join('') + (outs.length > 12 ? '<li class="muted">and ' + (outs.length - 12) + ' more</li>' : '') + '</ul></div>';
    actButton(outs.length === 1 ? 'Split PDF' : 'Split into ' + outs.length + ' PDFs (ZIP)', function () {
      if (!pro && outs.length > MP.FREE.maxParts) { say('warn', 'Free makes up to ' + MP.FREE.maxParts + ' PDFs per split. This would make ' + outs.length + '.' + proLink); return upsell('Free makes up to ' + MP.FREE.maxParts + ' PDFs per split.'); }
      clearMsgs(); runOutputs(outs.map(function (o) { return { name: o.name, parts: toParts(f, o.pages) }; }), MP.cleanName(MP.baseName(f.name)) + '-split.zip');
    }, '');
  }
  // ---- Pro batch: the same change applied to every loaded PDF ----
  function panelBatch() {
    if (TOOL === 'split') { el.panel.innerHTML = '<div class="note info"><b>Batch mode.</b> The same split is applied to every PDF below; you get one ZIP with a folder per PDF.</div>'; var holder = document.createElement('div'); el.panel.appendChild(holder); return batchSplit(); }
    var h = '<div class="note info"><b>Batch mode.</b> The same change is applied to all ' + S.files.length + ' PDFs and you get one ZIP.</div>';
    if (TOOL === 'rotate') h += '<div class="row"><label>Pages<select id="bsel"><option value="all">All pages</option><option value="odd">Odd pages</option><option value="even">Even pages</option><option value="custom">Custom range</option></select></label><label id="bcw" hidden>Range<input id="bspec" placeholder="e.g. 1-2, last"></label><label>Turn<select id="bang"><option value="90">Right 90°</option><option value="270">Left 90°</option><option value="180">180°</option></select></label></div>';
    else if (TOOL === 'reorder') h += '<p>Reverse the page order of every PDF (for example a scan that came out backwards).</p>';
    else h += '<label class="wide">' + (TOOL === 'delete' ? 'Pages to delete from each PDF' : 'Pages to extract from each PDF') + '<input id="bspec" placeholder="e.g. 1, last, 3-5" autocomplete="off"></label><p class="small">Use last for the final page of each file; a PDF that is too short for a number is skipped and listed.</p>';
    el.panel.innerHTML = h;
    var bs = $('#bsel'); if (bs) bs.addEventListener('change', function () { $('#bcw').hidden = bs.value !== 'custom'; });
    actButton(TOOL === 'rotate' ? 'Rotate all and download ZIP' : TOOL === 'delete' ? 'Delete pages from all and download ZIP' : TOOL === 'extract' ? 'Extract from all and download ZIP' : 'Reverse all and download ZIP', function () {
      var outs = [], used = {}, bad = [];
      S.files.forEach(function (f) {
        var base = MP.cleanName(MP.baseName(f.name)), all = f.doc.getPageIndices(), pages, name;
        if (TOOL === 'rotate') { var sv = $('#bsel').value, r = MP.parseSpec(sv === 'custom' ? $('#bspec').value : sv, f.n, { unique: true }); if (!r.ok) return bad.push(f.name + ': ' + r.error); var rots = MP.rotateBy(all.map(function () { return 0; }), r.pages, +$('#bang').value); pages = MP.pg(all, rots); name = base + '-rotated.pdf'; }
        else if (TOOL === 'reorder') { pages = MP.pg(all.slice().reverse()); name = base + '-reversed.pdf'; }
        else { var rr = MP.parseSpec($('#bspec').value, f.n, { unique: true }); if (!rr.ok) return bad.push(f.name + ': ' + rr.error); if (!rr.pages.length) return bad.push(f.name + ': no pages chosen'); if (TOOL === 'delete') { var d = {}; rr.pages.forEach(function (i) { d[i] = 1; }); var keep = MP.planKeep(f.n, d); if (!keep.length) return bad.push(f.name + ': that would delete every page'); pages = MP.pg(keep); name = base + '-pages-removed.pdf'; } else { pages = MP.pg(rr.pages); name = base + '-extracted.pdf'; } }
        outs.push({ name: MP.uniqueName(name, used), parts: toParts(f, pages) });
      });
      if (bad.length) say('warn', '<b>Skipped:</b><br>' + bad.map(esc).join('<br>'));
      if (!outs.length) return say('err', 'Nothing to do. Fix the pages above.');
      clearMsgs(); if (bad.length) say('warn', '<b>Skipped:</b><br>' + bad.map(esc).join('<br>')); runOutputs(outs, 'mila-pdf-' + TOOL + '.zip');
    }, '');
  }
  function batchSplit() {
    var sp = S.split, h = '<div class="modes"><label class="mode"><input type="radio" name="sm" value="ranges"><span><b>By page ranges</b></span></label><label class="mode"><input type="radio" name="sm" value="each"><span><b>Every page</b></span></label><label class="mode"><input type="radio" name="sm" value="every"><span><b>Every N pages</b></span></label><label class="mode"><input type="radio" name="sm" value="bookmarks"><span><b>By bookmarks</b></span></label></div><div id="sopts"></div><div id="splan"></div>';
    el.panel.insertAdjacentHTML('beforeend', h);
    $$('input[name=sm]').forEach(function (r) { r.checked = r.value === sp.mode; r.addEventListener('change', function () { sp.mode = r.value; renderSplitOpts(); batchPlan(); }); });
    renderSplitOpts(); var oldUpdate = updateSplit; updateSplit = batchPlan; batchPlan();
    async function batchPlan() {
      var go = true, outs = [], bad = [], used = {};
      for (var k = 0; k < S.files.length; k++) { var f = S.files[k], r = await splitPlanFor(f); if (!r.ok) { bad.push(f.name + ': ' + r.error); continue; } var dir = MP.uniqueName(MP.cleanName(MP.baseName(f.name)), used); r.outs.forEach(function (o) { outs.push({ name: dir + '/' + o.name, parts: toParts(f, o.pages) }); }); }
      var plan = $('#splan'); if (!plan) return;
      plan.innerHTML = '<div class="plan2"><b>' + outs.length + ' PDFs across ' + (S.files.length - bad.length) + ' file' + (S.files.length - bad.length === 1 ? '' : 's') + '</b>' + (bad.length ? '<ul class="bad">' + bad.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
      actButton('Split all and download ZIP', function () { if (!outs.length) return say('err', 'Nothing to split yet. Check the settings above.'); clearMsgs(); if (bad.length) say('warn', '<b>Skipped:</b><br>' + bad.map(esc).join('<br>')); runOutputs(outs, 'mila-pdf-split.zip'); }, '');
    }
  }
  window.__MP.buildPdf = buildPdf; window.__MP.addFiles = addFiles;
})();
