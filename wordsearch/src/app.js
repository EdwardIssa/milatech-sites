// Mila Word Search UI wiring. All generation runs locally via window.MilaCore. Zero network calls.
(function () {
  var C = window.MilaCore; if (!C) return;
  var app = document.getElementById('app'); if (!app) return;
  var P = window.LS_PREFIX || 'mws';
  var wordsEl = document.getElementById('words'), themeEl = document.getElementById('theme'),
    sizeEl = document.getElementById('size'), dirsEl = document.getElementById('dirs'),
    gradeEl = document.getElementById('grade'), linesEl = document.getElementById('lines'),
    fontEl = document.getElementById('fontsel'), colorEl = document.getElementById('colorsel'),
    err = document.getElementById('err'), msg = document.getElementById('msg'),
    gridEl = document.getElementById('grid'), bankEl = document.getElementById('bank'),
    foundEl = document.getElementById('found-count'), wrap = document.getElementById('gridwrap'),
    sheet = document.getElementById('printsheet');
  var state = { puzzle: null, found: {}, start: null, seed: 1, solved: false };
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
      sid = 'ws_' + hex;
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
  function showErr(t) { if (!err) return; err.hidden = !t; err.textContent = t || ''; }
  function showMsg(t) { if (!msg) return; msg.hidden = !t; msg.textContent = t || ''; }
  function title() { return app.getAttribute('data-title') || 'Word Search'; }
  app.addEventListener('input', fnlStart);
  app.addEventListener('change', fnlStart);
  app.addEventListener('click', fnlStart, true);
  fnlMakePanel(document.getElementById('pro-state') || wrap, 'Mila Word Search Pro adds:', '<li>Answer keys: see the solution on screen and print it</li><li>Batch packs: many different puzzles from one list in a single printable PDF bundle</li><li>Custom fonts and color themes for your puzzles</li><li>No footer line on prints</li><li>No ads</li>', 'Make another', function(){ window.scrollTo({ top: 0, behavior: 'smooth' }); if (wordsEl) wordsEl.focus(); });

  function themeWords(key) { var t = C.THEMES[key]; return t ? t.words.join('\n') : ''; }
  function applyGrade() {
    if (!gradeEl) return;
    var g = C.GRADE_PRESETS[gradeEl.value]; if (!g) return;
    if (sizeEl) sizeEl.value = String(g.size);
    if (dirsEl) dirsEl.value = g.dirs;
    var key = themeEl ? themeEl.value : '';
    if (key && C.THEMES[key] && wordsEl) wordsEl.value = C.THEMES[key].words.slice(0, g.count).join('\n');
  }
  function currentWords() {
    var parsed = C.parseWordList(wordsEl ? wordsEl.value : '');
    return parsed;
  }
  function settings() {
    return {
      size: sizeEl ? Number(sizeEl.value) : Number(app.getAttribute('data-size') || 14),
      dirs: dirsEl ? dirsEl.value : (app.getAttribute('data-dirs') || 'medium')
    };
  }
  function generate(seed, user) {
    showErr(''); showMsg('');
    var parsed = currentWords();
    if (parsed.words.length < 3) { showErr('Add at least 3 words (3 letters or more) to make a puzzle.'); return; }
    var s = settings();
    state.seed = seed == null ? (Math.floor(Math.random() * 2147483646) + 1) : seed;
    try { state.puzzle = C.generatePuzzle(parsed.words, { size: s.size, dirs: s.dirs, seed: state.seed }); }
    catch (e) { showErr(e.message || 'Could not build that puzzle. Try fewer words or a bigger grid.'); return; }
    state.found = {}; state.start = null; state.solved = false;
    if (state.puzzle.unplaced && state.puzzle.unplaced.length) showMsg('Note: ' + state.puzzle.unplaced.join(', ') + ' did not fit and were left out. Try a bigger grid.');
    if (parsed.rejected.length) showMsg((state.puzzle.unplaced && state.puzzle.unplaced.length ? '' : '') + 'Skipped: ' + parsed.rejected.slice(0, 4).map(function (r) { return r.raw + ' (' + r.reason + ')'; }).join('; ') + (parsed.rejected.length > 4 ? '...' : ''));
    render();
    if (user) fnlComplete('Your word search is ready.', isPro());
  }
  function cellId(r, c) { return r + ',' + c; }
  function render() {
    var pz = state.puzzle; if (!pz || !gridEl) return;
    var html = '';
    for (var r = 0; r < pz.size; r++) {
      html += '<tr>';
      for (var c = 0; c < pz.size; c++) html += '<td data-r="' + r + '" data-c="' + c + '">' + pz.grid[r][c] + '</td>';
      html += '</tr>';
    }
    gridEl.innerHTML = html;
    gridEl.className = 'wsgrid' + (linesEl && linesEl.checked ? ' lines' : '');
    if (wrap) { wrap.className = styleClasses(); }
    if (bankEl) bankEl.innerHTML = pz.placements.map(function (p) { return '<li data-word="' + p.word + '">' + p.word + '</li>'; }).join('');
    updateFound();
  }
  function styleClasses() {
    var f = 'f-' + (fontEl ? fontEl.value : 'clean'), col = 'c-' + (colorEl ? colorEl.value : 'grape');
    return f + ' ' + col;
  }
  function updateFound() {
    var total = state.puzzle ? state.puzzle.placements.length : 0;
    var n = Object.keys(state.found).length;
    if (foundEl) foundEl.textContent = total ? ('Found ' + n + ' of ' + total + ' words') : '';
    if (total && n === total && !state.solved) { state.solved = true; showMsg('You found every word. Nice work! Print a fresh puzzle or shuffle for a new one.'); }
  }
  function markFound(p) {
    state.found[p.word] = true;
    for (var i = 0; i < p.word.length; i++) {
      var td = gridEl.querySelector('td[data-r="' + (p.row + i * p.dr) + '"][data-c="' + (p.col + i * p.dc) + '"]');
      if (td) td.classList.add('found');
    }
    var li = bankEl ? bankEl.querySelector('li[data-word="' + p.word + '"]') : null;
    if (li) li.classList.add('done');
    updateFound();
  }
  function onCell(td) {
    if (!state.puzzle) return;
    var r = Number(td.getAttribute('data-r')), c = Number(td.getAttribute('data-c'));
    if (!state.start) {
      state.start = { r: r, c: c };
      td.classList.add('sel');
      return;
    }
    var s = state.start; state.start = null;
    var prev = gridEl.querySelector('td.sel'); if (prev) prev.classList.remove('sel');
    var dr = Math.sign(r - s.r), dc = Math.sign(c - s.c);
    if ((dr === 0 && dc === 0) || (dr !== 0 && dc !== 0 && Math.abs(r - s.r) !== Math.abs(c - s.c))) return;
    var len = Math.max(Math.abs(r - s.r), Math.abs(c - s.c)) + 1;
    var pz = state.puzzle;
    for (var i = 0; i < pz.placements.length; i++) {
      var p = pz.placements[i];
      if (p.word.length !== len || state.found[p.word]) continue;
      if (p.row === s.r && p.col === s.c && p.dr === dr && p.dc === dc) { markFound(p); return; }
      var er = p.row + p.dr * (len - 1), ec = p.col + p.dc * (len - 1);
      if (er === s.r && ec === s.c && p.dr === -dr && p.dc === -dc) { markFound(p); return; }
    }
  }
  function gridTable(pz, solution) {
    var sol = {};
    if (solution) for (var i = 0; i < pz.placements.length; i++) { var p = pz.placements[i]; for (var k = 0; k < p.word.length; k++) sol[cellId(p.row + k * p.dr, p.col + k * p.dc)] = true; }
    var h = '<table class="ps-grid">';
    for (var r = 0; r < pz.size; r++) { h += '<tr>'; for (var c = 0; c < pz.size; c++) h += '<td' + (sol[cellId(r, c)] ? ' class="ps-sol"' : '') + '>' + pz.grid[r][c] + '</td>'; h += '</tr>'; }
    return h + '</table>';
  }
  function bankList(pz) {
    return '<ul class="ps-bank">' + pz.placements.map(function (p) { return '<li>' + p.word + '</li>'; }).join('') + '</ul>';
  }
  function sheetFooter() { return isPro() ? '' : '<p class="ps-foot">Made with Mila Word Search - wordsearch.milatech.tech</p>'; }
  function printPuzzle(solution) {
    if (!state.puzzle) { showErr('Generate a puzzle first.'); return; }
    if (solution && !isPro()) { showErr('Answer keys are a Pro feature. Activate Pro to print the solution.'); return; }
    sheet.innerHTML = '<div class="ps-page"><h1 class="ps-title">' + title() + (solution ? ' - Answer Key' : '') + '</h1>' + gridTable(state.puzzle, solution) + bankList(state.puzzle) + sheetFooter() + '</div>';
    window.print();
    if (!solution) fnlComplete('Your word search is ready to print.', isPro());
  }
  function runBatch() {
    if (!isPro()) { showErr('Batch packs are a Pro feature. Activate Pro to build a printable pack.'); return; }
    var parsed = currentWords();
    if (parsed.words.length < 3) { showErr('Add at least 3 words first.'); return; }
    var count = Number((document.getElementById('bcount') || {}).value || 4);
    var s = settings(), pages = '', answers = '';
    for (var i = 0; i < count; i++) {
      var pz = C.generatePuzzle(parsed.words, { size: s.size, dirs: s.dirs, seed: state.seed + i * 7919 });
      pages += '<div class="ps-page"><h1 class="ps-title">' + title() + ' #' + (i + 1) + '</h1>' + gridTable(pz, false) + bankList(pz) + '</div>';
      answers += '<div class="ps-page"><h1 class="ps-title">' + title() + ' #' + (i + 1) + ' - Answer Key</h1>' + gridTable(pz, true) + bankList(pz) + '</div>';
    }
    sheet.innerHTML = pages + answers;
    showMsg('Your pack of ' + count + ' puzzles plus answer keys is in the print view. Choose "Save as PDF" in the print dialog to keep it as a PDF bundle.');
    window.print();
  }
  function gateStyle(el, kind) {
    if (!isPro()) {
      showErr((kind === 'font' ? 'Custom fonts are' : 'Color themes are') + ' a Pro feature. Activate Pro to style your puzzles.');
      el.value = kind === 'font' ? (localStorage.getItem(P + '_font') || 'clean') : (localStorage.getItem(P + '_color') || 'grape');
      return;
    }
    try { localStorage.setItem(P + (kind === 'font' ? '_font' : '_color'), el.value); } catch (e) {}
    if (wrap) wrap.className = styleClasses();
  }

  // ---- init controls ----
  if (themeEl) {
    var opts = '<option value="">Custom list</option>';
    for (var key in C.THEMES) opts += '<option value="' + key + '">' + C.THEMES[key].label + '</option>';
    themeEl.innerHTML = opts;
    var dt = app.getAttribute('data-theme');
    if (dt && C.THEMES[dt]) { themeEl.value = dt; if (wordsEl && !wordsEl.value) wordsEl.value = themeWords(dt); }
    themeEl.addEventListener('change', function () { if (themeEl.value && wordsEl) { wordsEl.value = themeWords(themeEl.value); if (gradeEl) applyGrade(); generate(null, true); } });
  } else if (wordsEl && !wordsEl.value) {
    var dt2 = app.getAttribute('data-theme');
    if (dt2 && C.THEMES[dt2]) wordsEl.value = themeWords(dt2);
  }
  if (sizeEl && app.getAttribute('data-size')) sizeEl.value = app.getAttribute('data-size');
  if (dirsEl && app.getAttribute('data-dirs')) dirsEl.value = app.getAttribute('data-dirs');
  if (gradeEl) { gradeEl.addEventListener('change', function () { applyGrade(); generate(null, true); }); applyGrade(); }
  if (fontEl) { try { fontEl.value = localStorage.getItem(P + '_font') || 'clean'; } catch (e) {} fontEl.addEventListener('change', function () { gateStyle(fontEl, 'font'); }); }
  if (colorEl) { try { colorEl.value = localStorage.getItem(P + '_color') || 'grape'; } catch (e) {} colorEl.addEventListener('change', function () { gateStyle(colorEl, 'color'); }); }
  if (linesEl) linesEl.addEventListener('change', render);
  if (gridEl) gridEl.addEventListener('click', function (ev) { var td = ev.target.closest('td'); if (td) onCell(td); });
  app.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]'); if (!b) return;
    var act = b.getAttribute('data-act');
    showErr('');
    if (act === 'generate') generate(null, true);
    else if (act === 'shuffle') generate(state.seed + 1, true);
    else if (act === 'print') printPuzzle(false);
    else if (act === 'answer') {
      if (!state.puzzle) { showErr('Generate a puzzle first.'); return; }
      if (!isPro()) { showErr('Answer keys are a Pro feature. Activate Pro to see and print the solution.'); return; }
      var pz = state.puzzle;
      for (var i = 0; i < pz.placements.length; i++) { var p = pz.placements[i]; for (var k = 0; k < p.word.length; k++) { var td = gridEl.querySelector('td[data-r="' + (p.row + k * p.dr) + '"][data-c="' + (p.col + k * p.dc) + '"]'); if (td) td.classList.add('sol'); } }
      showMsg('Solution shown on the grid. Use Print answer key to print it.');
    }
    else if (act === 'print-answer') printPuzzle(true);
    else if (act === 'batch') runBatch();
  });
  var proTag = document.getElementById('pro-state');
  if (proTag) proTag.textContent = isPro() ? 'Pro is active in this browser: answer keys, batch packs, fonts and themes unlocked, and prints carry no footer line.' : 'Free mode. Pro unlocks answer keys, batch PDF packs, custom fonts and color themes, and removes the footer line from prints.';
  generate(20261215);
})();
