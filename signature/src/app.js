// Mila Signature browser app. Core logic (fonts, smoothing, export plans, SVG) is inlined
// ahead of this file by build.mjs from src/core.js. Everything runs on-device: names and
// drawings are never uploaded anywhere.
(function () {
  var root = document.getElementById('sig-tool');
  if (!root) return;
  var LS = window.LS_PREFIX || 'msg';
  var proKey = null;
  try { proKey = JSON.parse(localStorage.getItem(LS + '_pro_key') || 'null'); } catch (e) { proKey = null; }
  var isPro = !!proKey;
  if (proKey) {
    fetch('/api/license?key=' + encodeURIComponent(proKey)).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.valid) { isPro = false; try { localStorage.removeItem(LS + '_pro_key'); } catch (e) {} refreshProUi(); }
    }).catch(function () {});
  }

  var $ = function (id) { return document.getElementById(id); };
  var nameInput = $('sig-name'), grid = $('font-grid'), canvas = $('sig-canvas');
  var sizeEl = $('ctl-size'), slantEl = $('ctl-slant'), colorEl = $('ctl-color'), bgEl = $('ctl-bg');
  var msg = $('sig-msg');
  var state = { family: FONTS_FREE[0].family, size: 96, slant: 6, color: '#1a1a2e', bg: 'transparent' };

  function say(t, ok) { if (msg) { msg.textContent = t || ''; msg.className = ok ? 'ok' : 'err'; msg.hidden = !t; } }

  // ---- font grid ----
  function buildGrid() {
    grid.innerHTML = '';
    allFonts(true).forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'fontcard' + (f.family === state.family ? ' sel' : '');
      b.dataset.family = f.family;
      b.innerHTML = '<span class="fname" style="font-family:\'' + f.family + '\',cursive"></span><span class="fmeta">' + f.label + (f.pro ? ' <span class="probadge">Pro</span>' : '') + '<br><span class="muted">' + f.style + '</span></span>';
      b.querySelector('.fname').textContent = normalizeName(nameInput.value) || 'Your Name';
      b.addEventListener('click', function () { state.family = f.family; buildGrid(); draw(); });
      grid.appendChild(b);
    });
  }
  function refreshGridLabels() {
    var t = normalizeName(nameInput.value) || 'Your Name';
    grid.querySelectorAll('.fname').forEach(function (el) { el.textContent = t; });
  }

  // ---- typed render ----
  function renderTyped(target, scale) {
    var name = normalizeName(nameInput.value);
    var size = state.size * scale;
    var ctx0 = target.getContext('2d');
    ctx0.font = size + 'px "' + state.family + '", cursive';
    var w = Math.max(80, Math.ceil(ctx0.measureText(name || 'Your Name').width));
    target.width = w + Math.ceil(48 * scale);
    target.height = Math.ceil(size * 1.9);
    var ctx = target.getContext('2d');
    if (state.bg === 'white') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, target.width, target.height); }
    ctx.font = size + 'px "' + state.family + '", cursive';
    ctx.fillStyle = state.color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.translate(target.width / 2, target.height / 2);
    ctx.transform(1, 0, Math.tan(-state.slant * Math.PI / 180), 1, 0, 0);
    ctx.fillText(name || 'Your Name', 0, size * 0.08);
    return target;
  }
  var fontReady = {};
  function draw() {
    var spec = state.size + 'px "' + state.family + '"';
    if (document.fonts && !fontReady[spec]) {
      document.fonts.load(spec, normalizeName(nameInput.value) || 'Ag').then(function () { fontReady[spec] = true; renderTyped(canvas, 1); refreshGridLabels(); });
    }
    renderTyped(canvas, 1);
  }
  function download(blob, filename) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  function gateMsg(what) { say(what + ' is a Pro feature. Pro is a one-time $9 and also unlocks the full font set, draw-your-own pad, high-resolution PNG and SVG export.', false); }

  function exportTyped(format, hiRes) {
    var plan = planExport({ pro: isPro, format: format, hiRes: hiRes });
    if (!plan.allowed) { gateMsg('SVG export'); return; }
    if (isProFont(state.family) && !isPro) { gateMsg('The ' + state.family + ' font'); return; }
    var name = normalizeName(nameInput.value);
    if (!name) { say('Type your name first.', false); nameInput.focus(); return; }
    if (format === 'svg') {
      var svg = svgSignature({ text: name, family: state.family, size: state.size, color: state.color, slant: state.slant });
      download(new Blob([svg], { type: 'image/svg+xml' }), 'signature.svg');
      say('SVG downloaded. It references the ' + state.family + ' webfont by name.', true);
      return;
    }
    var spec = state.size + 'px "' + state.family + '"';
    document.fonts.load(spec, name).then(function () {
      var c = document.createElement('canvas');
      renderTypedInto(c, plan.scale);
      c.toBlob(function (b) { download(b, 'signature.png'); say('PNG downloaded at ' + plan.scale + 'x, ' + (state.bg === 'white' ? 'white background.' : 'transparent background.'), true); }, 'image/png');
    });
  }
  function renderTypedInto(target, scale) { renderTyped(target, scale); }

  // ---- controls ----
  nameInput.addEventListener('input', function () { refreshGridLabels(); draw(); });
  sizeEl.addEventListener('input', function () { state.size = clampSize(sizeEl.value); $('size-val').textContent = state.size + 'px'; draw(); });
  slantEl.addEventListener('input', function () { state.slant = clampSlant(slantEl.value); $('slant-val').textContent = state.slant + '°'; draw(); });
  colorEl.addEventListener('input', function () { state.color = normalizeColor(colorEl.value, state.color); draw(); });
  bgEl.addEventListener('change', function () { state.bg = bgEl.value; draw(); });
  root.querySelectorAll('.swatch').forEach(function (b) {
    b.addEventListener('click', function () { state.color = normalizeColor(b.dataset.color, state.color); colorEl.value = state.color; draw(); });
  });
  $('dl-png').addEventListener('click', function () { exportTyped('png', false); });
  $('dl-png-hi').addEventListener('click', function () { if (!isPro) { gateMsg('High-resolution PNG'); return; } exportTyped('png', true); });
  $('dl-svg').addEventListener('click', function () { exportTyped('svg', false); });

  // ---- tabs ----
  var tabType = $('tab-type'), tabDraw = $('tab-draw'), panelType = $('panel-type'), panelDraw = $('panel-draw');
  function showTab(which) {
    var drawOn = which === 'draw';
    tabType.classList.toggle('on', !drawOn); tabDraw.classList.toggle('on', drawOn);
    panelType.hidden = drawOn; panelDraw.hidden = !drawOn;
    if (drawOn) refreshProUi();
  }
  tabType.addEventListener('click', function () { showTab('type'); });
  tabDraw.addEventListener('click', function () { showTab('draw'); });

  // ---- draw pad (Pro) ----
  var pad = $('draw-canvas'), strokes = [], cur = null;
  var penWidth = $('pen-width'), penColor = $('pen-color'), penSmooth = $('pen-smooth'), drawMsg = $('draw-msg');
  function dsay(t, ok) { if (drawMsg) { drawMsg.textContent = t || ''; drawMsg.className = ok ? 'ok' : 'err'; drawMsg.hidden = !t; } }
  function padPos(e) { var r = pad.getBoundingClientRect(); return { x: (e.clientX - r.left) * pad.width / r.width, y: (e.clientY - r.top) * pad.height / r.height }; }
  function redrawPad() {
    var ctx = pad.getContext('2d');
    ctx.clearRect(0, 0, pad.width, pad.height);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    strokes.concat(cur ? [cur] : []).forEach(function (st) {
      var pts = chaikin(st.points, st.smooth);
      ctx.strokeStyle = st.color; ctx.lineWidth = st.width; ctx.beginPath();
      var segs = midpointSegments(pts);
      segs.forEach(function (s) {
        if (s.dot) { ctx.moveTo(s.move.x, s.move.y); ctx.lineTo(s.move.x + 0.1, s.move.y + 0.1); }
        else if (s.move) ctx.moveTo(s.move.x, s.move.y);
        else if (s.quad) ctx.quadraticCurveTo(s.quad.x, s.quad.y, s.to.x, s.to.y);
        else if (s.line) ctx.lineTo(s.line.x, s.line.y);
      });
      ctx.stroke();
    });
  }
  function padOn() { return isPro; }
  pad.addEventListener('pointerdown', function (e) {
    if (!padOn()) { dsay('Draw-your-own is a Pro feature. Pro is a one-time $9.', false); return; }
    e.preventDefault(); pad.setPointerCapture(e.pointerId);
    cur = { points: [padPos(e)], width: Number(penWidth.value) || 4, color: normalizeColor(penColor.value, '#1a1a2e'), smooth: Number(penSmooth.value) || 0 };
    redrawPad();
  });
  pad.addEventListener('pointermove', function (e) { if (!cur) return; cur.points.push(padPos(e)); redrawPad(); });
  function endStroke() { if (cur) { if (cur.points.length) strokes.push(cur); cur = null; redrawPad(); } }
  pad.addEventListener('pointerup', endStroke); pad.addEventListener('pointercancel', endStroke);
  $('draw-undo').addEventListener('click', function () { strokes.pop(); redrawPad(); });
  $('draw-clear').addEventListener('click', function () { strokes = []; redrawPad(); });
  function exportDraw(hiRes) {
    if (!padOn()) { dsay('Draw-your-own is a Pro feature. Pro is a one-time $9.', false); return; }
    if (!strokes.length) { dsay('Draw something first.', false); return; }
    var plan = planExport({ pro: isPro, format: 'png', hiRes: hiRes });
    var c = document.createElement('canvas'); c.width = pad.width * plan.scale; c.height = pad.height * plan.scale;
    var ctx = c.getContext('2d'); ctx.scale(plan.scale, plan.scale); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    strokes.forEach(function (st) {
      var pts = chaikin(st.points, st.smooth);
      ctx.strokeStyle = st.color; ctx.lineWidth = st.width; ctx.beginPath();
      midpointSegments(pts).forEach(function (s) {
        if (s.move) ctx.moveTo(s.move.x, s.move.y);
        else if (s.quad) ctx.quadraticCurveTo(s.quad.x, s.quad.y, s.to.x, s.to.y);
        else if (s.line) ctx.lineTo(s.line.x, s.line.y);
      });
      ctx.stroke();
    });
    c.toBlob(function (b) { download(b, 'signature-drawn.png'); dsay('Drawn signature downloaded at ' + plan.scale + 'x, transparent background.', true); }, 'image/png');
  }
  $('dl-draw-png').addEventListener('click', function () { exportDraw(false); });
  $('dl-draw-png-hi').addEventListener('click', function () { exportDraw(true); });

  function refreshProUi() {
    root.querySelectorAll('.prolock').forEach(function (el) { el.hidden = isPro; });
    root.querySelectorAll('.profeat').forEach(function (el) { el.classList.toggle('locked', !isPro); });
    var gate = $('draw-gate'); if (gate) gate.hidden = isPro;
    if (pad) pad.style.opacity = isPro ? '1' : '0.45';
  }

  buildGrid(); draw(); refreshProUi();
  if (root.dataset.tab === 'draw') showTab('draw');
  window.MilaSignature = { FONTS_FREE: FONTS_FREE, FONTS_PRO: FONTS_PRO, planExport: planExport, chaikin: chaikin, svgSignature: svgSignature, state: state };
})();
