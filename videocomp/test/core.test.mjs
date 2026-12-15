// node test/core.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = path.join(R, 'test', '_core.mjs');
fs.writeFileSync(tmp, fs.readFileSync(path.join(R, 'src', 'core.js')));
const C = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('PASS', name); };
const MB = C.MB;

ok('detectFormat by extension and mime', () => {
  assert.equal(C.detectFormat('clip.MP4', ''), 'mp4');
  assert.equal(C.detectFormat('clip.mov', ''), 'mov');
  assert.equal(C.detectFormat('clip.webm', ''), 'webm');
  assert.equal(C.detectFormat('noext', 'video/quicktime'), 'mov');
  assert.equal(C.detectFormat('clip.mp4', 'video/webm'), 'webm'); // mime wins
  assert.equal(C.detectFormat('notes.txt', 'text/plain'), null);
  assert.equal(C.isSupportedInput('mkv'), true);
  assert.equal(C.isSupportedInput('flv'), false);
});

ok('formatBytes and formatDuration', () => {
  assert.equal(C.formatBytes(512), '512 B');
  assert.equal(C.formatBytes(2048), '2 KB');
  assert.equal(C.formatBytes(10 * MB), '10 MB');
  assert.equal(C.formatBytes(1536 * MB), '1.5 GB');
  assert.equal(C.formatDuration(83), '1:23');
  assert.equal(C.formatDuration(3725), '1:02:05');
  assert.equal(C.formatDuration(null), '-');
});

ok('planTargetBitrate splits the budget honestly', () => {
  const t = C.planTargetBitrate({ durationSec: 60, targetBytes: 10 * MB });
  assert.equal(t.ok, true);
  // 10 MB * 0.98 reserve * 8 / 60s = 1370 kbps total, minus 128 audio
  assert.equal(t.totalKbps, 1370);
  assert.equal(t.videoKbps, 1370 - 128);
  assert.equal(t.estBytes, 10 * MB);
});

ok('planTargetBitrate refuses an impossible target', () => {
  const t = C.planTargetBitrate({ durationSec: 3600, targetBytes: 5 * MB });
  assert.equal(t.ok, false);
  assert.equal(t.reason, 'target-too-small');
  assert.equal(C.planTargetBitrate({ durationSec: 0, targetBytes: 5 * MB }).ok, false);
});

ok('scaledDims keeps even dimensions and never upscales', () => {
  assert.deepEqual(C.scaledDims(1920, 1080, 720), { w: 1280, h: 720, scaled: true });
  assert.deepEqual(C.scaledDims(1280, 720, 720), { w: 1280, h: 720, scaled: false });
  assert.deepEqual(C.scaledDims(1919, 1079, null), { w: 1918, h: 1078, scaled: false });
  assert.deepEqual(C.scaledDims(1000, 562, 480), { w: 854, h: 480, scaled: true });
  assert.equal(C.scaledDims(0, 0, 720), null);
});

ok('quality plan: free balanced MP4 gets CRF args and faststart', () => {
  const p = C.planCompression({ format: 'mp4', durationSec: 30, srcBytes: 20 * MB, srcW: 1920, srcH: 1080, mode: 'quality', preset: 'balanced', outFormat: 'mp4', resolution: 'r720', isPro: false });
  assert.equal(p.ok, true);
  assert.deepEqual(p.gates, []);
  assert.deepEqual(p.args, ['-i', 'in.mp4', '-vf', 'scale=1280:720', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-y', 'out.mp4']);
  assert.equal(p.estBytes, null); // quality mode never promises a size
});

ok('free user asking for target mode is gated, not planned', () => {
  const p = C.planCompression({ format: 'mp4', durationSec: 30, srcBytes: 20 * MB, srcW: 1280, srcH: 720, mode: 'target', targetMB: 10, outFormat: 'mp4', resolution: 'r720', isPro: false });
  assert.ok(p.gates.includes('target-mode'));
});

ok('pro target plan uses a video bitrate and estimates the target size', () => {
  const p = C.planCompression({ format: 'mov', durationSec: 60, srcBytes: 80 * MB, srcW: 1920, srcH: 1080, mode: 'target', targetMB: 10, outFormat: 'mp4', resolution: 'original', isPro: true });
  assert.equal(p.ok, true);
  assert.equal(p.inName, 'in.mov');
  assert.ok(p.args.includes('-b:v'));
  assert.equal(p.args[p.args.indexOf('-b:v') + 1], '1242k');
  assert.equal(p.estBytes, 10 * MB);
  assert.equal(p.dims.scaled, false); // original resolution kept with Pro
});

ok('free 1080p source at original resolution is gated and capped to 720p', () => {
  const p = C.planCompression({ format: 'mp4', durationSec: 30, srcBytes: 20 * MB, srcW: 1920, srcH: 1080, mode: 'quality', preset: 'high', outFormat: 'mp4', resolution: 'original', isPro: false });
  assert.ok(p.gates.includes('resolution'));
  assert.deepEqual([p.dims.w, p.dims.h], [1280, 720]);
});

ok('free file over 50 MB is gated; over 200 MB is an error for everyone', () => {
  const g = C.planCompression({ format: 'mp4', durationSec: 30, srcBytes: 60 * MB, srcW: 1280, srcH: 720, mode: 'quality', preset: 'balanced', outFormat: 'mp4', resolution: 'r720', isPro: false });
  assert.ok(g.gates.includes('file-size'));
  const e = C.planCompression({ format: 'mp4', durationSec: 30, srcBytes: 300 * MB, srcW: 1280, srcH: 720, mode: 'quality', preset: 'balanced', outFormat: 'mp4', resolution: 'r720', isPro: true });
  assert.equal(e.ok, false);
  assert.ok(e.errors.includes('file-too-large'));
});

ok('webm output is Pro and uses libvpx + vorbis', () => {
  const free = C.planCompression({ format: 'mp4', durationSec: 10, srcBytes: 5 * MB, srcW: 640, srcH: 360, mode: 'quality', preset: 'balanced', outFormat: 'webm', resolution: 'r720', isPro: false });
  assert.ok(free.gates.includes('webm'));
  const pro = C.planCompression({ format: 'mp4', durationSec: 10, srcBytes: 5 * MB, srcW: 640, srcH: 360, mode: 'quality', preset: 'balanced', outFormat: 'webm', resolution: 'r720', isPro: true });
  assert.equal(pro.ok, true);
  assert.deepEqual(pro.args, ['-i', 'in.mp4', '-c:v', 'libvpx', '-crf', '28', '-b:v', '0', '-c:a', 'libvorbis', '-b:a', '128k', '-y', 'out.webm']);
});

ok('near-original preset is Pro', () => {
  const p = C.planCompression({ format: 'mp4', durationSec: 10, srcBytes: 5 * MB, srcW: 640, srcH: 360, mode: 'quality', preset: 'near', outFormat: 'mp4', resolution: 'r720', isPro: false });
  assert.ok(p.gates.includes('preset'));
});

ok('unsupported format and missing metadata are errors', () => {
  const p = C.planCompression({ format: 'flv', durationSec: 0, srcBytes: 0, mode: 'quality', preset: 'balanced', outFormat: 'mp4', resolution: 'r720', isPro: true });
  assert.equal(p.ok, false);
  assert.ok(p.errors.includes('unsupported-format'));
  assert.ok(p.errors.includes('no-duration'));
});

ok('parseFfmpegInfo reads a real banner', () => {
  const banner = "Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'in.mp4':\n  Duration: 00:01:23.45, start: 0.000000, bitrate: 2500 kb/s\n  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), 1920x1080 [SAR 1:1 DAR 16:9], 2350 kb/s, 30 fps\n  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 128 kb/s";
  const i = C.parseFfmpegInfo(banner);
  assert.ok(Math.abs(i.durationSec - 83.45) < 0.001);
  assert.equal(i.width, 1920); assert.equal(i.height, 1080);
  assert.equal(i.videoCodec, 'h264'); assert.equal(i.audioCodec, 'aac');
  assert.equal(C.parseFfmpegInfo('nothing here').durationSec, null);
});

ok('outputName sanitizes and swaps the extension', () => {
  assert.equal(C.outputName('My Clip (1).MOV', 'mp4'), 'My-Clip-1-compressed.mp4');
  assert.equal(C.outputName('a.webm', 'webm'), 'a-compressed.webm');
  assert.equal(C.outputName('', 'mp4'), 'video-compressed.mp4');
});

ok('savingsPct is signed and honest', () => {
  assert.equal(C.savingsPct(1000, 250), 75);
  assert.equal(C.savingsPct(1000, 1200), -20);
  assert.equal(C.savingsPct(0, 10), null);
});

ok('featuresFor separates free and pro', () => {
  const f = C.featuresFor(false), p = C.featuresFor(true);
  assert.equal(f.targetMode, false); assert.equal(p.targetMode, true);
  assert.equal(f.maxBytes, 50 * MB); assert.equal(p.maxBytes, 200 * MB);
  assert.ok(!f.presets.includes('near')); assert.ok(p.presets.includes('near'));
  assert.ok(!f.resolutions.includes('original')); assert.ok(p.resolutions.includes('original'));
});

console.log('core OK:', n, 'checks');
