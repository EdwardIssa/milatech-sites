// Mila Signature core: pure, dependency-free logic shared by the browser app and node tests.
// Everything here is deterministic and side-effect free. Rendering itself happens on canvas in app.js.

// Handwriting-style webfonts (Google Fonts). Free set renders for everyone; the Pro set is
// listed for everyone to preview, but hi-res/SVG export and the draw tools are what Pro unlocks.
export const FONTS_FREE = [
  { family: 'Great Vibes', label: 'Great Vibes', style: 'Formal script' },
  { family: 'Dancing Script', label: 'Dancing Script', style: 'Casual script' },
  { family: 'Caveat', label: 'Caveat', style: 'Handwritten' },
  { family: 'Sacramento', label: 'Sacramento', style: 'Thin monoline' },
  { family: 'Allura', label: 'Allura', style: 'Elegant script' },
  { family: 'Satisfy', label: 'Satisfy', style: 'Brush script' },
  { family: 'Pacifico', label: 'Pacifico', style: 'Bold retro script' },
  { family: 'Pinyon Script', label: 'Pinyon Script', style: 'Classic calligraphy' },
];
export const FONTS_PRO = [
  { family: 'Alex Brush', label: 'Alex Brush', style: 'Brush calligraphy' },
  { family: 'Parisienne', label: 'Parisienne', style: 'Parisian script' },
  { family: 'Herr Von Muellerhoff', label: 'Herr Von Muellerhoff', style: 'Regal hand' },
  { family: 'Meddon', label: 'Meddon', style: 'Flowing script' },
  { family: 'Monsieur La Doulaise', label: 'Monsieur La Doulaise', style: 'Fine formal hand' },
  { family: 'Mrs Saint Delafield', label: 'Mrs Saint Delafield', style: 'Light signature hand' },
  { family: 'Qwigley', label: 'Qwigley', style: 'Tall script' },
  { family: 'Rochester', label: 'Rochester', style: 'Vintage script' },
  { family: 'Tangerine', label: 'Tangerine', style: 'Calligraphic hand' },
  { family: 'Yellowtail', label: 'Yellowtail', style: 'Strong brush script' },
  { family: 'Homemade Apple', label: 'Homemade Apple', style: 'Real handwriting' },
  { family: 'Shadows Into Light', label: 'Shadows Into Light', style: 'Quick pen hand' },
];
export function allFonts(pro) {
  const free = FONTS_FREE.map(f => ({ ...f, pro: false }));
  const extra = FONTS_PRO.map(f => ({ ...f, pro: true }));
  return pro ? free.concat(extra) : free.concat(extra); // full list is always listed; `pro` flags mark the gated ones
}
export function fontByFamily(family) {
  return allFonts(true).find(f => f.family === family) || null;
}
export function isProFont(family) { const f = fontByFamily(family); return !!(f && f.pro); }

export function googleFontsUrl() {
  const fams = allFonts(true).map(f => 'family=' + encodeURIComponent(f.family).replace(/%20/g, '+')).join('&');
  return 'https://fonts.googleapis.com/css2?' + fams + '&display=swap';
}

const NAME_MAX = 60;
export function normalizeName(name) {
  return String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
}
export function normalizeColor(c, fallback) {
  const d = fallback || '#1a1a2e';
  if (typeof c !== 'string') return d;
  const m = c.trim().match(/^#([0-9a-fA-F]{6})$/);
  return m ? '#' + m[1].toLowerCase() : d;
}
export function clampSlant(deg) {
  const n = Number(deg);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-30, Math.min(30, Math.round(n)));
}
export function clampSize(px) {
  const n = Number(px);
  if (!Number.isFinite(n)) return 96;
  return Math.max(40, Math.min(200, Math.round(n)));
}

// Export plan: what a download is allowed to be, given the tier.
// Free PNG renders at 2x, Pro hi-res at 4x. SVG export is Pro only. Draw-your-own is Pro only.
export function planExport(opts) {
  const o = opts || {};
  const pro = !!o.pro;
  const format = o.format === 'svg' ? 'svg' : 'png';
  if (format === 'svg' && !pro) return { allowed: false, reason: 'pro-svg', format, scale: 0 };
  const hi = !!o.hiRes && pro;
  return { allowed: true, format, scale: hi ? 4 : 2, hiRes: hi };
}
export function canDraw(pro) { return !!pro; }

// ---- draw smoothing (Chaikin corner cutting, pure) ----
// points: [{x, y}, ...] -> smoothed [{x, y}, ...]; endpoints are preserved.
export function chaikin(points, iterations) {
  if (!Array.isArray(points) || points.length < 2) return (points || []).slice();
  let pts = points.map(p => ({ x: +p.x, y: +p.y }));
  const it = Math.max(0, Math.min(4, iterations == null ? 2 : iterations | 0));
  for (let k = 0; k < it; k++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  return pts;
}
// Path segments for canvas quadratic rendering through midpoints.
export function midpointSegments(points) {
  if (!Array.isArray(points) || points.length === 0) return [];
  if (points.length === 1) return [{ move: points[0], dot: true }];
  const segs = [{ move: points[0] }];
  for (let i = 1; i < points.length - 1; i++) {
    const mid = { x: (points[i].x + points[i + 1].x) / 2, y: (points[i].y + points[i + 1].y) / 2 };
    segs.push({ quad: points[i], to: mid });
  }
  segs.push({ line: points[points.length - 1] });
  return segs;
}
// Total path length, used by tests and the draw pad stats.
export function pathLength(points) {
  let L = 0;
  for (let i = 1; i < (points || []).length; i++) L += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return L;
}

export function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
// Deterministic SVG export of a typed signature (references the webfont by family name,
// with generic cursive fallback so it still renders where the font is installed/embedded by the viewer).
export function svgSignature(opts) {
  const o = opts || {};
  const text = normalizeName(o.text || '');
  const family = fontByFamily(o.family) ? o.family : FONTS_FREE[0].family;
  const size = clampSize(o.size || 96);
  const color = normalizeColor(o.color);
  const slant = clampSlant(o.slant || 0);
  const w = Math.max(120, Math.ceil(text.length * size * 0.52) + 48);
  const h = Math.ceil(size * 1.9);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
    '<text x="50%" y="' + Math.ceil(size * 1.25) + '" text-anchor="middle" font-family="' + family + ', cursive" font-size="' + size + '" fill="' + color + '" transform="skewX(' + (-slant) + ')">' + escapeXml(text) + '</text></svg>';
}
export default { FONTS_FREE, FONTS_PRO, allFonts, fontByFamily, isProFont, googleFontsUrl, normalizeName, normalizeColor, clampSlant, clampSize, planExport, canDraw, chaikin, midpointSegments, pathLength, escapeXml, svgSignature };
