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
  s += '<div class="chart-layout"><aside class="panel">';
  s += '<h3>Your data</h3><textarea class="data" id="data" spellcheck="false"></textarea>';
  s += '<div class="row"><button class="btn" id="csvbtn">Import CSV file (Pro)</button><button class="btn" id="sample" data-kind="' + preset + '">Load sample</button><input type="file" id="csvfile" accept=".csv,text/csv,text/plain" hidden></div>';
  s += '<p class="small">Paste straight from Excel, Google Sheets or Numbers, or type it here: the first column is the labels, each extra column is a dataset, and the first row can hold dataset names. $1,200 and 30% are read as numbers.</p>';
  s += '<h3>Chart</h3><div class="seg" id="types"><button data-t="bar">Bar</button><button data-t="line">Line</button><button data-t="pie">Pie</button><button data-t="doughnut">Doughnut (Pro)</button></div>';
  s += '<div class="row"><label>Title <input type="text" id="title" maxlength="60"></label></div>';
  s += '<div class="row"><label>Theme <select id="theme"><option value="lagoon">Lagoon</option><option value="sunset">Sunset</option><option value="berry">Berry</option><option value="slate">Slate</option></select></label><label class="chk"><input type="checkbox" id="legend" checked> Legend</label></div>';
  s += '<div id="datasets"></div>';
  s += '<div class="row"><button class="btn" id="addds">Add dataset (Pro)</button></div>';
  s += '<h3>Download</h3>';
  s += '<div class="row"><label>Size <select id="scale"><option value="1">Standard PNG</option><option value="2">Large 2x PNG (Pro)</option><option value="3">Print 3x PNG (Pro)</option></select></label></div>';
  s += '<div class="row"><button class="btn primary" id="pngbtn">Download PNG</button><button class="btn" id="svgbtn">Download SVG (Pro)</button></div>';
  s += '<p class="small" id="counts"></p>';
  s += '<p class="small">Free: bar, line and pie charts with one dataset and a standard PNG download. Pro: doughnut charts, up to 6 datasets, CSV file import, custom colors and themes, large PNGs and SVG export.</p>';
  s += '</aside>';
  s += '<div class="canvaswrap"><canvas id="cv" width="920" height="620"></canvas><div id="err" class="err" hidden></div><div id="msg" class="ok" hidden></div>';
  s += '<p class="small">Your data never leaves this browser. The chart updates as you type, and downloads are generated on your device.</p></div>';
  s += '</div></div>';
  return s;
}
const howItWorks = '<div class="content"><h2>How it works</h2><ol><li>Paste or type your data: labels in the first column, one dataset per extra column.</li><li>Pick bar, line or pie (doughnut with Pro) and give the chart a title.</li><li>Download a PNG for slides, docs and homework, or an SVG with Pro for crisp printing and editing.</li></ol><p>There is no sign-up and nothing is uploaded. The data you paste stays in your browser, which makes this a safe chart maker for class data, club budgets, and work numbers you would not paste into a random website account.</p></div>';

// ---- pages ----
page('/', { title: C.name + ': ' + C.tagline, desc: 'Free chart maker. Paste your data and build bar, line, pie and doughnut charts with titles, labels and color themes. No sign-up, nothing uploaded, PNG download included.', ld: { '@context': 'https://schema.org', '@type': 'WebApplication', name: C.name, url: SITE + '/', applicationCategory: 'BusinessApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'Mila Tech LLC' } } },
  '<section class="hero"><h1>Chart maker</h1><p class="lead">Paste your numbers, get a clean chart. Bar, line and pie charts are free with a PNG download, no sign-up, and your data never leaves your browser.</p></section>' + toolUI('sales') + ad +
  '<div class="cards"><a class="card" href="/bar-chart-maker"><b>Bar chart maker</b>Compare categories side by side: sales by month, votes by candidate, units by product.</a><a class="card" href="/line-chart-maker"><b>Line chart maker</b>Show change over time: visitors by week, temperature by day, savings by month.</a><a class="card" href="/pie-chart-maker"><b>Pie chart maker</b>Show parts of a whole: budget shares, survey answers, time spent.</a></div>' + howItWorks +
  '<div class="content"><h2>Why people use an online chart maker</h2><p>Most charts are one-offs: a teacher needs a bar chart for a slide, a student needs a line chart for a lab report, a treasurer needs a pie chart of the club budget. Opening a full spreadsheet program, fighting with its chart wizard, and exporting an image takes longer than the chart is worth. This tool skips all of that: paste the numbers you already have, pick the chart type that matches the story, and download the image. If you make charts every week, Pro adds doughnut charts, multiple datasets, your own colors, and print-size exports for a single one-time payment.</p></div>', { app: true });

page('/bar-chart-maker', { title: 'Bar Chart Maker | ' + C.name, desc: 'Free bar chart maker. Paste your data, add a title, download a PNG. Grouped bars for multiple datasets with Pro.' },
  '<section class="hero"><h1>Bar chart maker</h1><p class="lead">Bar charts compare amounts across categories. Paste your categories and values below and download the chart as a PNG.</p></section>' + toolUI('bar') + ad + howItWorks +
  '<div class="content"><h2>Tips for a good bar chart</h2><p>Sort bars from largest to smallest unless the order means something, like months of the year. Start the axis at zero: a bar chart that starts higher makes small differences look huge, and readers notice. Keep category names short, and if two groups belong side by side, like this year versus last year, add the second dataset with Pro and the bars group automatically.</p></div>', { app: true });

page('/line-chart-maker', { title: 'Line Chart Maker | ' + C.name, desc: 'Free line chart maker for trends over time. Paste dates and values, download a PNG. Multiple lines with Pro.' },
  '<section class="hero"><h1>Line chart maker</h1><p class="lead">Line charts show how a number changes over time. Put the time labels in the first column and the values in the second.</p></section>' + toolUI('line') + ad + howItWorks +
  '<div class="content"><h2>Tips for a good line chart</h2><p>A line chart needs ordered labels: days, weeks, months, years. If your points are not in time order, sort the rows first. Two or three lines is the practical limit before a chart turns into spaghetti; with Pro you can add up to six datasets, but give each one a clear name and a distinct color so the legend does the explaining.</p></div>', { app: true });

page('/pie-chart-maker', { title: 'Pie Chart Maker | ' + C.name, desc: 'Free pie chart maker. Paste parts of a whole and get a labeled pie or doughnut chart with percentages. PNG download.' },
  '<section class="hero"><h1>Pie chart maker</h1><p class="lead">Pie charts show parts of a whole. Every slice is labeled with its percentage in the legend. Switch to doughnut with Pro.</p></section>' + toolUI('pie') + ad + howItWorks +
  '<div class="content"><h2>Tips for a good pie chart</h2><p>A pie chart only works when the parts add up to a meaningful whole: a budget, a vote, a day. Keep it to about seven slices or fewer, group tiny leftovers into an Other slice, and never use a pie for values that can be negative or that readers need to compare precisely, a bar chart does that job better. There is a full guide on <a href="/guides/choose-the-right-chart">choosing the right chart</a>.</p></div>', { app: true });

page('/guides/how-to-make-a-chart', { title: 'How to Make a Chart From Your Data | ' + C.name, desc: 'A plain guide to turning a table of numbers into a clear chart: tidy the data, pick the type, label it, and export it.' },
  '<div class="content"><h1>How to make a chart from your data</h1><p>A chart is a table of numbers wearing a picture. Making a good one is mostly tidying: the drawing part takes seconds once the data is in shape. Here is the order that works.</p><h2>1. One label column, one column per dataset</h2><p>Put the category or date in the first column and each set of numbers in its own column, with the dataset name in the first row. That is the exact shape spreadsheet copy-and-paste already produces, and the shape the <a href="/">Mila Chart maker</a> expects.</p><h2>2. Clean the numbers</h2><p>Numbers should be numbers. Currency signs and percent signs are fine here, they are read as the number, but words mixed into a value cell, like "about 50", make that cell empty. Leave a cell blank when you do not have the value; the chart skips it instead of guessing zero.</p><h2>3. Pick the type that matches the question</h2><p>Comparing categories: bar. Change over time: line. Parts of a whole: pie. Picking the wrong type is the most common chart mistake, worse than any color choice.</p><h2>4. Title it with the takeaway</h2><p>"Sales" is a label; "Sales rose every month this spring" is a title. The second one tells the reader what to see before they study the bars. Keep axis and legend names short so the chart stays readable at slide size.</p><h2>5. Export at the size you will use it</h2><p>A standard PNG is right for screens and documents. For print or a poster, export larger: Pro goes to 2x and 3x, and the SVG export scales to any size with no blur at all.</p></div>');

page('/guides/choose-the-right-chart', { title: 'Bar vs Line vs Pie: Choose the Right Chart | ' + C.name, desc: 'Which chart type should you use? A short, honest guide to bar charts, line charts, pie charts and doughnut charts, with the cases where each one misleads.' },
  '<div class="content"><h1>Bar vs line vs pie: choose the right chart</h1><h2>Bar chart: comparing amounts</h2><p>Use a bar chart when the reader should compare separate categories: products, teams, months treated as buckets. Bars are the most accurate chart to read because lengths are easy to judge, and they handle negative values and many categories gracefully.</p><h2>Line chart: change over time</h2><p>Use a line chart when the order of the points matters and the story is the trend between them: growth, decline, a spike in March. A line implies continuity, so do not use one for unordered categories like colors or countries.</p><h2>Pie chart: parts of one whole</h2><p>Use a pie chart only when the values are shares of a single total and there are a handful of slices. Pie charts are genuinely bad at close comparisons: two slices at 24% and 26% look identical. If the comparison matters, use bars.</p><h2>Doughnut chart: pie with a center for the total</h2><p>A doughnut is a pie with the middle removed, which reads the same way but leaves room to print the total in the center and looks cleaner on dashboards. Same rules as pie: few slices, real whole, no negatives.</p><h2>The one-sentence rule</h2><p>If you can say "compared to" use bars, "over time" use a line, and "out of the whole" use a pie. The <a href="/">chart maker</a> lets you flip between all three on the same data, so try the sentence both ways and keep the chart that matches.</p></div>');

const legal = (h, b) => '<div class="content legal"><h1>' + h + '</h1><p class="muted">Last updated ' + new Date().toISOString().slice(0, 10) + '</p>' + b + '</div>';
page('/privacy', { title: 'Privacy Policy | ' + C.name, desc: 'How ' + C.name + ' handles your data.' }, legal('Privacy Policy', '<p>' + esc(C.name) + ' (' + C.host + ') is operated by Mila Tech LLC. The chart tool runs entirely in your browser: the data you paste or type, your chart settings, and any file you import are stored only in your browser\'s local storage on your own device. They are never uploaded to our servers, and we cannot see them. Exported PNG and SVG files are generated on your device.</p><h2>Payments</h2><p>Payments are processed by Stripe. We receive your email, the amount and a payment reference to issue and manage your license key. We never see your card number.</p><h2>Advertising</h2><p>Free pages show Google AdSense ads. Google may use cookies to show ads; see <a href="https://policies.google.com/technologies/ads" rel="noopener">how Google uses data</a>.</p><h2>Contact</h2><p><a href="mailto:' + C.contact + '">' + C.contact + '</a></p>'));
page('/terms', { title: 'Terms of Use | ' + C.name, desc: 'Terms for using ' + C.name + '.' }, legal('Terms of Use', '<p>These terms apply to ' + esc(C.name) + ', provided by Mila Tech LLC, a Delaware limited liability company. The service is provided as is; check your output before you rely on it. Pro is a one-time purchase for personal or business use in your browsers; it is not transferable. Questions: <a href="mailto:' + C.contact + '">' + C.contact + '</a>.</p>'));
if (C.pro) {
  page('/refund-policy', { title: 'Refund Policy | ' + C.name, desc: '14-day money-back guarantee on ' + C.name + ' Pro.' }, legal('Refund Policy', '<p>If Pro is not right for you, email <a href="mailto:' + C.contact + '">' + C.contact + '</a> within 14 days of purchase for a full refund. Refunds return to your original payment method and the license key is deactivated.</p>'));
  page('/pro', { title: C.name + ' Pro: ' + C.price + ' one-time', desc: 'Upgrade once, keep it forever. No subscription.' }, '<div class="content"><h1>' + esc(C.name) + ' Pro</h1><p class="price"><b>' + C.price + '</b> one-time payment. No subscription.</p><ul class="ticks"><li>Doughnut charts, plus bar, line and pie</li><li>Up to 6 datasets per chart (free stops at 1)</li><li>Import data from CSV files</li><li>Custom dataset colors and all four color themes</li><li>Large 2x and print-size 3x PNG downloads, plus SVG export</li><li>No ads</li></ul><a class="btn primary" href="/buy">Get Pro for ' + C.price + '</a><p class="small">Secure checkout by Stripe. 14-day money-back guarantee. <a href="/activate">Already have a key?</a></p></div>', { });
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
