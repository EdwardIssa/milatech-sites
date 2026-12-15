// Mila Video Compressor core: pure compression-planning logic.
// No network, no storage, no DOM, no deps. Given a video's real metadata
// (duration, dimensions, byte size) and the user's settings, it decides the
// exact ffmpeg argument list, the Pro gates that apply, and honest size
// estimates. The browser app (app.js) feeds it metadata read from the file
// itself; the ffmpeg.wasm run and the before/after byte counts are real.

export const MB = 1024 * 1024;
export const FREE_MAX_BYTES = 50 * MB;
export const PRO_MAX_BYTES = 200 * MB;
export const FREE_MAX_HEIGHT = 720;
export const AUDIO_KBPS = 128;
export const MIN_VIDEO_KBPS = 100;
export const INPUT_FORMATS = ['mp4', 'mov', 'webm', 'mkv', 'avi'];
export const OUTPUT_FORMATS = ['mp4', 'webm'];

export const QUALITY_PRESETS = {
  near:     { crf: 18, label: 'Near-original', pro: true },
  high:     { crf: 23, label: 'High quality', pro: false },
  balanced: { crf: 28, label: 'Balanced', pro: false },
  small:    { crf: 34, label: 'Small file', pro: false }
};
export const DEFAULT_PRESET = 'balanced';

// maxH null = keep the source height. Free output is capped at 720p.
export const RESOLUTIONS = {
  original: { maxH: null, label: 'Original', pro: true },
  r1080:    { maxH: 1080, label: '1080p', pro: true },
  r720:     { maxH: 720, label: '720p', pro: false },
  r480:     { maxH: 480, label: '480p', pro: false }
};
export const DEFAULT_RESOLUTION = 'r720';

export function featuresFor(pro) {
  return {
    targetMode: !!pro, batch: !!pro, webm: !!pro,
    maxBytes: pro ? PRO_MAX_BYTES : FREE_MAX_BYTES,
    maxHeight: pro ? Infinity : FREE_MAX_HEIGHT,
    presets: Object.keys(QUALITY_PRESETS).filter(k => pro || !QUALITY_PRESETS[k].pro),
    resolutions: Object.keys(RESOLUTIONS).filter(k => pro || !RESOLUTIONS[k].pro)
  };
}

export function extOf(name) {
  const m = /\.([A-Za-z0-9]{2,5})$/.exec(String(name || '').trim());
  return m ? m[1].toLowerCase() : '';
}

const MIME_FORMATS = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/x-matroska': 'mkv', 'video/x-msvideo': 'avi' };
export function detectFormat(name, mime) {
  const byMime = MIME_FORMATS[String(mime || '').toLowerCase()];
  if (byMime) return byMime;
  const e = extOf(name);
  return INPUT_FORMATS.includes(e) ? e : null;
}
export function isSupportedInput(format) { return INPUT_FORMATS.includes(format); }

export function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function formatBytes(n) {
  if (!isFinite(n) || n == null) return '-';
  if (n < 1024) return Math.round(n) + ' B';
  if (n < MB) return (n / 1024).toFixed(1).replace(/\.0$/, '') + ' KB';
  if (n < 1024 * MB) return (n / MB).toFixed(2).replace(/\.?0+$/, '') + ' MB';
  return (n / (1024 * MB)).toFixed(2).replace(/\.?0+$/, '') + ' GB';
}

export function formatDuration(sec) {
  if (!isFinite(sec) || sec == null) return '-';
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s).padStart(2, '0');
}

// Bitrate budget for target-size mode. Container overhead is real, so the
// media budget is the target minus a small reserve; audio gets a fixed
// 128 kbps and the video gets what is left. ok:false when the target is
// too small to carry a watchable video of this duration.
export function planTargetBitrate(o) {
  const durationSec = Number(o && o.durationSec);
  const targetBytes = Number(o && o.targetBytes);
  const audioKbps = o && o.audioKbps != null ? Number(o.audioKbps) : AUDIO_KBPS;
  if (!(durationSec > 0) || !(targetBytes > 0)) return { ok: false, reason: 'bad-input' };
  const budgetBytes = targetBytes * 0.98;
  const totalKbps = Math.floor(budgetBytes * 8 / durationSec / 1000);
  const videoKbps = totalKbps - audioKbps;
  if (videoKbps < MIN_VIDEO_KBPS) return { ok: false, reason: 'target-too-small', totalKbps, videoKbps, audioKbps };
  return { ok: true, videoKbps, audioKbps, totalKbps, estBytes: Math.round(targetBytes) };
}

// Even-dimension scaling (H.264 and VP8 both require even width/height).
export function scaledDims(srcW, srcH, maxH) {
  if (!(srcW > 0) || !(srcH > 0)) return null;
  if (maxH == null || srcH <= maxH) return { w: srcW - (srcW % 2), h: srcH - (srcH % 2), scaled: false };
  const h = maxH - (maxH % 2);
  const w = Math.max(2, Math.round(srcW * h / srcH / 2) * 2);
  return { w, h, scaled: true };
}

// Plan one compression run. o: {durationSec, srcBytes, srcW, srcH, mode,
// preset, targetMB, outFormat, resolution, isPro}
// Returns gates (Pro features a free user asked for), errors (hard stops),
// and on success the ffmpeg args plus the facts the UI shows.
export function planCompression(o) {
  const pro = !!o.isPro;
  const feats = featuresFor(pro);
  const gates = [], errors = [];
  const format = o.format || null;
  if (!isSupportedInput(format)) errors.push('unsupported-format');
  if (!(o.durationSec > 0)) errors.push('no-duration');
  if (!(o.srcBytes > 0)) errors.push('no-size');
  if (o.srcBytes > PRO_MAX_BYTES) errors.push('file-too-large');
  else if (o.srcBytes > FREE_MAX_BYTES && !pro) gates.push('file-size');

  const mode = o.mode === 'target' ? 'target' : 'quality';
  if (mode === 'target' && !pro) gates.push('target-mode');

  const presetKey = QUALITY_PRESETS[o.preset] ? o.preset : DEFAULT_PRESET;
  if (QUALITY_PRESETS[presetKey].pro && !pro) gates.push('preset');

  const outFormat = OUTPUT_FORMATS.includes(o.outFormat) ? o.outFormat : 'mp4';
  if (outFormat === 'webm' && !pro) gates.push('webm');

  const resKey = RESOLUTIONS[o.resolution] ? o.resolution : DEFAULT_RESOLUTION;
  const res = RESOLUTIONS[resKey];
  let maxH = res.maxH;
  if (!pro) {
    if (res.pro && o.srcH > FREE_MAX_HEIGHT) gates.push('resolution');
    maxH = maxH == null ? FREE_MAX_HEIGHT : Math.min(maxH, FREE_MAX_HEIGHT);
  }
  const dims = scaledDims(o.srcW, o.srcH, maxH);

  let video = null, estBytes = null;
  if (mode === 'target') {
    const t = planTargetBitrate({ durationSec: o.durationSec, targetBytes: Number(o.targetMB) * MB, audioKbps: AUDIO_KBPS });
    if (!t.ok) errors.push(t.reason);
    else { video = { kind: 'bitrate', videoKbps: t.videoKbps, audioKbps: t.audioKbps }; estBytes = t.estBytes; }
  } else {
    video = { kind: 'crf', crf: QUALITY_PRESETS[presetKey].crf, audioKbps: AUDIO_KBPS };
  }

  const plan = { ok: errors.length === 0, errors, gates, mode, preset: presetKey, outFormat, resolution: resKey, dims, video, estBytes, audioKbps: AUDIO_KBPS };
  if (plan.ok) {
    plan.inName = 'in.' + (format === 'mov' ? 'mov' : format);
    plan.outName = 'out.' + outFormat;
    plan.args = buildFfmpegArgs(plan);
  }
  return plan;
}

export function buildFfmpegArgs(plan) {
  const a = ['-i', plan.inName];
  if (plan.dims && plan.dims.scaled) a.push('-vf', 'scale=' + plan.dims.w + ':' + plan.dims.h);
  if (plan.outFormat === 'webm') {
    a.push('-c:v', 'libvpx');
    if (plan.video.kind === 'crf') a.push('-crf', String(plan.video.crf), '-b:v', '0');
    else a.push('-b:v', plan.video.videoKbps + 'k');
    a.push('-c:a', 'libvorbis', '-b:a', plan.audioKbps + 'k');
  } else {
    a.push('-c:v', 'libx264', '-preset', 'veryfast');
    if (plan.video.kind === 'crf') a.push('-crf', String(plan.video.crf));
    else a.push('-b:v', plan.video.videoKbps + 'k');
    a.push('-c:a', 'aac', '-b:a', plan.audioKbps + 'k', '-movflags', '+faststart');
  }
  a.push('-y', plan.outName);
  return a;
}

// Parse the banner ffmpeg prints for -i: duration and the first video
// stream's dimensions/codecs. Fallback metadata when the <video> element
// cannot read a file (some MKV/AVI variants).
export function parseFfmpegInfo(text) {
  const out = { durationSec: null, width: null, height: null, videoCodec: null, audioCodec: null };
  const d = /Duration:\s*(\d+):(\d{2}):(\d{2})\.(\d+)/.exec(text || '');
  if (d) out.durationSec = Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]) + Number('0.' + d[4]);
  const v = /Stream[^\n]*Video:\s*([A-Za-z0-9_]+)[^\n]*?(\d{2,5})x(\d{2,5})/.exec(text || '');
  if (v) { out.videoCodec = v[1]; out.width = Number(v[2]); out.height = Number(v[3]); }
  const au = /Stream[^\n]*Audio:\s*([A-Za-z0-9_]+)/.exec(text || '');
  if (au) out.audioCodec = au[1];
  return out;
}

export function outputName(inputName, outFormat) {
  let base = String(inputName || 'video').replace(/\.[A-Za-z0-9]{2,5}$/, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  if (!base) base = 'video';
  return base + '-compressed.' + (outFormat === 'webm' ? 'webm' : 'mp4');
}

// Signed: negative means the "compressed" file came out bigger, which can
// happen when a small, already-efficient file is re-encoded. The UI shows
// the real number either way.
export function savingsPct(before, after) {
  if (!(before > 0) || !(after >= 0)) return null;
  return Math.round((1 - after / before) * 1000) / 10;
}

const MilaCore = { MB, FREE_MAX_BYTES, PRO_MAX_BYTES, FREE_MAX_HEIGHT, AUDIO_KBPS, MIN_VIDEO_KBPS, INPUT_FORMATS, OUTPUT_FORMATS, QUALITY_PRESETS, DEFAULT_PRESET, RESOLUTIONS, DEFAULT_RESOLUTION, featuresFor, extOf, detectFormat, isSupportedInput, escapeHtml, formatBytes, formatDuration, planTargetBitrate, scaledDims, planCompression, buildFfmpegArgs, parseFfmpegInfo, outputName, savingsPct };
if (typeof globalThis !== 'undefined') globalThis.MilaCore = MilaCore;
export default MilaCore;
