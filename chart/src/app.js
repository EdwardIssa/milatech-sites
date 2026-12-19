// Mila Chart UI wiring. Data and settings live in localStorage on this
// device only; charts are drawn locally and downloads are generated
// locally. Pro is unlocked by a license key (see /activate).
(function () {
  var C = window.MilaCore; if (!C) return;
  var app = document.getElementById('app'); if (!app) return;
  var P = window.LS_PREFIX || 'mch';
  function $(id) { return document.getElementById(id); }
  var err = $('err'), msg = $('msg'), counts = $('counts'), cv = $('cv');
  var W = C.BASE_W, H = C.BASE_H;

  var PRESETS = {
    sales: { type: 'bar', title: 'Monthly sales', data: 'Month,Sales\nJan,120\nFeb,190\nMar,150\nApr,220\nMay,260\nJun,240' },
    bar: { type: 'bar', title: 'Units sold', data: 'Product,Units sold\nApples,320\nOranges,210\nPears,145\nGrapes,265\nPlums,180' },
    line: { type: 'line', title: 'Weekly visitors', data: 'Week,Visitors\nWeek 1,120\nWeek 2,185\nWeek 3,160\nWeek 4,240\nWeek 5,275\nWeek 6,230' },
    pie: { type: 'pie', title: 'Monthly expenses', data: 'Expense,Amount\nRent,1200\nFood,650\nTransport,240\nFun,180\nOther,150' }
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
      if (!sid || !/^[A-Za-z0-9_-]{8,80}$/.test(sid) || sid.indexOf('cht_') !== 0) {
        var hex = '';
        if (window.crypto && crypto.getRandomValues) { var b = new Uint8Array(16); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2); }
        else { for (var j = 0; j < 32; j++) hex += '0123456789abcdef'[Math.floor(Math.random() * 16)]; }
        sid = 'cht_' + hex;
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
    '<p class="fnl-title">Your chart is ready.</p>' +
    '<p class="fnl-sub">Mila Chart Pro adds:</p>' +
    '<ul class="ticks fnl-list"><li>Doughnut charts, plus bar, line and pie</li><li>Up to 6 datasets per chart (free stops at 1)</li><li>Import data from CSV files</li><li>Custom dataset colors and all four color themes</li><li>Large 2x and print-size 3x PNG downloads, plus SVG export</li><li>No ads</li></ul>' +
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
  function showErr(t) { if (err) { err.hidden = !t; err.textContent = t || ''; if (!t) err.removeAttribute('data-src'); } }
  function showMsg(t) { if (msg) { msg.hidden = !t; msg.textContent = t || ''; } }
  function proGate(what) { showErr(what + ' is a Pro feature. Pro is a one-time $9 payment: doughnut charts, up to 6 datasets, CSV file import, custom colors and themes, large PNG downloads and SVG export. See the Pro page to upgrade, then activate your key here.'); if (err) err.setAttribute('data-src', 'gate'); }
  function dl(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400); }
  function slug(s) { return (s || 'chart').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'chart'; }

  // ---------- state ----------
  var state = { type: 'bar', title: '', theme: C.DEFAULT_THEME, legend: true, names: {}, colors: {} };
  function loadState() {
    var preset = PRESETS[app.getAttribute('data-preset')] || PRESETS.sales;
    var savedData = null, savedUi = null;
    try { savedData = localStorage.getItem(P + '_data'); savedUi = JSON.parse(localStorage.getItem(P + '_ui') || 'null'); } catch (e) {}
    $('data').value = savedData != null ? savedData : preset.data;
    state.type = preset.type; state.title = preset.title;
    if (savedUi) {
      if (C.CHART_TYPES.includes(savedUi.type)) state.type = savedUi.type;
      if (typeof savedUi.title === 'string') state.title = savedUi.title;
      if (C.THEMES[savedUi.theme]) state.theme = savedUi.theme;
      state.legend = savedUi.legend !== false;
      state.names = savedUi.names || {}; state.colors = savedUi.colors || {};
    }
    if (!isPro()) { if (state.type === 'doughnut') state.type = 'bar'; state.theme = C.DEFAULT_THEME; }
    $('title').value = state.title;
    $('theme').value = state.theme;
    $('legend').checked = state.legend;
  }
  function saveState() {
    try {
      localStorage.setItem(P + '_data', $('data').value);
      localStorage.setItem(P + '_ui', JSON.stringify(state));
    } catch (e) {}
  }
  function currentSpec() {
    var parsed = C.parseTable($('data').value);
    var spec = C.createSpec();
    spec.title = state.title; spec.type = state.type; spec.theme = state.theme; spec.legend = state.legend;
    spec.labels = parsed.labels;
    spec.datasets = parsed.datasets.map(function (d, i) {
      return { name: state.names[i] != null ? state.names[i] : d.name, color: state.colors[i] || null, values: d.values };
    });
    if (!isPro()) spec.datasets = spec.datasets.slice(0, C.FREE_MAX_DATASETS);
    return spec;
  }

  // ---------- render ----------
  function render() {
    var spec = currentSpec();
    var ctx = cv.getContext('2d');
    C.drawChart(ctx, spec, W, H);
    var probs = C.validateSpec(spec);
    if (probs.length) { err.setAttribute('data-src', 'data'); showErr(probs[0]); }
    else if (err.getAttribute('data-src') !== 'gate') showErr('');
    var f = C.featuresFor(isPro());
    counts.textContent = spec.labels.length + ' categories · ' + spec.datasets.length + ' dataset' + (spec.datasets.length === 1 ? '' : 's') + ' · ' + spec.type + ' chart' + (isPro() ? ' · Pro' : ' · Free plan: bar, line and pie, 1 dataset, standard PNG');
    renderDatasets(spec);
    document.querySelectorAll('#types button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === state.type); });
    saveState();
    return spec;
  }
  function renderDatasets(spec) {
    var box = $('datasets'); if (!box) return;
    var parsed = C.parseTable($('data').value);
    box.innerHTML = '';
    parsed.datasets.forEach(function (d, i) {
      var row = document.createElement('div'); row.className = 'dsrow';
      var sw = document.createElement('span'); sw.className = 'swatch'; sw.style.background = C.datasetColor(spec, Math.min(i, spec.datasets.length - 1)); row.appendChild(sw);
      var nm = document.createElement('input'); nm.type = 'text'; nm.value = state.names[i] != null ? state.names[i] : d.name; nm.maxLength = 40; nm.title = 'Dataset name'; nm.setAttribute('aria-label', 'Dataset name');
      nm.addEventListener('change', function () { state.names[i] = nm.value.trim() || d.name; render(); });
      row.appendChild(nm);
      var col = document.createElement('input'); col.type = 'color'; col.value = C.normalizeColor(state.colors[i] || '') || C.datasetColor(spec, Math.min(i, spec.datasets.length - 1)); col.title = 'Dataset color (Pro)';
      col.addEventListener('input', function () {
        if (!isPro()) { proGate('Custom colors'); render(); return; }
        state.colors[i] = col.value; render();
      });
      row.appendChild(col);
      box.appendChild(row);
    });
    if (!parsed.datasets.length) box.innerHTML = '<p class="small">Datasets appear here once your data has numbers.</p>';
  }

  // ---------- exports ----------
  function exportPng() {
    var scale = Number($('scale').value || 1);
    if (scale > 1 && !isPro()) { proGate('Large PNG downloads'); $('scale').value = '1'; return; }
    var spec = render();
    var off = document.createElement('canvas');
    off.width = W * scale; off.height = H * scale;
    C.drawChart(off.getContext('2d'), spec, off.width, off.height);
    off.toBlob(function (b) { if (b) { dl(slug(spec.title) + '.png', b); fnlComplete(); } }, 'image/png');
  }
  function exportSvg() {
    if (!isPro()) { proGate('SVG export'); return; }
    var spec = render();
    var svg = C.buildSvg(spec, W, H);
    dl(slug(spec.title) + '.svg', new Blob([svg], { type: 'image/svg+xml' })); fnlComplete();
  }

  // ---------- wiring ----------
  function wire() {
    var data = $('data');
    var deb = null;
    data.addEventListener('input', function () { clearTimeout(deb); deb = setTimeout(render, 180); });
    $('title').addEventListener('input', function () { state.title = $('title').value; render(); });
    $('theme').addEventListener('change', function () {
      if (!isPro()) { proGate('Custom themes'); $('theme').value = C.DEFAULT_THEME; state.theme = C.DEFAULT_THEME; render(); return; }
      state.theme = $('theme').value; render();
    });
    $('legend').addEventListener('change', function () { state.legend = $('legend').checked; render(); });
    document.querySelectorAll('#types button').forEach(function (b) {
      b.addEventListener('click', function () { fnlStart();
        var t = b.getAttribute('data-t');
        if (!C.typeAllowed(t, isPro())) { proGate('Doughnut charts'); return; }
        state.type = t; showErr(''); render();
      });
    });
    var addBtn = $('addds');
    if (addBtn) addBtn.addEventListener('click', function () {
      if (!isPro()) { proGate('Multiple datasets'); return; }
      var parsed = C.parseTable(data.value);
      if (parsed.datasets.length >= C.MAX_DATASETS) { showErr('Up to ' + C.MAX_DATASETS + ' datasets per chart.'); return; }
      var delim = data.value.includes('\t') ? '\t' : ',';
      var lines = data.value.replace(/\s+$/, '').split('\n');
      var srows = C.splitRows(data.value);
      var headerish = srows.length > 1 && srows[0].slice(1).some(function (c) { return !C.isNumericCell(c); });
      lines = lines.map(function (ln, i) {
        if (i === 0 && headerish) return ln + delim + 'Series ' + (parsed.datasets.length + 1);
        return ln + delim + '0';
      });
      data.value = lines.join('\n');
      showErr(''); showMsg('Added a dataset column of zeros. Type over the zeros with your numbers.');
      render();
    });
    var csvBtn = $('csvbtn'), csvFile = $('csvfile');
    if (csvBtn && csvFile) {
      csvBtn.addEventListener('click', function () { if (!isPro()) { proGate('CSV file import'); return; } csvFile.click(); });
      csvFile.addEventListener('change', function () {
        var f = csvFile.files[0]; if (!f) return;
        f.text().then(function (text) {
          var t = C.parseTable(text);
          if (!t.labels.length) { showErr('No data rows found in that CSV.'); return; }
          data.value = text.replace(/\s+$/, '');
          state.names = {}; state.colors = {};
          showErr(''); showMsg('Imported ' + t.labels.length + ' rows from CSV.');
          render();
        }).catch(function () { showErr('Could not read that file.'); });
        csvFile.value = '';
      });
    }
    var sample = $('sample');
    if (sample) sample.addEventListener('click', function () {
      var kind = sample.getAttribute('data-kind');
      var p = PRESETS[kind] || PRESETS.sales;
      data.value = p.data; state.type = p.type; state.title = p.title; state.names = {}; state.colors = {};
      $('title').value = p.title;
      showErr(''); showMsg('Sample data loaded. Replace it with your own.');
      render();
    });
    $('pngbtn').addEventListener('click', exportPng);
    $('svgbtn').addEventListener('click', exportSvg);
  }

  // ---------- license: drop Pro if the key was revoked ----------
  var proKey = null;
  try { proKey = JSON.parse(localStorage.getItem(P + '_pro_key') || 'null'); } catch (e) {}
  if (proKey) {
    fetch('/api/license?key=' + encodeURIComponent(proKey)).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.valid === false) { try { localStorage.removeItem(P + '_pro_key'); } catch (e) {} location.reload(); }
    }).catch(function () {});
  }

  loadState(); wire(); render();
})();
