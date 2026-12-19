// Builds site/ (for preview) and worker.js (one Cloudflare Worker with every page inlined).
// node src/build.mjs   -> then: node ../toolkit/stripe-license/license.test.mjs worker.js (if Pro), python ../toolkit/verify_site.py after deploy
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)), R = path.join(D, '..');
const C = JSON.parse(fs.readFileSync(path.join(R, 'site.config.json'), 'utf8')); const SITE = 'https://' + C.host;
const css = fs.readFileSync(path.join(D, 'style.css'), 'utf8');
const coreRaw = fs.readFileSync(path.join(D, 'core.js'), 'utf8');
const coreBrowser = coreRaw.replace(/^export default .*$/m, '').replace(/^export (function|const|let|var) /gm, '$1 ');
const appJs = coreBrowser + '\n' + fs.readFileSync(path.join(D, 'app.js'), 'utf8');
const APPV = crypto.createHash('sha256').update(appJs).digest('hex').slice(0, 10);
const FONT_FAMILIES = [...coreRaw.matchAll(/family: '([^']+)'/g)].map(m => m[1]);
const FONTS_URL = 'https://fonts.googleapis.com/css2?' + FONT_FAMILIES.map(f => 'family=' + f.replace(/ /g, '+')).join('&') + '&display=swap';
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
  if (o.fonts) s += '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="' + FONTS_URL + '" rel="stylesheet">';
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
const ldApp = { '@context': 'https://schema.org', '@type': 'WebApplication', name: C.name, url: SITE + '/', applicationCategory: 'BusinessApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'Mila Tech LLC' } };

function toolHtml(tab) {
  return '<div class="tool" id="sig-tool" data-tab="' + tab + '">' +
  '<div class="tabs"><button type="button" id="tab-type" class="tabbtn on">Type it</button><button type="button" id="tab-draw" class="tabbtn">Draw it <span class="probadge">Pro</span></button></div>' +
  '<div id="panel-type">' +
    '<div class="row"><label for="sig-name">Your name</label><input type="text" id="sig-name" placeholder="Type your name" maxlength="60" autocomplete="off"></div>' +
    '<div id="font-grid" class="fontgrid"></div>' +
    '<div class="row"><label>Size <input type="range" id="ctl-size" min="40" max="200" value="96"> <span id="size-val">96px</span></label>' +
    '<label>Slant <input type="range" id="ctl-slant" min="-30" max="30" value="6"> <span id="slant-val">6&deg;</span></label>' +
    '<label>Ink <input type="color" id="ctl-color" value="#1a1a2e"></label>' +
    '<span class="swatches"><button type="button" class="swatch" data-color="#1a1a2e" style="background:#1a1a2e" aria-label="Navy ink"></button><button type="button" class="swatch" data-color="#111111" style="background:#111111" aria-label="Black ink"></button><button type="button" class="swatch" data-color="#1d4ed8" style="background:#1d4ed8" aria-label="Blue ink"></button><button type="button" class="swatch" data-color="#7c2d12" style="background:#7c2d12" aria-label="Brown ink"></button></span>' +
    '<label>Background <select id="ctl-bg"><option value="transparent">Transparent</option><option value="white">White</option></select></label></div>' +
    '<div class="sigstage"><canvas id="sig-canvas" width="640" height="182"></canvas></div>' +
    '<div class="row"><button type="button" class="btn primary" id="dl-png">Download PNG</button>' +
    '<button type="button" class="btn profeat" id="dl-png-hi">High-res PNG <span class="probadge">Pro</span></button>' +
    '<button type="button" class="btn profeat" id="dl-svg">SVG <span class="probadge">Pro</span></button></div>' +
    '<p id="sig-msg" class="small" hidden></p>' +
    '<p class="small muted">Free: 8 signature fonts, PNG download on a transparent background. Your name never leaves your device, rendering happens in this page.</p>' +
  '</div>' +
  '<div id="panel-draw" hidden>' +
    '<p id="draw-gate" class="err">Draw-your-own is part of Pro (one-time $9). <a href="/pro">See Pro</a> or <a href="/activate">activate a key</a>. You can look at the pad, but strokes and downloads unlock with Pro.</p>' +
    '<div class="sigstage"><canvas id="draw-canvas" width="900" height="300"></canvas></div>' +
    '<div class="row"><label>Pen <input type="range" id="pen-width" min="1" max="12" value="4"></label>' +
    '<label>Smoothing <input type="range" id="pen-smooth" min="0" max="3" value="2"></label>' +
    '<label>Ink <input type="color" id="pen-color" value="#1a1a2e"></label>' +
    '<button type="button" class="btn" id="draw-undo">Undo stroke</button><button type="button" class="btn" id="draw-clear">Clear</button></div>' +
    '<div class="row"><button type="button" class="btn primary" id="dl-draw-png">Download PNG</button>' +
    '<button type="button" class="btn profeat" id="dl-draw-png-hi">High-res PNG</button></div>' +
    '<p id="draw-msg" class="small" hidden></p>' +
    '<p class="small muted">Draw with mouse, touch or pen. Strokes are smoothed automatically and exported on a transparent background. Nothing is uploaded.</p>' +
  '</div></div>';
}
const howItWorks = '<div class="content"><h2>How it works</h2><p>Type your name, pick a handwriting style, tune the size, slant and ink color, and download a PNG with a transparent background, ready to drop into a document, a PDF editor, an email signature or a contract tool. Everything renders in your browser: your name and your drawings are never sent to a server.</p><h2>Typed or drawn?</h2><p>Typed signatures give you a clean, repeatable result in seconds, and the same settings always produce the same signature. The drawn pad (Pro) is closer to your real hand: it records your actual strokes, smooths them lightly, and exports the same transparent PNG. Either way the file is yours to reuse anywhere a signature image is accepted.</p><h2>One honest note</h2><p>A signature image is a picture of a signature. Some services require their own drawn-in signing flow or a certified digital signature instead; check what the other side accepts before you rely on an image. For everyday documents, forms and email, a transparent PNG is what most people need.</p></div>';

// ---- pages ----
page('/', { title: C.name + ': ' + C.tagline, desc: 'Free signature generator. Type your name, pick a handwriting style, adjust slant, size and ink, and download a transparent PNG. No sign-up, nothing uploaded.', fonts: true, ld: ldApp },
  '<section class="hero"><h1>' + esc(C.tagline) + '</h1><p class="lead">Type your name, pick a signature style, and download a transparent PNG in seconds. Free, no sign-up, and your name never leaves your device.</p></section>' + toolHtml('type') + ad + howItWorks, { app: true });
page('/cursive-signature-generator', { title: 'Cursive Signature Generator | ' + C.name, desc: 'Generate a cursive signature from your name in 20 handwriting styles. Free PNG download with transparent background.', fonts: true },
  '<section class="hero"><h1>Cursive signature generator</h1><p class="lead">Flowing cursive styles, from formal calligraphy to a quick pen hand. Type your name and compare them side by side.</p></section>' + toolHtml('type') + ad + '<div class="content"><h2>What makes a good cursive signature</h2><p>Legibility at the first letter, a confident slant, and loops that do not collide with the letters under them. The styles here are real handwriting typefaces, so the result looks like ink, not a logo. Try a formal script for documents and a lighter hand for everyday forms.</p></div>', { app: true });
page('/draw-signature-online', { title: 'Draw Your Signature Online | ' + C.name, desc: 'Draw your own signature with mouse, touch or pen, with automatic stroke smoothing, and download a transparent PNG. Part of Mila Signature Pro.', fonts: true },
  '<section class="hero"><h1>Draw your signature online</h1><p class="lead">Your real hand, recorded in the browser and lightly smoothed. Draw it once, download the transparent PNG, reuse it anywhere.</p></section>' + toolHtml('draw') + ad + '<div class="content"><h2>Tips for a clean drawn signature</h2><p>Draw at the size you naturally write, in one confident pass; hesitation shows up as wobble that smoothing can only partly hide. A stylus or your finger on a phone tracks better than a mouse. Undo works per stroke, so fix one letter at a time instead of starting over.</p></div>', { app: true });
page('/handwritten-signature-maker', { title: 'Handwritten Signature Maker | ' + C.name, desc: 'Make a handwritten signature online: type or draw, adjust ink and slant, download PNG or SVG. Free to start.', fonts: true },
  '<section class="hero"><h1>Handwritten signature maker</h1><p class="lead">Two ways to one signature: type it in a handwriting style, or draw your own. Transparent PNG either way.</p></section>' + toolHtml('type') + ad + '<div class="content"><h2>Where a signature PNG works</h2><p>PDF editors, Word and Google Docs, email footers, invoices, school and HR forms, and most e-sign tools that accept an uploaded signature image. Keep one master file at high resolution (Pro) and scale it down where you use it.</p></div>', { app: true });
page('/guides/how-to-sign-your-name', { title: 'How to Sign Your Name: Build a Signature You Like | ' + C.name, desc: 'A short, practical guide to designing a personal signature: letterforms, slant, flourishes, and consistency, plus when a signature image is enough.' },
  '<div class="content"><h1>How to sign your name</h1><p>A signature is a small piece of personal design you repeat for years. It does not need to be your full name spelled out; it needs to be fast, consistent, and recognisably yours.</p><h2>Start with the first letter</h2><p>Most signatures anchor on a clear, slightly larger capital. Keep that letter legible and let the rest compress into a confident stroke. If you keep your surname, give it the same treatment; middle names usually become an initial or disappear.</p><h2>Pick a slant and keep it</h2><p>A forward slant reads energetic, upright reads formal. Either works; mixing slants inside one signature looks accidental. The generator above lets you set slant in degrees, so find your angle once and reuse it.</p><h2>Flourish with a purpose</h2><p>One underline sweep or a returning loop over the name is plenty. Flourishes that cross through letters make copies and scans muddy. Practice the final shape a dozen times on paper; consistency is what makes a signature hard to imitate and easy to recognise.</p><h2>Digital copies</h2><p>For documents you sign on a computer, a transparent PNG of your signature (typed in a hand style, or drawn with the pad) drops into most PDF and document tools. Some contracts require a provider\'s own signing flow instead; the image is for everything else.</p></div>');
page('/guides/signature-for-pdf-documents', { title: 'Signature for PDF Documents: PNG, Transparency and Placement | ' + C.name, desc: 'How to put a signature image into a PDF: why transparent PNG beats a photo, sizing, placement, and when you need a certified digital signature instead.' },
  '<div class="content"><h1>Signature for PDF documents</h1><h2>Why a transparent PNG</h2><p>A photo of your signature carries a paper-colored box that covers the signature line and looks pasted. A PNG with a transparent background shows only the ink, so it sits on the line like a real signature and prints cleanly.</h2><h2>Size and placement</h2><p>Place the image so the baseline of the writing sits on the signature line, sized about as wide as you would actually sign (roughly 4 to 6 cm on the page). Export at high resolution (Pro exports at 4x) so it stays crisp when the PDF is printed or zoomed.</h2><h2>In your PDF tool</h2><p>Acrobat, Preview, and most online editors all have an "add image" or built-in sign feature that accepts a PNG upload. Add it once, position it, and flatten or save a copy so the signature travels with the document.</p><h2>When an image is not enough</h2><p>Some filings and contracts require a certified digital signature (a cryptographic certificate) or the sender\'s own e-sign flow. A signature image does not provide that; if the other side asks for a digital signature, use their process. For the everyday majority of forms, the image is accepted.</p></div>');
const legal = (h, b) => '<div class="content legal"><h1>' + h + '</h1><p class="muted">Last updated ' + new Date().toISOString().slice(0, 10) + '</p>' + b + '</div>';
page('/privacy', { title: 'Privacy Policy | ' + C.name, desc: 'How ' + C.name + ' handles your data.' }, legal('Privacy Policy', '<p>' + esc(C.name) + ' (' + C.host + ') is operated by Mila Tech LLC. The generator runs entirely in your browser: the name you type and any signature you draw are never uploaded to us or anyone else, and generated files are created on your device. Your license key, if you activate one, is stored in your browser (localStorage).</p><h2>Payments</h2><p>Payments are processed by Stripe. We receive your email, the amount and a payment reference to issue and manage your license key. We never see your card number.</p><h2>Advertising</h2><p>Free pages show Google AdSense ads. Google may use cookies to show ads; see <a href="https://policies.google.com/technologies/ads" rel="noopener">how Google uses data</a>. Handwriting fonts are loaded from Google Fonts; your browser requests the font files from Google, and the name you type is not part of that request.</p><h2>Contact</h2><p><a href="mailto:' + C.contact + '">' + C.contact + '</a></p>'));
page('/terms', { title: 'Terms of Use | ' + C.name, desc: 'Terms for using ' + C.name + '.' }, legal('Terms of Use', '<p>These terms apply to ' + esc(C.name) + ', provided by Mila Tech LLC, a Delaware limited liability company. The service is provided as is; check your output before you rely on it. A file produced here is an image of a signature; whether it is accepted for a given document is the receiving party\'s decision, and some documents require a certified digital signature instead. Pro is a one-time purchase for personal or business use in your browsers; it is not transferable. Questions: <a href="mailto:' + C.contact + '">' + C.contact + '</a>.</p>'));
if (C.pro) {
  page('/refund-policy', { title: 'Refund Policy | ' + C.name, desc: '14-day money-back guarantee on ' + C.name + ' Pro.' }, legal('Refund Policy', '<p>If Pro is not right for you, email <a href="mailto:' + C.contact + '">' + C.contact + '</a> within 14 days of purchase for a full refund. Refunds return to your original payment method and the license key is deactivated.</p>'));
  page('/pro', { title: C.name + ' Pro: ' + C.price + ' one-time', desc: 'Upgrade once, keep it forever. No subscription.' }, '<div class="content"><h1>' + esc(C.name) + ' Pro</h1><p class="price"><b>' + C.price + '</b> one-time payment. No subscription.</p><ul class="ticks"><li>All 20 signature fonts (12 extra handwriting styles)</li><li>Draw-your-own signature pad with stroke smoothing</li><li>High-resolution PNG export (4x) for print-crisp documents</li><li>SVG vector export of typed signatures</li><li>No ads</li></ul><a class="btn primary" href="/buy">Get Pro for ' + C.price + '</a><p class="small">Secure checkout by Stripe. 14-day money-back guarantee. <a href="/activate">Already have a key?</a></p></div>', { });
  page('/success', { title: 'Payment received | ' + C.name, desc: 'Activating Pro.', noindex: true, ads: false }, '<div class="content"><h1>Thank you!</h1><p id="s-st">Confirming your payment...</p></div>', { js: 'var id=new URLSearchParams(location.search).get("session_id")||"",n=0,st=document.getElementById("s-st");function t(){fetch("/api/verify?session_id="+encodeURIComponent(id)).then(function(r){return r.json()}).then(function(j){if(j.paid&&j.key){localStorage.setItem(window.LS_PREFIX+"_pro_key",JSON.stringify(j.key));st.innerHTML="<b>Payment confirmed. Pro is active in this browser.</b><br>Your key: <code>"+j.key+"</code>";}else if(++n<40)setTimeout(t,1500);else st.textContent="Still confirming. Refresh in a minute or email ' + C.contact + '.";}).catch(function(){if(++n<40)setTimeout(t,2000)})}/^cs_(live|test)_/.test(id)?t():st.textContent="Missing checkout session.";' });
  page('/activate', { title: 'Activate Pro | ' + C.name, desc: 'Enter your license key.', noindex: true, ads: false }, '<div class="content"><h1>Activate Pro</h1><form onsubmit="act(this.k.value);return false"><input name="k" placeholder="MILA-XXXX-XXXX-XXXX-XXXX" autocomplete="off" required> <button class="btn primary">Activate</button></form><p id="act-msg" class="small"></p></div>', { js: 'function act(k){k=(k||"").trim().toUpperCase();var o=document.getElementById("act-msg");o.textContent="Checking...";fetch("/api/license?key="+encodeURIComponent(k)).then(function(r){return r.json()}).then(function(j){if(j.valid){localStorage.setItem(window.LS_PREFIX+"_pro_key",JSON.stringify(k));o.textContent="Pro is now active in this browser.";}else o.textContent="That key was not found. Check it or email ' + C.contact + '.";})}' });
}
page('/contact', { title: 'Contact | ' + C.name, desc: 'Get in touch with Mila Tech LLC.' }, '<div class="content"><h1>Contact</h1><p>Email <a href="mailto:' + C.contact + '">' + C.contact + '</a>. We usually reply within one business day.</p></div>');
F['/404'] = { t: 'text/html; charset=utf-8', b: head({ title: 'Page not found | ' + C.name, desc: 'Not found', path: '/404', noindex: true, ads: false }) + '<div class="content"><h1>Page not found</h1><p><a href="/">Go to ' + esc(C.name) + '</a></p></div>' + foot() };
F['/app.js'] = { t: 'text/javascript; charset=utf-8', b: appJs };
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
