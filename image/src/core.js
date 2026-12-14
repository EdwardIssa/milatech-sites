// Mila Image core: pure helpers shared by the browser app and node tests. No DOM here.
(function (root) {
  'use strict';
  var KB = 1000; // 1 KB = 1,000 bytes: the stricter reading, so results pass sites that count 1,024 too.
  function targetBytes(value, unit) {
    var v = Number(value); if (!isFinite(v) || v <= 0) return 0;
    return Math.floor(v * (unit === 'MB' ? KB * KB : KB));
  }
  function fmtBytes(n) {
    if (n == null || !isFinite(n)) return '';
    if (n < KB) return n + ' B';
    if (n < KB * KB) return (n / KB).toFixed(n < 10 * KB ? 1 : 0) + ' KB';
    return (n / KB / KB).toFixed(2) + ' MB';
  }
  function labelTarget(bytes) { return bytes >= KB * KB && bytes % (KB * KB) === 0 ? (bytes / KB / KB) + ' MB' : Math.round(bytes / KB) + ' KB'; }
  function baseName(name) { var n = String(name || 'image').split(/[\\/]/).pop(); var i = n.lastIndexOf('.'); return (i > 0 ? n.slice(0, i) : n) || 'image'; }
  function extFor(type) { return type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : type === 'application/pdf' ? 'pdf' : 'jpg'; }
  function cleanName(s) { return String(s).replace(/[\u0000-\u001f<>:"\/\\|?*]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 150) || 'image'; }
  // Rename pattern tokens: {name} original name without extension, {n} 1-based index, {nn} zero padded, {kb} output size in KB, {w} {h} pixels, {target} target label
  function applyPattern(pattern, f) {
    var p = String(pattern || '{name}');
    var out = p.replace(/\{(name|n|nn|nnn|kb|w|h|target)\}/g, function (m, k) {
      if (k === 'name') return baseName(f.name);
      if (k === 'n') return String(f.index);
      if (k === 'nn') return String(f.index).padStart(2, '0');
      if (k === 'nnn') return String(f.index).padStart(3, '0');
      if (k === 'kb') return String(Math.ceil((f.bytes || 0) / KB));
      if (k === 'target') return f.target ? labelTarget(f.target).replace(' ', '').toLowerCase() : '';
      return String(f[k] == null ? '' : f[k]);
    });
    return cleanName(out) + '.' + (f.ext || 'jpg');
  }
  function uniqueName(name, used) {
    if (!used[name]) { used[name] = 1; return name; }
    var i = name.lastIndexOf('.'), b = i > 0 ? name.slice(0, i) : name, e = i > 0 ? name.slice(i) : '';
    var n = 2; while (used[b + ' (' + n + ')' + e]) n++;
    var r = b + ' (' + n + ')' + e; used[r] = 1; return r;
  }
  // Next canvas scale when the lowest acceptable quality is still too big. Bytes scale roughly with pixel count.
  function nextScale(scale, bytes, target) {
    var f = Math.sqrt(target / bytes) * 0.93;
    if (!(f > 0)) f = 0.5;
    return Math.max(0.01, scale * Math.min(f, 0.9));
  }
  function isHeicName(name, type) { return /\.(heic|heif|hif)$/i.test(name || '') || /image\/hei[cf]/i.test(type || ''); }
  function isHeicBytes(u8) {
    if (!u8 || u8.length < 12) return false;
    var s = String.fromCharCode.apply(null, Array.prototype.slice.call(u8, 4, 12));
    return /^ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1|avif)/.test(s) && s.slice(4) !== 'avif';
  }
  // CRC-32 for ZIP
  var T = null;
  function crc32(u8) {
    if (!T) { T = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; } }
    var crc = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) crc = T[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function dosTime(d) {
    d = d instanceof Date && !isNaN(d) ? d : new Date();
    var y = Math.max(1980, d.getFullYear());
    return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
  }
  // Store-only ZIP (images are already compressed). entries: [{name, data: Uint8Array, date: Date}]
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
  function concat(arr) { var n = arr.reduce(function (s, x) { return s + x.length; }, 0), o = new Uint8Array(n), p = 0; arr.forEach(function (x) { o.set(x, p); p += x.length; }); return o; }
  // One JPEG per page, page sized to fit the image at 72 dpi (max 14400 pt per PDF spec)
  function jpegsToPdf(imgs) {
    var enc = new TextEncoder(), chunks = [], offs = [], pos = 0;
    function add(x) { var u = typeof x === 'string' ? enc.encode(x) : x; chunks.push(u); pos += u.length; }
    var n = imgs.length, pagesId = 2, first = 3; // objects: 1 catalog, 2 pages, then per image: page, content, image
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'.replace(/[\u0080-\u00ff]/g, 'a'));
    function obj(id, body) { offs[id] = pos; add(id + ' 0 obj\n'); if (Array.isArray(body)) body.forEach(add); else add(body); add('\nendobj\n'); }
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    var kids = []; for (var i = 0; i < n; i++) kids.push((first + i * 3) + ' 0 R');
    obj(2, '<< /Type /Pages /Count ' + n + ' /Kids [' + kids.join(' ') + '] >>');
    imgs.forEach(function (im, i) {
      var id = first + i * 3, s = Math.min(1, 14400 / Math.max(im.w, im.h)), W = +(im.w * s).toFixed(2), H = +(im.h * s).toFixed(2);
      obj(id, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im' + i + ' ' + (id + 2) + ' 0 R >> >> /Contents ' + (id + 1) + ' 0 R >>');
      var cs = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im' + i + ' Do Q';
      obj(id + 1, '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream');
      obj(id + 2, ['<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.data.length + ' >>\nstream\n', im.data, '\nendstream']);
    });
    var total = first + n * 3, xref = pos;
    var x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var j = 1; j < total; j++) x += String(offs[j]).padStart(10, '0') + ' 00000 n \n';
    add(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return concat(chunks);
  }
  function csvRow(a) { return a.map(function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',') + '\r\n'; }
  var MI = { KB: KB, targetBytes: targetBytes, fmtBytes: fmtBytes, labelTarget: labelTarget, baseName: baseName, extFor: extFor, cleanName: cleanName, applyPattern: applyPattern, uniqueName: uniqueName, nextScale: nextScale, isHeicName: isHeicName, isHeicBytes: isHeicBytes, crc32: crc32, makeZip: makeZip, jpegsToPdf: jpegsToPdf, csvRow: csvRow, concat: concat };
  if (typeof module !== 'undefined' && module.exports) module.exports = MI; else root.MI = MI;
})(typeof self !== 'undefined' ? self : this);
