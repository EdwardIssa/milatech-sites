// Mila Image browser app. Everything runs on this device: files are decoded and encoded with the browser's canvas, never uploaded.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del: function (k) { try { localStorage.removeItem(k); } catch (e) {} } };
  var proKey = LS.get('mi_pro_key', null), pro = !!proKey;
  // Ads: real AdSense, free users only, loaded here so Pro users never download it.
  if (!pro && window.MI_ADS) {
    var a = document.createElement('script'); a.async = true; a.crossOrigin = 'anonymous'; a.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3173775162505932'; document.head.appendChild(a);
    $$('ins.adsbygoogle').forEach(function () { (window.adsbygoogle = window.adsbygoogle || []).push({}); });
  } else $$('ins.adsbygoogle').forEach(function (x) { x.remove(); });
  if (proKey) fetch('/api/license?key=' + encodeURIComponent(proKey)).then(function (r) { return r.json(); }).then(function (j) { if (j && j.valid === false) { LS.del('mi_pro_key'); location.reload(); } }).catch(function () {});
  document.documentElement.classList.toggle('is-pro', pro);
  $$('[data-pro-state]').forEach(function (e) { e.textContent = pro ? 'Pro is active in this browser' : ''; });

  var up = $('#upsell');
  function upsell(why) { if (!up) return; $('#up-why').textContent = why; up.hidden = false; var b = $('#up-buy'); if (b) b.focus(); }
  if (up) { up.addEventListener('click', function (e) { if (e.target === up || e.target.closest('.mx')) up.hidden = true; }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') up.hidden = true; }); }


  // ---------- funnel tracking + completion panel ----------
  // Buyer-source capture (2026-12-18): first-touch referrer HOST only + utm_* from the
  // landing URL, persisted in sessionStorage (mt_ref/mt_utm) with a random session id
  // (mt_sid). No full URL, no IP, no fingerprint, no cookie.
  var _mtSrc = (function () {
    var out = { referrer_host: null, utm_source: null, utm_medium: null, utm_campaign: null, session_id: null };
    try {
      var ref = null, utm = {}, sid = null;
      try { ref = sessionStorage.getItem('mt_ref'); } catch (_) {}
      try { var u = sessionStorage.getItem('mt_utm'); if (u) utm = JSON.parse(u) || {}; } catch (_) {}
      try { sid = sessionStorage.getItem('mt_sid'); } catch (_) {}
      if (!ref && document.referrer) {
        try { var rh = new URL(document.referrer).hostname; if (rh && rh !== location.hostname) { ref = rh; try { sessionStorage.setItem('mt_ref', ref); } catch (_) {} } } catch (_) {}
      }
      var qs = new URLSearchParams(location.search), got = {};
      ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { var v = qs.get(k); if (v) got[k] = v.slice(0, 120); });
      if (Object.keys(got).length && !Object.keys(utm).length) { utm = got; try { sessionStorage.setItem('mt_utm', JSON.stringify(utm)); } catch (_) {} }
      if (!sid || !/^img_[A-Za-z0-9_-]{24,}$/.test(sid)) {
        var cs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-', rb = new Uint8Array(24);
        if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(rb); else for (var i = 0; i < 24; i++) rb[i] = Math.floor(Math.random() * 256);
        sid = 'img_' + Array.prototype.map.call(rb, function (b) { return cs[b % 64]; }).join('');
        try { sessionStorage.setItem('mt_sid', sid); } catch (_) {}
      }
      out.referrer_host = ref || null;
      out.utm_source = utm.utm_source || null;
      out.utm_medium = utm.utm_medium || null;
      out.utm_campaign = utm.utm_campaign || null;
      out.session_id = sid;
    } catch (_) {}
    return out;
  })();
  function mtrack(e){ try { var b = JSON.stringify({ e: e, p: location.pathname, referrer_host: _mtSrc.referrer_host, utm_source: _mtSrc.utm_source, utm_medium: _mtSrc.utm_medium, utm_campaign: _mtSrc.utm_campaign, session_id: _mtSrc.session_id }); if (navigator.sendBeacon) { navigator.sendBeacon('/api/event', new Blob([b], { type: 'text/plain' })); } else { fetch('/api/event', { method: 'POST', body: b, headers: { 'content-type': 'text/plain' }, keepalive: true }).catch(function(){}); } } catch (_) {} }
  var _started = false, _completedShown = false, _proViewedPage = false;
  function mtrackStarted(){ if (_started) return; _started = true; mtrack('tool_started'); }
  document.addEventListener('click', function (e) { try { var a = e.target && e.target.closest ? e.target.closest('a[href="/buy"],a[href^="/buy?"]') : null; if (a) { if (_mtSrc.session_id) a.href = '/buy?client_reference_id=' + encodeURIComponent(_mtSrc.session_id); mtrack('pro_clicked'); } } catch (_) {} });
  function fireProViewed(){ if (_proViewedPage) return; _proViewedPage = true; mtrack('pro_viewed'); }
  var _fnlPanel = null;
  function buildFunnelPanel(){
    if (_fnlPanel || pro) return _fnlPanel;
    var res = document.querySelector('#results'); if (!res) return null;
    var d = document.createElement('div'); d.className = 'fnl-panel'; d.hidden = true;
    d.innerHTML = '<button type="button" class="fnl-x" aria-label="Close">&times;</button><p class="fnl-h"></p><p class="fnl-sub">Pro unlocks:</p><ul class="ticks fnl-list"><li><b>HEIC:</b> unlimited photos per batch (free: 5)</li><li><b>HEIC:</b> convert whole folders, including subfolders</li><li><b>HEIC:</b> one ZIP that keeps your folder structure and file dates</li><li><b>HEIC:</b> WebP output and fit-under-size (for example every photo under 500 KB)</li><li><b>Compress:</b> batch 100+ images at once (free: one at a time)</li><li><b>Compress:</b> mixed targets, for example photos at 200 KB and signatures at 20 KB</li><li><b>Compress:</b> custom rename patterns and a ZIP with a pass/fail report (CSV)</li><li>No ads on any page</li></ul><p class="fnl-price">Pro is a one-time $9.</p><div class="fnl-btns"><a class="btn" href="/buy">Get Pro</a><button type="button" class="ghost fnl-again">Convert another</button></div>';
    res.parentNode.insertBefore(d, res.nextSibling);
    d.querySelector('.fnl-x').onclick = function(){ d.hidden = true; };
    d.querySelector('.fnl-again').onclick = function(){ d.hidden = true; var c = document.querySelector('#clear'); if (c) c.click(); _completedShown = false; var dr = document.querySelector('#drop'); if (dr) { dr.scrollIntoView({ behavior: 'smooth', block: 'center' }); } var fi = document.querySelector('#file'); if (fi) { try { fi.focus({ preventScroll: true }); } catch(_){} } };
    _fnlPanel = d; return d;
  }
  function funnelComplete(line){
    if (_completedShown || pro) return; _completedShown = true;
    mtrack('tool_completed');
    var d = buildFunnelPanel(); if (!d) return;
    d.querySelector('.fnl-h').textContent = line; d.hidden = false; fireProViewed();
  }
  (function(){ var pc = document.querySelector('.procta'); if (!pc || !('IntersectionObserver' in window)) return; var io = new IntersectionObserver(function(es){ es.forEach(function(en){ if (en.isIntersecting) { fireProViewed(); io.disconnect(); } }); }, { threshold: 0.4 }); io.observe(pc); })();

  var app = $('#app'); if (!app) return;
  var tool = app.dataset.tool; if (app) app.addEventListener('change', mtrackStarted);

  // ---------- decode / encode ----------
  var MAX_PIXELS = 16000000; // iPhone Safari canvas limit is ~16.7 MP
  function timeout(p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, ms); })]); }
  var TINY_HEIC = 'AAAAHGZ0eXBoZWljAAAAAG1pZjFoZWljbWlhZgAAAXxtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAABoAABAAAAAAAAADMAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABodmMxAAAAAA5waXRtAAAAAAABAAAA/GlwcnAAAADcaXBjbwAAAHVodmNDAQNwAAAAkAAAAAAAHvAA/P34+AAADwNgAAEAGEABDAH//wNwAAADAJAAAAMAAAMAHroCQGEAAQApQgEBA3AAAAMAkAAAAwAAAwAeoCCBBZbqrprm4CGgwIAAAAyAAAADAIRiAAEABkQBwXPBiQAAABNjb2xybmNseAABAA0ABoAAAAAUaXNwZQAAAAAAAABAAAAAQAAAAChjbGFwAAAAEAAAAAEAAAAQAAAAAf///9AAAAAC////0AAAAAIAAAAQcGl4aQAAAAADCAgIAAAAGGlwbWEAAAAAAAAAAQABBYECAwWEAAAAO21kYXQAAAAvKAGvEyFkY0D4EPdn/+HzrB8MHj8nsenOyEdAwNIggJtASJNdUAsWEICHdqVW3Pg=';
  // heic-to decodes in a Web Worker that can drop the very first message while libheif starts, so warm it up with a tiny HEIC first.
  async function warmHeic() {
    var bin = atob(TINY_HEIC), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    for (var n = 0; n < 6; n++) { try { var bm = await timeout(window.HeicTo({ blob: new Blob([u]), type: 'bitmap' }), 4000 + n * 2000); if (bm && bm.close) bm.close(); return; } catch (e) { if (e.message !== 'timeout') return; } }
  }
  function loadHeicLib() {
    if (loadHeicLib.p) return loadHeicLib.p;
    return (loadHeicLib.p = new Promise(function (ok, no) {
      if (window.HeicTo) return ok();
      var s = document.createElement('script'); s.src = window.MI_HEIC; s.integrity = window.MI_HEIC_SRI; s.crossOrigin = 'anonymous';
      s.onload = function () { window.HeicTo ? ok() : no(new Error('HEIC decoder failed to start')); };
      s.onerror = function () { loadHeicLib.p = null; no(new Error('Could not load the HEIC decoder. Check your connection and try again.')); };
      document.head.appendChild(s);
    }).then(warmHeic, function (e) { loadHeicLib.p = null; throw e; }));
  }
  async function heicDecode(file) {
    for (var n = 0; n < 2; n++) { try { return await timeout(window.HeicTo({ blob: file, type: 'bitmap' }), 120000); } catch (e) { if (e.message !== 'timeout' || n) throw e; } }
  }
  function imgDecode(file) {
    return new Promise(function (ok, no) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { URL.revokeObjectURL(u); no(new Error('This file could not be read as an image.')); }; im.decoding = 'async'; im.src = u; });
  }
  async function decode(file) {
    var head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    var heic = MI.isHeicBytes(head) || (MI.isHeicName(file.name, file.type) && !(head[0] === 0xff && head[1] === 0xd8));
    if (!heic) { try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { return await imgDecode(file); } }
    try { var nb = await createImageBitmap(file); if (nb && nb.width) return nb; } catch (e) {} // Safari decodes HEIC natively
    await loadHeicLib();
    try { return await heicDecode(file); } catch (e) { throw new Error('This HEIC file could not be decoded. It may be damaged or use an unsupported variant.'); }
  }
  function dims(src) { return { w: src.naturalWidth || src.width, h: src.naturalHeight || src.height }; }
  function release(src) { try { if (src.close) src.close(); else if (src.src && src.src.indexOf('blob:') === 0) URL.revokeObjectURL(src.src); } catch (e) {} }
  function draw(src, w, h, bg) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); return c;
  }
  function toBlob(c, type, q) { return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error('Your browser could not create this image. Try a smaller size.')); }, type, q); }); }
  function fitScale(w, h, maxDim) { return Math.min(1, maxDim ? maxDim / Math.max(w, h) : 1, Math.sqrt(MAX_PIXELS / (w * h))); }
  async function encodeAt(src, type, q, maxDim) {
    var d = dims(src), s = fitScale(d.w, d.h, maxDim), w = Math.max(1, Math.round(d.w * s)), h = Math.max(1, Math.round(d.h * s));
    var b = await toBlob(draw(src, w, h, type === 'image/png' || type === 'image/webp' ? null : '#fff'), type, q);
    return { blob: b, w: w, h: h, q: q, type: type };
  }
  function webpOK() { if (!webpOK.v) { var t = document.createElement('canvas'); t.width = t.height = 2; webpOK.v = t.toDataURL('image/webp').indexOf('data:image/webp') === 0 ? 1 : -1; } return webpOK.v > 0; }
  // Largest file at or under target: binary-search quality (0.62-0.92), and shrink dimensions only when even 0.62 is too big.
  async function compressToTarget(src, target, type, maxDim) {
    var d = dims(src), scale = fitScale(d.w, d.h, maxDim), smallest = null;
    if (type === 'image/webp' && !webpOK()) type = 'image/jpeg';
    for (var round = 0; round < 14; round++) {
      var w = Math.max(1, Math.round(d.w * scale)), h = Math.max(1, Math.round(d.h * scale));
      var c = draw(src, w, h, type === 'image/jpeg' ? '#fff' : null);
      var hi = await toBlob(c, type, 0.92);
      if (hi.size <= target) return { blob: hi, w: w, h: h, q: 0.92, ok: true, type: type };
      var qmin = Math.max(w, h) <= 160 || round >= 8 ? 0.05 : 0.62; // prefer a slightly smaller, clean image over heavy JPEG artifacts
      var lo = await toBlob(c, type, qmin);
      if (!smallest || lo.size < smallest.blob.size) smallest = { blob: lo, w: w, h: h, q: qmin };
      if (lo.size <= target) {
        var A = qmin, B = 0.92, best = lo, bq = qmin;
        for (var i = 0; i < 6; i++) { var m = (A + B) / 2, bl = await toBlob(c, type, m); if (bl.size <= target) { A = m; best = bl; bq = m; } else B = m; }
        return { blob: best, w: w, h: h, q: Math.round(bq * 100) / 100, ok: true, type: type };
      }
      if (w <= 16 && h <= 16) break;
      scale = MI.nextScale(scale, lo.size, target);
    }
    smallest.ok = false; smallest.type = type; return smallest;
  }
  function download(blob, name) {
    var u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var TARGETS = [20000, 50000, 100000, 200000, 500000, 1000000, 2000000];

  function intake(onFiles) {
    var _origOnFiles = onFiles; onFiles = function (f) { mtrackStarted(); _completedShown = false; _origOnFiles(f); };
    var drop = $('#drop'), input = $('#file'), folder = $('#folder');
    $('#pick').onclick = function (e) { e.stopPropagation(); input.click(); };
    drop.addEventListener('click', function (e) { if (e.target === drop || e.target.closest('.dz')) input.click(); });
    input.onchange = function () { if (input.files.length) onFiles(Array.prototype.slice.call(input.files)); input.value = ''; };
    if (folder) {
      $('#pick-folder').onclick = function (e) { e.stopPropagation(); if (!pro) return upsell('Converting a whole folder (with subfolders) is a Pro feature.'); folder.click(); };
      folder.onchange = function () { var f = Array.prototype.slice.call(folder.files).filter(function (x) { return /^image\//.test(x.type) || MI.isHeicName(x.name, x.type); }); if (f.length) onFiles(f); folder.value = ''; };
    }
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { var f = Array.prototype.slice.call(e.dataTransfer.files || []); if (f.length) onFiles(f); });
    document.addEventListener('paste', function (e) { var f = Array.prototype.slice.call((e.clipboardData && e.clipboardData.files) || []); if (f.length) onFiles(f); });
  }
  function row(item, html) { if (!item.el) { item.el = document.createElement('div'); item.el.className = 'res'; $('#results').appendChild(item.el); } item.el.innerHTML = html; return item.el; }
  function thumb(blob) { if (blob.type === 'application/pdf') return '<span class="th"></span>'; var u = URL.createObjectURL(blob); setTimeout(function () { URL.revokeObjectURL(u); }, 30000); return '<img class="th" alt="" src="' + u + '">'; }

  // ---------- Compress to target ----------
  if (tool === 'compress') {
    var st = { target: Number(app.dataset.target) || 200000, items: [], busy: false };
    var chips = $('#targets');
    function paintChips() { $$('button', chips).forEach(function (b) { b.classList.toggle('on', b.dataset.t === 'custom' ? !$('#custom').hidden : (Number(b.dataset.t) === st.target && $('#custom').hidden)); }); }
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t === 'custom') { $('#custom').hidden = false; $('#cval').focus(); paintChips(); return; }
      $('#custom').hidden = true; st.target = Number(b.dataset.t); paintChips(); rerun();
    });
    function readCustom() { var t = MI.targetBytes($('#cval').value, $('#cunit').value); if (t >= 2000) { st.target = t; rerun(); } }
    $('#cval').addEventListener('change', readCustom); $('#cunit').addEventListener('change', readCustom);
    $('#fmt').onchange = rerun; $('#maxw').onchange = rerun;
    var pat = $('#pattern'); pat.value = LS.get('mi_pattern', '{name}-{kb}kb');
    pat.addEventListener('change', function () { LS.set('mi_pattern', pat.value || '{name}-{kb}kb'); st.items.forEach(paint); });
    pat.addEventListener('focus', function () { if (!pro) { pat.blur(); upsell('Custom rename patterns are a Pro feature.'); } });
    paintChips();
    function nameFor(it, i) { return MI.applyPattern(pro ? (pat.value || '{name}-{kb}kb') : '{name}-{kb}kb', { name: it.file.name, index: i + 1, bytes: it.res ? it.res.blob.size : 0, w: it.res && it.res.w, h: it.res && it.res.h, target: it.target || st.target, ext: it.res ? MI.extFor(it.res.type) : 'jpg' }); }
    function paint(it) {
      var i = st.items.indexOf(it), tgt = it.target || st.target;
      if (it.err) return row(it, '<div class="rn"><b>' + esc(it.file.name) + '</b><span class="bad">' + esc(it.err) + '</span></div>');
      if (!it.res) return row(it, '<span class="th"></span><div class="rn"><b>' + esc(it.file.name) + '</b><span class="muted">' + MI.fmtBytes(it.file.size) + ' · compressing to ' + MI.labelTarget(tgt) + '…</span></div><div class="spin" aria-hidden="true"></div>');
      var r = it.res, sel = '';
      if (pro && st.items.length > 1) sel = '<select class="ptarget" aria-label="Target for this file"><option value="">Batch target</option>' + TARGETS.map(function (t) { return '<option value="' + t + '"' + (it.target === t ? ' selected' : '') + '>' + MI.labelTarget(t) + '</option>'; }).join('') + '</select>';
      var info = MI.fmtBytes(it.file.size) + ' → <b>' + MI.fmtBytes(r.blob.size) + '</b> · ' + r.w + '×' + r.h + (r.original ? ' · already under target, original kept' : (r.q ? ' · quality ' + Math.round(r.q * 100) : ''));
      var el = row(it, thumb(r.blob) + '<div class="rn"><b>' + esc(nameFor(it, i)) + '</b><span>' + info + '</span><span class="' + (r.ok ? 'good' : 'bad') + '">' + (r.ok ? '✓ Under ' + MI.labelTarget(tgt) : 'Could not get under ' + MI.labelTarget(tgt) + ' (smallest possible shown)') + '</span></div>' + sel + '<button class="dl">Download</button>');
      $('.dl', el).onclick = function () { download(r.blob, nameFor(it, st.items.indexOf(it))); };
      var ps = $('.ptarget', el); if (ps) ps.onchange = function () { it.target = Number(ps.value) || 0; it.res = null; queue(); };
    }
    async function work(it) {
      var tgt = it.target || st.target, type = $('#fmt').value, maxw = Number($('#maxw').value) || 0, src;
      try {
        if (it.file.size <= tgt && !maxw && it.file.type === type) { var dd = await decode(it.file), d0 = dims(dd); release(dd); it.res = { blob: it.file, w: d0.w, h: d0.h, ok: true, original: true, type: type }; return; }
        src = await decode(it.file); it.res = await compressToTarget(src, tgt, type, maxw);
      } catch (e) { it.err = e.message || 'Could not process this image.'; } finally { if (src) release(src); }
    }
    async function queue() {
      if (st.busy) return; st.busy = true;
      try { for (var i = 0; i < st.items.length; i++) { var it = st.items[i]; if (it.res || it.err) continue; paint(it); await work(it); paint(it); summary(); if (it.res) funnelComplete('Your image is compressed.'); } }
      finally { st.busy = false; }
      if (st.items.some(function (x) { return !x.res && !x.err; })) queue();
    }
    function summary() {
      var done = st.items.filter(function (x) { return x.res; });
      $('#batchbar').hidden = !st.items.length;
      $('#zip').hidden = !(pro && st.items.length > 1);
      var saved = done.reduce(function (s, x) { return s + Math.max(0, x.file.size - x.res.blob.size); }, 0);
      $('#sum').textContent = done.length ? done.filter(function (x) { return x.res.ok; }).length + ' of ' + st.items.length + ' under target · saved ' + MI.fmtBytes(saved) : '';
    }
    function rerun() { st.items.forEach(function (it) { if (!it.target) it.res = null; it.err = null; }); queue(); }
    function add(files) {
      files = files.filter(function (f) { return /^image\//.test(f.type) || MI.isHeicName(f.name, f.type) || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name); });
      if (!files.length) return;
      if (!pro) {
        if (files.length > 1) upsell('Free compresses one image at a time. Pro compresses 100+ images in one go, with mixed targets, rename patterns and a ZIP with a pass/fail report.');
        files = files.slice(0, 1); st.items.forEach(function (it) { if (it.el) it.el.remove(); }); st.items = [];
      }
      files.forEach(function (f) { st.items.push({ file: f, target: 0 }); });
      queue(); summary();
    }
    intake(add);
    $('#clear').onclick = function () { st.items.forEach(function (it) { if (it.el) it.el.remove(); }); st.items = []; summary(); };
    $('#zip').onclick = async function () {
      if (!pro) return upsell('ZIP download with a pass/fail report is a Pro feature.');
      var used = {}, entries = [], rep = MI.csvRow(['file', 'original_name', 'original_bytes', 'output_bytes', 'target_bytes', 'result', 'width', 'height']), now = new Date();
      for (var i = 0; i < st.items.length; i++) {
        var it = st.items[i], tgt = it.target || st.target;
        if (!it.res) { rep += MI.csvRow(['', it.file.name, it.file.size, '', tgt, it.err ? 'error: ' + it.err : 'pending', '', '']); continue; }
        var nm = MI.uniqueName(nameFor(it, i), used);
        entries.push({ name: nm, data: new Uint8Array(await it.res.blob.arrayBuffer()), date: new Date(it.file.lastModified || now) });
        rep += MI.csvRow([nm, it.file.name, it.file.size, it.res.blob.size, tgt, it.res.ok ? 'pass' : 'fail', it.res.w, it.res.h]);
      }
      entries.push({ name: 'report.csv', data: new TextEncoder().encode(rep), date: now });
      download(new Blob([MI.makeZip(entries)], { type: 'application/zip' }), 'mila-image-compressed.zip');
    };
    window.__MI = { st: st, compressToTarget: compressToTarget, decode: decode, add: add };
  }

  // ---------- HEIC converter ----------
  if (tool === 'heic') {
    var hs = { fmt: app.dataset.fmt || 'image/jpeg', items: [], busy: false, fit: 0, pdf: null };
    var FREE_MAX = 5;
    var fmts = $('#fmts'), qual = $('#q'), fit = $('#fit');
    function paintFmt() { $$('button', fmts).forEach(function (b) { b.classList.toggle('on', b.dataset.f === hs.fmt); }); $('#qrow').hidden = hs.fmt === 'image/png'; fit.disabled = hs.fmt === 'image/png'; }
    fmts.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pro && !pro) return upsell('WebP output is a Pro feature.');
      hs.fmt = b.dataset.f; paintFmt(); reconvert();
    });
    qual.oninput = function () { $('#qv').textContent = qual.value; };
    qual.onchange = reconvert;
    fit.onchange = function () { if (!pro && fit.value !== '0') { fit.value = '0'; return upsell('Fit-under-size (for example every photo under 500 KB) is a Pro feature.'); } hs.fit = Number(fit.value); reconvert(); };
    paintFmt();
    function isPdf() { return hs.fmt === 'application/pdf'; }
    function outType() { return isPdf() ? 'image/jpeg' : hs.fmt; }
    function outName(it) { return MI.cleanName(MI.baseName(it.file.name)) + '.' + MI.extFor(it.res ? it.res.type : outType()); }
    function relPath(it) { var p = it.file.webkitRelativePath || ''; var dir = p.indexOf('/') > 0 ? p.slice(0, p.lastIndexOf('/') + 1) : ''; return dir + outName(it); }
    function pdfName() { var d = hs.items.filter(function (x) { return x.res; }); return (d.length === 1 ? MI.cleanName(MI.baseName(d[0].file.name)) : 'photos') + '.pdf'; }
    function paint(it) {
      if (it.err) return row(it, '<div class="rn"><b>' + esc(it.file.name) + '</b><span class="bad">' + esc(it.err) + '</span></div>');
      if (!it.res) return row(it, '<span class="th"></span><div class="rn"><b>' + esc(it.file.name) + '</b><span class="muted">' + MI.fmtBytes(it.file.size) + ' · converting…</span></div><div class="spin" aria-hidden="true"></div>');
      var r = it.res, el = row(it, thumb(r.blob) + '<div class="rn"><b>' + esc(isPdf() ? MI.baseName(it.file.name) + ' → PDF page ' + (hs.items.indexOf(it) + 1) : outName(it)) + '</b><span>' + MI.fmtBytes(it.file.size) + ' → <b>' + MI.fmtBytes(r.blob.size) + '</b> · ' + r.w + '×' + r.h + '</span>' + (hs.fit ? '<span class="' + (r.ok ? 'good' : 'bad') + '">' + (r.ok ? '✓ Under ' : 'Could not get under ') + MI.labelTarget(hs.fit) + '</span>' : '') + '</div>' + (isPdf() ? '' : '<button class="dl">Download</button>'));
      var dl = $('.dl', el); if (dl) dl.onclick = function () { download(r.blob, outName(it)); };
    }
    async function work(it) {
      var src, type = outType(), q = Number(qual.value) / 100;
      try {
        src = await decode(it.file);
        it.res = hs.fit && type !== 'image/png' ? await compressToTarget(src, hs.fit, type, 0) : await encodeAt(src, type, type === 'image/png' ? undefined : q, 0);
        if (!hs.fit) it.res.ok = true;
      } catch (e) { it.err = e.message || 'Could not convert this file.'; } finally { if (src) release(src); }
    }
    async function queue() {
      if (hs.busy) return; hs.busy = true;
      try { for (var i = 0; i < hs.items.length; i++) { var it = hs.items[i]; if (it.res || it.err) continue; status(); paint(it); await work(it); paint(it); if (it.res) funnelComplete(isPdf() ? 'Your PDF is ready.' : ('Your ' + (outType() === 'image/png' ? 'PNG' : (outType() === 'image/webp' ? 'WebP' : 'JPG')) + ' is ready.')); } }
      finally { hs.busy = false; status(); }
      if (hs.items.some(function (x) { return !x.res && !x.err; })) queue();
    }
    function status() {
      var n = hs.items.length, d = hs.items.filter(function (x) { return x.res || x.err; }).length, ok = hs.items.filter(function (x) { return x.res; }).length;
      $('#batchbar').hidden = !n;
      $('#sum').textContent = n ? (d < n ? 'Converting ' + (d + 1) + ' of ' + n + '…' : ok + ' of ' + n + ' converted' + (isPdf() && ok ? ', ready as one PDF' : '')) : '';
      $('#all').hidden = !(d === n && ok > 0);
      $('#all').textContent = isPdf() ? 'Download PDF' : (pro ? 'Download all (ZIP)' : 'Download all');
    }
    function reconvert() { hs.items.forEach(function (it) { it.res = null; it.err = null; }); queue(); }
    function add(files) {
      files = files.filter(function (f) { return MI.isHeicName(f.name, f.type) || /^image\//.test(f.type); });
      if (!files.length) return;
      if (!pro) {
        hs.items.forEach(function (it) { if (it.el) it.el.remove(); }); hs.items = [];
        if (files.length > FREE_MAX) { upsell('Free converts up to ' + FREE_MAX + ' photos per batch. Pro converts unlimited photos and whole folders, with ZIP download, WebP output and fit-under-size.'); files = files.slice(0, FREE_MAX); }
      }
      files.forEach(function (f) { hs.items.push({ file: f }); });
      queue();
    }
    async function buildPdf() {
      var done = hs.items.filter(function (x) { return x.res; }), imgs = [];
      for (var i = 0; i < done.length; i++) imgs.push({ data: new Uint8Array(await done[i].res.blob.arrayBuffer()), w: done[i].res.w, h: done[i].res.h });
      return new Blob([MI.jpegsToPdf(imgs)], { type: 'application/pdf' });
    }
    intake(add);
    $('#clear').onclick = function () { hs.items.forEach(function (it) { if (it.el) it.el.remove(); }); hs.items = []; status(); };
    $('#all').onclick = async function () {
      var done = hs.items.filter(function (x) { return x.res; });
      if (isPdf()) return download(await buildPdf(), pdfName());
      if (!pro) { done.forEach(function (it, i) { setTimeout(function () { download(it.res.blob, outName(it)); }, i * 400); }); return; }
      var used = {}, entries = [];
      for (var j = 0; j < done.length; j++) entries.push({ name: MI.uniqueName(relPath(done[j]), used), data: new Uint8Array(await done[j].res.blob.arrayBuffer()), date: new Date(done[j].file.lastModified || Date.now()) });
      download(new Blob([MI.makeZip(entries)], { type: 'application/zip' }), 'converted-photos.zip');
    };
    window.__MI = { hs: hs, decode: decode, add: add, compressToTarget: compressToTarget, buildPdf: buildPdf };
  }
})();
