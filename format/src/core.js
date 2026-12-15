// Mila Format core: pure, local-only formatting/conversion functions. No network, no deps.
function posToLineCol(text, pos) {
  let line = 1, col = 1;
  for (let i = 0; i < pos && i < text.length; i++) { if (text[i] === '\n') { line++; col = 1; } else col++; }
  return { line, col };
}
export function parseJson(text) {
  try { return { ok: true, value: JSON.parse(text), error: null }; }
  catch (e) {
    let pos = null;
    const m = /position (\d+)/i.exec(e.message || '');
    if (m) pos = Number(m[1]);
    if (pos === null) pos = 0;
    const lc = posToLineCol(String(text), pos);
    return { ok: false, value: null, error: { message: e.message, line: lc.line, col: lc.col, pos } };
  }
}
export function validateJson(text) { const r = parseJson(text); return { valid: r.ok, error: r.error }; }
export function formatJson(text, indent) {
  const r = parseJson(text); if (!r.ok) throw Object.assign(new Error(r.error.message), r.error);
  const ind = indent === 'tab' ? '\t' : (indent === 4 || indent === '4' ? 4 : 2);
  return JSON.stringify(r.value, null, ind);
}
export function minifyJson(text) { const r = parseJson(text); if (!r.ok) throw Object.assign(new Error(r.error.message), r.error); return JSON.stringify(r.value); }
export function jsonTree(value, key) {
  const t = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  const node = { key: key === undefined ? '(root)' : String(key), type: t, children: [] };
  if (t === 'object') for (const k of Object.keys(value)) node.children.push(jsonTree(value[k], k));
  else if (t === 'array') value.forEach((v, i) => node.children.push(jsonTree(v, i)));
  else node.value = value;
  return node;
}
export function treeText(value) {
  const lines = [];
  (function walk(n, d) {
    const pad = '  '.repeat(d);
    lines.push(pad + n.key + ' : ' + n.type + (n.value !== undefined ? ' = ' + JSON.stringify(n.value) : ''));
    n.children.forEach(c => walk(c, d + 1));
  })(jsonTree(value), 0);
  return lines.join('\n');
}
// ---- XML (simple tokenizer) ----
function xmlTokens(text) {
  const toks = []; const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<![^>]*>|<\/[^>]+>|<[^>]+\/>|<[^>]+>|[^<]+/g; let m;
  while ((m = re.exec(text))) toks.push(m[0]);
  return toks;
}
export function formatXml(text) {
  const toks = xmlTokens(String(text).trim()).map(t => t.trim()).filter(Boolean); let depth = 0; const out = [];
  for (let i = 0; i < toks.length; i++) {
    const tok = toks[i];
    const isClose = /^<\//.test(tok), isSelf = /\/>$/.test(tok) || /^<\?/.test(tok) || /^<!/.test(tok);
    // inline: <tag>text</tag> stays on one line
    if (!isClose && !isSelf && /^</.test(tok) && i + 2 < toks.length + 1 && toks[i + 1] && !/^</.test(toks[i + 1]) && /^<\//.test(toks[i + 2] || '')) {
      out.push('  '.repeat(depth) + tok + toks[i + 1] + toks[i + 2]); i += 2; continue;
    }
    if (isClose) depth = Math.max(0, depth - 1);
    out.push('  '.repeat(depth) + tok);
    if (!isClose && !isSelf && /^</.test(tok)) depth++;
  }
  return out.join('\n');
}
export function minifyXml(text) { return xmlTokens(String(text)).map(t => /^[^<]/.test(t) ? t.trim() : t.trim()).join('').replace(/>\s+</g, '><').trim(); }
// ---- SQL (format only, never executed) ----
const SQL_KW = ['SELECT','FROM','WHERE','GROUP BY','ORDER BY','HAVING','LIMIT','OFFSET','LEFT JOIN','RIGHT JOIN','INNER JOIN','OUTER JOIN','FULL JOIN','CROSS JOIN','JOIN','UNION ALL','UNION','INSERT INTO','VALUES','UPDATE','SET','DELETE FROM','CREATE TABLE','ON','AND','OR'];
export function formatSql(text) {
  let s = ' ' + String(text).replace(/\s+/g, ' ').trim() + ' ';
  const done = [];
  for (const kw of [...SQL_KW].sort((a, b) => b.length - a.length)) {
    const re = new RegExp('\\s' + kw.replace(/ /g, '\\s+') + '\\s', 'gi');
    s = s.replace(re, () => { const tok = '\u0001' + done.length + '\u0002'; done.push('\n' + kw + ' '); return tok; });
  }
  s = s.replace(/\u0001(\d+)\u0002/g, (m, i) => done[Number(i)]);
  s = s.replace(/\s*,\s*/g, ', ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
  return s.trim().split('\n').map(l => l.trim()).filter(Boolean).join('\n');
}
// ---- YAML subset ----
function yamlScalar(s) {
  s = s.trim();
  if (s === '' ) return null;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) { try { return JSON.parse(s.startsWith("'") ? '"' + s.slice(1, -1).replace(/"/g, '\\"') + '"' : s); } catch { return s.slice(1, -1); } }
  if (s === 'true') return true; if (s === 'false') return false;
  if (s === 'null' || s === '~') return null;
  if (/^-?\d+$/.test(s)) return parseInt(s, 10);
  if (/^-?\d*\.\d+$/.test(s)) return parseFloat(s);
  if (s.startsWith('[') && s.endsWith(']')) { const inner = s.slice(1, -1).trim(); return inner ? inner.split(',').map(x => yamlScalar(x)) : []; }
  if (s.startsWith('{') && s.endsWith('}')) { const o = {}; const inner = s.slice(1, -1).trim(); if (inner) for (const part of inner.split(',')) { const i = part.indexOf(':'); o[part.slice(0, i).trim()] = yamlScalar(part.slice(i + 1)); } return o; }
  return s;
}
export function parseYaml(text) {
  const lines = String(text).replace(/\r\n/g, '\n').split('\n').filter(l => { const t = l.trim(); return t !== '' && !t.startsWith('#') && t !== '---'; })
    .map(l => ({ indent: l.length - l.trimStart().length, text: l.trim() }));
  let idx = 0;
  function parseBlock(indent) {
    if (idx >= lines.length) return null;
    if (lines[idx].text.startsWith('- ') || lines[idx].text === '-') {
      const arr = [];
      while (idx < lines.length && lines[idx].indent === indent && (lines[idx].text.startsWith('- ') || lines[idx].text === '-')) {
        const rest = lines[idx].text === '-' ? '' : lines[idx].text.slice(2);
        if (rest === '') { idx++; arr.push(parseBlock(lines[idx] ? lines[idx].indent : indent + 2)); }
        else if (/^[^:]+:\s/.test(rest) || /^[^:]+:$/.test(rest)) {
          // inline map start inside list item: rewrite line indent
          lines[idx] = { indent: indent + 2, text: rest }; arr.push(parseBlock(indent + 2));
        } else { arr.push(yamlScalar(rest)); idx++; }
      }
      return arr;
    }
    const obj = {};
    while (idx < lines.length && lines[idx].indent === indent && !lines[idx].text.startsWith('- ')) {
      const line = lines[idx]; const ci = line.text.indexOf(':');
      if (ci < 0) throw new Error('YAML parse error: expected "key: value" at "' + line.text + '"');
      const key = String(yamlScalar(line.text.slice(0, ci)));
      const rest = line.text.slice(ci + 1).trim();
      idx++;
      if (rest !== '') obj[key] = yamlScalar(rest);
      else if (idx < lines.length && lines[idx].indent > indent) obj[key] = parseBlock(lines[idx].indent);
      else obj[key] = null;
    }
    return obj;
  }
  if (!lines.length) return null;
  return parseBlock(lines[0].indent);
}
export function yamlToJson(text, indent) { return JSON.stringify(parseYaml(text), null, indent === 4 ? 4 : 2); }
function yamlNeedsQuote(s) { return /[:#\[\]{}'",\n]|^\s|\s$|^(true|false|null|~|-?\d)/.test(s); }
export function stringifyYaml(value, indent) {
  const pad = n => '  '.repeat(n);
  function emit(v, d) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (typeof v === 'string') return yamlNeedsQuote(v) ? JSON.stringify(v) : v;
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      return '\n' + v.map(item => {
        if (item !== null && typeof item === 'object') { const inner = emit(item, d + 1); return pad(d) + '-' + (inner.startsWith('\n') ? inner : ' ' + inner.trimStart()); }
        return pad(d) + '- ' + emit(item, d + 1);
      }).join('\n');
    }
    const keys = Object.keys(v); if (!keys.length) return '{}';
    return '\n' + keys.map(k => {
      const val = v[k];
      if (val !== null && typeof val === 'object') { const inner = emit(val, d + 1); return pad(d) + k + ':' + (inner.startsWith('\n') ? inner : ' ' + inner); }
      return pad(d) + k + ': ' + emit(val, d + 1);
    }).join('\n');
  }
  const out = emit(value, 0);
  return (out.startsWith('\n') ? out.slice(1) : out) + '\n';
}
export function jsonToYaml(text) { const r = parseJson(text); if (!r.ok) throw Object.assign(new Error(r.error.message), r.error); return stringifyYaml(r.value); }
// ---- Base64 (UTF-8 safe, pure) ----
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function base64Encode(str) {
  const bytes = new TextEncoder().encode(String(str)); let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = i + 1 < bytes.length ? bytes[i + 1] : 0, c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + (i + 1 < bytes.length ? B64[((b & 15) << 2) | (c >> 6)] : '=') + (i + 2 < bytes.length ? B64[c & 63] : '=');
  }
  return out;
}
export function base64Decode(str) {
  const s = String(str).replace(/\s/g, ''); if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s) || s.length % 4 !== 0) throw new Error('Invalid Base64 input');
  const bytes = [];
  for (let i = 0; i < s.length; i += 4) {
    const a = B64.indexOf(s[i]), b = B64.indexOf(s[i + 1]); const c = s[i + 2] === '=' ? 0 : B64.indexOf(s[i + 2]); const d = s[i + 3] === '=' ? 0 : B64.indexOf(s[i + 3]);
    bytes.push((a << 2) | (b >> 4)); if (s[i + 2] !== '=') bytes.push(((b & 15) << 4) | (c >> 2)); if (s[i + 3] !== '=') bytes.push(((c & 3) << 6) | d);
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}
// ---- URL ----
export function urlEncode(str) { return encodeURIComponent(String(str)); }
export function urlDecode(str) { return decodeURIComponent(String(str).replace(/\+/g, ' ')); }
// ---- JSON -> CSV ----
function csvCell(v) { const s = v === null || v === undefined ? '' : (typeof v === 'object' ? JSON.stringify(v) : String(v)); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
export function jsonToCsv(input) {
  const value = typeof input === 'string' ? (() => { const r = parseJson(input); if (!r.ok) throw Object.assign(new Error(r.error.message), r.error); return r.value; })() : input;
  const rows = Array.isArray(value) ? value : [value];
  if (!rows.length) return '';
  const keys = []; for (const r of rows) { if (r && typeof r === 'object') for (const k of Object.keys(r)) if (!keys.includes(k)) keys.push(k); }
  if (!keys.length) return rows.map(r => csvCell(r)).join('\n');
  return [keys.join(','), ...rows.map(r => keys.map(k => csvCell(r ? r[k] : '')).join(','))].join('\n');
}
// ---- Pro helpers ----
export function jsonToTs(text) { const r = parseJson(text); if (!r.ok) throw Object.assign(new Error(r.error.message), r.error); function t(v) { if (v === null) return 'null'; if (Array.isArray(v)) return (v.length ? t(v[0]) : 'unknown') + '[]'; if (typeof v === 'object') return '{ ' + Object.keys(v).map(k => k + ': ' + t(v[k])).join('; ') + ' }'; return typeof v; } return 'type Root = ' + t(r.value) + ';\n'; }
export function jsonSchema(text) { const r = parseJson(text); if (!r.ok) throw Object.assign(new Error(r.error.message), r.error); function sch(v) { if (v === null) return { type: 'null' }; if (Array.isArray(v)) return { type: 'array', items: v.length ? sch(v[0]) : {} }; if (typeof v === 'object') { const p = {}; for (const k of Object.keys(v)) p[k] = sch(v[k]); return { type: 'object', properties: p, required: Object.keys(v) }; } return { type: typeof v === 'number' ? (Number.isInteger(v) ? 'integer' : 'number') : typeof v }; } return JSON.stringify(Object.assign({ $schema: 'https://json-schema.org/draft/2020-12/schema', title: 'Root' }, sch(r.value)), null, 2); }
export function jsonToSql(text, table) { const value = JSON.parse(String(text)); const rows = Array.isArray(value) ? value : [value]; const tn = table || 'records'; const escv = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(typeof v === 'object' ? JSON.stringify(v) : v).replace(/'/g, "''") + "'"; return rows.map(r => 'INSERT INTO ' + tn + ' (' + Object.keys(r).join(', ') + ') VALUES (' + Object.keys(r).map(k => escv(r[k])).join(', ') + ');').join('\n'); }
const MilaCore = { parseJson, validateJson, formatJson, minifyJson, jsonTree, treeText, formatXml, minifyXml, formatSql, parseYaml, yamlToJson, stringifyYaml, jsonToYaml, base64Encode, base64Decode, urlEncode, urlDecode, jsonToCsv, jsonToTs, jsonSchema, jsonToSql };
if (typeof globalThis !== 'undefined') globalThis.MilaCore = MilaCore;
export default MilaCore;
