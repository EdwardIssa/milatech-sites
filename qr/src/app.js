// Mila QR UI wiring. All generation runs locally via window.MilaCore. Zero network calls.
(function () {
  var C = window.MilaCore; if (!C) return;
  var app = document.getElementById('app'); if (!app) return;
  var P = window.LS_PREFIX || 'mqr';
  function $(id) { return document.getElementById(id); }
  var err = $('err'), msg = $('msg'), canvas = $('qr-canvas'), payloadEl = $('payload');
  var state = { qr: null, payload: '' };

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
      if (!sid || !/^[A-Za-z0-9_-]{8,80}$/.test(sid) || sid.indexOf('qr_') !== 0) {
        var hex = '';
        if (window.crypto && crypto.getRandomValues) { var b = new Uint8Array(16); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2); }
        else { for (var j = 0; j < 32; j++) hex += '0123456789abcdef'[Math.floor(Math.random() * 16)]; }
        sid = 'qr_' + hex;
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
    '<p class="fnl-title">Your QR code is ready.</p>' +
    '<p class="fnl-sub">Mila QR Pro adds:</p>' +
    '<ul class="ticks fnl-list"><li>Wi-Fi QR codes: guests scan and join, no password typing</li><li>vCard contact QR codes with phone, email, company and address</li><li>Email, SMS and tap-to-call QR codes</li><li>Custom code and background colors</li><li>High-resolution PNG up to 2048 px for print</li><li>SVG vector export that scales to any size</li><li>No ads</li></ul>' +
    '<p class="fnl-price">Pro is a one-time $9.</p>' +
    '<div class="fnl-row"><a class="btn primary fnl-buy" href="/buy">Get Pro</a><button type="button" class="btn fnl-again">Make another</button></div>';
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
  function showErr(t) { if (err) { err.hidden = !t; err.textContent = t || ''; } }
  function showMsg(t) { if (msg) { msg.hidden = !t; msg.textContent = t || ''; } }
  function proGate(what) { showErr(what + ' is a Pro feature. Pro is a one-time $9 payment: Wi-Fi, vCard, email, SMS and phone QR codes, custom colors, high-resolution PNG and SVG export. See the Pro page to upgrade, then activate your key.'); }
  function dl(name, bytes, type) { var b = bytes instanceof Blob ? bytes : new Blob([bytes], { type: type || 'application/octet-stream' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400); }
  function val(id) { var e = $(id); return e ? e.value : ''; }
  function type() { var t = ($('type') || {}).value || app.getAttribute('data-mode') || 'url'; return C.PAYLOAD_BUILDERS[t] ? t : 'url'; }
  function isProType(t) { return C.PRO_TYPES.indexOf(t) >= 0; }
  function colors() { return { fg: C.normalizeColor(val('fg'), '#000000'), bg: C.normalizeColor(val('bg'), '#ffffff') }; }
  function colorsCustom() { var c = colors(); return c.fg !== '#000000' || c.bg !== '#ffffff'; }
  function readPayload() {
    var t = type();
    if (t === 'url') return C.buildUrlPayload(val('url'));
    if (t === 'text') return C.buildTextPayload(val('text'));
    if (t === 'wifi') return C.buildWifiPayload({ ssid: val('w-ssid'), password: val('w-pass'), security: val('w-sec'), hidden: ($('w-hidden') || {}).checked });
    if (t === 'vcard') return C.buildVCardPayload({ firstName: val('vc-first'), lastName: val('vc-last'), org: val('vc-org'), title: val('vc-title'), phone: val('vc-phone'), email: val('vc-email'), url: val('vc-url'), street: val('vc-street'), city: val('vc-city'), region: val('vc-region'), zip: val('vc-zip'), country: val('vc-country') });
    if (t === 'email') return C.buildEmailPayload({ to: val('em-to'), subject: val('em-subject'), body: val('em-body') });
    if (t === 'sms') return C.buildSmsPayload({ phone: val('sms-phone'), message: val('sms-msg') });
    if (t === 'phone') return C.buildPhonePayload({ phone: val('tel-phone') });
    return '';
  }
  function drawToCanvas(cv, qr, px, c) {
    var border = 4, n = qr.size + border * 2, scale = Math.max(1, Math.floor(px / n)), dim = scale * n;
    cv.width = dim; cv.height = dim;
    var x = cv.getContext('2d');
    x.fillStyle = c.bg; x.fillRect(0, 0, dim, dim);
    x.fillStyle = c.fg;
    for (var yy = 0; yy < qr.size; yy++) for (var xx = 0; xx < qr.size; xx++) if (qr.modules[yy][xx]) x.fillRect((xx + border) * scale, (yy + border) * scale, scale, scale);
    return dim;
  }
  function render() {
    showErr('');
    var t = type();
    if (isProType(t) && !isPro()) { state.qr = null; if (canvas) canvas.hidden = true; if (payloadEl) payloadEl.textContent = ''; proGate(t === 'wifi' ? 'Wi-Fi QR codes' : t === 'vcard' ? 'vCard contact QR codes' : t === 'email' ? 'Email QR codes' : t === 'sms' ? 'SMS QR codes' : 'Phone QR codes'); return; }
    var p;
    try { p = readPayload(); } catch (e) { state.qr = null; if (canvas) canvas.hidden = true; if (payloadEl) payloadEl.textContent = ''; showErr(e.message); return; }
    var qr;
    try { qr = C.encodeQr(p, 'M'); } catch (e) { state.qr = null; if (canvas) canvas.hidden = true; showErr(e.message); return; }
    state.qr = qr; state.payload = p;
    if (payloadEl) payloadEl.textContent = p;
    if (canvas) { canvas.hidden = false; drawToCanvas(canvas, qr, 440, colors()); }
  }
  function downloadPng() {
    showErr(''); showMsg('');
    var t = type();
    if (isProType(t) && !isPro()) return proGate('That QR type');
    if (!state.qr) { render(); if (!state.qr) { if (!err.textContent) showErr('Enter something to encode first.'); return; } }
    if (colorsCustom() && !isPro()) return proGate('Custom colors');
    var px = parseInt(val('size') || '512', 10);
    if (px > 512 && !isPro()) return proGate('High-resolution PNG');
    var cv = document.createElement('canvas');
    drawToCanvas(cv, state.qr, px, colors());
    cv.toBlob(function (b) { if (b) { dl('mila-qr.png', b, 'image/png'); showMsg('PNG saved at ' + cv.width + ' x ' + cv.height + '.'); fnlComplete(); } }, 'image/png');
  }
  function downloadSvg() {
    showErr(''); showMsg('');
    if (!isPro()) return proGate('SVG export');
    if (!state.qr) { render(); if (!state.qr) { showErr('Enter something to encode first.'); return; } }
    var c = colors();
    dl('mila-qr.svg', new TextEncoder().encode(C.qrToSvg(state.qr, { fg: c.fg, bg: c.bg })), 'image/svg+xml');
    showMsg('SVG saved. It scales to any print size without blurring.'); fnlComplete();
  }
  function syncType() {
    var t = type();
    ['url', 'text', 'wifi', 'vcard', 'email', 'sms', 'phone'].forEach(function (k) { var r = $('row-' + k); if (r) r.hidden = k !== t; });
    render();
  }
  function wire() {
    var typeEl = $('type');
    if (typeEl) { var preset = app.getAttribute('data-mode'); if (preset && C.PAYLOAD_BUILDERS[preset]) typeEl.value = preset; typeEl.addEventListener('change', syncType); }
    app.querySelectorAll('input, textarea, select').forEach(function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
    document.querySelectorAll('[data-act]').forEach(function (b) { b.addEventListener('click', function () { var a = b.getAttribute('data-act'); if (a === 'png') downloadPng(); else if (a === 'svg') downloadSvg(); }); });
    var ps = $('pro-state'); if (ps) ps.textContent = isPro() ? 'Pro is active in this browser.' : 'Free: URL and text QR codes with a standard PNG. Pro adds Wi-Fi, vCard, email, SMS and phone codes, custom colors, high-resolution PNG and SVG.';
    syncType();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
