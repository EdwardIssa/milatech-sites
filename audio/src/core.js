// Mila Audio core: pure audio math, no DOM, tested in node.
export function clampRegion(start, end, duration) {
  let s = Math.max(0, Math.min(Number(start) || 0, duration));
  let e = Math.max(0, Math.min(Number(end) || 0, duration));
  if (e < s) [s, e] = [e, s];
  return { start: s, end: e };
}
export function fadeGain(t, dur, fadeIn, fadeOut) {
  let g = 1;
  if (fadeIn > 0 && t < fadeIn) g = Math.min(g, t / fadeIn);
  if (fadeOut > 0 && dur - t < fadeOut) g = Math.min(g, Math.max(0, (dur - t) / fadeOut));
  return g;
}
export function peakOf(data) { let p = 0; for (let i = 0; i < data.length; i++) { const a = Math.abs(data[i]); if (a > p) p = a; } return p; }
export function normalizeFactor(data, target = 0.89) { const p = peakOf(data); return p > 0 ? target / p : 1; }
export function detectSilences(data, sampleRate, threshold = 0.02, minDur = 0.4) {
  const out = []; let run = -1; const minLen = Math.floor(minDur * sampleRate);
  for (let i = 0; i < data.length; i++) {
    const quiet = Math.abs(data[i]) < threshold;
    if (quiet && run < 0) run = i;
    if ((!quiet || i === data.length - 1) && run >= 0) { const end = quiet && i === data.length - 1 ? i + 1 : i; if (end - run >= minLen) out.push({ start: run / sampleRate, end: end / sampleRate }); run = -1; }
  }
  return out;
}
export function splitBySilence(duration, silences, minSeg = 0.3) {
  const segs = []; let cur = 0;
  for (const s of silences) { if (s.start - cur >= minSeg) segs.push({ start: cur, end: s.start }); cur = Math.max(cur, s.end); }
  if (duration - cur >= minSeg) segs.push({ start: cur, end: duration });
  return segs;
}
export function formatTime(sec) { sec = Math.max(0, Number(sec) || 0); const m = Math.floor(sec / 60), s = sec - m * 60; return m + ':' + s.toFixed(3).padStart(6, '0'); }
export function encodeWAV(channels, sampleRate) {
  const nCh = channels.length, len = channels[0].length, bytes = 44 + len * nCh * 2;
  const buf = new ArrayBuffer(bytes), v = new DataView(buf);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, bytes - 8, true); ws(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, nCh, true); v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * nCh * 2, true); v.setUint16(32, nCh * 2, true); v.setUint16(34, 16, true);
  ws(36, 'data'); v.setUint32(40, len * nCh * 2, true);
  let o = 44; for (let i = 0; i < len; i++) for (let c = 0; c < nCh; c++) { const x = Math.max(-1, Math.min(1, channels[c][i])); v.setInt16(o, x < 0 ? x * 32768 : x * 32767, true); o += 2; }
  return new Uint8Array(buf);
}
export default { clampRegion, fadeGain, peakOf, normalizeFactor, detectSilences, splitBySilence, formatTime, encodeWAV };
