// Mila PDF build: site/ (preview) + worker.js (one Cloudflare Worker, every page inlined).
// Self-hosted libraries: vendor/pdf-lib.min.js + vendor/pdf.min.js + vendor/pdf.worker.min.js are
// served by the Worker itself at /vendor/* (no CDN, no upload, works offline after first load).
// node src/build.mjs  ->  node test/core.test.mjs, node test/smoke.test.mjs,
// node ../toolkit/stripe-license/license.test.mjs worker.js, python ../toolkit/verify_site.py after deploy
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)), R = path.join(D, '..');
const C = JSON.parse(fs.readFileSync(path.join(R, 'site.config.json'), 'utf8')); const SITE = 'https://' + C.host;
const css = fs.readFileSync(path.join(D, 'style.css'), 'utf8');
const coreJs = fs.readFileSync(path.join(D, 'core.js'), 'utf8');
const appJs = coreJs + '\n' + fs.readFileSync(path.join(D, 'app.js'), 'utf8');
const APPV = crypto.createHash('sha256').update(appJs).digest('hex').slice(0, 10);
const vend = n => fs.readFileSync(path.join(R, 'vendor', n), 'utf8');
const VH = n => crypto.createHash('sha256').update(fs.readFileSync(path.join(R, 'vendor', n))).digest('hex').slice(0, 10);
for (const n of ['pdf-lib.min.js', 'pdf.min.js', 'pdf.worker.min.js']) {
  const raw = fs.readFileSync(path.join(R, 'vendor', n));
  if (Buffer.from(raw.toString('utf8'), 'utf8').length !== raw.length) throw new Error('vendor ' + n + ' is not clean UTF-8, cannot inline in worker');
}
const LIBV = VH('pdf-lib.min.js'), PJV = VH('pdf.min.js'), WKV = VH('pdf.worker.min.js');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const F = {}; const SM = [];
const ICON = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%228%22 fill=%22%234f46e5%22/%3E%3Cpath d=%22M9 5h11l5 5v17H9z%22 fill=%22white%22/%3E%3Cpath d=%22M20 5v5h5%22 fill=%22%23c7ccf5%22/%3E%3Cpath d=%22M12 15h8M12 19h8M12 23h5%22 stroke=%22%234f46e5%22 stroke-width=%221.6%22/%3E%3C/svg%3E';
const NAV = [['/', 'Merge'], ['/split-pdf', 'Split'], ['/rotate-pdf', 'Rotate'], ['/delete-pdf-pages', 'Delete pages'], ['/extract-pdf-pages', 'Extract'], ['/reorder-pdf-pages', 'Reorder']];
function head(o) {
  let s = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';
  s += '<title>' + esc(o.title) + '</title><meta name="description" content="' + esc(o.desc) + '"><link rel="canonical" href="' + SITE + (o.path === '/' ? '/' : o.path) + '">';
  s += '<meta property="og:type" content="website"><meta property="og:title" content="' + esc(o.title) + '"><meta property="og:description" content="' + esc(o.desc) + '"><meta property="og:url" content="' + SITE + o.path + '"><meta name="twitter:card" content="summary">';
  s += '<meta name="theme-color" content="' + C.accent + '"><meta name="apple-itunes-app" content="app-id=6831794707"><meta name="google-adsense-account" content="' + C.adsense + '"><link rel="icon" href="' + ICON + '">';
  if (o.noindex) s += '<meta name="robots" content="noindex">';
  if (o.ld) s += '<script type="application/ld+json">' + JSON.stringify(o.ld) + '<\/script>';
  s += '<style>:root{--ac:' + C.accent + '}' + css + '</style>';
  if (o.ads !== false) s += '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + C.adsense + '" crossorigin="anonymous"><\/script>';
  s += '<script>window.MP_ADS=' + (o.ads !== false) + ';window.LS_PREFIX=' + JSON.stringify(C.lsPrefix) + ';window.MP_LIB="/vendor/pdf-lib.min.js?v=' + LIBV + '";window.MP_PDFJS="/vendor/pdf.min.js?v=' + PJV + '";window.MP_PDFJS_WORKER="/vendor/pdf.worker.min.js?v=' + WKV + '";<\/script></head><body>';
  s += '<header class="top"><a class="logo" href="/">' + esc(C.name) + '</a><nav>' + NAV.slice(1).map(n => '<a class="hide" href="' + n[0] + '">' + n[1] + '</a>').join('') + '<a class="btn sm" href="/pro">Pro</a></nav></header><main>';
  return s;
}
const UPSELL = '<div id="upsell" hidden><div class="modal-card"><button type="button" class="mx" aria-label="Close">&times;</button><h2>Mila PDF Pro</h2><p id="up-why"></p><ul class="ticks"><li>No file count or size limits</li><li>Batch mode: the same change applied to many PDFs at once</li><li>Real page thumbnails with drag and drop, even across files</li><li>Split every N pages, or split by bookmarks</li><li>No ads</li></ul><p><a class="btn primary big" id="up-buy" href="/buy">Get Pro for $9, one time</a></p><p class="small">Secure checkout by Stripe. 14-day money-back guarantee. <a href="/activate">Already have a key?</a></p></div></div>';
function foot(o = {}) {
  let s = '</main><footer><div class="fl"><a href="/">Merge PDF</a><a href="/split-pdf">Split PDF</a><a href="/rotate-pdf">Rotate PDF</a><a href="/delete-pdf-pages">Delete pages</a><a href="/extract-pdf-pages">Extract pages</a><a href="/reorder-pdf-pages">Reorder pages</a>' + (C.pro ? '<a href="/pro">Pro</a><a href="/activate">Activate key</a>' : '') + '</div>';
  s += '<div class="fl"><a href="/privacy">Privacy</a><a href="/terms">Terms</a>' + (C.pro ? '<a href="/refund-policy">Refunds</a>' : '') + '<a href="/contact">Contact</a><a href="https://tools.milatech.tech">Mila Tools</a><a href="https://invoice.milatech.tech">Invoice generator</a><a href="https://resume.milatech.tech">Resume builder</a><a href="https://images.milatech.tech">Image tools</a><a href="https://passport.milatech.tech">Passport photos</a><a href="https://paystub.milatech.tech">Pay stubs</a><a href="' + C.app + '" rel="noopener">MILA app</a></div>';
  s += '<div class="copy">&copy; ' + new Date().getFullYear() + ' Mila Tech LLC. Your PDFs are processed on your device and never uploaded.</div></footer>';
  if (o.app) s += UPSELL + '<script src="/app.js?v=' + APPV + '" defer><\/script>';
  if (o.js) s += '<script>' + o.js + '<\/script>';
  return s + '</body></html>';
}
function page(p, o, body, f = {}) { F[p] = { t: 'text/html; charset=utf-8', b: head({ ...o, path: p }) + body + foot(f) }; if (!o.noindex) SM.push(p); }
const ad = '<ins class="adsbygoogle" style="display:block;margin:18px 0" data-ad-client="' + C.adsense + '" data-ad-format="auto" data-full-width-responsive="true"></ins><script>if(!localStorage.getItem(window.LS_PREFIX+"_pro_key"))(adsbygoogle=window.adsbygoogle||[]).push({});<\/script>';
const toolCards = '<div class="cards">' + [
  ['/', 'Merge PDF', 'Combine several PDFs into one, in the order you choose.'],
  ['/split-pdf', 'Split PDF', 'Split by page ranges, every page, every N pages or bookmarks.'],
  ['/rotate-pdf', 'Rotate PDF', 'Turn pages right, left or 180 degrees, all or just some.'],
  ['/delete-pdf-pages', 'Delete pages', 'Remove the pages you do not need and keep the rest.'],
  ['/extract-pdf-pages', 'Extract pages', 'Pull pages out into one new PDF, or one PDF per page.'],
  ['/reorder-pdf-pages', 'Reorder pages', 'Put the pages in a new order and save the result.'],
].map(c => '<a class="card" href="' + c[0] + '"><b>' + c[1] + '</b><span>' + c[2] + '</span></a>').join('') + '</div>';
function toolPage(p, tool, title, h1, lead, how, faq) {
  page(p, { title: title + ' | Mila PDF', desc: lead + ' Free, no sign-up, and your files never leave your device.', ld: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Mila PDF ' + title, url: SITE + p, applicationCategory: 'BusinessApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'Mila Tech LLC' } } },
    '<section class="hero"><h1>' + h1 + '</h1><p class="lead">' + lead + '</p></section><div id="app" data-tool="' + tool + '"></div>' + ad +
    '<div class="content"><h2>How it works</h2>' + how + '<h2>More PDF tools</h2>' + toolCards + (faq ? '<div class="faq"><h2>Questions</h2>' + faq + '</div>' : '') + '</div>', { app: true });
}
toolPage('/', 'merge', 'Merge PDF online, no upload', 'Merge, split, rotate and organize PDFs without uploading them',
  'Combine PDFs into one file right in your browser. Your documents are read and rebuilt on your own device, so nothing is ever uploaded to a server.',
  '<ol><li>Drop in up to 5 PDFs (free), or as many as you like with Pro.</li><li>Use the arrows to set the file order. Pages can be turned or dropped with the page controls.</li><li>Press Merge. The result is checked by re-opening it and counting its pages before you download it.</li></ol><p>Free covers files up to 25 MB each. Pro removes the file and size limits and adds page thumbnails with drag and drop across files.</p>',
  '<h3>Is it safe to merge PDFs here?</h3><p>Yes. The editing libraries are served from this site and run entirely in your browser. No copy of your PDF is sent anywhere. You can check in your browser developer tools: after the page loads, merging makes no network requests with your file.</p><h3>Can I merge a password-protected PDF?</h3><p>No. Protected files are refused with an explanation, because editing one would corrupt it. Print it to a new PDF from your viewer first, then merge that copy.</p>');
toolPage('/split-pdf', 'split', 'Split PDF by ranges, pages or bookmarks', 'Split a PDF into separate files',
  'Split one PDF by page ranges, into one file per page, every N pages, or by its bookmarks. Everything runs in your browser; nothing is uploaded.',
  '<ol><li>Drop in one PDF (free) or many with Pro batch mode.</li><li>Choose how to split and type the ranges, for example 1-3, 4-6, 7-.</li><li>Check the plan, then download one PDF or a ZIP of all the parts.</li></ol>',
  '<h3>What does 7- mean?</h3><p>Page 7 to the end of the document. You can also use the word last for the final page.</p><h3>How many files can a split make?</h3><p>Free makes up to 12 PDFs per split. Pro has no part limit.</p>');
toolPage('/rotate-pdf', 'rotate', 'Rotate PDF pages', 'Rotate PDF pages and save them that way',
  'Turn pages right 90 degrees, left 90 degrees, or 180 degrees, for the whole file, odd or even pages, a range, or single pages. The rotation is saved into the PDF itself.',
  '<ol><li>Drop in one PDF.</li><li>Pick the pages and the direction, or turn single pages with the arrows on each page.</li><li>Download the rotated PDF. The new rotation is permanent, not just a viewer setting.</li></ol>', '');
toolPage('/delete-pdf-pages', 'delete', 'Delete pages from a PDF', 'Delete pages from a PDF',
  'Remove blank pages, duplicates, or pages that should not be shared, and download the cleaned-up PDF. Nothing is uploaded.',
  '<ol><li>Drop in one PDF.</li><li>Type the pages to delete, for example 2, 5-7, last, or click pages to mark them.</li><li>Download the PDF with those pages removed. At least one page must stay.</li></ol>', '');
toolPage('/extract-pdf-pages', 'extract', 'Extract pages from a PDF', 'Extract pages from a PDF',
  'Pull the pages you need out of a big PDF into a new, smaller file, or save each picked page as its own PDF. Runs entirely in your browser.',
  '<ol><li>Drop in one PDF.</li><li>Type the pages to extract, for example 1-3, 7, 10-, or click pages to pick them.</li><li>Choose one combined PDF or a separate PDF per page (ZIP).</li></ol>', '');
toolPage('/reorder-pdf-pages', 'reorder', 'Reorder PDF pages', 'Reorder the pages of a PDF',
  'Fix a scan that came out in the wrong order. Move pages, reverse the whole file, or type the exact new order, then save. Nothing is uploaded.',
  '<ol><li>Drop in one PDF.</li><li>Move pages with the arrows, or type the new order, for example 3,1-2,4. Every page must appear exactly once.</li><li>Pro adds real page thumbnails and drag and drop.</li></ol>', '');
// ---- guides ----
function guide(p, title, desc, body) {
  page(p, { title: title + ' | Mila PDF', desc }, '<div class="content"><h1>' + title + '</h1>' + body + '<h2>Try it</h2>' + toolCards + '</div>');
}
guide('/guides/how-to-merge-pdf', 'How to merge PDF files', 'Step-by-step: combine several PDFs into one file, in order, without uploading them anywhere.',
  '<p>Merging means taking the pages of two or more PDFs and building one new PDF from them, in the order you choose. Here is the way that keeps your documents private:</p><ol><li>Open the <a href="/">Mila PDF merger</a>.</li><li>Drop your PDFs onto the page, or press Choose PDF files. Free merges up to 5 files of 25 MB each.</li><li>Set the order with the up and down arrows on each file. Inside the merge, pages can also be turned or dropped.</li><li>Press Merge and download. The tool re-opens the result and checks its page count before offering the download.</li></ol><p>Because the work happens in your browser with the pdf-lib library served from this site, no copy of your files reaches a server. That matters for contracts, statements, and anything with personal data in it.</p><p>Common problems: a password-protected PDF cannot be merged (print it to a new PDF first, which removes the editing protection on your own copy). A scanned PDF merges fine, but its pages stay images, so the merged file will not have selectable text unless you run OCR elsewhere.</p>');
guide('/guides/how-to-split-pdf', 'How to split a PDF', 'Split a PDF by page ranges, into one file per page, every N pages, or by bookmarks, in your browser.',
  '<p>Open the <a href="/split-pdf">Mila PDF splitter</a> and drop in your file. Then pick a mode:</p><ul><li><b>By page ranges:</b> type ranges like 1-3, 4-6, 7-. Each range becomes its own PDF, or tick the box to combine the picked pages into one file.</li><li><b>Every page:</b> one PDF per page, delivered as a ZIP.</li><li><b>Every N pages (Pro):</b> equal parts, handy for chopping a long scan into 10-page chunks.</li><li><b>By bookmarks (Pro):</b> one PDF per top-level bookmark, named after the bookmark, which suits reports and ebooks with a real table of contents.</li></ul><p>Page numbers start at 1. The word last means the final page, and 7- means page 7 to the end. If a range names a page the document does not have, the tool says so instead of guessing.</p>');
guide('/guides/how-to-rotate-pdf-pages', 'How to rotate PDF pages permanently', 'Rotate PDF pages 90 or 180 degrees and save the rotation into the file, not just in your viewer.',
  '<p>Rotating a page in a viewer only changes your view. To fix the file itself, open the <a href="/rotate-pdf">Mila PDF rotator</a>, drop in the PDF, and turn the pages. You can rotate all pages, only odd or even pages, a typed range like 2-5, 8, or single pages with the arrows on each page tile.</p><p>The rotation is written into each page of the downloaded PDF, so the file opens the right way up for everyone. This is the fix for scans and phone photos of documents that came out sideways. If only the first page is wrong, rotate just that page: the rest keep their original orientation.</p>');
guide('/guides/is-it-safe-to-merge-pdf-online', 'Is it safe to merge PDFs online?', 'How to tell whether an online PDF tool uploads your files, and how to check for yourself in your browser.',
  '<p>It depends on how the tool is built. Many PDF sites upload your file to their server, process it there, and let you download the result. Your document then sits on a computer you do not control, under a privacy policy you have to trust.</p><p>Mila PDF is built the other way: the editing code (the open-source pdf-lib and pdf.js libraries) is served from this site and runs in your browser tab. Your PDF is read from your device, edited in memory, and saved back to your device. No upload happens, and there is no server copy to delete.</p><h2>How to check any tool, including this one</h2><ol><li>Open your browser developer tools (F12) and the Network tab.</li><li>Load the tool page first, then clear the network list.</li><li>Add your PDF and run the job. If the tool works in the browser, you will see no request carrying your file while it works.</li><li>Stronger test: after the page has loaded, turn off Wi-Fi or unplug the network, then run the job. A browser-only tool still works.</li></ol><p>One honest limit: the first page load does contact this site for the code and, on free pages, Google for ads. That is why the check starts after the page has loaded.</p>');
guide('/guides/how-to-reorder-pdf-pages', 'How to reorder PDF pages', 'Put PDF pages in a new order: move pages, reverse a backwards scan, or type the exact order.',
  '<p>Open the <a href="/reorder-pdf-pages">Mila PDF reorder tool</a> and drop in your file. Each page shows as a tile with its number and shape. Move a page with its arrows, or type the full new order in the box, for example 3,1-2,4, and press Apply order. Every page must appear exactly once; the tool tells you which page is missing or listed twice.</p><p>Two common jobs: a scanner that fed pages back-to-front is fixed with the Reverse button, and a chapter that landed in the middle is fixed by typing its range first, like 12-15,1-11,16-. Pro shows the real page content as thumbnails and lets you drag pages instead.</p>');
// ---- legal + pro ----
const legal = (h, b) => '<div class="content legal"><h1>' + h + '</h1><p class="muted">Last updated ' + new Date().toISOString().slice(0, 10) + '</p>' + b + '</div>';
page('/privacy', { title: 'Privacy Policy | ' + C.name, desc: 'How ' + C.name + ' handles your data. Your PDFs never leave your device.' }, legal('Privacy Policy', '<p>' + esc(C.name) + ' (' + C.host + ') is operated by Mila Tech LLC.</p><h2>Your PDF files</h2><p>PDFs you open here are processed entirely in your browser, on your device. They are never uploaded to Mila Tech or anyone else, and we have no copy of them. Your license key and settings are stored in your browser localStorage.</p><h2>Payments</h2><p>Payments are processed by Stripe. We receive your email, the amount and a payment reference to issue and manage your license key. We never see your card number.</p><h2>Advertising</h2><p>Free pages show Google AdSense ads. Google may use cookies to show ads; see <a href="https://policies.google.com/technologies/ads" rel="noopener">how Google uses data</a>. Pro users see no ads and the ad code is not loaded for them.</p><h2>Contact</h2><p><a href="mailto:' + C.contact + '">' + C.contact + '</a></p>'));
page('/terms', { title: 'Terms of Use | ' + C.name, desc: 'Terms for using ' + C.name + '.' }, legal('Terms of Use', '<p>These terms apply to ' + esc(C.name) + ', provided by Mila Tech LLC, a Delaware limited liability company. The service is provided as is; check your output files before you rely on them. Only use this tool on documents you own or are allowed to edit. Pro is a one-time purchase for personal or business use in your browsers; it is not transferable. Questions: <a href="mailto:' + C.contact + '">' + C.contact + '</a>.</p>'));
if (C.pro) {
  page('/refund-policy', { title: 'Refund Policy | ' + C.name, desc: '14-day money-back guarantee on ' + C.name + ' Pro.' }, legal('Refund Policy', '<p>If Pro is not right for you, email <a href="mailto:' + C.contact + '">' + C.contact + '</a> within 14 days of purchase for a full refund. Refunds return to your original payment method and the license key is deactivated.</p>'));
  page('/pro', { title: C.name + ' Pro: ' + C.price + ' one-time', desc: 'Upgrade once, keep it forever. No subscription.' }, '<div class="content"><h1>' + esc(C.name) + ' Pro</h1><p class="price"><b>' + C.price + '</b> one-time payment. No subscription.</p><ul class="ticks"><li>No file count or size limits (free: up to 5 files to merge, one file per other tool, 25 MB each, 12 parts per split)</li><li>Batch mode: apply the same split, rotate, delete, extract or reverse to many PDFs at once, one ZIP out</li><li>Real page thumbnails with drag and drop reordering, including across files in the merge page view</li><li>Split every N pages, and split by bookmarks with bookmark-named parts</li><li>No ads</li></ul><a class="btn primary" href="/buy">Get Pro for ' + C.price + '</a><p class="small">Secure checkout by Stripe. 14-day money-back guarantee. <a href="/activate">Already have a key?</a></p></div>', {});
  page('/success', { title: 'Payment received | ' + C.name, desc: 'Activating Pro.', noindex: true, ads: false }, '<div class="content"><h1>Thank you!</h1><p id="s-st">Confirming your payment...</p></div>', { js: 'var id=new URLSearchParams(location.search).get("session_id")||"",n=0,st=document.getElementById("s-st");function t(){fetch("/api/verify?session_id="+encodeURIComponent(id)).then(function(r){return r.json()}).then(function(j){if(j.paid&&j.key){localStorage.setItem(window.LS_PREFIX+"_pro_key",JSON.stringify(j.key));st.innerHTML="<b>Payment confirmed. Pro is active in this browser.</b><br>Your key: <code>"+j.key+"</code>";}else if(++n<40)setTimeout(t,1500);else st.textContent="Still confirming. Refresh in a minute or email ' + C.contact + '.";}).catch(function(){if(++n<40)setTimeout(t,2000)})}/^cs_(live|test)_/.test(id)?t():st.textContent="Missing checkout session.";' });
  page('/activate', { title: 'Activate Pro | ' + C.name, desc: 'Enter your license key.', noindex: true, ads: false }, '<div class="content"><h1>Activate Pro</h1><form onsubmit="act(this.k.value);return false"><input name="k" placeholder="MILA-XXXX-XXXX-XXXX-XXXX" autocomplete="off" required> <button class="btn primary">Activate</button></form><p id="act-msg" class="small"></p></div>', { js: 'function act(k){k=(k||"").trim().toUpperCase();var o=document.getElementById("act-msg");o.textContent="Checking...";fetch("/api/license?key="+encodeURIComponent(k)).then(function(r){return r.json()}).then(function(j){if(j.valid){localStorage.setItem(window.LS_PREFIX+"_pro_key",JSON.stringify(k));o.textContent="Pro is now active in this browser.";}else o.textContent="That key was not found. Check it or email ' + C.contact + '.";})}' });
}
page('/contact', { title: 'Contact | ' + C.name, desc: 'Get in touch with Mila Tech LLC.' }, '<div class="content"><h1>Contact</h1><p>Email <a href="mailto:' + C.contact + '">' + C.contact + '</a>. We usually reply within one business day.</p></div>');
F['/404'] = { t: 'text/html; charset=utf-8', b: head({ title: 'Page not found | ' + C.name, desc: 'Not found', path: '/404', noindex: true, ads: false }) + '<div class="content"><h1>Page not found</h1><p><a href="/">Go to ' + esc(C.name) + '</a></p></div>' + foot() };
F['/app.js'] = { t: 'text/javascript; charset=utf-8', b: appJs };
F['/vendor/pdf-lib.min.js'] = { t: 'text/javascript; charset=utf-8', b: vend('pdf-lib.min.js') };
F['/vendor/pdf.min.js'] = { t: 'text/javascript; charset=utf-8', b: vend('pdf.min.js') };
F['/vendor/pdf.worker.min.js'] = { t: 'text/javascript; charset=utf-8', b: vend('pdf.worker.min.js') };
F['/robots.txt'] = { t: 'text/plain', b: 'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + SITE + '/sitemap.xml\n' };
F['/ads.txt'] = { t: 'text/plain', b: 'google.com, ' + C.adsense.replace('ca-', '') + ', DIRECT, f08c47fec0942fa0\n' };
const today = new Date().toISOString().slice(0, 10);
F['/sitemap.xml'] = { t: 'application/xml', b: '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + SM.map(p => '<url><loc>' + SITE + p + '</loc><lastmod>' + today + '</lastmod></url>').join('') + '</urlset>' };
// Live snapshot (2026-12-18): the pages, app.js and assets exactly as deployed on production, including
// the buyer-source / funnel tracking, the /recover key page, the MILA poll block and this site's fixes.
// Remove src/live_files.json only after porting those changes into this build.
{ const LIVE = JSON.parse(fs.readFileSync(path.join(D, 'live_files.json'), 'utf8')); for (const k of Object.keys(F)) delete F[k]; Object.assign(F, LIVE); }
const out = path.join(R, 'site'); fs.rmSync(out, { recursive: true, force: true });
for (const [p, f] of Object.entries(F)) { const fp = path.join(out, p === '/' ? 'index.html' : (f.t.startsWith('text/html') ? p + '.html' : p)); fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, f.b); }
const w = fs.readFileSync(path.join(D, 'worker_tpl.js'), 'utf8').replace('__FILES__', () => JSON.stringify(F));
fs.writeFileSync(path.join(R, 'worker.js'), w);
console.log('pages', Object.keys(F).filter(p => F[p].t.startsWith('text/html')).length, 'sitemap', SM.length, 'worker bytes', w.length, 'appv', APPV);
