// HEIC/HEIF + image decode, same code path as Mila Image (heic-to 1.6.7 / libheif WASM from jsDelivr with SRI). Exposes window.PPDecode(file).
(function () {
'use strict';
  function isHeicName(name, type) { return /\.(heic|heif|hif)$/i.test(name || '') || /image\/hei[cf]/i.test(type || ''); }
  function isHeicBytes(u8) {
    if (!u8 || u8.length < 12) return false;
    var s = String.fromCharCode.apply(null, Array.prototype.slice.call(u8, 4, 12));
    return /^ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1|avif)/.test(s) && s.slice(4) !== 'avif';
  }
var MI = { isHeicName: isHeicName, isHeicBytes: isHeicBytes };
  var MAX_PIXELS = 16000000; // iPhone Safari canvas limit is ~16.7 MP
  function timeout(p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, ms); })]); }
  var TINY_HEIC = 'AAAAHGZ0eXBoZWljAAAAAG1pZjFoZWljbWlhZgAAAXxtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAABoAABAAAAAAAAADMAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABodmMxAAAAAA5waXRtAAAAAAABAAAA/GlwcnAAAADcaXBjbwAAAHVodmNDAQNwAAAAkAAAAAAAHvAA/P34+AAADwNgAAEAGEABDAH//wNwAAADAJAAAAMAAAMAHroCQGEAAQApQgEBA3AAAAMAkAAAAwAAAwAeoCCBBZbqrprm4CGgwIAAAAyAAAADAIRiAAEABkQBwXPBiQAAABNjb2xybmNseAABAA0ABoAAAAAUaXNwZQAAAAAAAABAAAAAQAAAAChjbGFwAAAAEAAAAAEAAAAQAAAAAf///9AAAAAC////0AAAAAIAAAAQcGl4aQAAAAADCAgIAAAAGGlwbWEAAAAAAAAAAQABBYECAwWEAAAAO21kYXQAAAAvKAGvEyFkY0D4EPdn/+HzrB8MHj8nsenOyEdAwNIggJtASJNdUAsWEICHdqVW3Pg=';
  // heic-to decodes in a Web Worker that can drop the very first message while libheif starts, so warm it up with a tiny HEIC first.
  async function warmHeic() {
    var bin = atob(TINY_HEIC), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    for (var n = 0; n < 6; n++) { try { var bm = await timeout(window.HeicTo({ blob: new Blob([u]), type: 'bitmap' }), 4000 + n * 2000); if (bm && bm.close) bm.close(); return; } catch (e) { if (e.message !== 'timeout') return; } }
  }
  function loadHeicLib() {
    if (loadHeicLib.p) return loadHeicLib.p;
    return (loadHeicLib.p = new Promise(function (ok, no) {
      if (window.HeicTo) return ok();
      var s = document.createElement('script'); s.src = window.PP_HEIC; s.integrity = window.PP_HEIC_SRI; s.crossOrigin = 'anonymous';
      s.onload = function () { window.HeicTo ? ok() : no(new Error('HEIC decoder failed to start')); };
      s.onerror = function () { loadHeicLib.p = null; no(new Error('Could not load the HEIC decoder. Check your connection and try again.')); };
      document.head.appendChild(s);
    }).then(warmHeic, function (e) { loadHeicLib.p = null; throw e; }));
  }
  async function heicDecode(file) {
    for (var n = 0; n < 2; n++) { try { return await timeout(window.HeicTo({ blob: file, type: 'bitmap' }), 120000); } catch (e) { if (e.message !== 'timeout' || n) throw e; } }
  }
  function imgDecode(file) {
    return new Promise(function (ok, no) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { URL.revokeObjectURL(u); no(new Error('This file could not be read as an image.')); }; im.decoding = 'async'; im.src = u; });
  }
  async function decode(file) {
    var head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    var heic = MI.isHeicBytes(head) || (MI.isHeicName(file.name, file.type) && !(head[0] === 0xff && head[1] === 0xd8));
    if (!heic) { try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { return await imgDecode(file); } }
    try { var nb = await createImageBitmap(file); if (nb && nb.width) return nb; } catch (e) {} // Safari decodes HEIC natively
    await loadHeicLib();
    try { return await heicDecode(file); } catch (e) { throw new Error('This HEIC file could not be decoded. It may be damaged or use an unsupported variant.'); }
  }
  function dims(src) { return { w: src.naturalWidth || src.width, h: src.naturalHeight || src.height }; }
  function release(src) { try { if (src.close) src.close(); else if (src.src && src.src.indexOf('blob:') === 0) URL.revokeObjectURL(src.src); } catch (e) {} }
window.PPDecode = decode; window.PPDims = dims; window.PPRelease = release;
})();
