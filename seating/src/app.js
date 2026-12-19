// Mila Seating UI wiring. The chart lives in localStorage on this device only.
// Zero uploads: names and charts never leave the browser (exports are files
// generated locally). Pro is unlocked by a license key (see /activate).
(function () {
  var C = window.MilaCore; if (!C) return;
  var app = document.getElementById('app'); if (!app) return;
  var P = window.LS_PREFIX || 'mse';
  function $(id) { return document.getElementById(id); }
  var err = $('err'), msg = $('msg'), board = $('board'), pool = $('pool'), counts = $('counts');
  var selected = null; // guest id selected for click-to-place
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
      sid = 'seat_' + hex;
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
  fnlMakePanel(app, 'Mila Seating Pro adds:', '<li>Unlimited seats and tables in a chart (free stops at 30 seats)</li><li>Save and load as many charts as you need, stored in your browser</li><li>Import guest and student lists from CSV</li><li>PDF export of the full seat list</li><li>No ads</li>', 'Make another', function(){ window.scrollTo({ top: 0, behavior: 'smooth' }); var n = $('names'); if (n) n.focus(); });
  function proGate(what) { showErr(what + ' is a Pro feature. Pro is a one-time $9 payment: unlimited seats and tables, save and load multiple charts, CSV guest-list import, and PDF export. See the Pro page to upgrade, then activate your key here.'); }
  function dl(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400); }
  function slug(s) { return (s || 'seating-chart').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'seating-chart'; }

  // ---------- state ----------
  var chart = null;
  function presetChart(kind) {
    var c = C.createChart(kind === 'classroom' ? 'Classroom seating plan' : kind === 'wedding' ? 'Wedding seating chart' : kind === 'event' ? 'Event seating chart' : 'My seating chart');
    if (kind === 'classroom') { for (var i = 0; i < 6; i++) C.addTable(c, { shape: 'rect', seats: 5, label: 'Group ' + (i + 1), x: 22 + (i % 3) * 28, y: 26 + Math.floor(i / 3) * 44 }); }
    else if (kind === 'wedding') { for (var j = 0; j < 3; j++) C.addTable(c, { shape: 'round', seats: 10, label: 'Table ' + (j + 1), x: 24 + j * 26, y: 42 }); }
    else if (kind === 'event') { for (var k = 0; k < 3; k++) C.addTable(c, { shape: 'rect', seats: 10, label: 'Banquet ' + (k + 1), x: 50, y: 22 + k * 30 }); }
    else { C.addTable(c, { shape: 'round', seats: 8, label: 'Table 1', x: 32, y: 42 }); C.addTable(c, { shape: 'round', seats: 8, label: 'Table 2', x: 66, y: 42 }); }
    return c;
  }
  function load() {
    var saved = null;
    try { saved = localStorage.getItem(P + '_chart'); } catch (e) {}
    chart = saved ? C.deserialize(saved) : null;
    if (!chart) chart = presetChart(app.getAttribute('data-preset') || 'mixed');
    var ti = $('title'); if (ti) ti.value = chart.title;
  }
  function save() { try { localStorage.setItem(P + '_chart', C.serialize(chart)); } catch (e) {} }

  // ---------- render ----------
  function render() { renderBoard(); renderPool(); renderTables(); renderCounts(); renderPrint(); save(); }
  function renderCounts() {
    var total = C.totalSeats(chart), seated = C.seatedCount(chart), un = C.unseated(chart).length;
    counts.textContent = total + ' seats · ' + seated + ' seated · ' + un + ' waiting' + (isPro() ? ' · Pro' : ' · Free plan: up to ' + C.FREE_SEAT_LIMIT + ' seats, 1 chart');
  }
  function renderPool() {
    pool.innerHTML = '';
    var un = C.unseated(chart);
    if (!un.length) { pool.innerHTML = '<p class="small">Everyone is seated. Add names above, then drag them onto seats (or tap a name, then tap a seat).</p>'; }
    un.forEach(function (g) {
      var chip = document.createElement('span');
      chip.className = 'chip' + (selected === g.id ? ' sel' : '');
      chip.draggable = true; chip.dataset.guest = g.id;
      var nm = document.createElement('span'); nm.textContent = g.name; chip.appendChild(nm);
      var x = document.createElement('button'); x.className = 'chipx'; x.textContent = '×'; x.title = 'Remove ' + g.name;
      x.addEventListener('click', function (ev) { ev.stopPropagation(); C.removeGuest(chart, g.id); if (selected === g.id) selected = null; render(); });
      chip.appendChild(x);
      chip.addEventListener('click', function () { selected = selected === g.id ? null : g.id; renderPool(); renderBoard(); });
      chip.addEventListener('dragstart', function (ev) { ev.dataTransfer.setData('text/plain', g.id); ev.dataTransfer.effectAllowed = 'move'; });
      pool.appendChild(chip);
    });
  }
  function renderTables() {
    var list = $('tablelist'); if (!list) return;
    list.innerHTML = '';
    chart.tables.forEach(function (t) {
      var row = document.createElement('div'); row.className = 'trow';
      var lab = document.createElement('input'); lab.value = t.label; lab.maxLength = 40; lab.title = 'Table name';
      lab.addEventListener('change', function () { t.label = lab.value.trim() || t.label; renderBoard(); renderPrint(); save(); });
      var num = document.createElement('input'); num.type = 'number'; num.min = 1; num.max = C.MAX_SEATS_PER_TABLE; num.value = t.seats; num.title = 'Seats';
      num.addEventListener('change', function () {
        var want = C.clampSeats(num.value);
        if (!isPro() && C.totalSeats(chart) - t.seats + want > C.FREE_SEAT_LIMIT) { proGate('More than ' + C.FREE_SEAT_LIMIT + ' seats'); num.value = t.seats; return; }
        C.setTableSeats(chart, t.id, want); render();
      });
      var shp = document.createElement('span'); shp.className = 'small'; shp.textContent = t.shape === 'round' ? 'round' : 'rect.';
      var del = document.createElement('button'); del.className = 'btn sm2'; del.textContent = 'Remove';
      del.addEventListener('click', function () { C.removeTable(chart, t.id); render(); });
      row.appendChild(lab); row.appendChild(num); row.appendChild(shp); row.appendChild(del);
      list.appendChild(row);
    });
    if (!chart.tables.length) list.innerHTML = '<p class="small">No tables yet. Add one above.</p>';
  }
  function renderBoard() {
    board.innerHTML = '';
    chart.tables.forEach(function (t) {
      var el = document.createElement('div');
      el.className = 'table ' + t.shape; el.dataset.table = t.id;
      el.style.left = t.x + '%'; el.style.top = t.y + '%';
      var lab = document.createElement('div'); lab.className = 'tlabel'; lab.textContent = t.label; el.appendChild(lab);
      var sub = document.createElement('div'); sub.className = 'tsub'; sub.textContent = t.seats + ' seats'; el.appendChild(sub);
      C.seatPositions(t).forEach(function (pos) {
        var g = C.guestAt(chart, t.id, pos.i);
        var s = document.createElement('div');
        s.className = 'seat' + (g ? ' occ' : '') + (g && selected === g.id ? ' sel' : '');
        s.style.left = (pos.x * 100) + '%'; s.style.top = (pos.y * 100) + '%';
        s.dataset.table = t.id; s.dataset.seat = pos.i;
        s.title = g ? g.name + ' — drag to move, double-click to unseat' : 'Seat ' + (pos.i + 1) + ' — drop a name here';
        var tx = document.createElement('span'); tx.textContent = g ? g.name : String(pos.i + 1); s.appendChild(tx);
        if (g) {
          s.draggable = true;
          s.addEventListener('dragstart', function (ev) { ev.stopPropagation(); ev.dataTransfer.setData('text/plain', g.id); ev.dataTransfer.effectAllowed = 'move'; });
        }
        s.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (selected) { var gid = selected; selected = null; C.assignSeat(chart, gid, t.id, pos.i, true); render(); }
          else if (g) { selected = g.id; renderPool(); renderBoard(); }
        });
        s.addEventListener('dblclick', function (ev) { ev.stopPropagation(); if (g) { C.unassign(chart, g.id); if (selected === g.id) selected = null; render(); } });
        s.addEventListener('dragover', function (ev) { ev.preventDefault(); s.classList.add('over'); });
        s.addEventListener('dragleave', function () { s.classList.remove('over'); });
        s.addEventListener('drop', function (ev) {
          ev.preventDefault(); s.classList.remove('over');
          var gid = ev.dataTransfer.getData('text/plain');
          if (gid) { C.assignSeat(chart, gid, t.id, pos.i, true); selected = null; render(); }
        });
        el.appendChild(s);
      });
      el.addEventListener('pointerdown', function (ev) {
        if (ev.target !== el && ev.target !== lab && ev.target !== sub) return;
        var r = board.getBoundingClientRect(), sx = ev.clientX, sy = ev.clientY, ox = t.x, oy = t.y, moved = false;
        function mv(e2) {
          var dx = (e2.clientX - sx) / r.width * 100, dy = (e2.clientY - sy) / r.height * 100;
          if (Math.abs(dx) + Math.abs(dy) > 0.5) moved = true;
          t.x = Math.min(96, Math.max(4, ox + dx)); t.y = Math.min(94, Math.max(6, oy + dy));
          el.style.left = t.x + '%'; el.style.top = t.y + '%';
        }
        function up() {
          document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up);
          if (moved) save();
        }
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
      });
      board.appendChild(el);
    });
    if (!chart.tables.length) board.innerHTML = '<p class="boardempty">Add a table to start your chart.</p>';
  }
  function renderPrint() {
    var pa = $('printarea'); if (!pa) return;
    pa.innerHTML = '';
    var h = document.createElement('h1'); h.textContent = chart.title; pa.appendChild(h);
    C.summaryLines(chart).slice(1).forEach(function (l) {
      var p = document.createElement('p'); p.textContent = l || ' '; pa.appendChild(p);
    });
  }

  // ---------- exports ----------
  function drawChart(ctx, W, H) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1c1f26'; ctx.font = '700 44px system-ui, Arial'; ctx.textAlign = 'center';
    ctx.fillText(chart.title, W / 2, 70);
    var bx = 50, by = 110, bw = W - 100, bh = H - 260;
    chart.tables.forEach(function (t) {
      var cx = bx + t.x / 100 * bw, cy = by + t.y / 100 * bh;
      var tw = t.shape === 'round' ? 215 : 320, th = t.shape === 'round' ? 215 : 165;
      ctx.beginPath();
      if (t.shape === 'round') ctx.arc(cx, cy, tw / 2, 0, Math.PI * 2); else ctx.rect(cx - tw / 2, cy - th / 2, tw, th);
      ctx.fillStyle = '#eef0f7'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f46e5'; ctx.stroke();
      ctx.fillStyle = '#1c1f26'; ctx.font = '700 26px system-ui, Arial';
      ctx.fillText(t.label, cx, cy + 2);
      ctx.font = '20px system-ui, Arial'; ctx.fillStyle = '#555b6e';
      ctx.fillText(t.seats + ' seats', cx, cy + 30);
      C.seatPositions(t).forEach(function (pos) {
        var sx = cx + (pos.x - 0.5) * tw, sy = cy + (pos.y - 0.5) * th;
        var g = C.guestAt(chart, t.id, pos.i);
        ctx.beginPath(); ctx.arc(sx, sy, g ? 30 : 20, 0, Math.PI * 2);
        ctx.fillStyle = g ? '#4f46e5' : '#ffffff'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#4f46e5'; ctx.stroke();
        ctx.fillStyle = g ? '#ffffff' : '#555b6e'; ctx.font = (g ? '600 17px' : '15px') + ' system-ui, Arial';
        var label = g ? g.name : String(pos.i + 1);
        if (g && label.length > 12) label = label.slice(0, 11) + '…';
        ctx.fillText(label, sx, sy + 6);
      });
    });
    var un = C.unseated(chart);
    ctx.textAlign = 'left'; ctx.fillStyle = '#1c1f26'; ctx.font = '22px system-ui, Arial';
    ctx.fillText('Not seated yet: ' + (un.length ? un.map(function (g) { return g.name; }).join(', ') : 'none'), bx, H - 90);
    ctx.fillStyle = '#6b7184'; ctx.font = '18px system-ui, Arial';
    ctx.fillText('Made with Mila Seating — seating.milatech.tech', bx, H - 50);
  }
  function exportPng() {
    var cv = document.createElement('canvas'); cv.width = 1680; cv.height = 1240;
    drawChart(cv.getContext('2d'), cv.width, cv.height);
    cv.toBlob(function (b) { if (!b) return; dl(slug(chart.title) + '.png', b); fnlComplete('Your seating chart PNG is ready.', isPro()); }, 'image/png');
  }
  function exportPdf() {
    if (!isPro()) { proGate('PDF export'); return; }
    var bytes = C.buildPdf(C.summaryLines(chart), chart.title);
    dl(slug(chart.title) + '.pdf', new Blob([bytes], { type: 'application/pdf' }));
  }

  // ---------- library (Pro) ----------
  function library() { try { return JSON.parse(localStorage.getItem(P + '_library') || '{}'); } catch (e) { return {}; } }
  function renderLibrary() {
    var sel = $('libsel'); if (!sel) return;
    var lib = library();
    sel.innerHTML = '';
    var names = Object.keys(lib).sort();
    if (!names.length) { var o = document.createElement('option'); o.textContent = 'No saved charts'; o.value = ''; sel.appendChild(o); return; }
    names.forEach(function (nm) { var o = document.createElement('option'); o.value = nm; o.textContent = nm; sel.appendChild(o); });
  }

  // ---------- wiring ----------
  function wire() {
    var ti = $('title');
    if (ti) ti.addEventListener('change', function () { chart.title = ti.value.trim() || chart.title; renderPrint(); save(); });
    var addBtn = $('addtable');
    if (addBtn) addBtn.addEventListener('click', function () {
      var shape = $('tshape').value, seats = C.clampSeats($('tseats').value);
      if (!C.seatLimitOk(chart, isPro(), seats)) { proGate('More than ' + C.FREE_SEAT_LIMIT + ' seats in one chart'); return; }
      showErr('');
      var label = ($('tlabel').value || '').trim();
      C.addTable(chart, { shape: shape, seats: seats, label: label || undefined });
      $('tlabel').value = '';
      render();
    });
    var an = $('addnames');
    if (an) an.addEventListener('click', function () {
      var names = C.parseNameList($('names').value);
      if (!names.length) { showErr('Type or paste at least one name (one per line).'); return; }
      var added = C.addGuests(chart, names);
      $('names').value = '';
      showErr(''); showMsg('Added ' + added + ' name' + (added === 1 ? '' : 's') + '. Drag them onto seats, or use Auto-seat.');
      render();
    });
    var csvBtn = $('csvbtn'), csvFile = $('csvfile');
    if (csvBtn && csvFile) {
      csvBtn.addEventListener('click', function () { if (!isPro()) { proGate('CSV guest-list import'); return; } csvFile.click(); });
      csvFile.addEventListener('change', function () {
        var f = csvFile.files[0]; if (!f) return;
        f.text().then(function (text) {
          var names = C.parseCSV(text);
          if (!names.length) { showErr('No names found in that CSV. Put one name per row, or a column headed Name.'); return; }
          var added = C.addGuests(chart, names);
          showErr(''); showMsg('Imported ' + added + ' names from CSV.');
          render();
        }).catch(function () { showErr('Could not read that file.'); });
        csvFile.value = '';
      });
    }
    var aa = $('autoassign');
    if (aa) aa.addEventListener('click', function () { var n = C.autoAssign(chart); showMsg(n ? 'Seated ' + n + ' more guest' + (n === 1 ? '' : 's') + '.' : 'No free seats left for the waiting list.'); showErr(''); render(); });
    var cs = $('clearseats');
    if (cs) cs.addEventListener('click', function () { C.clearAssignments(chart); selected = null; render(); });
    var nc = $('newchart');
    if (nc) nc.addEventListener('click', function () { chart = C.createChart('My seating chart'); selected = null; var t2 = $('title'); if (t2) t2.value = chart.title; showMsg('Started a new, empty chart.'); render(); });
    var sv = $('savechart');
    if (sv) sv.addEventListener('click', function () {
      if (!isPro()) { proGate('Saving multiple charts'); return; }
      var nm = ($('libname').value || '').trim() || chart.title;
      var lib = library(); lib[nm] = C.serialize(chart);
      try { localStorage.setItem(P + '_library', JSON.stringify(lib)); } catch (e) {}
      renderLibrary(); showMsg('Saved "' + nm + '" in this browser.');
    });
    var ld = $('loadchart');
    if (ld) ld.addEventListener('click', function () {
      var sel = $('libsel'); var lib = library();
      if (!sel.value || !lib[sel.value]) { showErr('Pick a saved chart first.'); return; }
      var c2 = C.deserialize(lib[sel.value]);
      if (c2) { chart = c2; selected = null; var t3 = $('title'); if (t3) t3.value = chart.title; showMsg('Loaded "' + sel.value + '".'); render(); }
    });
    var delb = $('delchart');
    if (delb) delb.addEventListener('click', function () {
      var sel = $('libsel'); var lib = library();
      if (sel.value && lib[sel.value]) { delete lib[sel.value]; try { localStorage.setItem(P + '_library', JSON.stringify(lib)); } catch (e) {} renderLibrary(); showMsg('Deleted "' + sel.value + '".'); }
    });
    var png = $('pngbtn'); if (png) png.addEventListener('click', exportPng);
    var pr = $('printbtn'); if (pr) pr.addEventListener('click', function () { window.print(); fnlComplete('Your seating chart is ready to print.', isPro()); });
    var pdf = $('pdfbtn'); if (pdf) pdf.addEventListener('click', exportPdf);
    board.addEventListener('click', function () { if (selected) { selected = null; renderPool(); renderBoard(); } });
    pool.addEventListener('dragover', function (ev) { ev.preventDefault(); });
    pool.addEventListener('drop', function (ev) {
      ev.preventDefault();
      var gid = ev.dataTransfer.getData('text/plain');
      if (gid) { C.unassign(chart, gid); selected = null; render(); }
    });
  }

  // ---------- license: drop Pro if the key was revoked ----------
  var proKey = null;
  try { proKey = JSON.parse(localStorage.getItem(P + '_pro_key') || 'null'); } catch (e) {}
  if (proKey) {
    fetch('/api/license?key=' + encodeURIComponent(proKey)).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.valid === false) { try { localStorage.removeItem(P + '_pro_key'); } catch (e) {} location.reload(); }
    }).catch(function () {});
  }

  load(); wire(); render(); renderLibrary();
})();
