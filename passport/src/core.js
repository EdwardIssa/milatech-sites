// Mila Passport core: spec table, geometry, sheet layout, JPEG DPI. Pure functions, no DOM. Works in browsers and in node (tests).
(function (root) {
  'use strict';
  var IN = 25.4;
  // ---- Official source URLs (each spec cites them; checked 2026-12-14) ----
  var SRC = {
    us_pp: { label: 'U.S. Department of State: Passport photos', url: 'https://travel.state.gov/en/passports/apply/help/photos.html' },
    us_up: { label: 'U.S. Department of State: Uploading a digital photo', url: 'https://travel.state.gov/en/passports/renew-replace/online/upload-digital-photo.html' },
    us_visa: { label: 'U.S. Department of State: Visa photo requirements', url: 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html' },
    us_dig: { label: 'U.S. Department of State: Digital image requirements (archived copy on permanent.fdlp.gov)', url: 'https://permanent.fdlp.gov/lps55872/travel.state.gov/content/visas/english/general/photos/digital-image-requirements.html' },
    us_dv: { label: 'U.S. Department of State: Diversity Visa Program entry (read the current instructions)', url: 'https://travel.state.gov/content/travel/en/us-visas/immigrate/diversity-visa-program-entry.html' },
    uk_print: { label: 'GOV.UK: Printed passport photos', url: 'https://www.gov.uk/photos-for-passports/photo-requirements' },
    uk_dig: { label: 'GOV.UK: Digital passport photos', url: 'https://www.gov.uk/photos-for-passports' },
    ca: { label: 'Government of Canada (IRCC): Passport photo specifications', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html' },
    de_fo: { label: 'German Federal Foreign Office: Passport photos', url: 'https://dublin.diplo.de/ie-de/passport-photos-2380534' },
    de_law: { label: 'German passport regulation (PassV) Annex 8, photo requirements', url: 'https://www.gesetze-im-internet.de/passv_2007/anlage_8.html' },
    eu_vis: { label: 'European Commission: Applying for a Schengen visa', url: 'https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/applying-schengen-visa_en' },
    in_icao: { label: 'High Commission of India: ICAO-compliant photographs for passport applications', url: 'https://www.hcigaborone.gov.in/docs/1764218847Notice%20_%20New%20ICAO-Guidelines.pdf' },
    in_adv: { label: 'Ministry of External Affairs (Passport Seva): General advisory', url: 'https://www.passportindia.gov.in/AppOnlineProject/pdf/Advisory.pdf' },
    cn: { label: 'Embassy of China: Visa photo specifications', url: 'https://ma.china-embassy.gov.cn/lsfw/lszj/fhqz/cjwd/202504/t20250427_11605605.htm' },
    au: { label: 'Australian Passport Office: Photo guidelines', url: 'https://www.passports.gov.au/getting-passport-how-it-works/photo-guidelines' }
  };
  // ---- Spec table ----
  // printMM: printed size. outPx: digital file size. headFrac: allowed chin-to-crown share of photo height. headTarget: what we aim for (middle of the range).
  // topMarginFrac: space above the crown as a share of the photo height. Not stated by most governments, so it is DERIVED: 42% of the free space (1 - head) goes above the head.
  var SPECS = [
    { id: 'us-passport', slug: '/us-passport-photo', name: 'US passport (2x2 in)', short: 'US passport', country: 'United States', flag: 'US', printMM: [2 * IN, 2 * IN], printLabel: '2 x 2 in (51 x 51 mm)', outPx: [600, 600], headFrac: [1 / 2, 11 / 16], headLabel: '1 to 1 3/8 in (25 to 35 mm) chin to top of head', bg: { name: 'white or off-white', hex: '#ffffff' }, file: { minKB: 54, maxKB: 10240, note: 'online upload: 54 KB to 10 MB' }, retouch: 'The State Department says do not change your photo with software, filters or AI. Cropping to size is fine; use background whitening only if your photo is already nearly white, and check it still looks natural.', sources: [SRC.us_pp, SRC.us_up],
      facts: [['Print size', '2 x 2 inches (51 x 51 mm), square'], ['Head size', '1 to 1 3/8 inches (25 to 35 mm) from chin to top of head'], ['Background', 'plain white or off-white, no shadows, texture or objects'], ['Online upload file', 'color, 54 KB to 10 MB'], ['Taken', 'in the last 6 months, glasses off, neutral expression']] },
    { id: 'us-visa', slug: '/us-visa-photo', name: 'US visa (2x2 in, 600x600 px)', short: 'US visa', country: 'United States', flag: 'US', printMM: [2 * IN, 2 * IN], printLabel: '2 x 2 in (51 x 51 mm)', outPx: [600, 600], headFrac: [0.50, 0.69], headLabel: '50% to 69% of the image height, chin to top of head', bg: { name: 'white or off-white', hex: '#ffffff' }, file: { maxKB: 240, note: 'JPEG, 240 KB or less' }, retouch: 'The State Department says photos must not be digitally enhanced or altered to change your appearance. Cropping and resizing are expected.', sources: [SRC.us_visa, SRC.us_dig],
      facts: [['Image size', 'square, from 600 x 600 up to 1200 x 1200 pixels'], ['File', 'JPEG, 24-bit color (sRGB), 240 KB or less'], ['Head size', '50% to 69% of the image height, chin to top of head (1 to 1 3/8 in on a 2 in print)'], ['Background', 'plain white or off-white'], ['Acceptance', 'always at the discretion of the embassy or consulate']] },
    { id: 'dv-lottery', slug: '/dv-lottery-photo', name: 'DV lottery (600x600 px)', short: 'DV lottery', country: 'United States', flag: 'US', printMM: [2 * IN, 2 * IN], printLabel: '2 x 2 in (51 x 51 mm)', outPx: [600, 600], headFrac: [0.50, 0.69], headLabel: '50% to 69% of the image height, chin to top of head', bg: { name: 'white or off-white', hex: '#ffffff' }, file: { maxKB: 240, note: 'JPEG, 240 KB or less' }, retouch: 'Do not digitally alter your appearance. Check the current DV instructions for the entry year before you upload.', sources: [SRC.us_visa, SRC.us_dig, SRC.us_dv],
      facts: [['Image size', 'square, 600 x 600 pixels (the visa range is 600 to 1200 pixels)'], ['File', 'JPEG, color, 240 KB or less'], ['Head size', '50% to 69% of the image height'], ['Background', 'plain white or off-white'], ['Check', 'read the current Diversity Visa entry instructions, they change by year']] },
    { id: 'uk-passport', slug: '/uk-passport-photo', name: 'UK passport (35x45 mm)', short: 'UK passport', country: 'United Kingdom', flag: 'GB', printMM: [35, 45], printLabel: '35 x 45 mm', outPx: [600, 771], headFrac: [29 / 45, 34 / 45], headLabel: '29 to 34 mm chin to crown on a 45 mm photo', bg: { name: 'plain cream or light grey', hex: '#e9e9e6' }, file: { minKB: 50, maxKB: 10240, note: 'digital: at least 600 x 750 px, 50 KB to 10 MB' }, retouch: 'GOV.UK says photos must be unaltered by computer software. For the online application, GOV.UK tells you not to crop your photo because it is cropped for you, so use this tool for printed photos.', sources: [SRC.uk_print, SRC.uk_dig],
      facts: [['Printed size', '45 mm high by 35 mm wide, not cut down from a larger picture'], ['Head size', '29 to 34 mm from crown of head to chin'], ['Background', 'plain cream or light grey, no shadows'], ['Digital photo', 'at least 600 x 750 pixels, 50 KB to 10 MB'], ['Taken', 'in the last month']] },
    { id: 'canada-passport', slug: '/canada-passport-photo', name: 'Canada passport (50x70 mm)', short: 'Canada passport', country: 'Canada', flag: 'CA', printMM: [50, 70], printLabel: '50 x 70 mm (2 x 2 3/4 in)', outPx: [591, 827], headFrac: [31 / 70, 36 / 70], headLabel: '31 to 36 mm chin to crown on a 70 mm photo', bg: { name: 'plain white or light-coloured', hex: '#ffffff' }, file: {}, retouch: 'IRCC does not accept edited photos (it names cutting and pasting you on a white background, filters and AI tools) and says to use a commercial photographer, with professional prints. Home-printed photos are not accepted.', sources: [SRC.ca],
      facts: [['Size', '50 mm wide by 70 mm high (2 x 2 3/4 in)'], ['Face height', '31 mm to 36 mm from chin to crown'], ['Background', 'plain white or light-coloured'], ['Photos', 'color or black and white, taken in the last 6 months'], ['Editing', 'not allowed: color, brightness, contrast, sharpness, or pasting onto a new background']] },
    { id: 'schengen-visa', slug: '/schengen-visa-photo', name: 'EU / Schengen (35x45 mm)', short: 'Schengen visa', country: 'EU / Schengen area', flag: 'EU', printMM: [35, 45], printLabel: '35 x 45 mm', outPx: [413, 531], headFrac: [0.70, 0.80], headLabel: '70% to 80% of the photo height (32 to 36 mm)', bg: { name: 'neutral, light, uniform', hex: '#efefef' }, file: {}, retouch: 'German rules list retouching, filters and blur as reasons for rejection. Treat other consulates the same way.', sources: [SRC.eu_vis, SRC.de_fo, SRC.de_law],
      facts: [['Standard', 'photo must meet ICAO standards (European Commission)'], ['Size', '35 x 45 mm'], ['Face size', '70% to 80% of the photo height, which is 32 to 36 mm on a 45 mm photo'], ['Background', 'neutral, light and without shadows (the German Foreign Office says a neutral grey)'], ['Print', 'sharp, natural skin tone, no creases, high-quality paper'], ['Note', 'long-stay (type D) national visas can differ, check the consulate']] },
    { id: 'india-passport', slug: '/india-passport-photo', name: 'India passport (630x810 px)', short: 'India passport', country: 'India', flag: 'IN', printMM: [35, 45], printLabel: '4.5 x 3.5 cm (45 x 35 mm)', outPx: [630, 810], headFrac: [0.80, 0.85], headLabel: 'face takes up 80% to 85% of the photo', bg: { name: 'white', hex: '#ffffff' }, file: {}, retouch: 'India asks for photos unaltered by computer software and a white background. Keep edits off if your own background is already white.', sources: [SRC.in_icao, SRC.in_adv],
      facts: [['Online photo', '630 x 810 pixels, color'], ['Face size', 'the face takes up 80% to 85% of the photograph, full head from top of hair to bottom of chin'], ['Background', 'white'], ['Paper application', 'one recent color photo 4.5 cm x 3.5 cm on a white background'], ['Distance', 'take it about 1.5 m from the camera']] },
    { id: 'china-visa', slug: '/china-visa-photo', name: 'China visa (online, 354x472 px)', short: 'China visa', country: 'China', flag: 'CN', printMM: [30, 40], printLabel: '354 x 472 px online upload (paper form photo is 33 x 48 mm, see the China paper photo size)', outPx: [354, 472], headFrac: null, headTarget: 0.635, topMarginFrac: 0.085, eyeMinFromBottomFrac: 256 / 472, headLabel: 'hair top 10 to 70 px from the top edge; eyes at least 256 px above the bottom edge', bg: { name: 'white or near white', hex: '#ffffff' }, file: { minKB: 40, maxKB: 120, note: 'JPEG, usually 40 to 120 KB' }, retouch: 'The embassy asks for natural skin tone, no marks or glare. Keep edits to a minimum.', sources: [SRC.cn],
      facts: [['Digital size', 'at least 354 x 472 pixels, no more than 420 x 560 pixels'], ['File', 'JPEG, 24-bit color, usually 40 to 120 KB'], ['Head position', 'centered, hair top 10 to 70 px from the top edge, eyes at least 256 px from the bottom edge (on 354 x 472)'], ['Face width', '205 px plus or minus 14 px (on 354 x 472)'], ['Background', 'white or near white, no frame'], ['Taken', 'in the last 6 months, ears visible']] },
    { id: 'china-visa-paper', slug: '/china-visa-photo', hidden: true, name: 'China visa (paper, 33x48 mm)', short: 'China visa paper', country: 'China', flag: 'CN', printMM: [33, 48], printLabel: '33 x 48 mm', outPx: [390, 567], headFrac: [28 / 48, 33 / 48], headLabel: '28 to 33 mm chin to top of head on a 48 mm photo', bg: { name: 'white or near white', hex: '#ffffff' }, file: {}, retouch: 'Keep edits to a minimum.', sources: [SRC.cn],
      facts: [['Paper photo', '33 mm wide, 48 mm high'], ['Head height', '28 mm to 33 mm from chin to top of head'], ['Space above head', '3 mm to 5 mm'], ['Chin to bottom edge', 'at least 7 mm'], ['Background', 'white or near white']] },
    { id: 'australia-passport', slug: '/australia-passport-photo', name: 'Australia passport (35x45 mm)', short: 'Australia passport', country: 'Australia', flag: 'AU', printMM: [35, 45], printLabel: '35 x 45 mm (allowed 35 to 40 wide, 45 to 50 high)', outPx: [413, 531], headFrac: [32 / 45, 36 / 45], headLabel: '32 to 36 mm chin to crown', bg: { name: 'plain white or light grey', hex: '#f2f2f2' }, file: {}, retouch: 'The Australian Passport Office says no retouching and an edited background is a reason for rejection. It also advises against online photo services and apps and requires dye-sublimation prints on glossy paper, so use this tool only to check framing, then get professional prints.', sources: [SRC.au],
      facts: [['Photo size', '35 to 40 mm wide and 45 to 50 mm high'], ['Face height', '32 to 36 mm from chin to crown'], ['Background', 'plain white or light grey that contrasts with your face'], ['Print', 'dye-sublimation color print on heavy-weight glossy paper, not inkjet'], ['Taken', 'less than 6 months ago']] }
  ];
  function spec(id) { for (var i = 0; i < SPECS.length; i++) if (SPECS[i].id === id) return SPECS[i]; return null; }
  function headRange(s) { return s.headFrac; }
  function headTarget(s) { return s.headTarget != null ? s.headTarget : (s.headFrac[0] + s.headFrac[1]) / 2; }
  function topMargin(s) { if (s.topMarginFrac != null) return s.topMarginFrac; return (1 - headTarget(s)) * 0.42; }
  function dpiOf(s) { return Math.round(s.outPx[0] / (s.printMM[0] / IN)); }

  // ---- Geometry ----
  // Output point = (W/2, H/2) + scale * R(-angle) * (src - (cx, cy)); angle in radians (eye line slope), so the image is rotated by -angle to level the eyes.
  function rot(x, y, a) { var c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; }
  function toOut(st, W, H, p) { var r = rot(p[0] - st.cx, p[1] - st.cy, -st.angle); return [W / 2 + st.scale * r[0], H / 2 + st.scale * r[1]]; }
  function fromOut(st, W, H, q) { var r = rot((q[0] - W / 2) / st.scale, (q[1] - H / 2) / st.scale, st.angle); return [st.cx + r[0], st.cy + r[1]]; }
  // face: {chin:[x,y], crown:[x,y], eyeL:[x,y], eyeR:[x,y]} in source pixels (eyeL = the eye on the image's left)
  function levelAngle(face) { return Math.atan2(face.eyeR[1] - face.eyeL[1], face.eyeR[0] - face.eyeL[0]); }
  function autoCrop(sp, face, W, H) {
    var a = levelAngle(face), oc = rot(face.chin[0], face.chin[1], -a), ot = rot(face.crown[0], face.crown[1], -a), oe = rot((face.eyeL[0] + face.eyeR[0]) / 2, (face.eyeL[1] + face.eyeR[1]) / 2, -a);
    var headLen = oc[1] - ot[1]; if (!(headLen > 4)) return null;
    var scale = headTarget(sp) * sp.outPx[1] / headLen;
    var axisX = (oc[0] + oe[0]) / 2, topY = topMargin(sp) * sp.outPx[1];
    if (sp.eyeMinFromBottomFrac != null) { // keep the eye line above the spec minimum by moving the head up (never closer than 12 px per 472 to the top edge)
      var eyeBelowCrown = (oe[1] - ot[1]) * scale, need = sp.eyeMinFromBottomFrac * 1.02 * sp.outPx[1], maxTop = sp.outPx[1] - need - eyeBelowCrown;
      if (topY > maxTop) topY = Math.max(12 / 472 * sp.outPx[1], maxTop);
    }
    var qcx = axisX, qcy = ot[1] - (topY - sp.outPx[1] / 2) / scale;
    var c = rot(qcx, qcy, a);
    return { scale: scale, angle: a, cx: c[0], cy: c[1] };
  }
  function measure(sp, st, face, srcW, srcH) {
    var W = sp.outPx[0], H = sp.outPx[1];
    var c = toOut(st, W, H, face.chin), t = toOut(st, W, H, face.crown), el = toOut(st, W, H, face.eyeL), er = toOut(st, W, H, face.eyeR);
    var eyeY = (el[1] + er[1]) / 2, headPx = c[1] - t[1], frac = headPx / H;
    var cornersIn = 0, cs = [[0, 0], [W, 0], [0, H], [W, H]];
    for (var i = 0; i < 4; i++) { var p = fromOut(st, W, H, cs[i]); if (p[0] >= 0 && p[0] <= srcW && p[1] >= 0 && p[1] <= srcH) cornersIn++; }
    var heightMM = sp.printMM[1];
    return { headPx: headPx, headFrac: frac, headMM: frac * heightMM, topPx: t[1], chinPx: c[1], eyeFromBottomPx: H - eyeY, centerOffsetFrac: ((c[0] + (el[0] + er[0]) / 2) / 2 - W / 2) / W, tiltDeg: (levelAngle({ eyeL: [el[0], el[1]], eyeR: [er[0], er[1]] })) * 180 / Math.PI, cornersInside: cornersIn };
  }
  var TOL = 0.004; // 0.4% of photo height of rounding slack on range checks
  function checks(sp, m) {
    var out = [], H = sp.outPx[1], W = sp.outPx[0];
    if (sp.headFrac) {
      var lo = sp.headFrac[0], hi = sp.headFrac[1];
      out.push({ id: 'head', ok: m.headFrac >= lo - TOL && m.headFrac <= hi + TOL, label: 'Head size', value: (m.headFrac * 100).toFixed(0) + '% of height (' + m.headMM.toFixed(1) + ' mm)', need: (lo * 100).toFixed(0) + '% to ' + (hi * 100).toFixed(0) + '%' });
    }
    if (sp.topMarginFrac != null && sp.id === 'china-visa') {
      var tp = m.topPx; out.push({ id: 'top', ok: tp >= 10 - 1 && tp <= 70 + 1, label: 'Space above hair', value: Math.round(tp) + ' px', need: '10 to 70 px' });
    }
    if (sp.eyeMinFromBottomFrac != null) out.push({ id: 'eyes', ok: m.eyeFromBottomPx >= 256 / 472 * H - 1, label: 'Eye line from bottom', value: Math.round(m.eyeFromBottomPx) + ' px', need: 'at least ' + Math.round(256 / 472 * H) + ' px' });
    out.push({ id: 'frame', ok: m.topPx >= 0 && m.chinPx <= H, label: 'Whole head in frame', value: m.topPx >= 0 && m.chinPx <= H ? 'yes' : 'cut off', need: 'yes' });
    out.push({ id: 'center', ok: Math.abs(m.centerOffsetFrac) <= 0.03, label: 'Centered', value: (m.centerOffsetFrac * 100).toFixed(1) + '% off', need: 'within 3%' });
    out.push({ id: 'cover', ok: m.cornersInside === 4, warn: true, label: 'Photo fills the frame', value: m.cornersInside === 4 ? 'yes' : 'edges were extended (the photo is cropped tight there)', need: '' });
    return out;
  }
  // ---- Sheets ----
  var SHEETS = [
    { id: '4x6', name: '4 x 6 in', mm: [4 * IN, 6 * IN], free: true }, { id: '10x15', name: '10 x 15 cm', mm: [100, 150], free: true },
    { id: '5x7', name: '5 x 7 in', mm: [5 * IN, 7 * IN] }, { id: '6x8', name: '6 x 8 in', mm: [6 * IN, 8 * IN] }, { id: '8x10', name: '8 x 10 in', mm: [8 * IN, 10 * IN] },
    { id: 'a4', name: 'A4', mm: [210, 297] }, { id: 'letter', name: 'US Letter', mm: [8.5 * IN, 11 * IN] }
  ];
  function sheet(id) { for (var i = 0; i < SHEETS.length; i++) if (SHEETS[i].id === id) return SHEETS[i]; return SHEETS[0]; }
  // Best grid of photos on a sheet. Returns {landscape, cols, rows, gap, x0, y0 (mm), count, w, h}. Tries both orientations and gaps 3, 2, 1, 0 mm; most photos win, then the larger gap.
  function layout(sheetMM, photoMM, marginMM) {
    var best = null, m = marginMM == null ? 0 : marginMM;
    [false, true].forEach(function (ls) {
      var SW = ls ? sheetMM[1] : sheetMM[0], SH = ls ? sheetMM[0] : sheetMM[1];
      [3, 2, 1, 0].forEach(function (g) {
        var cols = Math.floor((SW - 2 * m + g + 1e-6) / (photoMM[0] + g)), rows = Math.floor((SH - 2 * m + g + 1e-6) / (photoMM[1] + g));
        if (cols < 1 || rows < 1) return;
        var count = cols * rows, gw = cols * photoMM[0] + (cols - 1) * g, gh = rows * photoMM[1] + (rows - 1) * g;
        var c = { landscape: ls, cols: cols, rows: rows, gap: g, count: count, sw: SW, sh: SH, x0: (SW - gw) / 2, y0: (SH - gh) / 2, w: photoMM[0], h: photoMM[1] };
        if (!best || count > best.count || (count === best.count && g > best.gap)) best = c;
      });
    });
    return best;
  }
  // slots: [{x,y}] in mm, row by row
  function slots(L) { var s = []; for (var r = 0; r < L.rows; r++) for (var c = 0; c < L.cols; c++) s.push({ x: L.x0 + c * (L.w + L.gap), y: L.y0 + r * (L.h + L.gap) }); return s; }
  // ---- JPEG DPI (JFIF density) ----
  function jpegSetDpi(u8, dpi) {
    var hi = (dpi >> 8) & 255, lo = dpi & 255;
    if (u8[0] !== 0xFF || u8[1] !== 0xD8) throw new Error('not a JPEG');
    if (u8[2] === 0xFF && u8[3] === 0xE0 && u8[6] === 0x4A && u8[7] === 0x46 && u8[8] === 0x49 && u8[9] === 0x46) {
      var o = new Uint8Array(u8); o[13] = 1; o[14] = hi; o[15] = lo; o[16] = hi; o[17] = lo; return o;
    }
    var app0 = [0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, hi, lo, hi, lo, 0, 0];
    var r = new Uint8Array(u8.length + app0.length); r.set(u8.subarray(0, 2), 0); r.set(app0, 2); r.set(u8.subarray(2), 2 + app0.length); return r;
  }
  function jpegDpi(u8) { // reads JFIF density: {units, x, y} or null
    if (u8[2] === 0xFF && u8[3] === 0xE0 && u8[6] === 0x4A && u8[7] === 0x46) return { units: u8[13], x: u8[14] * 256 + u8[15], y: u8[16] * 256 + u8[17] };
    return null;
  }
  var API = { SPECS: SPECS, SRC: SRC, SHEETS: SHEETS, spec: spec, headTarget: headTarget, topMargin: topMargin, dpiOf: dpiOf, toOut: toOut, fromOut: fromOut, levelAngle: levelAngle, autoCrop: autoCrop, measure: measure, checks: checks, sheet: sheet, layout: layout, slots: slots, jpegSetDpi: jpegSetDpi, jpegDpi: jpegDpi, rot: rot };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PP = API;
})(typeof window !== 'undefined' ? window : globalThis);
