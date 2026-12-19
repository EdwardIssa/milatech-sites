// Builds site/ (for preview) and worker.js (one Cloudflare Worker with every page inlined).
// node src/build.mjs   -> then: node test/license.test.mjs worker.js, python ../toolkit/verify_site.py after deploy
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)), R = path.join(D, '..');
const C = JSON.parse(fs.readFileSync(path.join(R, 'site.config.json'), 'utf8')); const SITE = 'https://' + C.host;
const css = fs.readFileSync(path.join(D, 'style.css'), 'utf8');
const coreRaw = fs.readFileSync(path.join(D, 'core.js'), 'utf8');
const coreBrowser = coreRaw.replace(/^export default .*$/m, '').replace(/^export (function|const|let|var) /gm, '$1 ');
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
const ad = '<ins class="adsbygoogle adslot" style="display:block;margin:18px 0" data-ad-client="' + C.adsense + '" data-ad-format="auto" data-full-width-responsive="true"></ins><script>if(!localStorage.getItem(window.LS_PREFIX+"_pro_key"))(adsbygoogle=window.adsbygoogle||[]).push({});<\/script>';

// ---- the tool ----
function toolUI(preset) {
  let s = '<div class="tool" id="app" data-preset="' + preset + '">';
  s += '<div class="row"><label>Chart title <input type="text" id="title" maxlength="80"></label><span class="small" id="counts"></span></div>';
  s += '<div class="seat-layout"><aside class="panel">';
  s += '<h3>Tables</h3><div class="row"><select id="tshape"><option value="round">Round</option><option value="rect">Rectangular</option></select><input type="number" id="tseats" value="8" min="1" max="60"><input type="text" id="tlabel" placeholder="Label (optional)" maxlength="40"></div>';
  s += '<div class="row"><button class="btn primary" id="addtable">Add table</button></div><div id="tablelist"></div>';
  s += '<h3>Guests / students</h3><textarea class="names" id="names" placeholder="One name per line, e.g.\nAnn Smith\nBob Lee\nCid Ray"></textarea>';
  s += '<div class="row"><button class="btn primary" id="addnames">Add names</button><button class="btn" id="csvbtn">Import CSV (Pro)</button><input type="file" id="csvfile" accept=".csv,text/csv,text/plain" hidden></div>';
  s += '<div id="pool"></div>';
  s += '<div class="row"><button class="btn" id="autoassign">Auto-seat everyone</button><button class="btn" id="clearseats">Clear seats</button></div>';
  s += '<h3>Save &amp; export</h3>';
  s += '<div class="row"><button class="btn" id="pngbtn">Download PNG</button><button class="btn" id="printbtn">Print list</button><button class="btn" id="pdfbtn">Download PDF (Pro)</button></div>';
  s += '<div class="row"><input type="text" id="libname" placeholder="Chart name to save" maxlength="60"><button class="btn" id="savechart">Save chart (Pro)</button></div>';
  s += '<div class="row"><select id="libsel"></select><button class="btn" id="loadchart">Load</button><button class="btn" id="delchart">Delete</button></div>';
  s += '<div class="row"><button class="btn" id="newchart">Start a new chart</button></div>';
  s += '<p class="small">Free: 1 chart, up to 30 seats, PNG and print export. Pro: unlimited seats and tables, multiple saved charts, CSV import, PDF export.</p>';
  s += '</aside>';
  s += '<div class="boardwrap"><div id="board"></div></div></div>';
  s += '<div id="printarea"></div>';
  s += '<div id="err" class="err" hidden></div><div id="msg" class="ok" hidden></div>';
  s += '<p class="small">How to seat people: drag a name onto a seat, or tap a name and then tap a seat. Drag a seated name to move it, double-click it to unseat it, drag a table by its middle to move the table. Everything is saved in this browser only, nothing is uploaded.</p>';
  s += '</div>';
  return s;
}
const howItWorks = '<div class="content"><h2>How it works</h2><ol><li>Add tables: round or rectangular, with as many seats as you need.</li><li>Add names, one per line, or import a CSV guest list with Pro.</li><li>Drag names onto seats. Drag tables around the room until the plan looks right.</li><li>Download a PNG of the chart, print the seat list, or export a PDF with Pro.</li></ol><p>Your chart and your names stay on your device. They are stored only in your browser, never uploaded to a server, so the tool works the same for a class seating plan, a wedding table plan, or a company dinner.</p></div>';

// ---- pages ----
page('/', { title: C.name + ': ' + C.tagline, desc: 'Free seating chart maker. Build classroom seating plans, wedding table plans and event seating charts by dragging names onto seats. No sign-up, nothing uploaded.', ld: { '@context': 'https://schema.org', '@type': 'WebApplication', name: C.name, url: SITE + '/', applicationCategory: 'BusinessApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'Mila Tech LLC' } } },
  '<section class="hero"><h1>Seating chart maker</h1><p class="lead">Add tables, drop in your guest or student names, and drag everyone into place. Free for charts up to 30 seats, no sign-up, and your names never leave your browser.</p></section>' + toolUI('mixed') + ad +
  '<div class="cards"><a class="card" href="/classroom-seating-chart-maker"><b>Classroom seating chart maker</b>Arrange desks and groups for a class, with a fresh plan whenever the term changes.</a><a class="card" href="/wedding-seating-chart-maker"><b>Wedding seating chart maker</b>Round tables, a head table, and a guest list you can shuffle until it feels right.</a><a class="card" href="/event-seating-chart-maker"><b>Event seating chart maker</b>Banquets, reunions, holiday dinners and workshops with assigned seats.</a></div>' + howItWorks +
  '<div class="content"><h2>Why people use a seating chart maker</h2><p>A good seating plan saves the awkward first five minutes of any class, wedding, or dinner. Teachers use seating charts to split up chatty groups and put students who need support near the front. Couples use a wedding seating chart to keep family peace and make sure every guest knows someone at their table. Event hosts use one so check-in is a name and a seat number instead of a crowd at the door. This tool keeps that planning simple: no account, no spreadsheet formulas, and no uploading your guest list anywhere.</p></div>', { app: true });

page('/classroom-seating-chart-maker', { title: 'Classroom Seating Chart Maker | ' + C.name, desc: 'Free classroom seating chart maker. Set up desk groups, add student names, drag them into seats, and print the plan for your sub folder.' },
  '<section class="hero"><h1>Classroom seating chart maker</h1><p class="lead">Start with six desk groups of five. Add your class list, drag students into seats, and print the plan. Rearrange it in a minute when the class changes.</p></section>' + toolUI('classroom') + ad + howItWorks +
  '<div class="content"><h2>Tips for a classroom seating plan</h2><p>Group work goes better when each table mixes reading levels and energy levels, so spread your strongest and quietest students across groups instead of clustering them. Keep students who need frequent help on the edges nearest your desk, and leave yourself walking lanes between groups. Many teachers keep two or three versions of the plan per class: one for group work, one for tests, one for the substitute folder. With Pro you can save each version in your browser and reload it in one click, and import the class list from a CSV instead of typing 30 names.</p></div>', { app: true });

page('/wedding-seating-chart-maker', { title: 'Wedding Seating Chart Maker | ' + C.name, desc: 'Free wedding seating chart maker. Round tables of 8 to 10, a head table, and a drag-and-drop guest list. No sign-up, your guest list stays private.' },
  '<section class="hero"><h1>Wedding seating chart maker</h1><p class="lead">Three round tables of ten are ready below. Add your guest list, drag people to tables, and keep shuffling until every table has a good mix. Your guest list never leaves your browser.</p></section>' + toolUI('wedding') + ad + howItWorks +
  '<div class="content"><h2>Planning a wedding table plan</h2><p>Start with the head table, then seat immediate family at the nearest tables. For the rest, the classic rule works: every guest should know at least one other person at their table, and every table should have at least one confident talker. Seat singles together rather than scattering them among couples, and keep anyone who should not be near each other at least two tables apart. When the plan feels close, download the PNG and send it to your venue or day-of coordinator; with Pro you can also export a PDF seat list for the escort-card table.</p></div>', { app: true });

page('/event-seating-chart-maker', { title: 'Event Seating Chart Maker | ' + C.name, desc: 'Free event seating chart maker for banquets, reunions, fundraisers and dinners. Rectangular banquet tables, drag-and-drop seats, printable list.' },
  '<section class="hero"><h1>Event seating chart maker</h1><p class="lead">Banquet rows are set up below. Add tables, drop in the attendee list, and drag names into seats for check-in that takes seconds per guest.</p></section>' + toolUI('event') + ad + howItWorks +
  '<div class="content"><h2>Assigned seating for events</h2><p>For fundraisers and company dinners, seat hosts with the guests they are responsible for, and put speakers and award winners where they can reach the stage without crossing the room. Print the seat list for the check-in table and keep the PNG on your phone as a backup. Pro removes the 30-seat cap for larger events, imports the attendee CSV from your registration tool, and exports a PDF for the venue.</p></div>', { app: true });

page('/guides/how-to-make-a-seating-chart', { title: 'How to Make a Seating Chart | ' + C.name, desc: 'A practical guide to making a seating chart: count seats, group people, place tables, and check the plan before the day.' },
  '<div class="content"><h1>How to make a seating chart</h1><p>A seating chart is just three lists that agree with each other: the tables, the seats at each table, and the people in the seats. Most bad seating plans come from building those lists in the wrong order. Here is the order that works.</p><h2>1. Count heads, then seats</h2><p>Finalize the guest or student list first, then choose tables so total seats are a little above the head count, about 5 to 10 percent spare. Too many empty seats makes a room feel thin; too few leaves you improvising on the day.</p><h2>2. Place the fixed people first</h2><p>Some seats are not negotiable: the head table, the student who needs the front row, the guest of honor. Seat them before anyone else and treat those seats as locked.</p><h2>3. Group, then assign</h2><p>Sort the remaining people into groups that belong together, families, friend circles, project teams, then assign groups to tables and only then fine-tune individual seats. Working group-first is much faster than name-by-name.</p><h2>4. Walk the room in your head</h2><p>Check the paths: can servers, students, or guests with mobility aids move between tables? Can everyone see the board, the stage, or the couple? A chart that looks balanced on screen can still trap a whole table in a corner.</p><h2>5. Print it and keep a copy</h2><p>Print the seat list for the door and keep the chart image on your phone. If someone does not show, an empty seat is fine; if someone extra arrives, your spare seats list tells you exactly where they fit. The <a href="/">Mila Seating chart maker</a> does all of this in the browser, free up to 30 seats.</p></div>');

page('/guides/wedding-seating-chart-guide', { title: 'Wedding Seating Chart Guide | ' + C.name, desc: 'Who sits where at a wedding: head table options, family tables, singles, plus-ones, and the divorced-parents problem, answered plainly.' },
  '<div class="content"><h1>Wedding seating chart guide</h1><h2>Who sits at the head table?</h2><p>Three common shapes: just the couple (a sweetheart table, simplest and increasingly popular), the couple plus the wedding party, or the couple plus both sets of parents. Pick the one that matches your family situation, not the one a tradition chart insists on.</p><h2>Where do parents sit?</h2><p>Traditionally the couple\'s parents host a table near the head table with grandparents and close family friends. If parents are divorced and not friendly, give each their own table with their own people, at similar distance from the head table so neither reads as second place.</p><h2>What about singles and plus-ones?</h2><p>Seat singles at tables with other singles or with sociable couples who like meeting people, never as the lone single at a table of couples. A plus-one who knows nobody belongs next to their date, full stop; do not get creative with them.</h2><h2>Do I need assigned seats or just assigned tables?</h2><p>Assigned tables with free choice of chair is enough for most weddings under 150 guests and is more forgiving of last-minute changes. Assign exact seats when the meal is plated with per-guest choices, or when two guests at the same table genuinely need distance. The <a href="/wedding-seating-chart-maker">wedding seating chart maker</a> supports both: assign tables loosely by dragging groups, or place every name on an exact seat.</p></div>');

const legal = (h, b) => '<div class="content legal"><h1>' + h + '</h1><p class="muted">Last updated ' + new Date().toISOString().slice(0, 10) + '</p>' + b + '</div>';
page('/privacy', { title: 'Privacy Policy | ' + C.name, desc: 'How ' + C.name + ' handles your data.' }, legal('Privacy Policy', '<p>' + esc(C.name) + ' (' + C.host + ') is operated by Mila Tech LLC. The seating chart tool runs entirely in your browser: the names you type, the tables you create, and any chart you save are stored only in your browser\'s local storage on your own device. They are never uploaded to our servers, and we cannot see them. Exported PNG and PDF files are generated on your device.</p><h2>Payments</h2><p>Payments are processed by Stripe. We receive your email, the amount and a payment reference to issue and manage your license key. We never see your card number.</p><h2>Advertising</h2><p>Free pages show Google AdSense ads. Google may use cookies to show ads; see <a href="https://policies.google.com/technologies/ads" rel="noopener">how Google uses data</a>.</p><h2>Contact</h2><p><a href="mailto:' + C.contact + '">' + C.contact + '</a></p>'));
page('/terms', { title: 'Terms of Use | ' + C.name, desc: 'Terms for using ' + C.name + '.' }, legal('Terms of Use', '<p>These terms apply to ' + esc(C.name) + ', provided by Mila Tech LLC, a Delaware limited liability company. The service is provided as is; check your output before you rely on it. Pro is a one-time purchase for personal or business use in your browsers; it is not transferable. Questions: <a href="mailto:' + C.contact + '">' + C.contact + '</a>.</p>'));
if (C.pro) {
  page('/refund-policy', { title: 'Refund Policy | ' + C.name, desc: '14-day money-back guarantee on ' + C.name + ' Pro.' }, legal('Refund Policy', '<p>If Pro is not right for you, email <a href="mailto:' + C.contact + '">' + C.contact + '</a> within 14 days of purchase for a full refund. Refunds return to your original payment method and the license key is deactivated.</p>'));
  page('/pro', { title: C.name + ' Pro: ' + C.price + ' one-time', desc: 'Upgrade once, keep it forever. No subscription.' }, '<div class="content"><h1>' + esc(C.name) + ' Pro</h1><p class="price"><b>' + C.price + '</b> one-time payment. No subscription.</p><ul class="ticks"><li>Unlimited seats and tables in a chart (free stops at 30 seats)</li><li>Save and load as many charts as you need, stored in your browser</li><li>Import guest and student lists from CSV</li><li>PDF export of the full seat list</li><li>No ads</li></ul><a class="btn primary" href="/buy">Get Pro for ' + C.price + '</a><p class="small">Secure checkout by Stripe. 14-day money-back guarantee. <a href="/activate">Already have a key?</a></p></div>', { });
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
