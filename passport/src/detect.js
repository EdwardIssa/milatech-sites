// Mila Passport detection: MediaPipe Face Landmarker + Selfie Segmenter, loaded on demand, run in this browser tab.
// The code and models are downloaded (never your photos). Everything is pinned with SRI and fetched with integrity checks.
(function () {
  'use strict';
  var cfg = window.PP_ML, lib = null, fl = null, seg = null, loading = null;
  function fetchSri(url, sri) { return fetch(url, { integrity: sri, mode: 'cors', cache: 'force-cache' }).then(function (r) { if (!r.ok) throw new Error('Could not download ' + url.split('/').pop() + ' (' + r.status + ')'); return r; }); }
  function init(onStep) {
    if (loading) return loading;
    loading = (async function () {
      onStep && onStep('Loading the face finder (one time, about 5 MB)...');
      var code = await (await fetchSri(cfg.bundle, cfg.bundleSri)).text();
      var url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      lib = await import(url);
      var vision = await lib.FilesetResolver.forVisionTasks(cfg.wasmBase);
      var fb = new Uint8Array(await (await fetchSri(cfg.face.url, cfg.face.sri)).arrayBuffer());
      var sb = new Uint8Array(await (await fetchSri(cfg.seg.url, cfg.seg.sri)).arrayBuffer());
      fl = await lib.FaceLandmarker.createFromOptions(vision, { baseOptions: { modelAssetBuffer: fb, delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 3, minFaceDetectionConfidence: 0.4, minFacePresenceConfidence: 0.4 });
      seg = await lib.ImageSegmenter.createFromOptions(vision, { baseOptions: { modelAssetBuffer: sb, delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
    })().catch(function (e) { loading = null; throw e; });
    return loading;
  }
  function rot(x, y, a) { var c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; }
  function personMask(res) { // the selfie segmenter returns the person as the last confidence mask
    var ms = res.confidenceMasks || []; if (!ms.length) return null;
    var m = ms[ms.length - 1]; var arr = m.getAsFloat32Array(); var o = { data: new Float32Array(arr), w: m.width, h: m.height }; ms.forEach(function (x) { x.close && x.close(); }); return o;
  }
  // Person mask for a canvas (any size). Returns {data (0..1), w, h}.
  async function segment(canvas) { await init(); return personMask(seg.segment(canvas)); }
  function ptOf(lm, i, W, H) { return [lm[i].x * W, lm[i].y * H]; }
  // Finds the face in a canvas. Returns null or {chin, crown, crownFrom, eyeL, eyeR, faceW, count, W, H} in canvas pixels.
  async function findFace(canvas, onStep) {
    await init(onStep);
    var W = canvas.width, H = canvas.height, res = fl.detect(canvas);
    if (!res.faceLandmarks || !res.faceLandmarks.length) return null;
    // pick the largest face
    var best = null, bs = 0;
    res.faceLandmarks.forEach(function (lm) { var xs = lm.map(function (p) { return p.x; }), ys = lm.map(function (p) { return p.y; }); var a = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) * (Math.max.apply(null, ys) - Math.min.apply(null, ys)); if (a > bs) { bs = a; best = lm; } });
    var lm = best, chin = ptOf(lm, 152, W, H), fore = ptOf(lm, 10, W, H), e1 = ptOf(lm, 468, W, H), e2 = ptOf(lm, 473, W, H);
    if (lm.length < 474) { e1 = ptOf(lm, 33, W, H); e2 = ptOf(lm, 263, W, H); }
    var eyeL = e1[0] <= e2[0] ? e1 : e2, eyeR = e1[0] <= e2[0] ? e2 : e1;
    var jl = ptOf(lm, 234, W, H), jr = ptOf(lm, 454, W, H), faceW = Math.hypot(jr[0] - jl[0], jr[1] - jl[1]);
    var face = { chin: chin, fore: fore, eyeL: eyeL, eyeR: eyeR, faceW: faceW, count: res.faceLandmarks.length, W: W, H: H, crown: null, crownFrom: 'estimate' };
    var a = Math.atan2(eyeR[1] - eyeL[1], eyeR[0] - eyeL[0]);
    var crown = await crownFromMask(canvas, face, a);
    if (crown) { face.crown = crown; face.crownFrom = 'segmentation'; } else { var k = window.PP_CROWN_K; face.crown = [fore[0] + (fore[0] - chin[0]) * k, fore[1] + (fore[1] - chin[1]) * k]; }
    return face;
  }
  // Top of the head (hair included) from the person mask, measured on an upright crop around the head.
  async function crownFromMask(canvas, f, a) {
    var S = 512, faceH = Math.hypot(f.fore[0] - f.chin[0], f.fore[1] - f.chin[1]), side = faceH * 3.0;
    var M = [(f.fore[0] + f.chin[0]) / 2, (f.fore[1] + f.chin[1]) / 2], k = S / side;
    var c = document.createElement('canvas'); c.width = S; c.height = S; var x = c.getContext('2d');
    x.fillStyle = '#808080'; x.fillRect(0, 0, S, S);
    var cos = Math.cos(a), sin = Math.sin(a); x.setTransform(k * cos, -k * sin, k * sin, k * cos, S / 2 - k * (cos * M[0] + sin * M[1]), S / 2 - k * (-sin * M[0] + cos * M[1]));
    x.imageSmoothingQuality = 'high'; x.drawImage(canvas, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
    var m; try { m = await segment(c); } catch (e) { return null; }
    if (!m) return null;
    var q = function (p) { var r = rot(p[0] - M[0], p[1] - M[1], -a); return [S / 2 + k * r[0], S / 2 + k * r[1]]; };
    var qf = q(f.fore), qc = q(f.chin), qe = q([(f.eyeL[0] + f.eyeR[0]) / 2, (f.eyeL[1] + f.eyeR[1]) / 2]);
    var sx = m.w / S, sy = m.h / S, axis = (qe[0] + qc[0]) / 2, half = f.faceW * k * 0.42;
    var x0 = Math.max(0, Math.floor((axis - half) * sx)), x1 = Math.min(m.w - 1, Math.ceil((axis + half) * sx)), startY = Math.min(m.h - 1, Math.max(0, Math.round(qf[1] * sy)));
    var tops = [];
    for (var cx = x0; cx <= x1; cx++) {
      var y = startY; if (m.data[y * m.w + cx] < 0.5) { var yy = y; while (yy < Math.min(m.h - 1, y + Math.round(m.h * 0.08)) && m.data[yy * m.w + cx] < 0.5) yy++; y = yy; if (m.data[y * m.w + cx] < 0.5) continue; }
      var miss = 0; while (y > 0 && miss < 2) { y--; if (m.data[y * m.w + cx] < 0.5) miss++; else miss = 0; } if (miss) y += miss;
      tops.push(y);
    }
    if (tops.length < 5) return null;
    tops.sort(function (p, r) { return p - r; });
    var topRow = 0, n = Math.max(1, Math.round(tops.length * 0.1)); for (var i = 0; i < n; i++) topRow += tops[i]; topRow /= n;
    if (topRow <= 2) return null;
    var ty = topRow / sy, p = rot((axis - S / 2) / k, (ty - S / 2) / k, a);
    var crown = [M[0] + p[0], M[1] + p[1]];
    var up = Math.hypot(crown[0] - f.fore[0], crown[1] - f.fore[1]);
    if (up < faceH * 0.02 || up > faceH * 0.9) return null; // implausible: hat, hand, or segmentation failure
    return crown;
  }
  window.PPDetect = { init: init, findFace: findFace, segment: segment, ready: function () { return !!seg; } };
  window.PP_CROWN_K = window.PP_CROWN_K || 0.22;
})();
