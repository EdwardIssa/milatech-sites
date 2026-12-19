// Builds site/ (for preview) and worker.js (one Cloudflare Worker with every page inlined).
// node src/build.mjs   -> then: node ../toolkit/stripe-license/license.test.mjs worker.js (if Pro), python ../toolkit/verify_site.py after deploy
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)), R = path.join(D, '..');
const C = JSON.parse(fs.readFileSync(path.join(R, 'site.config.json'), 'utf8')); const SITE = 'https://' + C.host;
const css = fs.readFileSync(path.join(D, 'style.css'), 'utf8');
const coreRaw = fs.readFileSync(path.join(D, 'core.js'), 'utf8');
const coreBrowser = coreRaw.replace(/^export default .*$/m, '').replace(/^export function /gm, 'function ');
const appJs = coreBrowser + '\n' + fs.readFileSync(path.join(D, 'app.js'), 'utf8');
const APPV = crypto.createHash('sha256').update(appJs).digest('hex').slice(0, 10);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const F = {}; const SM = [];
function head(o) {
  let s = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';
  s += '<title>' + esc(o.title) + '</title><meta name="description" content="' + esc(o.desc) + '"><link rel="canonical" href="' + SITE + (o.path === '/' ? '/' : o.path) + '">';
  s += '<meta property="og:type" content="website"><meta property="og:title" content="' + esc(o.title) + '"><meta property="og:description" content="' + esc(o.desc) + '"><meta property="og:url" content="' + SITE + o.path + '"><meta name="twitter:card" content="summary">';
  s += '<meta name="theme-color" content="' + C.accent + '"><meta name="apple-itunes-app" content="app-id=6831794707">';
  if (o.noindex) s += '<meta name="robots" content="noindex">';
  if (o.ld) s += '<script type="application/ld+json">' + JSON.stringify(o.ld) + '<\/script>';
  s += '<style>:root{--ac:' + C.accent + '}' + css + '</style>';
  if (o.ads !== false) s += '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + C.adsense + '" crossorigin="anonymous"><\/script>';
  s += '<script>window.SITE_ADS=' + (o.ads !== false) + ';window.LS_PREFIX=' + JSON.stringify(C.lsPrefix) + ';<\/script></head><body>';
  s += '<header class="top"><a class="logo" href="/">' + esc(C.name) + '</a><nav>' + (C.pro ? '<a class="btn sm" href="/pro">Pro</a>' : '') + '</nav></header><main>';
  return s;
}
function foot(o = {}) {
  let s = '</main><footer><div class="fl"><a href="/">' + esc(C.name) + '</a>' + (C.pro ? '<a href="/pro">Pro</a><a href="/activate">Activate key</a>' : '') + '</div>';
  s += '<div class="fl"><a href="/privacy">Privacy</a><a href="/terms">Terms</a>' + (C.pro ? '<a href="/refund-policy">Refunds</a>' : '') + '<a href="/contact">Contact</a><a href="' + C.tools + '">Mila Tools</a><a href="' + C.app + '" rel="noopener">MILA app</a></div>';
  s += '<div class="copy">&copy; ' + new Date().getFullYear() + ' Mila Tech LLC</div></footer>';
  if (o.app) s += '<script src="/app.js?v=' + APPV + '" defer><\/script>';
  if (o.js) s += '<script>' + o.js + '<\/script>';
  return s + '</body></html>';
}
function page(p, o, body, f = {}) { F[p] = { t: 'text/html; charset=utf-8', b: head({ ...o, path: p }) + body + foot(f) }; if (!o.noindex) SM.push(p); }
const ad = '<ins class="adsbygoogle" style="display:block;margin:18px 0" data-ad-client="' + C.adsense + '" data-ad-format="auto" data-full-width-responsive="true"></ins><script>if(!localStorage.getItem(window.LS_PREFIX+"_pro_key"))(adsbygoogle=window.adsbygoogle||[]).push({});<\/script>';

// ---- audio tool UI ----
function audioUI(preset) {
  return '<div class="tool" id="app" data-preset="' + preset + '">'
  + '<label for="file"><b>Audio file</b> (stays on your device, never uploaded)</label>'
  + '<input type="file" id="file" accept="audio/*">'
  + '<div id="batchwrap" hidden><label for="batchfiles"><b>Batch files (Pro)</b></label><input type="file" id="batchfiles" accept="audio/*" multiple></div>'
  + '<canvas id="wave" width="900" height="140" style="width:100%;background:#111;border-radius:8px"></canvas>'
  + '<div class="row"><label>Start (sec) <input id="start" type="number" step="0.001" min="0" value="0"></label>'
  + '<label>End (sec) <input id="end" type="number" step="0.001" min="0" value="0"></label>'
  + '<label>Fade in (sec) <input id="fadein" type="number" step="0.1" min="0" value="0"></label>'
  + '<label>Fade out (sec) <input id="fadeout" type="number" step="0.1" min="0" value="0"></label>'
  + '<label><input id="norm" type="checkbox"> Normalize</label></div>'
  + '<div class="row"><button class="btn primary" data-act="play">Play selection</button><button class="btn" data-act="stop">Stop</button>'
  + '<button class="btn primary" data-act="wav">Export WAV</button><button class="btn" data-act="mp3">Export MP3</button>'
  + '<button class="btn" data-act="silence">Detect silence (Pro)</button><button class="btn" data-act="split">Split by silence (Pro)</button><button class=\"btn\" data-act=\"desilence\">Remove silence + export (Pro)</button>'
  + '<button class="btn" data-act="batch">Batch trim + ZIP (Pro)</button>'
  + '<button class="btn" data-act="preset-save">Save preset (Pro)</button><button class="btn" data-act="preset-load">Load preset (Pro)</button></div>'
  + '<div id="err" class="err" hidden></div><p id="status" class="small"></p><div id="segments"></div></div>';
}
function toolPage(p, preset, title, desc, h1, intro, help) {
  page(p, { title: title + ' | ' + C.name, desc }, '<section class="hero"><h1>' + h1 + '</h1><p class="lead">' + intro + '</p></section>' + audioUI(preset) + ad + '<div class="content">' + help + '</div>', { app: true });
}
// ---- home ----
const toolsList = [['/mp3-cutter', 'MP3 Cutter', 'Cut an MP3 to the exact seconds you need, with fades and normalize.'], ['/trim-audio', 'Trim Audio', 'Trim the start and end of any audio file in your browser.'], ['/cut-audio', 'Cut Audio', 'Cut a section out of a song, podcast or recording.'], ['/ringtone-maker', 'Ringtone Maker', 'Make a ringtone from a song, exported ready for your phone.'], ['/podcast-clip-cutter', 'Podcast Clip Cutter', 'Clip highlights out of a podcast episode.'], ['/voice-memo-trimmer', 'Voice Memo Trimmer', 'Trim voice memos and remove long silences (Pro).']];
page('/', { title: C.name + ': ' + C.tagline, desc: C.tagline + '. Free, private, runs entirely in your browser, no upload, no signup.', ld: { '@context': 'https://schema.org', '@type': 'WebApplication', name: C.name, url: SITE + '/', applicationCategory: 'MultimediaApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'Mila Tech LLC' } } },
  '<section class="hero"><h1>' + esc(C.tagline) + '</h1><p class="lead">Cut and trim audio right in your browser. Your files never leave this page: no upload, no signup, no waiting on a server. Add fades, normalize the volume, and export MP3 or WAV.</p></section>'
  + audioUI('cutter')
  + '<div class="cards">' + toolsList.map(t => '<a class="card" href="' + t[0] + '"><b>' + t[1] + '</b>' + t[2] + '</a>').join('') + '</div>' + ad
  + '<div class="content"><h2>How it works</h2><p>Open an audio file, set the start and end times on the waveform, choose fades or normalize if you want them, and export. Everything runs locally with the Web Audio API, so even large recordings stay private on your device. Browser memory is the only practical limit, and very long files can run out of memory on phones, so trim big recordings on a computer when you can.</p><h2>Free vs Pro</h2><p>Trimming, fades, normalize and MP3/WAV export are free forever. Pro (one-time $9) adds batch trimming with ZIP download, silence detection, removal and split-by-silence with segment export, saved presets and multi-segment export.</p></div>', { app: true });
// ---- tool pages ----
toolPage('/mp3-cutter', 'cutter', 'MP3 Cutter - Cut MP3 Online, No Signup', 'Free MP3 cutter online. Trim an MP3 in your browser with fades and normalize, no upload and no signup.', 'MP3 Cutter', 'Cut an MP3 down to the exact part you want, right in your browser.', '<h2>Cut an MP3 without uploading it</h2><p>Most MP3 cutters upload your file to a server. This one does not: the file is decoded locally, trimmed locally and exported locally. Set start and end to the millisecond, add a fade so the cut does not click, and normalize so quiet recordings play at a consistent level.</p>');
toolPage('/trim-audio', 'trim', 'Trim Audio Online - No Upload', 'Trim audio online for free. Remove the start or end of any audio file in your browser, no upload, no signup.', 'Trim Audio', 'Trim the head and tail off any audio file in seconds.', '<h2>Trim audio on any device</h2><p>Works on iPhone, Android, Windows and Mac because it runs in the browser. Trim voice memos, songs, interviews and recordings, then export MP3 or WAV.</p>');
toolPage('/cut-audio', 'cut', 'Cut Audio Online Free', 'Cut audio online free. Select a section of a song, podcast or recording and export just that part.', 'Cut Audio', 'Cut out exactly the section you need and export it as its own file.', '<h2>Cut a section, keep the quality</h2><p>The selection is cut at sample level from the decoded audio, with optional fades at both ends so excerpts start and finish cleanly.</p>');
toolPage('/ringtone-maker', 'ringtone', 'Ringtone Maker - Make a Ringtone From a Song', 'Make a ringtone from a song for free. Cut the best 30 seconds, add a fade, export an MP3 ringtone file.', 'Ringtone Maker', 'Turn the best part of a song into a ringtone.', '<h2>Make a ringtone from a song</h2><p>Pick the chorus or hook, keep it under about 30 seconds, add a short fade out, and export. Pro presets save your ringtone settings for the next song.</p>');
toolPage('/podcast-clip-cutter', 'podcast', 'Podcast Clip Cutter', 'Cut clips from podcast episodes in your browser. No upload, perfect for highlights and audiograms.', 'Podcast Clip Cutter', 'Clip the highlight out of a podcast episode without uploading the whole show.', '<h2>Clip podcasts privately</h2><p>Full episodes are large and often unreleased. Because nothing is uploaded, you can clip embargoed episodes safely on your own device.</p>');
toolPage('/voice-memo-trimmer', 'memo', 'Voice Memo Trimmer', 'Trim voice memos online. Remove dead air at the start and end, normalize quiet speech, export MP3 or WAV.', 'Voice Memo Trimmer', 'Clean up voice memos: trim the silence, lift the volume, export.', '<h2>Trim voice memos fast</h2><p>Recordings start late and trail off. Trim both ends, normalize so speech is clear, and use Pro silence removal to cut long pauses automatically.</p>');
// ---- guides ----
page('/guides/how-to-trim-audio', { title: 'How to Trim Audio | ' + C.name, desc: 'How to trim the start and end of an audio file, add fades and avoid clicks at the cut.' }, '<div class="content"><h1>How to trim audio</h1><p>Open the file in the <a href="/trim-audio">audio trimmer</a>, play it and note where the part you want starts and ends, then enter those times. Add a fade of 0.1 to 0.5 seconds at each end: a cut made in the middle of a waveform clicks, and a short fade removes the click without changing what you hear. Normalize quiet recordings so they match the level of your other files. Export WAV for editing later, MP3 for sharing.</p></div>');
page('/guides/make-a-ringtone-from-a-song', { title: 'How to Make a Ringtone From a Song | ' + C.name, desc: 'Pick the right 30 seconds of a song, fade it out cleanly and export a ringtone file.' }, '<div class="content"><h1>How to make a ringtone from a song</h1><p>Use the <a href="/ringtone-maker">ringtone maker</a>. Choose a section that starts strong, usually the chorus, and keep it between 15 and 30 seconds. Add a one-second fade out so it does not stop abruptly, export MP3 and set it as your ringtone in your phone settings on Android; on iPhone, convert the MP3 to M4R first (for example in GarageBand).</p></div>');

const legal = (h, b) => '<div class="content legal"><h1>' + h + '</h1><p class="muted">Last updated ' + new Date().toISOString().slice(0, 10) + '</p>' + b + '</div>';
page('/privacy', { title: 'Privacy Policy | ' + C.name, desc: 'How ' + C.name + ' handles your data.' }, legal('Privacy Policy', '<p>' + esc(C.name) + ' (' + C.host + ') is operated by Mila Tech LLC. What you type stays in your browser (localStorage) unless a page says otherwise. All audio tools run locally on your device; your audio files are never uploaded.</p><h2>Payments</h2><p>Payments are processed by Stripe. We receive your email, the amount and a payment reference to issue and manage your license key. We never see your card number.</p><h2>Advertising</h2><p>Free pages show Google AdSense ads. Google may use cookies to show ads; see <a href="https://policies.google.com/technologies/ads" rel="noopener">how Google uses data</a>.</p><h2>Contact</h2><p><a href="mailto:' + C.contact + '">' + C.contact + '</a></p>'));
page('/terms', { title: 'Terms of Use | ' + C.name, desc: 'Terms for using ' + C.name + '.' }, legal('Terms of Use', '<p>These terms apply to ' + esc(C.name) + ', provided by Mila Tech LLC, a Delaware limited liability company. The service is provided as is; check your output before you rely on it. Pro is a one-time purchase for personal or business use in your browsers; it is not transferable. Questions: <a href="mailto:' + C.contact + '">' + C.contact + '</a>.</p>'));
if (C.pro) {
  page('/refund-policy', { title: 'Refund Policy | ' + C.name, desc: '14-day money-back guarantee on ' + C.name + ' Pro.' }, legal('Refund Policy', '<p>If Pro is not right for you, email <a href="mailto:' + C.contact + '">' + C.contact + '</a> within 14 days of purchase for a full refund. Refunds return to your original payment method and the license key is deactivated.</p>'));
  page('/pro', { title: C.name + ' Pro: ' + C.price + ' one-time', desc: 'Upgrade once, keep it forever. No subscription.' }, '<div class="content"><h1>' + esc(C.name) + ' Pro</h1><p class="price"><b>' + C.price + '</b> one-time payment. No subscription.</p><ul class="ticks"><li>Batch trimming: trim many files in one session and download them as a ZIP</li><li>Precision pack: silence detection and removal, split by silence with segment export</li><li>Saved presets for ringtones, podcast clips and voice memos, plus multi-segment export</li><li>No ads on any page</li></ul><a class="btn primary" href="/buy">Get Pro for ' + C.price + '</a><p class="small">Secure checkout by Stripe. 14-day money-back guarantee. <a href="/activate">Already have a key?</a></p></div>'
    , { app: true });
  page('/success', { title: 'Payment received | ' + C.name, desc: 'Activating Pro.', noindex: true, ads: false }, '<div class="content"><h1>Thank you!</h1><p id="s-st">Confirming your payment...</p></div>', { js: 'var id=new URLSearchParams(location.search).get("session_id")||"",n=0,st=document.getElementById("s-st");function t(){fetch("/api/verify?session_id="+encodeURIComponent(id)).then(function(r){return r.json()}).then(function(j){if(j.paid&&j.key){localStorage.setItem(window.LS_PREFIX+"_pro_key",JSON.stringify(j.key));st.innerHTML="<b>Payment confirmed. Pro is active in this browser.</b><br>Your key: <code>"+j.key+"</code>";}else if(++n<40)setTimeout(t,1500);else st.textContent="Still confirming. Refresh in a minute or email ' + C.contact + '.";}).catch(function(){if(++n<40)setTimeout(t,2000)})}/^cs_(live|test)_/.test(id)?t():st.textContent="Missing checkout session.";' });
  page('/activate', { title: 'Activate Pro | ' + C.name, desc: 'Enter your license key.', noindex: true, ads: false }, '<div class="content"><h1>Activate Pro</h1><form onsubmit="act(this.k.value);return false"><input name="k" placeholder="MILA-XXXX-XXXX-XXXX-XXXX" autocomplete="off" required> <button class="btn primary">Activate</button></form><p id="act-msg" class="small"></p></div>', { js: 'function act(k){k=(k||"").trim().toUpperCase();var o=document.getElementById("act-msg");o.textContent="Checking...";fetch("/api/license?key="+encodeURIComponent(k)).then(function(r){return r.json()}).then(function(j){if(j.valid){localStorage.setItem(window.LS_PREFIX+"_pro_key",JSON.stringify(k));o.textContent="Pro is now active in this browser.";}else o.textContent="That key was not found. Check it or email ' + C.contact + '.";})}' });
}
page('/contact', { title: 'Contact | ' + C.name, desc: 'Get in touch with Mila Tech LLC.' }, '<div class="content"><h1>Contact</h1><p>Email <a href="mailto:' + C.contact + '">' + C.contact + '</a>. We usually reply within one business day.</p></div>');
F['/404'] = { t: 'text/html; charset=utf-8', b: head({ title: 'Page not found | ' + C.name, desc: 'Not found', path: '/404', noindex: true, ads: false }) + '<div class="content"><h1>Page not found</h1><p><a href="/">Go to ' + esc(C.name) + '</a></p></div>' + foot() };
F['/app.js'] = { t: 'text/javascript; charset=utf-8', b: appJs };
F['/core.js'] = { t: 'text/javascript; charset=utf-8', b: coreBrowser };
F['/robots.txt'] = { t: 'text/plain', b: 'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + SITE + '/sitemap.xml\n' };
F['/ads.txt'] = { t: 'text/plain', b: 'google.com, ' + C.adsense.replace('ca-', '') + ', DIRECT, f08c47fec0942fa0\n' };
const today = new Date().toISOString().slice(0, 10);
F['/sitemap.xml'] = { t: 'application/xml', b: '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + SM.map(p => '<url><loc>' + SITE + p + '</loc><lastmod>' + today + '</lastmod></url>').join('') + '</urlset>' };
// ---- write ----
// Live snapshot (2026-12-18): the pages, app.js and assets exactly as deployed on production, including
// the buyer-source / funnel tracking, the /recover key page, the MILA poll block and this site's fixes.
// Remove src/live_files.json only after porting those changes into this build.
{ const LIVE = JSON.parse(fs.readFileSync(path.join(D, 'live_files.json'), 'utf8')); for (const k of Object.keys(F)) delete F[k]; Object.assign(F, LIVE); }
const out = path.join(R, 'site'); fs.rmSync(out, { recursive: true, force: true });
for (const [p, f] of Object.entries(F)) { const fp = path.join(out, p === '/' ? 'index.html' : (f.t.startsWith('text/html') ? p + '.html' : p)); fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, f.b); }
const w = fs.readFileSync(path.join(D, 'worker_tpl.js'), 'utf8').replace('__FILES__', () => JSON.stringify(F));
fs.writeFileSync(path.join(R, 'worker.js'), w);
console.log('pages', Object.keys(F).filter(p => F[p].t.startsWith('text/html')).length, 'worker bytes', w.length, 'appv', APPV);
