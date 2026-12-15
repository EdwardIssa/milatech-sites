// Mila Seating core: pure seating-chart logic. No network, no DOM, no deps.
// Chart model, table/seat geometry, name-list and CSV parsing, seat assignment,
// free-tier limits, serialization, a plain-text chart summary, and a small
// dependency-free PDF writer for the summary. Everything deterministic.

export const FREE_SEAT_LIMIT = 30;
export const MAX_SEATS_PER_TABLE = 60;
export const SHAPES = ['round', 'rect'];

// ---------- chart model ----------
export function createChart(title) {
  return { v: 1, title: String(title || 'My seating chart').slice(0, 80), seq: 0, tables: [], guests: [] };
}
function nextId(chart, kind) { chart.seq = (chart.seq || 0) + 1; return kind + chart.seq; }
export function addTable(chart, opts = {}) {
  const shape = SHAPES.includes(opts.shape) ? opts.shape : 'round';
  const seats = clampSeats(opts.seats == null ? (shape === 'round' ? 8 : 10) : opts.seats);
  const n = chart.tables.length;
  const t = {
    id: nextId(chart, 't'),
    label: String(opts.label || ('Table ' + (n + 1))).slice(0, 40),
    shape, seats,
    x: opts.x != null ? opts.x : 20 + (n % 3) * 30,
    y: opts.y != null ? opts.y : 24 + Math.floor(n / 3) * 36
  };
  chart.tables.push(t);
  return t;
}
export function clampSeats(n) { n = Math.round(Number(n) || 0); return Math.min(MAX_SEATS_PER_TABLE, Math.max(1, n)); }
export function findTable(chart, id) { return chart.tables.find(t => t.id === id) || null; }
export function findGuest(chart, id) { return chart.guests.find(g => g.id === id) || null; }
export function removeTable(chart, tableId) {
  chart.tables = chart.tables.filter(t => t.id !== tableId);
  for (const g of chart.guests) if (g.tableId === tableId) { g.tableId = null; g.seat = null; }
}
export function setTableSeats(chart, tableId, seats) {
  const t = findTable(chart, tableId); if (!t) return;
  t.seats = clampSeats(seats);
  for (const g of chart.guests) if (g.tableId === tableId && g.seat >= t.seats) { g.tableId = null; g.seat = null; }
}
export function addGuest(chart, name) {
  name = cleanName(name); if (!name) return null;
  const g = { id: nextId(chart, 'g'), name, tableId: null, seat: null };
  chart.guests.push(g);
  return g;
}
export function addGuests(chart, names) { let n = 0; for (const nm of names || []) if (addGuest(chart, nm)) n++; return n; }
export function removeGuest(chart, guestId) { chart.guests = chart.guests.filter(g => g.id !== guestId); }
export function cleanName(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 60); }

// ---------- name lists and CSV ----------
export function parseNameList(text) {
  const seen = new Set(), out = [];
  for (const part of String(text || '').split(/[\r\n]+/)) {
    const nm = cleanName(part);
    if (!nm) continue;
    const k = nm.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k); out.push(nm);
  }
  return out;
}
export function parseCSVRows(text) {
  const rows = []; let row = [], cell = '', q = false;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.length > 1 || row[0] !== '') rows.push(row);
  return rows;
}
export function parseCSV(text) {
  const rows = parseCSVRows(text);
  if (!rows.length) return [];
  let col = 0, start = 0;
  const head = rows[0].map(h => String(h).trim().toLowerCase());
  const hi = head.findIndex(h => /^(full\s*)?name$|guest|student|attendee/.test(h));
  if (hi >= 0) { col = hi; start = 1; }
  const names = [];
  for (let i = start; i < rows.length; i++) names.push(rows[i][col] || '');
  return parseNameList(names.join('\n'));
}

// ---------- seats ----------
export function seatPositions(table) {
  const n = table.seats, out = [];
  if (table.shape === 'round') {
    for (let i = 0; i < n; i++) {
      const a = (-90 + (360 / n) * i) * Math.PI / 180;
      out.push({ i, x: 0.5 + 0.66 * Math.cos(a), y: 0.5 + 0.66 * Math.sin(a) });
    }
  } else {
    const top = Math.ceil(n / 2), bot = n - top;
    for (let j = 0; j < top; j++) out.push({ i: j, x: (j + 1) / (top + 1), y: -0.22 });
    for (let j = 0; j < bot; j++) out.push({ i: top + j, x: (j + 1) / (bot + 1), y: 1.22 });
  }
  return out;
}
export function guestAt(chart, tableId, seat) {
  return chart.guests.find(g => g.tableId === tableId && g.seat === seat) || null;
}
export function assignSeat(chart, guestId, tableId, seat, swap = false) {
  const g = findGuest(chart, guestId), t = findTable(chart, tableId);
  if (!g || !t || seat == null || seat < 0 || seat >= t.seats) return false;
  const occ = guestAt(chart, tableId, seat);
  if (occ && occ.id !== g.id) {
    if (swap && g.tableId) { occ.tableId = g.tableId; occ.seat = g.seat; }
    else { occ.tableId = null; occ.seat = null; }
  }
  g.tableId = tableId; g.seat = seat;
  return true;
}
export function unassign(chart, guestId) { const g = findGuest(chart, guestId); if (g) { g.tableId = null; g.seat = null; } }
export function totalSeats(chart) { return chart.tables.reduce((a, t) => a + t.seats, 0); }
export function seatedCount(chart) { return chart.guests.filter(g => g.tableId).length; }
export function unseated(chart) { return chart.guests.filter(g => !g.tableId); }
export function seatLimitOk(chart, pro, extra = 0) { return !!pro || totalSeats(chart) + extra <= FREE_SEAT_LIMIT; }
export function autoAssign(chart) {
  let placed = 0;
  const pool = unseated(chart);
  for (const t of chart.tables) {
    for (let s = 0; s < t.seats && pool.length; s++) {
      if (!guestAt(chart, t.id, s)) { const g = pool.shift(); g.tableId = t.id; g.seat = s; placed++; }
    }
    if (!pool.length) break;
  }
  return placed;
}
export function clearAssignments(chart) { for (const g of chart.guests) { g.tableId = null; g.seat = null; } }

// ---------- serialization ----------
export function serialize(chart) { return JSON.stringify(chart); }
export function deserialize(text) {
  let c; try { c = JSON.parse(text); } catch { return null; }
  if (!c || !Array.isArray(c.tables) || !Array.isArray(c.guests)) return null;
  const out = createChart(c.title);
  out.seq = Number(c.seq) || 0;
  for (const t of c.tables) {
    if (!t || typeof t.id !== 'string') return null;
    out.tables.push({ id: t.id, label: cleanName(t.label) || 'Table', shape: SHAPES.includes(t.shape) ? t.shape : 'round', seats: clampSeats(t.seats), x: num(t.x, 50), y: num(t.y, 50) });
  }
  for (const g of c.guests) {
    if (!g || typeof g.id !== 'string') return null;
    const nm = cleanName(g.name); if (!nm) continue;
    const t = g.tableId && findTable(out, g.tableId) ? g.tableId : null;
    const seat = t != null && Number.isInteger(g.seat) && g.seat >= 0 && g.seat < findTable(out, t).seats && !guestAt(out, t, g.seat) ? g.seat : null;
    out.guests.push({ id: g.id, name: nm, tableId: seat != null ? t : null, seat });
  }
  return out;
}
function num(v, d) { v = Number(v); return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : d; }

// ---------- summary + PDF ----------
export function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
export function summaryLines(chart) {
  const lines = [chart.title || 'Seating chart', ''];
  for (const t of chart.tables) {
    lines.push(t.label + ' (' + (t.shape === 'round' ? 'round' : 'rectangular') + ', ' + t.seats + ' seats)');
    for (let s = 0; s < t.seats; s++) {
      const g = guestAt(chart, t.id, s);
      lines.push('  Seat ' + (s + 1) + ': ' + (g ? g.name : '(empty)'));
    }
    lines.push('');
  }
  const un = unseated(chart);
  lines.push('Not seated yet (' + un.length + '): ' + (un.length ? un.map(g => g.name).join(', ') : 'none'));
  lines.push('');
  lines.push('Made with Mila Seating - seating.milatech.tech');
  return lines;
}
function pdfEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[^\x20-\x7E]/g, '?'); }
export function wrapLine(line, width = 92) {
  const out = [];
  let s = String(line);
  while (s.length > width) {
    let cut = s.lastIndexOf(' ', width);
    if (cut < 20) cut = width;
    out.push(s.slice(0, cut)); s = s.slice(cut).replace(/^ /, '');
  }
  out.push(s);
  return out;
}
export function buildPdf(lines, title) {
  const wrapped = [];
  for (const l of lines) for (const w of wrapLine(l)) wrapped.push(w);
  const perPage = 46, pages = [];
  for (let i = 0; i < wrapped.length; i += perPage) pages.push(wrapped.slice(i, i + perPage));
  if (!pages.length) pages.push([]);
  const objs = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  const kids = [];
  pages.forEach((pg, pi) => {
    const pageObj = 4 + pi * 2, contObj = pageObj + 1;
    kids.push(pageObj + ' 0 R');
    let content = 'BT /F1 15 Tf 56 756 Td (' + pdfEsc(title || 'Seating chart') + ') Tj ET\n';
    content += 'BT /F1 11 Tf 56 730 Td 15 TL ';
    content += pg.map(l => '(' + pdfEsc(l) + ') Tj T*').join(' ') + ' ET';
    objs[contObj] = '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream';
    objs[pageObj] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ' + contObj + ' 0 R >>';
  });
  objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>';
  let out = '%PDF-1.4\n';
  const offsets = [0];
  const maxObj = 3 + pages.length * 2;
  for (let i = 1; i <= maxObj; i++) { offsets[i] = out.length; out += i + ' 0 obj\n' + objs[i] + '\nendobj\n'; }
  const xrefAt = out.length;
  out += 'xref\n0 ' + (maxObj + 1) + '\n0000000000 65535 f \n';
  for (let i = 1; i <= maxObj; i++) out += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  out += 'trailer\n<< /Size ' + (maxObj + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefAt + '\n%%EOF';
  return new TextEncoder().encode(out);
}

const MilaCore = { FREE_SEAT_LIMIT, MAX_SEATS_PER_TABLE, SHAPES, createChart, addTable, clampSeats, findTable, findGuest, removeTable, setTableSeats, addGuest, addGuests, removeGuest, cleanName, parseNameList, parseCSVRows, parseCSV, seatPositions, guestAt, assignSeat, unassign, totalSeats, seatedCount, unseated, seatLimitOk, autoAssign, clearAssignments, serialize, deserialize, escapeHtml, summaryLines, wrapLine, buildPdf };
if (typeof globalThis !== 'undefined') globalThis.MilaCore = MilaCore;
export default MilaCore;
