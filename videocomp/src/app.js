// Mila Video Compressor UI wiring. Compression runs entirely in this
// browser with ffmpeg.wasm: the engine scripts are served from this
// site, its WebAssembly core binary loads from the jsDelivr CDN on
// first use. Video files are never uploaded anywhere. Pro is unlocked
// by a license key (see /activate).
(function () {
  var C = window.MilaCore; if (!C) return;
  var app = document.getElementById('app'); if (!app) return;
  var P = window.LS_PREFIX || 'mvc';
  function $(id) { return document.getElementById(id); }
  var err = $('err'), msg = $('msg'), counts = $('counts');

  var CORE_WASM = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/ffmpeg-core.wasm';
  var FF_ESM = '/ffmpeg/esm/index.js';
  var FF_WORKER = '/ffmpeg/esm/worker.js';
  var FF_CORE = '/ffmpeg/ffmpeg-core.js';

  var GATE_TEXT = {
    'target-mode': 'Target-size mode',
    'file-size': 'Files over 50 MB',
    'resolution': 'Keeping a resolution above 720p',
    'webm': 'WebM output',
    'preset': 'The Near-original preset',
    'batch': 'Compressing several files in one run'
  };
  var ERR_TEXT = {
    'unsupported-format': 'That file type is not supported. Use an MP4, MOV, WebM, MKV or AVI video.',
    'file-too-large': 'That file is over the 200 MB limit for in-browser compression. Very large videos need a desktop encoder.',
    'target-too-small': 'That target size is too small for a video of this length. Give it a larger target.',
    'no-duration': 'The length of this video could not be read, so it cannot be planned. The file may be damaged.',
    'no-size': 'That file looks empty.'
  };

  /* Buyer-source capture + funnel (2026-12-18, invoice pattern): first-touch referrer
     HOST + utm_* from the landing URL, plus a random per-session id, kept in
     sessionStorage only (no cookie, no IP, no full referrer URL, no content).
     session_id rides to Stripe as client_reference_id via /buy. */
  var mtSrc = (function () {
    var out = { referrer_host: null, utm_source: null, utm_medium: null, utm_campaign: null, session_id: null };
    try {
      var ss = window.sessionStorage;
      var sid = null;
      try { sid = ss.getItem('mt_sid'); } catch (_) {}
      if (!sid || !/^[A-Za-z0-9_-]{8,80}$/.test(sid) || sid.indexOf('vid_') !== 0) {
        var hex = '';
        if (window.crypto && crypto.getRandomValues) { var b = new Uint8Array(16); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2); }
        else { for (var j = 0; j < 32; j++) hex += '0123456789abcdef'[Math.floor(Math.random() * 16)]; }
        sid = 'vid_' + hex;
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
  function mtrack(e) { try { var b = JSON.stringify({ e: e, p: location.pathname, referrer_host: mtSrc.referrer_host, utm_source: mtSrc.utm_source, utm_medium: mtSrc.utm_medium, utm_campaign: mtSrc.utm_campaign, session_id: mtSrc.session_id }); if (navigator.sendBeacon) { navigator.sendBeacon('/api/event', new Blob([b], { type: 'text/plain' })); } else { fetch('/api/event', { method: 'POST', body: b, headers: { 'content-type': 'text/plain' }, keepalive: true }).catch(function () {}); } } catch (_) {} }
  document.addEventListener('click', function (e) { var el = e.target; while (el && el !== document) { if (el.tagName === 'A') { var h = el.getAttribute('href') || ''; var isBuy = false; try { isBuy = el.pathname === '/buy'; } catch (_) {} if (!isBuy) isBuy = (h === '/buy' || h.slice(-4) === '/buy'); if (isBuy) { mtrack('pro_clicked'); if (mtSrc.session_id) { try { el.setAttribute('href', '/buy?client_reference_id=' + encodeURIComponent(mtSrc.session_id)); } catch (_) {} } } break; } el = el.parentNode; } });
  var fnlStarted = false;
  function fnlStart() { if (fnlStarted) return; fnlStarted = true; mtrack('tool_started'); }
  app.addEventListener('input', fnlStart);
  app.addEventListener('change', fnlStart);
  var fnlPanel = document.createElement('div');
  fnlPanel.className = 'fnl-panel'; fnlPanel.hidden = true; fnlPanel.setAttribute('role', 'status');
  fnlPanel.innerHTML = '<button type="button" class="fnl-x" aria-label="Close">&times;</button>' +
    '<p class="fnl-title">Your compressed video is ready.</p>' +
    '<p class="fnl-sub">Mila Video Compressor Pro adds:</p>' +
    '<ul class="ticks fnl-list"><li>Target-size mode: type the MB you need and the encoder budgets the bitrate to hit it</li><li>Batch compression: queue several videos and run them in one go</li><li>Files up to 200 MB (free stops at 50 MB)</li><li>Keep full resolution, or choose 1080p, 720p or 480p</li><li>WebM output alongside MP4</li><li>Near-original quality preset for the gentlest possible shrink</li><li>No ads</li></ul>' +
    '<p class="fnl-price">Pro is a one-time $9.</p>' +
    '<div class="fnl-row"><a class="btn primary fnl-buy" href="/buy">Get Pro</a><button type="button" class="btn fnl-again">Compress another</button></div>';
    app.appendChild(fnlPanel);
  fnlPanel.querySelector('.fnl-x').addEventListener('click', function () { fnlPanel.hidden = true; });
  fnlPanel.querySelector('.fnl-again').addEventListener('click', function () { fnlPanel.hidden = true; try { app.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} });
  function fnlComplete() {
    mtrack('tool_completed');
    if (isPro()) return;
    fnlPanel.hidden = false;
    mtrack('pro_viewed');
    try { fnlPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
  }

  function isPro() { try { return !!localStorage.getItem(P + '_pro_key'); } catch (e) { return false; } }
  function showErr(t, gate) { if (err) { err.hidden = !t; err.textContent = t || ''; if (gate) err.setAttribute('data-src', 'gate'); else err.removeAttribute('data-src'); } }
  function showMsg(t) { if (msg) { msg.hidden = !t; msg.textContent = t || ''; } }
  function proGate(what) { showErr(what + ' is a Pro feature. Pro is a one-time $9 payment: target-size mode, batch compression, files up to 200 MB, full resolution, WebM output and the Near-original preset. See the Pro page to upgrade, then activate your key here.', true); }
  function dl(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400); }

  // ---------- settings state ----------
  var ui = { mode: 'quality', preset: C.DEFAULT_PRESET, targetMB: 19, res: C.DEFAULT_RESOLUTION, fmt: 'mp4' };
  var PRESET_UI = {
    quality: {},
    mp4: { mode: 'quality', preset: 'balanced', fmt: 'mp4' },
    mov: { mode: 'quality', preset: 'balanced', fmt: 'mp4' },
    discord: { mode: 'target', targetMB: 19, fmt: 'mp4' }
  };
  function loadUi() {
    var base = PRESET_UI[app.getAttribute('data-preset')] || {};
    for (var k in base) ui[k] = base[k];
    try {
      var saved = JSON.parse(localStorage.getItem(P + '_ui') || 'null');
      if (saved && !app.getAttribute('data-preset')) { for (var k2 in ui) if (saved[k2] != null) ui[k2] = saved[k2]; }
    } catch (e) {}
    if (!C.QUALITY_PRESETS[ui.preset]) ui.preset = C.DEFAULT_PRESET;
    if (!C.RESOLUTIONS[ui.res]) ui.res = C.DEFAULT_RESOLUTION;
    if (ui.fmt !== 'webm') ui.fmt = 'mp4';
    if (ui.mode !== 'target') ui.mode = 'quality';
  }
  function saveUi() { try { localStorage.setItem(P + '_ui', JSON.stringify(ui)); } catch (e) {} }

  // ---------- queue ----------
  var queue = [], nextId = 1, running = false, cancelled = false;
  function renderQueue() {
    var q = $('queue'); if (!q) return;
    if (!queue.length) { q.innerHTML = '<p class="small">No video yet. Drop a file above or click to choose one.</p>'; counts.textContent = ''; return; }
    var html = '', totBytes = 0, totDur = 0;
    queue.forEach(function (it) {
      totBytes += it.file.size; if (it.meta) totDur += it.meta.durationSec || 0;
      var meta = it.meta ? C.formatDuration(it.meta.durationSec) + ' - ' + it.meta.width + 'x' + it.meta.height : (it.metaErr ? 'could not read video info' : 'reading info...');
      var st = { queued: '', working: ' - compressing...', done: ' - done', error: ' - failed', cancelled: ' - cancelled' }[it.status] || '';
      html += '<div class="qrow"><div class="qmain"><b>' + C.escapeHtml(it.file.name) + '</b><span class="small"> ' + C.formatBytes(it.file.size) + ' - ' + meta + st + '</span></div>' +
        (it.status === 'done' && it.outBlob ? '<button class="btn sm" data-dl="' + it.id + '">Download</button>' : '') +
        '<button class="btn sm" data-rm="' + it.id + '">Remove</button></div>';
    });
    q.innerHTML = html;
    counts.textContent = queue.length + (queue.length === 1 ? ' file' : ' files') + ' - ' + C.formatBytes(totBytes) + (totDur ? ' - ' + C.formatDuration(totDur) + ' total' : '') + (isPro() ? ' - Pro' : ' - Free');
    Array.prototype.forEach.call(q.querySelectorAll('[data-rm]'), function (b) { b.addEventListener('click', function () { removeItem(Number(b.getAttribute('data-rm'))); }); });
    Array.prototype.forEach.call(q.querySelectorAll('[data-dl]'), function (b) { b.addEventListener('click', function () { var it = findItem(Number(b.getAttribute('data-dl'))); if (it && it.outBlob) dl(it.outName, it.outBlob); }); });
    var first = queue[0];
    var pv = $('preview');
    if (pv && first) { if (pvFor !== first.id) { pvFor = first.id; pv.src = URL.createObjectURL(first.file); } $('pvw-wrap').hidden = false; }
    else if (pv) { pvFor = null; pv.removeAttribute('src'); try { pv.load(); } catch (e) {} $('pvw-wrap').hidden = true; }
  }
  var pvFor = null;
  function findItem(id) { for (var i = 0; i < queue.length; i++) if (queue[i].id === id) return queue[i]; return null; }
  function removeItem(id) { queue = queue.filter(function (it) { return it.id !== id; }); renderQueue(); }

  function probeMeta(item) {
    return new Promise(function (resolve) {
      var v = document.createElement('video');
      v.preload = 'metadata'; v.muted = true;
      var url = URL.createObjectURL(item.file), done = false;
      function fin(m) { if (done) return; done = true; try { URL.revokeObjectURL(url); } catch (e) {} resolve(m); }
      v.onloadedmetadata = function () { fin({ durationSec: v.duration, width: v.videoWidth, height: v.videoHeight }); };
      v.onerror = function () { fin(null); };
      setTimeout(function () { fin(null); }, 8000);
      v.src = url;
    });
  }

  function addFiles(list) {
    var files = Array.prototype.slice.call(list || []);
    if (!files.length) return;
    fnlStart();
    showErr(''); showMsg('');
    var pro = isPro();
    if (!pro && queue.length + files.length > 1) {
      if (queue.length >= 1 || files.length > 1) proGate(GATE_TEXT['batch']);
      files = files.slice(0, Math.max(0, 1 - queue.length));
      if (!files.length) return;
    }
    files.forEach(function (f) {
      var format = C.detectFormat(f.name, f.type);
      if (!format) { showErr('"' + f.name + '" is not a video this tool can read. Use MP4, MOV, WebM, MKV or AVI.'); return; }
      var item = { id: nextId++, file: f, format: format, meta: null, metaErr: false, status: 'queued', outBlob: null, outName: '' };
      queue.push(item);
      probeMeta(item).then(function (m) {
        if (m && m.durationSec > 0) item.meta = m; else item.metaErr = true;
        renderQueue();
      });
    });
    renderQueue();
  }

  // ---------- ffmpeg engine ----------
  var ff = null, ffReady = false, ffLoading = null, logBuf = [], curItem = null;
  function setProgress(pct, text) {
    $('progwrap').hidden = false;
    $('progbar').style.width = Math.max(0, Math.min(100, pct)) + '%';
    $('progtext').textContent = text || '';
  }
  async function ensureFFmpeg() {
    if (ffReady) return ff;
    if (ffLoading) return ffLoading;
    ffLoading = (async function () {
      setProgress(2, 'Loading the compression engine (one-time download of about 31 MB, then it is cached by your browser)...');
      var mod = await import(FF_ESM);
      var inst = new mod.FFmpeg();
      inst.on('log', function (e) { logBuf.push(e.message); if (logBuf.length > 300) logBuf.shift(); });
      inst.on('progress', function (e) {
        if (curItem) { var p = Math.round(Math.max(0, Math.min(1, e.progress || 0)) * 100); setProgress(p, 'Compressing ' + curItem.file.name + ' - ' + p + '%'); }
      });
      await inst.load({ classWorkerURL: location.origin + FF_WORKER, coreURL: location.origin + FF_CORE, wasmURL: CORE_WASM });
      ff = inst; ffReady = true;
      return ff;
    })();
    try { return await ffLoading; } catch (e) { ffLoading = null; throw e; }
  }
  async function probeViaFFmpeg(item) {
    var eng = await ensureFFmpeg();
    var name = 'probe.' + item.format;
    await eng.writeFile(name, new Uint8Array(await item.file.arrayBuffer()));
    logBuf = [];
    try { await eng.exec(['-i', name]); } catch (e) {}
    try { await eng.deleteFile(name); } catch (e) {}
    var info = C.parseFfmpegInfo(logBuf.join('\n'));
    if (info.durationSec > 0) { item.meta = { durationSec: info.durationSec, width: info.width || 0, height: info.height || 0 }; item.metaErr = false; }
  }

  function planFor(item) {
    return C.planCompression({
      format: item.format,
      durationSec: item.meta ? item.meta.durationSec : 0,
      srcBytes: item.file.size,
      srcW: item.meta ? item.meta.width : 0,
      srcH: item.meta ? item.meta.height : 0,
      mode: ui.mode, preset: ui.preset, targetMB: Number(ui.targetMB) || 0,
      outFormat: ui.fmt, resolution: ui.res, isPro: isPro()
    });
  }

  async function runOne(item, plan) {
    var eng = await ensureFFmpeg();
    item.status = 'working'; renderQueue();
    curItem = item;
    setProgress(1, 'Compressing ' + item.file.name + '...');
    await eng.writeFile(plan.inName, new Uint8Array(await item.file.arrayBuffer()));
    var code = await eng.exec(plan.args);
    curItem = null;
    if (cancelled) { item.status = 'cancelled'; throw new Error('cancelled'); }
    if (code !== 0) { item.status = 'error'; throw new Error('The encoder could not process this file (exit ' + code + '). It may use a codec the browser build does not include.'); }
    var out = await eng.readFile(plan.outName);
    try { await eng.deleteFile(plan.inName); await eng.deleteFile(plan.outName); } catch (e) {}
    item.outBlob = new Blob([out.buffer], { type: plan.outFormat === 'webm' ? 'video/webm' : 'video/mp4' });
    item.outName = C.outputName(item.file.name, plan.outFormat);
    item.status = 'done';
    return item;
  }

  function renderResults(doneItems) {
    var r = $('results'); if (!r) return;
    if (!doneItems.length) { r.innerHTML = ''; return; }
    var html = '<h3>Results</h3>';
    doneItems.forEach(function (it) {
      var before = it.file.size, after = it.outBlob.size, pct = C.savingsPct(before, after);
      var line = C.formatBytes(before) + ' &rarr; <b>' + C.formatBytes(after) + '</b>';
      if (pct != null) line += pct >= 0 ? ' (' + pct + '% smaller)' : ' (' + Math.abs(pct) + '% bigger - this file was already efficiently encoded, try the Small file preset)';
      html += '<div class="qrow"><div class="qmain"><b>' + C.escapeHtml(it.outName) + '</b><span class="small"> ' + line + '</span></div><button class="btn sm" data-rdl="' + it.id + '">Download</button></div>';
    });
    r.innerHTML = html;
    Array.prototype.forEach.call(r.querySelectorAll('[data-rdl]'), function (b) { b.addEventListener('click', function () { var it = findItem(Number(b.getAttribute('data-rdl'))); if (it && it.outBlob) dl(it.outName, it.outBlob); }); });
  }

  async function runAll() {
    if (running) return;
    showErr(''); showMsg('');
    var pending = queue.filter(function (it) { return it.status === 'queued' || it.status === 'error' || it.status === 'cancelled'; });
    if (!pending.length) { showErr('Add a video first.'); return; }
    // metadata fallback for anything the <video> element could not read
    for (var i = 0; i < pending.length; i++) {
      if (!pending[i].meta) { try { await probeViaFFmpeg(pending[i]); } catch (e) {} }
    }
    renderQueue();
    var plans = [];
    for (var j = 0; j < pending.length; j++) {
      var plan = planFor(pending[j]);
      if (plan.errors.length) { showErr(ERR_TEXT[plan.errors[0]] || 'This video cannot be compressed with these settings.'); return; }
      if (plan.gates.length) { proGate(GATE_TEXT[plan.gates[0]] || 'That'); return; }
      plans.push(plan);
    }
    running = true; cancelled = false;
    $('go').disabled = true; $('cancel').hidden = false;
    var done = queue.filter(function (it) { return it.status === 'done' && it.outBlob; });
    try {
      for (var k = 0; k < pending.length; k++) {
        var it = pending[k];
        var res = await runOne(it, plans[k]);
        done.push(res);
        renderQueue(); renderResults(done);
        dl(res.outName, res.outBlob); fnlComplete();
        if (cancelled) break;
      }
      if (!cancelled) { setProgress(100, 'Done.'); showMsg('Compression finished. Your download' + (done.length > 1 ? 's have' : ' has') + ' started; the buttons above keep a copy here while this page is open.'); }
    } catch (e) {
      if (!cancelled) showErr(e && e.message ? e.message : 'Compression failed.');
    } finally {
      running = false; curItem = null;
      $('go').disabled = false; $('cancel').hidden = true;
      renderQueue();
      setTimeout(function () { if (!running) $('progwrap').hidden = true; }, 2500);
    }
  }

  // ---------- wiring ----------
  function syncUi() {
    Array.prototype.forEach.call(document.querySelectorAll('#modes button'), function (b) { b.classList.toggle('on', b.getAttribute('data-m') === ui.mode); });
    Array.prototype.forEach.call(document.querySelectorAll('#fmts button'), function (b) { b.classList.toggle('on', b.getAttribute('data-f') === ui.fmt); });
    $('preset').value = ui.preset;
    $('res').value = ui.res;
    $('targetmb').value = ui.targetMB;
    $('targetrow').hidden = ui.mode !== 'target';
    saveUi();
  }
  function init() {
    loadUi();
    var drop = $('drop'), file = $('file');
    drop.addEventListener('click', function () { file.click(); });
    drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { addFiles(e.dataTransfer.files); });
    file.addEventListener('change', function () { addFiles(file.files); file.value = ''; });
    Array.prototype.forEach.call(document.querySelectorAll('#modes button'), function (b) { b.addEventListener('click', function () { ui.mode = b.getAttribute('data-m'); syncUi(); }); });
    Array.prototype.forEach.call(document.querySelectorAll('#fmts button'), function (b) { b.addEventListener('click', function () { ui.fmt = b.getAttribute('data-f'); syncUi(); }); });
    $('preset').addEventListener('change', function () { ui.preset = $('preset').value; saveUi(); });
    $('res').addEventListener('change', function () { ui.res = $('res').value; saveUi(); });
    $('targetmb').addEventListener('change', function () { ui.targetMB = Number($('targetmb').value) || 19; saveUi(); });
    $('go').addEventListener('click', runAll);
    $('cancel').addEventListener('click', function () {
      cancelled = true;
      if (ff && ffReady) { try { ff.terminate(); } catch (e) {} }
      ff = null; ffReady = false; ffLoading = null;
      showMsg('Cancelled. The engine will reload on the next run.');
    });
    syncUi(); renderQueue();
    if (isPro()) showMsg('Pro is active in this browser: target-size mode, batch, up to 200 MB, full resolution and WebM output are unlocked.');
  }
  init();
})();
