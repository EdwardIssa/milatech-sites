// Mila PDF core: pure helpers shared by the browser app and node tests. No DOM here.
(function (root) {
  'use strict';
  var FREE = { maxFiles: 5, maxBytes: 25 * 1000 * 1000, maxParts: 12 };
  var KB = 1000;
  function fmtBytes(n) {
    if (n == null || !isFinite(n)) return '';
    if (n < KB) return n + ' B';
    if (n < KB * KB) return (n / KB).toFixed(n < 10 * KB ? 1 : 0) + ' KB';
    if (n < KB * KB * KB) return (n / KB / KB).toFixed(n < 10 * KB * KB ? 2 : 1) + ' MB';
    return (n / KB / KB / KB).toFixed(2) + ' GB';
  }
  function baseName(name) { var n = String(name || 'document').split(/[\\/]/).pop(); var i = n.toLowerCase().lastIndexOf('.pdf'); if (i > 0 && i === n.length - 4) n = n.slice(0, i); return n || 'document'; }
  function cleanName(s) { return String(s).replace(/[\u0000-\u001f<>:"\/\\|?*]+/g, '-').replace(/\s+/g, ' ').trim().replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 120) || 'document'; }
  function uniqueName(name, used) {
    if (!used[name]) { used[name] = 1; return name; }
    var i = name.lastIndexOf('.'), b = i > 0 ? name.slice(0, i) : name, e = i > 0 ? name.slice(i) : '';
    var n = 2; while (used[b + ' (' + n + ')' + e]) n++;
    var r = b + ' (' + n + ')' + e; used[r] = 1; return r;
  }
  // ---- page ranges ("1-3, 5, 8-", "odd", "last") -> 0-based page indexes, in the order typed ----
  function tokens(spec) {
    return String(spec == null ? '' : spec).replace(/[\u2012\u2013\u2014\u2212]/g, '-').replace(/\s*-\s*/g, '-').split(/[,;\s]+/).map(function (t) { return t.trim().toLowerCase(); }).filter(Boolean);
  }
  function num(t, n) { if (t === 'last' || t === 'end') return n; if (t === 'first') return 1; return /^\d+$/.test(t) ? parseInt(t, 10) : NaN; }
  function parseToken(t, n) {
    var out = [], i, a, b, m;
    if (t === 'all' || t === '*') { for (i = 0; i < n; i++) out.push(i); return { pages: out }; }
    if (t === 'odd') { for (i = 0; i < n; i += 2) out.push(i); return { pages: out }; }
    if (t === 'even') { for (i = 1; i < n; i += 2) out.push(i); return { pages: out }; }
    m = /^([a-z0-9]*)-([a-z0-9]*)$/.exec(t);
    if (m) { a = m[1] === '' ? 1 : num(m[1], n); b = m[2] === '' ? n : num(m[2], n); }
    else { a = b = num(t, n); }
    if (!(a >= 0) || !(b >= 0)) return { error: '"' + t + '" is not a page number or range. Try 1-3, 5, 8- or odd.' };
    if (a < 1 || b < 1) return { error: 'Page numbers start at 1.' };
    if (a > n) return { error: 'Page ' + a + ' does not exist: this PDF has ' + n + ' page' + (n === 1 ? '' : 's') + '.' };
    if (b > n) return { error: 'Page ' + b + ' does not exist: this PDF has ' + n + ' page' + (n === 1 ? '' : 's') + '.' };
    if (a <= b) for (i = a; i <= b; i++) out.push(i - 1); else for (i = a; i >= b; i--) out.push(i - 1);
    return { pages: out };
  }
  // opt.unique: drop repeats and keep ascending order (delete, rotate). opt.empty: what an empty spec means ('all' | 'none' | error)
  function parseSpec(spec, n, opt) {
    opt = opt || {};
    var ts = tokens(spec);
    if (!ts.length) { if (opt.empty === 'all') { var all = []; for (var i = 0; i < n; i++) all.push(i); return { ok: true, pages: all, empty: true }; } if (opt.empty === 'none') return { ok: true, pages: [], empty: true }; return { ok: false, error: 'Enter the pages, for example 1-3, 5, 8-' }; }
    var pages = [];
    for (var k = 0; k < ts.length; k++) { var r = parseToken(ts[k], n); if (r.error) return { ok: false, error: r.error }; pages = pages.concat(r.pages); }
    if (opt.unique) { var seen = {}; pages = pages.filter(function (p) { if (seen[p]) return false; seen[p] = 1; return true; }).sort(function (a, b) { return a - b; }); }
    return { ok: true, pages: pages };
  }
  function parseGroups(spec, n) {
    var ts = tokens(spec), groups = [];
    if (!ts.length) return { ok: false, error: 'Enter the page ranges to split at, for example 1-3, 4-6, 7-' };
    for (var k = 0; k < ts.length; k++) { var r = parseToken(ts[k], n); if (r.error) return { ok: false, error: r.error }; groups.push({ label: ts[k], pages: r.pages }); }
    return { ok: true, groups: groups };
  }
  // pages (0-based) -> "1-3,5,7-9" (runs that go up by one are joined; order kept)
  function fmtPages(pages) {
    var out = [], i = 0;
    while (i < pages.length) { var j = i; while (j + 1 < pages.length && pages[j + 1] === pages[j] + 1) j++; out.push(j > i ? (pages[i] + 1) + '-' + (pages[j] + 1) : String(pages[i] + 1)); i = j + 1; }
    return out.join(',');
  }
  function normRot(a) { a = Math.round(Number(a) || 0); return ((a % 360) + 360) % 360; }
  // ---- plans: every tool turns into a list of outputs; an output is { name, pages: [{i, rot}] } (rot is added to the page's own rotation) ----
  function pg(arr, rots) { return arr.map(function (i) { return { i: i, rot: rots ? normRot(rots[i]) : 0 }; }); }
  function planSplit(n, o) {
    var outs = [], mode = o.mode, k, i;
    if (mode === 'ranges') {
      var g = parseGroups(o.spec, n); if (!g.ok) return g;
      if (o.combine) { var all = []; g.groups.forEach(function (x) { all = all.concat(x.pages); }); outs.push({ label: 'pages ' + fmtPages(all), pages: all }); }
      else g.groups.forEach(function (x) { outs.push({ label: 'pages ' + fmtPages(x.pages), pages: x.pages }); });
    } else if (mode === 'each') {
      for (i = 0; i < n; i++) outs.push({ label: 'page ' + (i + 1), pages: [i] });
    } else if (mode === 'every') {
      k = Math.floor(Number(o.every));
      if (!(k >= 1)) return { ok: false, error: 'Enter how many pages go in each part (1 or more).' };
      for (i = 0; i < n; i += k) { var p = []; for (var j = i; j < Math.min(n, i + k); j++) p.push(j); outs.push({ label: 'pages ' + fmtPages(p), pages: p }); }
    } else if (mode === 'bookmarks') {
      return planBookmarks(n, o.bookmarks || []);
    } else return { ok: false, error: 'Choose how to split.' };
    return { ok: true, outputs: outs };
  }
  // bookmarks: [{title, page}] top-level only, page is 0-based. Each bookmark starts a part that runs to the next bookmark.
  function planBookmarks(n, bms) {
    var sorted = bms.filter(function (b) { return b && b.page >= 0 && b.page < n; }).slice().sort(function (a, b) { return a.page - b.page; });
    if (!sorted.length) return { ok: false, error: 'This PDF has no usable bookmarks (outline). Pick another way to split.' };
    var starts = [], titles = {};
    sorted.forEach(function (b) { if (!(b.page in titles)) { titles[b.page] = b.title; starts.push(b.page); } });
    var outs = [];
    if (starts[0] > 0) { var f = []; for (var x = 0; x < starts[0]; x++) f.push(x); outs.push({ label: 'before first bookmark', title: 'Front', pages: f }); }
    starts.forEach(function (s, idx) { var e = idx + 1 < starts.length ? starts[idx + 1] : n, p = []; for (var y = s; y < e; y++) p.push(y); outs.push({ label: String(titles[s] || 'Part ' + (idx + 1)), title: titles[s], pages: p }); });
    return { ok: true, outputs: outs };
  }
  function splitNames(base, outs, mode) {
    var used = {}, w = String(outs.length).length < 2 ? 2 : String(outs.length).length;
    return outs.map(function (o, i) {
      var idx = String(i + 1); while (idx.length < w) idx = '0' + idx;
      var tail = mode === 'bookmarks' ? cleanName(o.title || ('part ' + idx)).slice(0, 60) : o.pages.length === 1 ? 'page-' + (o.pages[0] + 1) : 'pages-' + fmtPages(o.pages).replace(/,/g, '_');
      if (tail.length > 60) tail = 'part';
      return { name: uniqueName(cleanName(base) + '-' + idx + '-' + tail + '.pdf', used), pages: pg(o.pages) };
    });
  }
  // rots: array (length n) of rotation deltas; sel: 0-based pages to turn
  function rotateBy(rots, sel, delta) { var r = rots.slice(); sel.forEach(function (i) { r[i] = normRot(r[i] + delta); }); return r; }
  function planKeep(n, delSet) { var keep = []; for (var i = 0; i < n; i++) if (!delSet[i]) keep.push(i); return keep; }
  function reorderCheck(n, order) { // order: 0-based list; must use every page exactly once
    var seen = {}, i; if (order.length !== n) {}
    for (i = 0; i < order.length; i++) { if (seen[order[i]]) return { ok: false, error: 'Page ' + (order[i] + 1) + ' is listed twice.' }; seen[order[i]] = 1; }
    for (i = 0; i < n; i++) if (!seen[i]) return { ok: false, error: 'Page ' + (i + 1) + ' is missing from the order. Every page must appear once.' };
    return { ok: true };
  }
  // ---- free limits ----
  function freeCheck(tool, existing, f) {
    if (f.size > FREE.maxBytes) return 'Free handles files up to ' + fmtBytes(FREE.maxBytes) + ' (' + f.name + ' is ' + fmtBytes(f.size) + '). Pro removes the size cap.';
    if (tool === 'merge' && existing >= FREE.maxFiles) return 'Free merges up to ' + FREE.maxFiles + ' PDFs at a time. Pro has no file limit.';
    if (tool !== 'merge' && existing >= 1) return 'Free works on one PDF at a time here. Pro lets you add many PDFs and apply the same change to all of them.';
    return '';
  }
  // ---- CRC-32 and a store-only ZIP (PDFs are already compressed) ----
  var T = null;
  function crc32(u8) {
    if (!T) { T = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; } }
    var crc = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) crc = T[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function dosTime(d) { d = d instanceof Date && !isNaN(d) ? d : new Date(); var y = Math.max(1980, d.getFullYear()); return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }; }
  function concat(arr) { var n = arr.reduce(function (s, x) { return s + x.length; }, 0), o = new Uint8Array(n), p = 0; arr.forEach(function (x) { o.set(x, p); p += x.length; }); return o; }
  function makeZip(entries) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    entries.forEach(function (e) {
      var nm = enc.encode(e.name), d = e.data, crc = crc32(d), t = dosTime(e.date);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, t.time, true); h.setUint16(12, t.date, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true);
      h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), nm, d);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, t.time, true); c.setUint16(14, t.date, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true);
      c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nm);
      off += 30 + nm.length + d.length;
    });
    var csize = central.reduce(function (s, x) { return s + x.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, csize, true); end.setUint32(16, off, true);
    return concat(parts.concat(central, [new Uint8Array(end.buffer)]));
  }
  var MP = { FREE: FREE, fmtBytes: fmtBytes, baseName: baseName, cleanName: cleanName, uniqueName: uniqueName, parseSpec: parseSpec, parseGroups: parseGroups, fmtPages: fmtPages, normRot: normRot, pg: pg, planSplit: planSplit, planBookmarks: planBookmarks, splitNames: splitNames, rotateBy: rotateBy, planKeep: planKeep, reorderCheck: reorderCheck, freeCheck: freeCheck, crc32: crc32, makeZip: makeZip, concat: concat };
  if (typeof module !== 'undefined' && module.exports) module.exports = MP; else root.MP = MP;
})(typeof self !== 'undefined' ? self : this);
