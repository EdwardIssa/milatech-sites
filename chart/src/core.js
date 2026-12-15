// Mila Chart core: pure chart-data logic plus canvas and SVG renderers.
// No network, no storage, no deps. Parsing (CSV/TSV paste), scales, pie
// geometry, colors/themes, Pro feature gates, and two renderers that share
// one layout so the on-screen chart and the SVG export agree.

export const CHART_TYPES = ['bar', 'line', 'pie', 'doughnut'];
export const FREE_TYPES = ['bar', 'line', 'pie'];
export const FREE_MAX_DATASETS = 1;
export const MAX_DATASETS = 6;
export const MAX_ROWS = 60;
export const BASE_W = 920;
export const BASE_H = 620;
export const THEMES = {
  lagoon: ['#2563eb', '#0891b2', '#059669', '#d97706', '#dc2626', '#7c3aed', '#db2777', '#65a30d'],
  sunset: ['#f97316', '#ef4444', '#ec4899', '#8b5cf6', '#f59e0b', '#84cc16', '#06b6d4', '#78716c'],
  berry: ['#7c3aed', '#db2777', '#2563eb', '#0d9488', '#eab308', '#64748b', '#f97316', '#22c55e'],
  slate: ['#334155', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6', '#f472b6']
};
export const DEFAULT_THEME = 'lagoon';
export const INK = '#1c1f26';
export const MUTED = '#6b7184';
export const GRID = '#e3e6f0';

export function featuresFor(pro) {
  return {
    types: pro ? CHART_TYPES.slice() : FREE_TYPES.slice(),
    maxDatasets: pro ? MAX_DATASETS : FREE_MAX_DATASETS,
    csvImport: !!pro, svg: !!pro, hires: !!pro, customColors: !!pro, themes: !!pro
  };
}
export function typeAllowed(type, pro) { return featuresFor(pro).types.includes(type); }

// ---------- parsing ----------
export function splitRows(text) {
  const rows = []; let row = [], cell = '', q = false;
  const s = String(text || '');
  const delim = s.includes('\t') ? '\t' : ',';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      rows.push(row); row = [];
    } else cell += c;
  }
  row.push(cell); rows.push(row);
  return rows.filter(r => r.some(c => String(c).trim() !== ''));
}
export function parseNumber(s) {
  if (s == null) return null;
  const t = String(s).replace(/[$€£,\s]/g, '').replace(/%$/, '');
  if (t === '' || t === '-' || t === '–') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
export function isNumericCell(s) { return parseNumber(s) !== null; }

// Parse pasted/typed table text into { labels, datasets: [{name, values}] }.
// Row 0 is a header when it has a non-numeric cell beyond column 0 (or an
// empty corner cell) and a second row exists. Column 0 is the label column
// unless every cell in it is numeric and there is no header.
export function parseTable(text) {
  const rows = splitRows(text).slice(0, MAX_ROWS + 1);
  if (!rows.length) return { labels: [], datasets: [] };
  const width = Math.max(...rows.map(r => r.length));
  const headerRow = rows.length > 1 && width > 1 && rows[0].slice(1).some(c => !isNumericCell(c));
  const body = headerRow ? rows.slice(1) : rows;
  const hasLabels = width > 1 || body.some(r => !isNumericCell(r[0]));
  const nSeries = hasLabels ? width - 1 : 1;
  const labels = [], datasets = [];
  for (let d = 0; d < nSeries; d++) {
    const nm = headerRow ? String(rows[0][(hasLabels ? d + 1 : d)] || '').trim() : '';
    datasets.push({ name: nm || ('Series ' + (d + 1)), color: null, values: [] });
  }
  body.forEach((r, i) => {
    labels.push(hasLabels ? (String(r[0] == null ? '' : r[0]).trim() || ('Item ' + (i + 1))) : String(i + 1));
    for (let d = 0; d < nSeries; d++) datasets[d].values.push(parseNumber(r[hasLabels ? d + 1 : d]));
  });
  return { labels: labels.slice(0, MAX_ROWS), datasets: datasets.map(ds => ({ ...ds, values: ds.values.slice(0, MAX_ROWS) })) };
}
export function specToCsv(spec) {
  const head = [''].concat(spec.datasets.map(d => csvCell(d.name))).join(',');
  const lines = [head];
  spec.labels.forEach((lab, i) => {
    lines.push([csvCell(lab)].concat(spec.datasets.map(d => {
      const v = d.values[i];
      return v == null ? '' : String(v);
    })).join(','));
  });
  return lines.join('\n');
}
function csvCell(s) { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }

// ---------- spec ----------
export function createSpec() {
  return { title: '', type: 'bar', theme: DEFAULT_THEME, legend: true, labels: [], datasets: [] };
}
export function validateSpec(spec) {
  const problems = [];
  if (!spec || !spec.labels.length || !spec.datasets.length) problems.push('No data yet. Paste or type at least one row of numbers.');
  else if (spec.datasets.every(d => d.values.every(v => v == null))) problems.push('No numbers found. Values must be plain numbers (120, 45.5, $1,200 and 30% all work).');
  if (spec && (spec.type === 'pie' || spec.type === 'doughnut') && spec.datasets.length && spec.datasets[0].values.some(v => v != null && v < 0)) problems.push('Pie and doughnut charts cannot show negative values.');
  return problems;
}
export function normalizeColor(s) {
  if (typeof s !== 'string') return null;
  const t = s.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(t)) return t;
  if (/^#[0-9a-f]{3}$/.test(t)) return '#' + t[1] + t[1] + t[2] + t[2] + t[3] + t[3];
  return null;
}
export function themeColors(spec) { return THEMES[spec.theme] || THEMES[DEFAULT_THEME]; }
export function datasetColor(spec, di) {
  const ds = spec.datasets[di];
  const c = ds && normalizeColor(ds.color || '');
  if (c) return c;
  const th = themeColors(spec);
  return th[di % th.length];
}
export function sliceColor(spec, i) {
  const th = themeColors(spec);
  return th[i % th.length];
}

// ---------- scales and geometry ----------
function roundNice(v) { return Math.abs(v) >= 1000 ? Math.round(v) : Math.round(v * 100) / 100; }
export function niceScale(min, max, ticks = 5) {
  if (!Number.isFinite(min)) min = 0;
  if (!Number.isFinite(max)) max = 1;
  if (min === max) { max = min + 1; }
  const span = max - min;
  const raw = span / ticks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  let step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  step *= mag;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const out = [];
  for (let v = lo; v <= hi + step * 1e-9; v += step) out.push(roundNice(v));
  return { min: roundNice(lo), max: roundNice(hi), step, ticks: out };
}
export function dataRange(spec) {
  let mn = Infinity, mx = -Infinity;
  for (const d of spec.datasets) for (const v of d.values) { if (v == null) continue; if (v < mn) mn = v; if (v > mx) mx = v; }
  if (mn === Infinity) { mn = 0; mx = 1; }
  return { min: Math.min(0, mn), max: Math.max(0, mx) };
}
export function pieSlices(values) {
  const vals = (values || []).map(v => (v != null && v > 0 ? v : 0));
  const total = vals.reduce((a, b) => a + b, 0);
  let a = -Math.PI / 2;
  const slices = vals.map((v, i) => {
    const frac = total > 0 ? v / total : 0;
    const s = { i, value: v, frac, start: a, end: a + frac * Math.PI * 2 };
    a = s.end;
    return s;
  });
  return { total, slices };
}
export function fmtNum(v) {
  if (v == null) return '';
  if (Number.isInteger(v)) return String(v);
  return String(Math.round(v * 100) / 100);
}
export function fmtPct(frac) { return (Math.round(frac * 1000) / 10).toString().replace(/\.0$/, '') + '%'; }
export function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
const escXml = escapeHtml;

// ---------- shared layout ----------
export function legendItems(spec) {
  if (spec.type === 'pie' || spec.type === 'doughnut') {
    const ds = spec.datasets[0] || { values: [] };
    const { slices } = pieSlices(ds.values);
    return spec.labels.map((lab, i) => ({ color: sliceColor(spec, i), text: lab + ' ' + fmtPct(slices[i] ? slices[i].frac : 0) }));
  }
  return spec.datasets.map((d, di) => ({ color: datasetColor(spec, di), text: d.name }));
}
export function legendLayout(spec, W) {
  if (spec.legend === false) return { rows: [], height: 0 };
  const items = legendItems(spec);
  const rows = []; let row = [], x = 14;
  const maxX = W - 14;
  for (const it of items.slice(0, 18)) {
    const w = 18 + it.text.length * 7.2 + 16;
    if (x + w > maxX && row.length) { rows.push(row); row = []; x = 14; }
    row.push({ ...it, x }); x += w;
  }
  if (row.length) rows.push(row);
  return { rows, height: rows.length ? rows.length * 24 + 6 : 0 };
}
export function plotLayout(spec, W, H) {
  const hasTitle = !!(spec.title && spec.title.trim());
  const top = hasTitle ? 56 : 20;
  const legend = legendLayout(spec, W);
  const bottomPad = (spec.type === 'pie' || spec.type === 'doughnut') ? 10 + legend.height : 34 + legend.height;
  return { top, bottom: H - bottomPad, left: spec.type === 'pie' || spec.type === 'doughnut' ? 14 : 60, right: W - 16, hasTitle, legend };
}
function trunc(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

// ---------- SVG renderer (Pro export; mirrors the canvas chart) ----------
export function buildSvg(spec, W = BASE_W, H = BASE_H) {
  const L = plotLayout(spec, W, H);
  const pw = L.right - L.left, ph = L.bottom - L.top;
  const u = W / BASE_W;
  const parts = [];
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">');
  parts.push('<rect width="' + W + '" height="' + H + '" fill="#ffffff"/>');
  if (L.hasTitle) parts.push('<text x="' + W / 2 + '" y="' + 38 * u + '" font-family="system-ui, Arial, sans-serif" font-size="' + 26 * u + '" font-weight="700" fill="' + INK + '" text-anchor="middle">' + escXml(trunc(spec.title, 60)) + '</text>');
  const isPie = spec.type === 'pie' || spec.type === 'doughnut';
  if (!isPie) {
    const range = dataRange(spec);
    const sc = niceScale(range.min, range.max, 5);
    const y = v => L.bottom - (v - sc.min) / (sc.max - sc.min) * ph;
    for (const t of sc.ticks) {
      parts.push('<line x1="' + L.left + '" y1="' + y(t) + '" x2="' + L.right + '" y2="' + y(t) + '" stroke="' + GRID + '" stroke-width="1"/>');
      parts.push('<text x="' + (L.left - 8) + '" y="' + (y(t) + 4 * u) + '" font-family="system-ui, Arial" font-size="' + 12 * u + '" fill="' + MUTED + '" text-anchor="end">' + fmtNum(t) + '</text>');
    }
    const n = spec.labels.length, m = spec.datasets.length;
    const band = pw / Math.max(1, n);
    if (spec.type === 'bar') {
      const bw = Math.min(46 * u, (band * 0.72) / Math.max(1, m));
      spec.labels.forEach((lab, i) => {
        const cx = L.left + band * i + band / 2;
        spec.datasets.forEach((d, di) => {
          const v = d.values[i]; if (v == null) return;
          const x0 = cx - (bw * m) / 2 + di * bw;
          const yv = y(v), y0 = y(0);
          parts.push('<rect x="' + r2(x0) + '" y="' + r2(Math.min(yv, y0)) + '" width="' + r2(bw * 0.86) + '" height="' + r2(Math.abs(y0 - yv)) + '" fill="' + datasetColor(spec, di) + '"/>');
        });
        parts.push('<text x="' + cx + '" y="' + (L.bottom + 20 * u) + '" font-family="system-ui, Arial" font-size="' + 12.5 * u + '" fill="' + MUTED + '" text-anchor="middle">' + escXml(trunc(lab, 14)) + '</text>');
      });
    } else { // line
      spec.datasets.forEach((d, di) => {
        const pts = [];
        spec.labels.forEach((lab, i) => {
          const v = d.values[i]; if (v == null) return;
          pts.push([L.left + band * i + band / 2, y(v)]);
        });
        if (pts.length) {
          const col = datasetColor(spec, di);
          const line = pts.map(p => r2(p[0]) + ',' + r2(p[1])).join(' ');
          parts.push('<polyline points="' + line + '" fill="none" stroke="' + col + '" stroke-width="' + 2.6 * u + '" stroke-linejoin="round" stroke-linecap="round"/>');
          for (const p of pts) parts.push('<circle cx="' + r2(p[0]) + '" cy="' + r2(p[1]) + '" r="' + 3.6 * u + '" fill="' + col + '"/>');
        }
      });
      spec.labels.forEach((lab, i) => {
        parts.push('<text x="' + (L.left + band * i + band / 2) + '" y="' + (L.bottom + 20 * u) + '" font-family="system-ui, Arial" font-size="' + 12.5 * u + '" fill="' + MUTED + '" text-anchor="middle">' + escXml(trunc(lab, 14)) + '</text>');
      });
    }
  } else {
    const ds = spec.datasets[0] || { values: [] };
    const { slices } = pieSlices(ds.values);
    const cx = L.left + pw / 2, cy = L.top + ph / 2;
    const R = Math.min(pw, ph) / 2 - 6;
    for (const s of slices) {
      if (s.frac <= 0) continue;
      const col = sliceColor(spec, s.i);
      if (s.frac >= 0.9999) { parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="' + col + '"/>'); continue; }
      const x1 = cx + R * Math.cos(s.start), y1 = cy + R * Math.sin(s.start);
      const x2 = cx + R * Math.cos(s.end), y2 = cy + R * Math.sin(s.end);
      const laf = s.frac > 0.5 ? 1 : 0;
      parts.push('<path d="M ' + cx + ' ' + cy + ' L ' + r2(x1) + ' ' + r2(y1) + ' A ' + R + ' ' + R + ' 0 ' + laf + ' 1 ' + r2(x2) + ' ' + r2(y2) + ' Z" fill="' + col + '" stroke="#ffffff" stroke-width="2"/>');
    }
    if (spec.type === 'doughnut' && slices.some(s => s.frac > 0)) parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r2(R * 0.55) + '" fill="#ffffff"/>');
  }
  L.legend.rows.forEach((row, ri) => {
    const ly = L.bottom + (isPie ? 22 : 48) * u + ri * 24 * u;
    for (const it of row) {
      parts.push('<rect x="' + it.x + '" y="' + (ly - 10 * u) + '" width="' + 12 * u + '" height="' + 12 * u + '" rx="3" fill="' + it.color + '"/>');
      parts.push('<text x="' + (it.x + 18 * u) + '" y="' + ly + '" font-family="system-ui, Arial" font-size="' + 12.5 * u + '" fill="' + INK + '">' + escXml(trunc(it.text, 26)) + '</text>');
    }
  });
  parts.push('</svg>');
  return parts.join('\n');
}
function r2(v) { return Math.round(v * 100) / 100; }

// ---------- canvas renderer (live preview + PNG export) ----------
export function drawChart(ctx, spec, W, H) {
  const L = plotLayout(spec, W, H);
  const pw = L.right - L.left, ph = L.bottom - L.top;
  const u = W / BASE_W;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';
  if (L.hasTitle) {
    ctx.fillStyle = INK; ctx.font = '700 ' + 26 * u + 'px system-ui, Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(trunc(spec.title, 60), W / 2, 38 * u);
  }
  const isPie = spec.type === 'pie' || spec.type === 'doughnut';
  if (!isPie) {
    const range = dataRange(spec);
    const sc = niceScale(range.min, range.max, 5);
    const y = v => L.bottom - (v - sc.min) / (sc.max - sc.min) * ph;
    ctx.font = 12 * u + 'px system-ui, Arial'; ctx.textAlign = 'right';
    for (const t of sc.ticks) {
      ctx.strokeStyle = GRID; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(L.left, y(t)); ctx.lineTo(L.right, y(t)); ctx.stroke();
      ctx.fillStyle = MUTED; ctx.fillText(fmtNum(t), L.left - 8, y(t) + 4 * u);
    }
    const n = spec.labels.length, m = spec.datasets.length;
    const band = pw / Math.max(1, n);
    ctx.textAlign = 'center'; ctx.fillStyle = MUTED; ctx.font = 12.5 * u + 'px system-ui, Arial';
    if (spec.type === 'bar') {
      const bw = Math.min(46 * u, (band * 0.72) / Math.max(1, m));
      spec.labels.forEach((lab, i) => {
        const cx = L.left + band * i + band / 2;
        spec.datasets.forEach((d, di) => {
          const v = d.values[i]; if (v == null) return;
          const x0 = cx - (bw * m) / 2 + di * bw;
          const yv = y(v), y0 = y(0);
          ctx.fillStyle = datasetColor(spec, di);
          ctx.fillRect(x0, Math.min(yv, y0), bw * 0.86, Math.max(1, Math.abs(y0 - yv)));
        });
        ctx.fillStyle = MUTED;
        ctx.fillText(trunc(lab, 14), cx, L.bottom + 20 * u);
      });
    } else {
      spec.datasets.forEach((d, di) => {
        const col = datasetColor(spec, di);
        const pts = [];
        spec.labels.forEach((lab, i) => {
          const v = d.values[i]; if (v == null) return;
          pts.push([L.left + band * i + band / 2, y(v)]);
        });
        if (pts.length > 1) {
          ctx.beginPath();
          ctx.moveTo(pts[0][0], L.bottom);
          pts.forEach(p => ctx.lineTo(p[0], p[1]));
          ctx.lineTo(pts[pts.length - 1][0], L.bottom);
          ctx.closePath();
          ctx.fillStyle = col + '26'; ctx.fill();
        }
        ctx.beginPath();
        pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
        ctx.strokeStyle = col; ctx.lineWidth = 2.6 * u; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
        ctx.fillStyle = col;
        for (const p of pts) { ctx.beginPath(); ctx.arc(p[0], p[1], 3.6 * u, 0, Math.PI * 2); ctx.fill(); }
      });
      ctx.fillStyle = MUTED;
      spec.labels.forEach((lab, i) => ctx.fillText(trunc(lab, 14), L.left + band * i + band / 2, L.bottom + 20 * u));
    }
  } else {
    const ds = spec.datasets[0] || { values: [] };
    const { slices } = pieSlices(ds.values);
    const cx = L.left + pw / 2, cy = L.top + ph / 2;
    const R = Math.min(pw, ph) / 2 - 6;
    for (const s of slices) {
      if (s.frac <= 0) continue;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, s.start, s.end);
      ctx.closePath();
      ctx.fillStyle = sliceColor(spec, s.i); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    }
    if (spec.type === 'doughnut' && slices.some(s => s.frac > 0)) {
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill();
    }
  }
  ctx.textAlign = 'left'; ctx.font = 12.5 * u + 'px system-ui, Arial';
  L.legend.rows.forEach((row, ri) => {
    const ly = L.bottom + (isPie ? 22 : 48) * u + ri * 24 * u;
    for (const it of row) {
      ctx.fillStyle = it.color; ctx.fillRect(it.x, ly - 10 * u, 12 * u, 12 * u);
      ctx.fillStyle = INK; ctx.fillText(trunc(it.text, 26), it.x + 18 * u, ly);
    }
  });
}

const MilaCore = { CHART_TYPES, FREE_TYPES, FREE_MAX_DATASETS, MAX_DATASETS, MAX_ROWS, BASE_W, BASE_H, THEMES, DEFAULT_THEME, featuresFor, typeAllowed, splitRows, parseNumber, isNumericCell, parseTable, specToCsv, createSpec, validateSpec, normalizeColor, themeColors, datasetColor, sliceColor, niceScale, dataRange, pieSlices, fmtNum, fmtPct, escapeHtml, legendItems, legendLayout, plotLayout, buildSvg, drawChart };
if (typeof globalThis !== 'undefined') globalThis.MilaCore = MilaCore;
export default MilaCore;
