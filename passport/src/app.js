// Mila Passport browser app. Your photo is read, cropped and encoded on this device and is never uploaded.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del: function (k) { try { localStorage.removeItem(k); } catch (e) {} } };
  var proKey = LS.get('pp_pro_key', null), pro = !!proKey;
  // Ads: real AdSense for free users only, loaded here so Pro users never download it.
  if (!pro && window.PP_ADS) {
    var ad = document.createElement('script'); ad.async = true; ad.crossOrigin = 'anonymous'; ad.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3173775162505932'; document.head.appendChild(ad);
    $$('ins.adsbygoogle').forEach(function () { (window.adsbygoogle = window.adsbygoogle || []).push({}); });
  } else $$('ins.adsbygoogle').forEach(function (x) { x.remove(); });
  if (proKey) fetch('/api/license?key=' + encodeURIComponent(proKey)).then(function (r) { return r.json(); }).then(function (j) { if (j && j.valid === false) { LS.del('pp_pro_key'); location.reload(); } }).catch(function () {});
  document.documentElement.classList.toggle('is-pro', pro);
  $$('[data-pro-state]').forEach(function (e) { e.textContent = pro ? 'Pro is active in this browser' : ''; });
/* Buyer-source capture (2026-12-18): first-touch referrer HOST + utm_* from the landing
   URL, plus a random per-session id, kept in sessionStorage only (no cookie, no IP,
   no full referrer URL, no photo, file, name or content of any kind). session_id rides to Stripe as client_reference_id via /buy. */
var mtSrc = (function(){
  var out = { referrer_host: null, utm_source: null, utm_medium: null, utm_campaign: null, session_id: null };
  try {
    var ss = window.sessionStorage;
    var sid = null;
    try { sid = ss.getItem('mt_sid'); } catch (_) {}
    if (!sid || !/^[A-Za-z0-9_-]{8,80}$/.test(sid) || sid.indexOf('pp_') !== 0) {
      var hex = '';
      if (window.crypto && crypto.getRandomValues) { var b = new Uint8Array(16); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2); }
      else { for (var j = 0; j < 32; j++) hex += '0123456789abcdef'[Math.floor(Math.random() * 16)]; }
      sid = 'pp_' + hex;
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

  var up = $('#upsell');
  function upsell(why) { if (!up) return; $('#up-why').textContent = why; up.hidden = false; var b = $('#up-buy'); if (b) b.focus(); }
  if (up) { up.addEventListener('click', function (e) { if (e.target === up || e.target.closest('.mx')) up.hidden = true; }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') up.hidden = true; }); }

  var app = $('#app'); if (!app) return;
/* ---------- funnel: tool_started + completion panel ---------- */
var fnlStarted = false;
function fnlStart(){ if (fnlStarted) return; fnlStarted = true; mtrack('tool_started'); }
app.addEventListener('input', fnlStart);
app.addEventListener('change', fnlStart);
['#pick', '#take'].forEach(function(sel){ var b = $(sel); if (b) b.addEventListener('click', fnlStart); });
var fnlDrop = $('#drop'); if (fnlDrop) fnlDrop.addEventListener('drop', fnlStart);
var fnlPanel = document.createElement('div');
fnlPanel.className = 'fnl-panel'; fnlPanel.hidden = true; fnlPanel.setAttribute('role', 'status');
fnlPanel.innerHTML = '<button type="button" class="fnl-x" aria-label="Close">&times;</button>' +
  '<p class="fnl-title">Your passport photo is ready.</p>' +
  '<p class="fnl-sub">Mila Passport Pro adds:</p>' +
  '<ul class="ticks fnl-list"><li><b>Sheets:</b> 5 x 7 in, 6 x 8 in, 8 x 10 in, A4 and US Letter (free: 4 x 6 in and 10 x 15 cm)</li><li><b>Print quality:</b> 600 dpi photos and sheets for labs that ask for it</li><li><b>Family sheets:</b> several people on one sheet, each with their own crop and number of copies</li><li><b>Background:</b> replace the background on any photo with the color your document asks for</li><li>No ads on any page</li></ul>' +
  '<p class="fnl-price">Pro is a one-time $9.</p>' +
  '<div class="fnl-row"><a class="btn fnl-buy" href="/buy">Get Pro</a><button type="button" class="ghost fnl-again">Make another photo</button></div>';
var fnlMsg = $('#msg');
if (fnlMsg && fnlMsg.parentNode) fnlMsg.parentNode.insertBefore(fnlPanel, fnlMsg.nextSibling); else app.appendChild(fnlPanel);
$('.fnl-x', fnlPanel).addEventListener('click', function(){ fnlPanel.hidden = true; });
$('.fnl-again', fnlPanel).addEventListener('click', function(){ fnlPanel.hidden = true; window.scrollTo({ top: app.offsetTop - 70, behavior: 'smooth' }); var pk = $('#pick'); if (pk) pk.focus(); });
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
  var PP = window.PP, S = { spec: PP.spec(app.dataset.spec) || PP.SPECS[0], people: [], cur: 0, bg: 'keep', sheet: '4x6', guides: true, busy: false };
  var MAXSRC = 4096, PW = 360; // working-image limit; preview canvas shows the true output size
  var cv = $('#cv'), ov = $('#ov'), cx2 = cv.getContext('2d'), ox = ov.getContext('2d');
  function msg(t, bad) { var m = $('#msg'); m.textContent = t || ''; m.className = 'msg' + (bad ? ' bad' : ''); }
  function busy(t) { S.busy = !!t; $('#work').classList.toggle('busy', !!t); if (t) msg(t); }
  function person() { return S.people[S.cur] || null; }

  // ---------- spec UI ----------
  function fillSpecSelect() {
    var sel = $('#spec'); sel.innerHTML = '';
    PP.SPECS.forEach(function (s) { var o = document.createElement('option'); o.value = s.id; o.textContent = s.name; if (s.id === S.spec.id) o.selected = true; sel.appendChild(o); });
  }
  function specInfo() {
    var s = S.spec, el = $('#specinfo'); el.innerHTML = '';
    var rows = [['Print size', s.printLabel], ['Digital file', s.outPx[0] + ' x ' + s.outPx[1] + ' px, about ' + PP.dpiOf(s) + ' dpi'], ['Head size', s.headLabel], ['Background', s.bg.name]];
    if (s.file && s.file.note) rows.push(['File', s.file.note]);
    rows.forEach(function (r) { var d = document.createElement('div'); d.innerHTML = '<span></span><b></b>'; d.firstChild.textContent = r[0]; d.lastChild.textContent = r[1]; el.appendChild(d); });
    var src = $('#specsrc'); src.innerHTML = 'Official sources: ' + s.sources.map(function (x) { return '<a href="' + x.url + '" target="_blank" rel="noopener">' + x.label.replace(/&/g, '&amp;') + '</a>'; }).join(' &middot; ');
  }

  // ---------- load photo ----------
  function toWorking(bmp) {
    var d = window.PPDims(bmp), s = Math.min(1, MAXSRC / Math.max(d.w, d.h)), w = Math.max(1, Math.round(d.w * s)), h = Math.max(1, Math.round(d.h * s));
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, h); return c;
  }
  function scaled(c, maxSide) {
    var s = Math.min(1, maxSide / Math.max(c.width, c.height)); if (s >= 1) return { c: c, s: 1 };
    var o = document.createElement('canvas'); o.width = Math.round(c.width * s); o.height = Math.round(c.height * s); var x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); return { c: o, s: o.width / c.width };
  }
  async function detect(src) {
    var tries = [1600, 3000];
    for (var i = 0; i < tries.length; i++) {
      var sc = scaled(src, tries[i]); var f = await window.PPDetect.findFace(sc.c, function (t) { msg(t); });
      if (f) { var k = 1 / sc.s; ['chin', 'crown', 'eyeL', 'eyeR', 'fore'].forEach(function (n) { f[n] = [f[n][0] * k, f[n][1] * k]; }); f.faceW *= k; f.W = src.width; f.H = src.height; return f; }
      if (sc.s === 1) break;
    }
    return null;
  }
  async function addPhoto(file, replaceIdx) {
    if (!file) return;
    busy('Reading your photo...');
    try {
      var bmp = await window.PPDecode(file), src = toWorking(bmp); window.PPRelease(bmp);
      var p = { name: (file.name || 'photo').replace(/\.[^.]+$/, ''), src: src, mips: {}, face: null, crop: null, auto: null, copies: null, bgNote: '' };
      msg('Finding your face...');
      try { p.face = await detect(src); } catch (e) { p.err = e.message || 'Face finder did not start'; }
      if (replaceIdx != null) S.people[replaceIdx] = p; else { S.people.push(p); S.cur = S.people.length - 1; }
      autoFit(p);
      $('#work').hidden = false; $('#drop').classList.add('has');
      busy('');
      if (!p.face) msg((p.err ? p.err + ' ' : '') + 'We could not find a face automatically. Drag and zoom the photo so the head fits between the two guide lines.', true);
      else if (p.face.count > 1) msg('More than one face was found. We used the largest. Passport photos must show one person.', false);
      renderPeople(); refresh(true);
    } catch (e) { busy(''); msg(e && e.message ? e.message : 'That file could not be opened.', true); }
  }
  function autoFit(p) {
    var sp = S.spec, c = null;
    if (p.face) c = PP.autoCrop(sp, p.face, p.src.width, p.src.height);
    if (!c) { var W = sp.outPx[0], H = sp.outPx[1], s = Math.max(W / p.src.width, H / p.src.height); c = { scale: s, angle: 0, cx: p.src.width / 2, cy: p.src.height / 2 }; }
    p.auto = c; p.crop = { scale: c.scale, angle: c.angle, cx: c.cx, cy: c.cy };
  }

  // ---------- render ----------
  function mip(p, L) { // source halved L times, cached
    if (L <= 0) return p.src; if (p.mips[L]) return p.mips[L];
    var prev = mip(p, L - 1), c = document.createElement('canvas'); c.width = Math.max(1, prev.width >> 1); c.height = Math.max(1, prev.height >> 1); var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(prev, 0, 0, c.width, c.height); return (p.mips[L] = c);
  }
  function padded(src, M) { // copy of src with M pixels of repeated border on every side
    var c = document.createElement('canvas'), W = src.width, H = src.height; c.width = W + 2 * M; c.height = H + 2 * M; var x = c.getContext('2d');
    x.imageSmoothingEnabled = false; x.drawImage(src, M, M);
    x.drawImage(src, 0, 0, 1, H, 0, M, M, H); x.drawImage(src, W - 1, 0, 1, H, W + M, M, M, H);
    x.drawImage(src, 0, 0, W, 1, M, 0, W, M); x.drawImage(src, 0, H - 1, W, 1, M, H + M, W, M);
    x.drawImage(src, 0, 0, 1, 1, 0, 0, M, M); x.drawImage(src, W - 1, 0, 1, 1, W + M, 0, M, M); x.drawImage(src, 0, H - 1, 1, 1, 0, H + M, M, M); x.drawImage(src, W - 1, H - 1, 1, 1, W + M, H + M, M, M);
    return c;
  }
  function drawPhoto(p, sp, w, h) { // photo only, no background processing
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d');
    x.fillStyle = sp.bg.hex; x.fillRect(0, 0, w, h);
    var k = w / sp.outPx[0], sc = p.crop.scale * k, L = 0; while (sc * Math.pow(2, L + 1) <= 1.0001 && L < 6) L++;
    // use the mip level whose scale is nearest to (but not below) the output scale
    var f = Math.pow(2, L), s2 = sc * f, src = mip(p, L), a = p.crop.angle, cos = Math.cos(a), sin = Math.sin(a), cx = p.crop.cx / f, cy = p.crop.cy / f;
    // if the crop reaches past the photo (rotated or tight source), extend the photo by repeating its border pixels instead of leaving blank corners
    var M = 0, cs = [[0, 0], [w, 0], [0, h], [w, h]];
    for (var i = 0; i < 4; i++) { var r = PP.rot((cs[i][0] - w / 2) / s2, (cs[i][1] - h / 2) / s2, a), px = cx + r[0], py = cy + r[1]; M = Math.max(M, -px, px - src.width, -py, py - src.height); }
    M = M > 0 ? Math.ceil(M) + 2 : 0; if (M) { src = padded(src, M); cx += M; cy += M; }
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.setTransform(s2 * cos, -s2 * sin, s2 * sin, s2 * cos, w / 2 - s2 * (cos * cx + sin * cy), h / 2 - s2 * (-sin * cx + cos * cy));
    x.drawImage(src, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
    return c;
  }
  function smooth(e0, e1, v) { var t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
  function keepMain(m, seeds) { // keep only the connected person region that contains the face, so flags or other people in the background are not kept
    var w = m.w, h = m.h, d = m.data, bin = new Uint8Array(w * h), i; for (i = 0; i < d.length; i++) bin[i] = d[i] > 0.5 ? 1 : 0;
    var sx = -1, sy = -1; for (var s = 0; s < seeds.length && sx < 0; s++) { var px = Math.round(seeds[s][0] * w), py = Math.round(seeds[s][1] * h); for (var r = 0; r < 12 && sx < 0; r++) for (var dy = -r; dy <= r && sx < 0; dy++) for (var dx = -r; dx <= r; dx++) { var x = px + dx, y = py + dy; if (x >= 0 && y >= 0 && x < w && y < h && bin[y * w + x]) { sx = x; sy = y; break; } } }
    if (sx < 0) return;
    var comp = new Uint8Array(w * h), q = [sy * w + sx]; comp[q[0]] = 1;
    while (q.length) { var k = q.pop(), x0 = k % w, y0 = (k - x0) / w; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) { var x = x0 + o[0], y = y0 + o[1]; if (x >= 0 && y >= 0 && x < w && y < h) { var n = y * w + x; if (bin[n] && !comp[n]) { comp[n] = 1; q.push(n); } } }); }
    var dil = new Uint8Array(w * h); // grow the kept region by 3 px so soft edges survive
    for (var y1 = 0; y1 < h; y1++) for (var x1 = 0; x1 < w; x1++) if (comp[y1 * w + x1]) for (var yy = Math.max(0, y1 - 3); yy <= Math.min(h - 1, y1 + 3); yy++) for (var xx = Math.max(0, x1 - 3); xx <= Math.min(w - 1, x1 + 3); xx++) dil[yy * w + xx] = 1;
    for (i = 0; i < d.length; i++) if (!dil[i]) d[i] = 0;
  }
  async function personAlpha(c, seeds) { // soft person alpha at canvas size, from the segmenter mask
    var m = await window.PPDetect.segment(c); if (!m) return null;
    if (seeds && seeds.length) keepMain(m, seeds.map(function (s) { return [s[0] / c.width, s[1] / c.height]; }));
    var a = document.createElement('canvas'); a.width = m.w; a.height = m.h; var ax = a.getContext('2d'), id = ax.createImageData(m.w, m.h);
    for (var i = 0; i < m.data.length; i++) { var v = smooth(0.30, 0.70, m.data[i]); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = Math.round(v * 255); }
    ax.putImageData(id, 0, 0);
    var o = document.createElement('canvas'); o.width = c.width; o.height = c.height; var ox2 = o.getContext('2d'); ox2.imageSmoothingQuality = 'high'; ox2.filter = 'blur(' + Math.max(0.6, c.width / 600) + 'px)'; ox2.drawImage(a, 0, 0, o.width, o.height); ox2.filter = 'none';
    return { canvas: o, mask: m };
  }
  function bgStats(c, alpha) { // mean luminance and spread of the pixels the mask calls background
    var s = scaled(c, 160).c, x = s.getContext('2d').getImageData(0, 0, s.width, s.height).data, a = scaled(alpha, 160).c.getContext('2d').getImageData(0, 0, s.width, s.height).data, n = 0, sum = 0, sq = 0;
    for (var i = 0; i < x.length; i += 4) { if (a[i + 3] < 25) { var l = 0.2126 * x[i] + 0.7152 * x[i + 1] + 0.0722 * x[i + 2]; sum += l; sq += l * l; n++; } }
    if (n < 40) return { n: n, mean: 0, sd: 99 }; var mean = sum / n; return { n: n, mean: mean, sd: Math.sqrt(Math.max(0, sq / n - mean * mean)) };
  }
  // full render: photo + optional background change. mode: keep | whiten | replace
  async function renderFull(p, sp, w, h, mode) {
    var c = drawPhoto(p, sp, w, h);
    if (mode === 'keep') return { canvas: c, note: '' };
    var seeds = null; if (p.face) { var kk = w / sp.outPx[0], ey = [(p.face.eyeL[0] + p.face.eyeR[0]) / 2, (p.face.eyeL[1] + p.face.eyeR[1]) / 2]; seeds = [ey, p.face.chin].map(function (pt) { var o = PP.toOut(p.crop, sp.outPx[0], sp.outPx[1], pt); return [o[0] * kk, o[1] * kk]; }); }
    var al = await personAlpha(c, seeds); if (!al) return { canvas: c, note: 'Could not separate you from the background.' };
    var st = bgStats(c, al.canvas);
    if (mode === 'whiten' && !(st.mean >= 150 && st.sd <= 40 && st.n >= 40)) return { canvas: c, note: 'This background is not light and even enough to whiten cleanly. Pro can replace any background.', refused: true };
    var out = document.createElement('canvas'); out.width = w; out.height = h; var x = out.getContext('2d');
    x.fillStyle = sp.bg.hex; x.fillRect(0, 0, w, h);
    var fg = document.createElement('canvas'); fg.width = w; fg.height = h; var fx = fg.getContext('2d'); fx.drawImage(c, 0, 0); fx.globalCompositeOperation = 'destination-in'; fx.drawImage(al.canvas, 0, 0);
    x.drawImage(fg, 0, 0); return { canvas: out, note: '', stats: st };
  }

  // ---------- preview + guides ----------
  var rafId = 0, bgTimer = 0, bgSeq = 0;
  function refresh(now) { if (rafId) cancelAnimationFrame(rafId); rafId = requestAnimationFrame(function () { rafId = 0; draw(); }); if (now === true) updateChecks(); schedulePreviewBg(); }
  function draw() {
    var p = person(); if (!p) return; var sp = S.spec, W = sp.outPx[0], H = sp.outPx[1];
    if (cv.width !== W) { cv.width = W; cv.height = H; ov.width = W; ov.height = H; }
    var base = p.bgCanvas && p.bgKey === bgKey(p) ? p.bgCanvas : drawPhoto(p, sp, W, H);
    cx2.drawImage(base, 0, 0);
    ox.clearRect(0, 0, W, H);
    if (S.guides) {
      ox.lineWidth = Math.max(1.5, W / 300); ox.font = Math.max(11, Math.round(W / 34)) + 'px system-ui,sans-serif';
      var ck = p.face ? PP.checks(sp, PP.measure(sp, p.crop, p.face, p.src.width, p.src.height)) : [];
      var hd = ck.filter(function (c) { return c.id === 'head'; })[0], okc = hd ? hd.ok : true;
      ox.strokeStyle = 'rgba(79,70,229,.9)'; ox.setLineDash([6, 5]); ox.beginPath(); ox.moveTo(W / 2, 0); ox.lineTo(W / 2, H); ox.stroke();
      if (p.face) {
        var t = PP.toOut(p.crop, W, H, p.face.crown), c = PP.toOut(p.crop, W, H, p.face.chin), e1 = PP.toOut(p.crop, W, H, p.face.eyeL), e2 = PP.toOut(p.crop, W, H, p.face.eyeR);
        ox.setLineDash([]); ox.strokeStyle = okc ? 'rgba(22,163,74,.95)' : 'rgba(220,38,38,.95)';
        [t[1], c[1]].forEach(function (y) { ox.beginPath(); ox.moveTo(W * 0.12, y); ox.lineTo(W * 0.88, y); ox.stroke(); });
        ox.strokeStyle = 'rgba(14,165,233,.9)'; var ey = (e1[1] + e2[1]) / 2; ox.beginPath(); ox.moveTo(W * 0.2, ey); ox.lineTo(W * 0.8, ey); ox.stroke();
        ox.fillStyle = okc ? '#15803d' : '#b91c1c'; ox.fillText('top of head', W * 0.14, Math.max(12, t[1] - 5)); ox.fillText('chin', W * 0.14, Math.min(H - 4, c[1] + Math.round(W / 30)));
      } else {
        var ty = PP.topMargin(sp) * H, cy = (PP.topMargin(sp) + PP.headTarget(sp)) * H; ox.setLineDash([]); ox.strokeStyle = 'rgba(245,158,11,.95)';
        [ty, cy].forEach(function (y) { ox.beginPath(); ox.moveTo(W * 0.12, y); ox.lineTo(W * 0.88, y); ox.stroke(); }); ox.fillStyle = '#b45309'; ox.fillText('put top of head here', W * 0.14, ty - 5); ox.fillText('and chin here', W * 0.14, cy + Math.round(W / 30));
      }
    }
  }
  function bgKey(p) { return S.bg + '|' + S.spec.id + '|' + [p.crop.scale, p.crop.angle, p.crop.cx, p.crop.cy].map(function (v) { return v.toFixed(3); }).join(','); }
  function schedulePreviewBg() {
    var p = person(); if (!p) return; clearTimeout(bgTimer);
    if (S.bg === 'keep') { p.bgCanvas = null; $('#bgnote').textContent = ''; return; }
    var seq = ++bgSeq;
    bgTimer = setTimeout(async function () {
      var key = bgKey(p), sp = S.spec, r = await renderFull(p, sp, sp.outPx[0], sp.outPx[1], S.bg);
      if (seq !== bgSeq) return;
      if (r.refused) { S.bg = 'keep'; setBgUI(); p.bgCanvas = null; $('#bgnote').textContent = r.note; draw(); return; }
      p.bgCanvas = r.canvas; p.bgKey = key; $('#bgnote').textContent = r.note; draw();
    }, 220);
  }
  function updateChecks() {
    var p = person(), ul = $('#checks'); ul.innerHTML = ''; if (!p) return;
    if (!p.face) { var li = document.createElement('li'); li.className = 'warn'; li.textContent = 'No face found: line up the guide lines yourself and check the head size against the rules above.'; ul.appendChild(li); return; }
    var m = PP.measure(S.spec, p.crop, p.face, p.src.width, p.src.height), ck = PP.checks(S.spec, m);
    ck.forEach(function (c) { var li = document.createElement('li'); li.className = c.ok ? 'ok' : (c.warn ? 'warn' : 'no'); li.innerHTML = '<i>' + (c.ok ? '&#10003;' : (c.warn ? '!' : '&#10007;')) + '</i><span><b></b> <em></em></span>'; $('b', li).textContent = c.label + ': ' + c.value; $('em', li).textContent = c.ok || !c.need ? '' : '(needs ' + c.need + ')'; ul.appendChild(li); });
    var d = document.createElement('li'); d.className = 'small'; d.textContent = p.face.crownFrom === 'segmentation' ? 'Head top found automatically. Measurements are estimates: always check against the official rules.' : 'Head top is an estimate from the face shape (no clear outline found). Check it by eye and adjust.'; ul.appendChild(d);
  }
  var upd = function () { refresh(); updateChecks(); };

  // ---------- manual adjust ----------
  function setZoom(z) { var p = person(); if (!p) return; p.crop.scale = p.auto.scale * z; $('#zoom').value = z; upd(); }
  function curZoom() { var p = person(); return p.crop.scale / p.auto.scale; }
  $('#zoom').addEventListener('input', function (e) { setZoom(parseFloat(e.target.value)); });
  $('#rotate').addEventListener('input', function (e) { var p = person(); if (!p) return; p.crop.angle = p.auto.angle + parseFloat(e.target.value) * Math.PI / 180; $('#rotv').textContent = e.target.value + '\u00b0'; upd(); });
  function nudge(dx, dy) { var p = person(); if (!p) return; var W = S.spec.outPx[0], H = S.spec.outPx[1], d = PP.rot(-dx * W / p.crop.scale, -dy * H / p.crop.scale, p.crop.angle); p.crop.cx += d[0]; p.crop.cy += d[1]; upd(); }
  $$('[data-nudge]').forEach(function (b) { b.addEventListener('click', function () { var d = b.dataset.nudge.split(',').map(Number); nudge(d[0] * 0.01, d[1] * 0.01); }); });
  $('#reset').addEventListener('click', function () { var p = person(); if (!p) return; p.crop = { scale: p.auto.scale, angle: p.auto.angle, cx: p.auto.cx, cy: p.auto.cy }; $('#zoom').value = 1; $('#rotate').value = 0; $('#rotv').textContent = '0\u00b0'; upd(); });
  $('#guides').addEventListener('change', function (e) { S.guides = e.target.checked; draw(); });
  var drag = null;
  ov.addEventListener('pointerdown', function (e) { var p = person(); if (!p) return; drag = { x: e.clientX, y: e.clientY }; ov.setPointerCapture(e.pointerId); });
  ov.addEventListener('pointermove', function (e) { if (!drag) return; var r = ov.getBoundingClientRect(), W = S.spec.outPx[0]; var dx = (e.clientX - drag.x) / r.width, dy = (e.clientY - drag.y) / r.width * W / S.spec.outPx[1]; drag = { x: e.clientX, y: e.clientY }; nudge(dx, dy); });
  ov.addEventListener('pointerup', function () { drag = null; }); ov.addEventListener('pointercancel', function () { drag = null; });
  ov.addEventListener('wheel', function (e) { var p = person(); if (!p) return; e.preventDefault(); var z = Math.min(2.5, Math.max(0.4, curZoom() * (e.deltaY < 0 ? 1.04 : 0.96))); setZoom(z); }, { passive: false });

  // ---------- spec + background controls ----------
  $('#spec').addEventListener('change', function (e) {
    S.spec = PP.spec(e.target.value); specInfo();
    S.people.forEach(function (p) { autoFit(p); p.bgCanvas = null; }); var p = person(); if (p) { $('#zoom').value = 1; $('#rotate').value = 0; $('#rotv').textContent = '0\u00b0'; }
    $('#sheetsel').dispatchEvent(new Event('change')); retouchNote(); refresh(true);
  });
  function setBgUI() { $$('#bgs button').forEach(function (b) { b.classList.toggle('on', b.dataset.bg === S.bg); }); retouchNote(); }
  function retouchNote() { var n = $('#retouch'); if (S.bg === 'keep') { n.hidden = true; return; } n.hidden = false; n.textContent = 'Check the rules: ' + S.spec.retouch; }
  $$('#bgs button').forEach(function (b) { b.addEventListener('click', function () {
    if (b.dataset.bg === 'replace' && !pro) { upsell('Replacing the background on any photo is a Pro feature. Free whitening works when your background is already light and even.'); return; }
    S.bg = b.dataset.bg; var p = person(); if (p) p.bgCanvas = null; setBgUI(); $('#bgnote').textContent = ''; refresh();
  }); });

  // ---------- encode + download ----------
  function canvasBlob(c, q) { return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', q); }); }
  async function encodeJpeg(c, sp, dpi, plain) {
    var f = (!plain && sp.file) || {}, max = f.maxKB ? f.maxKB * 1000 : 0, min = f.minKB ? f.minKB * 1024 : 0, q = 0.92, b = await canvasBlob(c, q), note = '', fits = true;
    if (max && b.size > max) {
      var lo = 0.2, hi = q, best = null, bq = 0; for (var i = 0; i < 9; i++) { var mid = (lo + hi) / 2, bb = await canvasBlob(c, mid); if (bb.size <= max) { best = bb; bq = mid; lo = mid; } else hi = mid; }
      if (best) { b = best; q = bq; note = 'Compressed to fit under ' + f.maxKB + ' KB.'; } else { b = await canvasBlob(c, 0.2); fits = false; note = 'Could not get under ' + f.maxKB + ' KB.'; }
    } else if (min && b.size < min) { var qs = [0.96, 0.99, 1]; for (var j = 0; j < qs.length; j++) { b = await canvasBlob(c, qs[j]); q = qs[j]; if (b.size >= min) break; } if (b.size < min) { fits = false; note = 'File is smaller than the ' + f.minKB + ' KB minimum: use a larger source photo.'; } }
    var u8 = PP.jpegSetDpi(new Uint8Array(await b.arrayBuffer()), dpi);
    return { blob: new Blob([u8], { type: 'image/jpeg' }), bytes: u8.length, q: q, note: note, fits: fits, u8: u8 };
  }
  function save(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  async function digital(hi) {
    var p = person(), sp = S.spec; if (!p) return null;
    var w = sp.outPx[0], h = sp.outPx[1], dpi = PP.dpiOf(sp);
    if (hi) { w = Math.round(sp.printMM[0] / 25.4 * 600); h = Math.round(sp.printMM[1] / 25.4 * 600); dpi = 600; }
    var r = await renderFull(p, sp, w, h, S.bg); var e = await encodeJpeg(r.canvas, sp, dpi, !!hi);
    return { enc: e, w: w, h: h, dpi: dpi, name: 'passport-photo-' + sp.id + '-' + w + 'x' + h + (hi ? '-600dpi' : '') + '.jpg', canvas: r.canvas, note: r.note };
  }
  function copiesPlan(total) {
    var n = S.people.length, out = [], base = Math.floor(total / n), extra = total - base * n;
    S.people.forEach(function (p, i) { out.push(p.copies != null ? p.copies : base + (i < extra ? 1 : 0)); }); return out;
  }
  async function makeSheet(dpi, preview) {
    var sp = S.spec, sh = PP.sheet(S.sheet), L = PP.layout(sh.mm, sp.printMM, 0); if (!L) return null;
    var mmpx = dpi / 25.4, SW = Math.round(L.sw * mmpx), SH = Math.round(L.sh * mmpx), pw = Math.round(sp.printMM[0] * mmpx), ph = Math.round(sp.printMM[1] * mmpx);
    var c = document.createElement('canvas'); c.width = SW; c.height = SH; var x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, SW, SH);
    var slots = PP.slots(L), plan = copiesPlan(slots.length), imgs = [];
    for (var i = 0; i < S.people.length; i++) { var r = await renderFull(S.people[i], sp, pw, ph, S.bg); imgs.push(r.canvas); }
    var k = 0, placed = 0;
    for (var i2 = 0; i2 < S.people.length; i2++) for (var n = 0; n < plan[i2] && k < slots.length; n++, k++) { x.drawImage(imgs[i2], Math.round(slots[k].x * mmpx), Math.round(slots[k].y * mmpx)); placed++; }
    if (L.gap > 0 && !preview) { x.strokeStyle = '#c9c9c9'; x.lineWidth = 1; for (var q = 0; q < placed; q++) x.strokeRect(Math.round(slots[q].x * mmpx) - 0.5, Math.round(slots[q].y * mmpx) - 0.5, pw + 1, ph + 1); }
    return { canvas: c, layout: L, placed: placed, dpi: dpi, sheet: sh, pw: pw, ph: ph, name: 'passport-photo-sheet-' + sh.id + '-' + sp.id + '-' + dpi + 'dpi.jpg' };
  }
  var sheetTimer = 0;
  function sheetInfo() {
    var sp = S.spec, sh = PP.sheet(S.sheet), L = PP.layout(sh.mm, sp.printMM, 0), t = $('#sheetinfo');
    t.textContent = L ? ('Fits ' + L.count + ' photos (' + L.cols + ' x ' + L.rows + ', ' + (L.landscape ? 'landscape' : 'portrait') + ')' + (L.gap ? ' with ' + L.gap + ' mm cutting gaps' : ', edge to edge')) : 'This photo does not fit on that paper.';
    return L;
  }
  async function previewSheet() {
    var p = person(); if (!p) return; var L = sheetInfo(); if (!L) { $('#sheetprev').hidden = true; return; }
    var r = await makeSheet(80, true); if (!r) return; var im = $('#sheetprev'); im.hidden = false; im.src = r.canvas.toDataURL('image/jpeg', 0.7);
  }
  function schedSheet() { clearTimeout(sheetTimer); sheetTimer = setTimeout(previewSheet, 450); }
  var sel = $('#sheetsel'); PP.SHEETS.forEach(function (s) { var o = document.createElement('option'); o.value = s.id; o.textContent = s.name + (s.free ? '' : ' (Pro)'); sel.appendChild(o); });
  sel.addEventListener('change', function () { var s = PP.sheet(sel.value); if (!s.free && !pro) { upsell('Extra sheet sizes (5 x 7, 6 x 8, 8 x 10, A4, Letter) are a Pro feature. 4 x 6 in and 10 x 15 cm are free.'); sel.value = S.sheet; return; } S.sheet = sel.value; sheetInfo(); schedSheet(); });
  var _ref = refresh; refresh = function (a) { _ref(a); if (person()) schedSheet(); };

  $('#dl').addEventListener('click', async function () {
    if (!person()) return; busy('Preparing your photo...');
    try { var d = await digital(false); save(d.enc.blob, d.name); fnlComplete('Your passport photo is ready.'); msg('Saved ' + d.name + ' (' + d.w + ' x ' + d.h + ' px, ' + Math.round(d.enc.bytes / 1000) + ' KB, ' + d.dpi + ' dpi). ' + d.enc.note + (d.note ? ' ' + d.note : ''), !d.enc.fits); }
    catch (e) { msg('Could not create the photo: ' + (e.message || e), true); } busy('');
  });
  $('#dlhi').addEventListener('click', async function () {
    if (!pro) { upsell('Print-quality 600 dpi photos are a Pro feature.'); return; } if (!person()) return; busy('Preparing your 600 dpi photo...');
    try { var d = await digital(true); save(d.enc.blob, d.name); fnlComplete('Your passport photo is ready.'); msg('Saved ' + d.name + ' (' + d.w + ' x ' + d.h + ' px, 600 dpi).'); } catch (e) { msg('Could not create the photo: ' + (e.message || e), true); } busy('');
  });
  $('#dlsheet').addEventListener('click', async function () {
    if (!person()) return; var dpi = pro && $('#dpi').value === '600' ? 600 : 300; busy('Building your sheet...');
    try { var r = await makeSheet(dpi, false); if (!r) { msg('This photo does not fit on that paper.', true); busy(''); return; } var e = await encodeJpeg(r.canvas, S.spec, dpi, true); save(e.blob, r.name); fnlComplete('Your printable sheet is ready.'); msg('Saved ' + r.name + ': ' + r.placed + ' photos on ' + r.sheet.name + ' at ' + dpi + ' dpi. Print at 100% scale (no fit to page).'); }
    catch (e) { msg('Could not create the sheet: ' + (e.message || e), true); } busy('');
  });
  $('#dpi').addEventListener('change', function (e) { if (e.target.value === '600' && !pro) { upsell('600 dpi print files are a Pro feature.'); e.target.value = '300'; } });

  // ---------- people (family, Pro) ----------
  function renderPeople() {
    var box = $('#people'); box.innerHTML = '';
    S.people.forEach(function (p, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (i === S.cur ? ' on' : ''); b.textContent = (i + 1) + '. ' + (p.name.length > 14 ? p.name.slice(0, 13) + '\u2026' : p.name); b.addEventListener('click', function () { S.cur = i; syncSliders(); renderPeople(); refresh(true); }); box.appendChild(b); });
    var add = document.createElement('button'); add.type = 'button'; add.className = 'chip add'; add.innerHTML = '+ Add person <span class="lock">PRO</span>'; add.addEventListener('click', function () { if (!pro) { upsell('Add the whole family on one sheet: every person gets their own crop and a number of copies. Family sheets are a Pro feature.'); return; } $('#file-add').click(); }); box.appendChild(add);
    $('#copiesrow').hidden = !pro; $('#copies').value = person() && person().copies != null ? person().copies : '';
  }
  function syncSliders() { var p = person(); if (!p) return; $('#zoom').value = curZoom(); var d = Math.round((p.crop.angle - p.auto.angle) * 180 / Math.PI * 10) / 10; $('#rotate').value = d; $('#rotv').textContent = d + '\u00b0'; }
  $('#copies').addEventListener('input', function (e) { var p = person(); if (!p) return; var v = e.target.value.trim(); p.copies = v === '' ? null : Math.max(0, Math.min(40, parseInt(v, 10) || 0)); schedSheet(); });

  // ---------- inputs ----------
  var fin = $('#file'); fin.addEventListener('change', function () { if (fin.files[0]) addPhoto(fin.files[0], S.people.length ? S.cur : null); fin.value = ''; });
  var fadd = $('#file-add'); fadd.addEventListener('change', function () { if (fadd.files[0]) addPhoto(fadd.files[0], null); fadd.value = ''; });
  var fcam = $('#file-cam'); fcam.addEventListener('change', function () { if (fcam.files[0]) addPhoto(fcam.files[0], S.people.length ? S.cur : null); fcam.value = ''; });
  $('#pick').addEventListener('click', function () { fin.click(); });
  var drop = $('#drop');
  ['dragenter', 'dragover'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) addPhoto(f, S.people.length ? S.cur : null); });
  $('#swap').addEventListener('click', function () { fin.click(); });
  // camera
  var stream = null, cam = $('#cam'), vid = $('#vid');
  function stopCam() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } cam.hidden = true; }
  $('#take').addEventListener('click', async function () {
    var coarse = window.matchMedia && window.matchMedia('(pointer:coarse)').matches;
    if (coarse || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fcam.click(); return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false }); vid.srcObject = stream; cam.hidden = false; await vid.play(); }
    catch (e) { msg('Could not open the camera (' + (e.name || 'blocked') + '). Choose a photo instead.', true); fcam.click(); }
  });
  $('#snap').addEventListener('click', function () {
    var c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight; c.getContext('2d').drawImage(vid, 0, 0);
    stopCam(); c.toBlob(function (b) { addPhoto(new File([b], 'camera.jpg', { type: 'image/jpeg' }), S.people.length ? S.cur : null); }, 'image/jpeg', 0.95);
  });
  $('#camx').addEventListener('click', stopCam);

  fillSpecSelect(); specInfo(); sheetInfo(); setBgUI(); renderPeople();
  window.__pp = { S: S, digital: digital, makeSheet: makeSheet, addPhoto: addPhoto, encodeJpeg: encodeJpeg, measure: function () { var p = person(); return PP.measure(S.spec, p.crop, p.face, p.src.width, p.src.height); }, checks: function () { var p = person(); return PP.checks(S.spec, PP.measure(S.spec, p.crop, p.face, p.src.width, p.src.height)); }, setSpec: function (id) { $('#spec').value = id; $('#spec').dispatchEvent(new Event('change')); }, setBg: function (m) { S.bg = m; var p = person(); if (p) p.bgCanvas = null; setBgUI(); refresh(); } };
})();
