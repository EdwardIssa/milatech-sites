// Mila Favicon UI wiring. All generation runs locally via window.MilaCore. Zero network calls.
(function () {
  var C = window.MilaCore; if (!C) return;
  var app = document.getElementById('app'); if (!app) return;
  var P = window.LS_PREFIX || 'mfv';
  function $(id) { return document.getElementById(id); }
  var err = $('err'), msg = $('msg'), results = $('results'), preview = $('preview');
  var state = { files: [], pack: null, batch: [] };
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
      sid = 'fav_' + hex;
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
var fnlStarted = false;
function fnlStart(){ if (fnlStarted) return; fnlStarted = true; mtrack('tool_started'); }
var fnlPanel = null;
function fnlMakePanel(anchor, sub, items, againLabel, againFn){
  if (!anchor || fnlPanel) return;
  fnlPanel = document.createElement('div');
  fnlPanel.className = 'fnl-panel'; fnlPanel.hidden = true; fnlPanel.setAttribute('role', 'status');
  fnlPanel.innerHTML = '<button type="button" class="fnl-x" aria-label="Close">&times;</button>' +
    '<p class="fnl-title"></p>' +
    '<p class="fnl-sub">' + sub + '</p>' +
    '<ul class="ticks fnl-list">' + items + '</ul>' +
    '<p class="fnl-price">Pro is a one-time $9.</p>' +
    '<div class="fnl-row"><a class="btn primary fnl-buy" href="/buy">Get Pro</a><button type="button" class="btn fnl-again">' + againLabel + '</button></div>';
  if (anchor.parentNode) anchor.parentNode.insertBefore(fnlPanel, anchor.nextSibling); else anchor.appendChild(fnlPanel);
  fnlPanel.querySelector('.fnl-x').addEventListener('click', function(){ fnlPanel.hidden = true; });
  fnlPanel.querySelector('.fnl-again').addEventListener('click', function(){ fnlPanel.hidden = true; if (againFn) againFn(); });
}
function fnlComplete(title, isProUser){
  mtrack('tool_completed');
  if (isProUser || !fnlPanel) return;
  fnlPanel.querySelector('.fnl-title').textContent = title;
  fnlPanel.hidden = false;
  mtrack('pro_viewed');
  try { fnlPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
}
  function isPro() { try { return !!localStorage.getItem(P + '_pro_key'); } catch (e) { return false; } }
  function showErr(t) { if (err) { err.hidden = !t; err.textContent = t || ''; } }
  function showMsg(t) { if (msg) { msg.hidden = !t; msg.textContent = t || ''; } }
  app.addEventListener('input', fnlStart);
  app.addEventListener('change', fnlStart);
  app.addEventListener('click', fnlStart, true);
  fnlMakePanel(results, 'Mila Favicon Pro adds:', '<li>Batch variant packs: drop in several logos and get a full pack for each, in one ZIP</li><li>SVG export of your text and emoji marks</li><li>Dark-mode and maskable icon variants, with a manifest that lists them</li><li>Social image set: OG image 1200x630, Twitter card 1200x600 and a 1080x1080 square, branded from your icon</li><li>No ads</li>', 'Make another', function(){ window.scrollTo({ top: 0, behavior: 'smooth' }); var m = $('mode'); if (m) m.focus(); });
  function proGate(what) { showErr(what + ' is a Pro feature. Pro is a one-time $9 payment: batch variant packs, SVG export, dark-mode and maskable variants, and the social image set. See the Pro page to upgrade, then activate your key.'); }
  function dl(name, bytes, type) { var b = bytes instanceof Blob ? bytes : new Blob([bytes], { type: type || 'application/octet-stream' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400); }
  function canvasPng(cv) { return new Promise(function (res) { cv.toBlob(function (b) { b.arrayBuffer().then(function (ab) { res(new Uint8Array(ab)); }); }, 'image/png'); }); }
  function drawTo(img, size, opts) { opts = opts || {}; var cv = document.createElement('canvas'); cv.width = opts.w || size; cv.height = opts.h || size; var x = cv.getContext('2d'); if (opts.bg) { x.fillStyle = opts.bg; x.fillRect(0, 0, cv.width, cv.height); } x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; if (img) { var pad = opts.pad ? Math.floor(cv.width * 0.1) : 0; x.drawImage(img, pad, pad, cv.width - 2 * pad, cv.height - 2 * pad); } return cv; }
  function drawText(text, size, bg, fg, w, h) { var cv = document.createElement('canvas'); cv.width = w || size; cv.height = h || size; var x = cv.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; var label = (text || 'M').toUpperCase().slice(0, 2); x.font = '700 ' + Math.floor(cv.height * 0.52) + 'px Arial,Helvetica,sans-serif'; x.fillText(label, cv.width / 2, cv.height / 2 + 2); return cv; }
  function drawEmoji(emoji, size, bg, w, h) { var cv = document.createElement('canvas'); cv.width = w || size; cv.height = h || size; var x = cv.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = Math.floor(cv.height * 0.68) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.fillText(emoji || '⭐', cv.width / 2, cv.height / 2 + 2); return cv; }
  function loadImage(file) { return new Promise(function (res, rej) { var url = URL.createObjectURL(file); var img = new Image(); img.onload = function () { res(img); }; img.onerror = rej; img.src = url; }); }
  async function sourceCanvas(size, opts) {
    opts = opts || {}; var mode = ($('mode') || {}).value || app.getAttribute('data-mode') || 'image';
    var bg = ($('bg') || {}).value || '#4f46e5', fg = ($('fg') || {}).value || '#ffffff';
    if (mode === 'text') return drawText(($('textin') || {}).value || 'M', size, bg, fg);
    if (mode === 'emoji') return drawEmoji(($('emojiin') || {}).value || '⭐', size, bg);
    var f = state.files[0]; if (!f) return null;
    var img = await loadImage(f); return drawTo(img, size, { bg: opts.transparent ? null : '#ffffff', pad: opts.pad });
  }
  async function buildPack() {
    showErr(''); showMsg('');
    var mode = ($('mode') || {}).value || app.getAttribute('data-mode') || 'image';
    if (mode === 'image' && !state.files.length) { showErr('Choose an image first, or switch to Text or Emoji mode.'); return null; }
    var bySize = {}, files = [];
    for (var i = 0; i < C.PACK.length; i++) { var p = C.PACK[i]; var cv = await sourceCanvas(p.size); var bytes = await canvasPng(cv); bySize[p.size] = bytes; files.push({ name: p.name, data: bytes }); }
    var ico = C.buildICO({ 16: bySize[16], 32: bySize[32], 48: bySize[48] });
    var siteName = (($('sitename') || {}).value || 'My Site').trim() || 'My Site';
    var manifest = C.buildManifest({ name: siteName, bg: '#ffffff', theme: ($('bg') || {}).value || '#4f46e5' });
    var snippet = C.htmlSnippet({ theme: ($('bg') || {}).value || '#4f46e5' });
    files.unshift({ name: 'favicon.ico', data: ico });
    files.push({ name: 'site.webmanifest', data: new TextEncoder().encode(manifest) });
    state.pack = { files: files, ico: ico, bySize: bySize, manifest: manifest, snippet: snippet };
    if (preview) { preview.src = URL.createObjectURL(new Blob([bySize[512]], { type: 'image/png' })); preview.hidden = false; }
    if ($('snippet')) $('snippet').value = snippet;
    renderResults(); showMsg('Pack ready: ' + files.length + ' files. Download the ZIP or pick individual files below.');
    fnlComplete('Your favicon pack is ready.', isPro());
    return state.pack;
  }
  function renderResults() {
    if (!results || !state.pack) return; results.innerHTML = '';
    state.pack.files.forEach(function (f) { var b = document.createElement('button'); b.className = 'btn sm2'; b.textContent = 'Download ' + f.name; b.setAttribute('data-file', f.name); b.addEventListener('click', function () { dl(f.name, f.data); }); results.appendChild(b); });
    var st = document.createElement('p'); st.className = 'small'; st.id = 'pro-state'; st.textContent = isPro() ? 'Pro is active in this browser.' : 'Free pack. Pro adds batch variants, SVG export, dark-mode and maskable variants, and the social image set.'; results.appendChild(st);
  }
  async function downloadZip() { var pack = state.pack || await buildPack(); if (!pack) return; dl('favicon-pack.zip', C.zipStore(pack.files), 'application/zip'); }
  async function proBatch() {
    if (!isPro()) return proGate('Batch variant packs');
    if (state.files.length < 2) { showErr('Batch mode needs at least 2 images chosen in Image mode.'); return; }
    var all = [];
    for (var fi = 0; fi < state.files.length; fi++) { var img = await loadImage(state.files[fi]); var base = state.files[fi].name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || ('logo-' + fi);
      for (var i = 0; i < C.PACK.length; i++) { var p = C.PACK[i]; all.push({ name: base + '/' + p.name, data: await canvasPng(drawTo(img, p.size, { bg: '#ffffff' })) }); }
      var b48 = await canvasPng(drawTo(img, 48, { bg: '#ffffff' })), b32 = await canvasPng(drawTo(img, 32, { bg: '#ffffff' })), b16 = await canvasPng(drawTo(img, 16, { bg: '#ffffff' }));
      all.push({ name: base + '/favicon.ico', data: C.buildICO({ 16: b16, 32: b32, 48: b48 }) }); }
    dl('favicon-batch.zip', C.zipStore(all), 'application/zip'); showMsg('Batch ZIP ready: ' + state.files.length + ' logos, ' + all.length + ' files.');
  }
  async function proSvg() {
    if (!isPro()) return proGate('SVG export');
    var mode = ($('mode') || {}).value || 'text'; var svg;
    if (mode === 'emoji') svg = C.svgForEmoji(($('emojiin') || {}).value || '⭐', { bg: ($('bg') || {}).value });
    else svg = C.svgForText((($('textin') || {}).value || 'M'), { bg: ($('bg') || {}).value, fg: ($('fg') || {}).value });
    dl('favicon.svg', new TextEncoder().encode(svg), 'image/svg+xml'); showMsg('SVG saved. For image-mode logos, SVG export traces the text/emoji artwork; uploaded photos stay raster, which is the right format for a favicon.');
  }
  async function proVariants() {
    if (!isPro()) return proGate('Dark-mode and maskable variants');
    var files = [];
    var dark = await sourceCanvas(512, {}); if (!dark) { showErr('Build a pack first (choose an image, text or emoji).'); return; }
    var darkCv = document.createElement('canvas'); darkCv.width = 512; darkCv.height = 512; var dx = darkCv.getContext('2d'); dx.fillStyle = '#111827'; dx.fillRect(0, 0, 512, 512); dx.drawImage(dark, 0, 0);
    files.push({ name: 'android-chrome-512-dark.png', data: await canvasPng(darkCv) });
    var maskSrc = await sourceCanvas(512, {}); var maskCv = drawTo(null, 512, { bg: '#ffffff' }); var mx = maskCv.getContext('2d'); mx.drawImage(maskSrc, 51, 51, 410, 410);
    files.push({ name: 'maskable-512x512.png', data: await canvasPng(maskCv) });
    files.push({ name: 'site.webmanifest', data: new TextEncoder().encode(C.buildManifest({ name: (($('sitename') || {}).value || 'My Site'), bg: '#ffffff', theme: '#111827', maskable: true })) });
    dl('favicon-variants.zip', C.zipStore(files), 'application/zip'); showMsg('Variant ZIP ready: dark-mode 512, maskable 512, and a manifest that lists the maskable icon.');
  }
  async function proSocial() {
    if (!isPro()) return proGate('The social image set');
    var files = [];
    for (var i = 0; i < C.SOCIAL.length; i++) { var s = C.SOCIAL[i]; var cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h; var x = cv.getContext('2d'); var bg = ($('bg') || {}).value || '#4f46e5'; x.fillStyle = bg; x.fillRect(0, 0, s.w, s.h);
      var mode = ($('mode') || {}).value || 'image';
      if (mode === 'image' && state.files.length) { var img = await loadImage(state.files[0]); var side = Math.floor(s.h * 0.72); x.drawImage(img, Math.floor((s.w - side) / 2), Math.floor((s.h - side) / 2), side, side); }
      else if (mode === 'emoji') { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = Math.floor(s.h * 0.6) + 'px "Segoe UI Emoji","Apple Color Emoji",sans-serif'; x.fillText(($('emojiin') || {}).value || '⭐', s.w / 2, s.h / 2); }
      else { x.fillStyle = ($('fg') || {}).value || '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + Math.floor(s.h * 0.5) + 'px Arial,sans-serif'; x.fillText((($('textin') || {}).value || 'M').toUpperCase().slice(0, 2), s.w / 2, s.h / 2); }
      files.push({ name: s.name, data: await canvasPng(cv) }); }
    dl('social-images.zip', C.zipStore(files), 'application/zip'); showMsg('Social set ready: OG image 1200x630, Twitter card 1200x600, square 1080x1080.');
  }
  function wire() {
    var fileEl = $('file'), modeEl = $('mode');
    if (fileEl) fileEl.addEventListener('change', function () { state.files = Array.prototype.slice.call(fileEl.files || []); showMsg(state.files.length ? state.files.length + ' image(s) chosen.' : ''); });
    if (modeEl) { var preset = app.getAttribute('data-mode'); if (preset) modeEl.value = preset; var sync = function () { var m = modeEl.value; if ($('row-image')) $('row-image').hidden = m !== 'image'; if ($('row-text')) $('row-text').hidden = m !== 'text'; if ($('row-emoji')) $('row-emoji').hidden = m !== 'emoji'; }; modeEl.addEventListener('change', sync); sync(); }
    document.querySelectorAll('[data-act]').forEach(function (b) { b.addEventListener('click', function () { var a = b.getAttribute('data-act'); if (a === 'generate') buildPack(); else if (a === 'zip') downloadZip(); else if (a === 'batch') proBatch(); else if (a === 'svg') proSvg(); else if (a === 'variants') proVariants(); else if (a === 'social') proSocial(); else if (a === 'copy') { var s = $('snippet'); if (s) { s.select(); if (navigator.clipboard) navigator.clipboard.writeText(s.value); showMsg('HTML snippet copied.'); } } }); });
    var ps = $('pro-state'); if (ps) ps.textContent = isPro() ? 'Pro is active in this browser.' : '';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
