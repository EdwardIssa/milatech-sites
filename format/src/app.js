// Mila Format UI wiring. All tool operations run locally via window.MilaCore. Zero network calls.
(function () {
  var C = window.MilaCore; if (!C) return;
  var app = document.getElementById('app'); if (!app) return;
  var mode = app.getAttribute('data-mode') || 'json-format';
  var inp = document.getElementById('in'), out = document.getElementById('out'), err = document.getElementById('err');
  var tree = document.getElementById('tree');
  function isPro() { try { return !!localStorage.getItem((window.LS_PREFIX || 'mf') + '_pro_key'); } catch (e) { return false; } }
  /* Buyer-source capture (2026-12-18): first-touch referrer HOST + utm_* from the landing
     URL, plus a random per-session id, kept in sessionStorage only (no cookie, no IP,
     no full referrer URL). session_id rides to Stripe as client_reference_id via /buy. */
  var mtSrc = (function(){
    var out = { referrer_host: null, utm_source: null, utm_medium: null, utm_campaign: null, session_id: null };
    try {
      var ss = window.sessionStorage;
      var sid = null;
      try { sid = ss.getItem('mt_sid'); } catch (_) {}
      if (!sid || !/^[A-Za-z0-9_-]{8,80}$/.test(sid) || sid.indexOf('fmt_') !== 0) {
        var hex = '';
        if (window.crypto && crypto.getRandomValues) { var b = new Uint8Array(16); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2); }
        else { for (var j = 0; j < 32; j++) hex += '0123456789abcdef'[Math.floor(Math.random() * 16)]; }
        sid = 'fmt_' + hex;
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

  /* Completion-moment Pro panel (2026-12-18): shown after the free output is delivered,
     unlocks verbatim from /pro, suppressed for Pro users. */
  var fnlPanel = document.createElement('div');
  fnlPanel.className = 'fnl-panel'; fnlPanel.hidden = true; fnlPanel.setAttribute('role', 'status');
  fnlPanel.innerHTML = '<button type="button" class="fnl-x" aria-label="Close">&times;</button>' +
    '<p class="fnl-title">Your output is ready.</p>' +
    '<p class="fnl-sub">Mila Format Pro adds:</p>' +
    '<ul class="ticks fnl-list"><li>Batch files: format or convert many files in one pass</li><li>Conversions pack: JSON to CSV, YAML, TypeScript types and SQL inserts</li><li>JSON Schema generation from any JSON document</li><li>Large files: no practical size cap on inputs</li><li>No ads on any page</li></ul>' +
    '<p class="fnl-price">Pro is a one-time $9.</p>' +
    '<div class="fnl-row"><a class="btn primary fnl-buy" href="/buy">Get Pro</a><button type="button" class="btn fnl-again">Make another</button></div>';
  if (app.parentNode) app.parentNode.insertBefore(fnlPanel, app.nextSibling);
  fnlPanel.querySelector('.fnl-x').addEventListener('click', function(){ fnlPanel.hidden = true; });
  fnlPanel.querySelector('.fnl-again').addEventListener('click', function(){ fnlPanel.hidden = true; window.scrollTo({ top: app.offsetTop - 70, behavior: 'smooth' }); if (inp) inp.focus(); });
  function fnlComplete(){
    mtrack('tool_completed');
    if (isPro()) return;
    fnlPanel.hidden = false;
    fnlProViewed();
    try { fnlPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
  }

  app.addEventListener('input', fnlStart);
  app.addEventListener('change', fnlStart);

  function showErr(e) { if (!err) return; if (!e) { err.textContent = ''; err.hidden = true; return; } err.hidden = false; err.textContent = 'Error: ' + (e.message || e) + (e.line ? ' (line ' + e.line + ', column ' + e.col + ')' : ''); }
  function setOut(v) { if (out) out.value = v; }
  function indentVal() { var s = document.getElementById('indent'); if (!s) return 2; return s.value === 'tab' ? 'tab' : Number(s.value); }
  function run(action) {
    if (!inp) return; var text = inp.value; showErr(null);
    try {
      if (mode === 'json-format') {
        if (action === 'minify') setOut(C.minifyJson(text));
        else if (action === 'tree') { setOut(C.formatJson(text, indentVal())); if (tree) { tree.hidden = false; tree.textContent = C.treeText(JSON.parse(text)); } }
        else setOut(C.formatJson(text, indentVal()));
      } else if (mode === 'json-validate') {
        var r = C.validateJson(text);
        if (r.valid) { setOut('Valid JSON'); showErr(null); if (err) { err.hidden = false; err.textContent = 'Valid JSON. No errors found.'; } }
        else { setOut(''); showErr(r.error); }
      } else if (mode === 'json-minify') setOut(C.minifyJson(text));
      else if (mode === 'xml') setOut(action === 'minify' ? C.minifyXml(text) : C.formatXml(text));
      else if (mode === 'sql') setOut(C.formatSql(text));
      else if (mode === 'yaml2json') setOut(C.yamlToJson(text, 2));
      else if (mode === 'json2yaml') setOut(C.jsonToYaml(text));
      else if (mode === 'b64') setOut(action === 'decode' ? C.base64Decode(text) : C.base64Encode(text));
      else if (mode === 'url') setOut(action === 'decode' ? C.urlDecode(text) : C.urlEncode(text));
      else if (mode === 'csv') setOut(C.jsonToCsv(text));
      else if (mode === 'convert') {
        if (!isPro()) { showErr('Pro feature. Activate Pro to use the conversions pack.'); return; }
        var kind = (document.getElementById('conv') || {}).value || 'csv';
        if (kind === 'csv') setOut(C.jsonToCsv(text)); else if (kind === 'yaml') setOut(C.jsonToYaml(text));
        else if (kind === 'ts') setOut(C.jsonToTs(text)); else if (kind === 'sql') setOut(C.jsonToSql(text));
        else if (kind === 'schema') setOut(C.jsonSchema(text));
      }
    } catch (e) { showErr(e); return; } if (out && out.value) fnlComplete();
  }
  app.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]'); if (!b) return;
    var act = b.getAttribute('data-act'); fnlStart();
    if (act === 'copy') { if (out) { out.select(); if (navigator.clipboard) navigator.clipboard.writeText(out.value); else document.execCommand('copy'); if (out.value) fnlComplete(); } return; }
    if (act === 'download') { var blob = new Blob([out ? out.value : ''], { type: 'text/plain' }); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mila-format-output.txt'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); if (out && out.value) fnlComplete(); return; }
    if (act === 'clear') { if (inp) inp.value = ''; setOut(''); showErr(null); return; }
    if (act === 'batch') {
      if (!isPro()) { showErr('Batch files are a Pro feature. Activate Pro to process multiple files at once.'); return; }
      var f = document.getElementById('files'); if (f && f.files && f.files.length) { var done = 0, results = []; Array.prototype.forEach.call(f.files, function (file) { file.text().then(function (t) { try { results.push('--- ' + file.name + ' ---\n' + C.formatJson(t, indentVal())); } catch (e) { results.push('--- ' + file.name + ' ---\nError: ' + e.message); } if (++done === f.files.length) setOut(results.join('\n')); fnlComplete(); }); }); }
      return;
    }
    run(act);
  });
  var proTag = document.getElementById('pro-state'); if (proTag) proTag.textContent = isPro() ? 'Pro is active in this browser.' : 'Free mode. Pro unlocks batch files, the conversions pack, schema generation and large files.';
})();
