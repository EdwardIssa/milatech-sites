(function(){
'use strict';
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var LS = { get: function(k, d){ try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } }, set: function(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e){ return false; } }, del: function(k){ try { localStorage.removeItem(k); } catch(e){} } };
var proKey = LS.get('mr_pro_key', null), pro = !!proKey;
if (!pro && window.MR_ADS) { var a = document.createElement('script'); a.async = true; a.crossOrigin = 'anonymous'; a.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3173775162505932'; document.head.appendChild(a); }
if (proKey) fetch('/api/license?key=' + encodeURIComponent(proKey)).then(function(r){ return r.json(); }).then(function(j){ if (j && j.valid === false) { LS.del('mr_pro_key'); location.reload(); } }).catch(function(){});
$$('[data-pro-state]').forEach(function(el){ if (pro) el.textContent = 'Pro is active on this browser'; });
/* ---------- funnel tracking (2026-12-17) ---------- */
var mtSrc = (function(){ try {
  var ss = window.sessionStorage;
  var sid = ss.getItem('mt_sid');
  if (!sid || !/^res_[A-Za-z0-9_-]{24,}$/.test(sid)) { var a = new Uint8Array(18); crypto.getRandomValues(a); sid = 'res_' + Array.prototype.map.call(a, function(x){ return ('0' + x.toString(16)).slice(-2); }).join(''); ss.setItem('mt_sid', sid); }
  var ref = ss.getItem('mt_ref');
  if (ref == null) { ref = ''; try { if (document.referrer) { var h = new URL(document.referrer).hostname; if (h && h !== location.hostname) ref = h; } } catch (_) {} ss.setItem('mt_ref', ref); }
  var utm = null; try { utm = JSON.parse(ss.getItem('mt_utm') || 'null'); } catch (_) {}
  if (!utm) { var q = new URLSearchParams(location.search); utm = { utm_source: q.get('utm_source') || '', utm_medium: q.get('utm_medium') || '', utm_campaign: q.get('utm_campaign') || '' }; ss.setItem('mt_utm', JSON.stringify(utm)); }
  return { referrer_host: ref || null, utm_source: utm.utm_source || null, utm_medium: utm.utm_medium || null, utm_campaign: utm.utm_campaign || null, session_id: sid };
} catch (_) { return { referrer_host: null, utm_source: null, utm_medium: null, utm_campaign: null, session_id: null }; } })();
function mtrack(e){ try { var b = JSON.stringify({ e: e, p: location.pathname, referrer_host: mtSrc.referrer_host, utm_source: mtSrc.utm_source, utm_medium: mtSrc.utm_medium, utm_campaign: mtSrc.utm_campaign, session_id: mtSrc.session_id }); if (navigator.sendBeacon) { navigator.sendBeacon('/api/event', new Blob([b], { type: 'text/plain' })); } else { fetch('/api/event', { method: 'POST', body: b, headers: { 'content-type': 'text/plain' }, keepalive: true }).catch(function(){}); } } catch (_) {} }
document.addEventListener('click', function(e){ var a = e.target && e.target.closest ? e.target.closest('a') : null; if (!a) return; var u; try { u = new URL(a.href); } catch (_) { return; } if (u.origin === location.origin && u.pathname === '/buy') { if (mtSrc.session_id) a.href = '/buy?client_reference_id=' + encodeURIComponent(mtSrc.session_id); mtrack('pro_clicked'); } });
var fnlCtaSeen = false;
(function(){ var cta = document.querySelector('.procta'); if (!cta || !('IntersectionObserver' in window)) return; var io = new IntersectionObserver(function(es){ es.forEach(function(en){ if (en.isIntersecting && !fnlCtaSeen) { fnlCtaSeen = true; mtrack('pro_viewed'); io.disconnect(); } }); }, { threshold: 0.25 }); io.observe(cta); })();
var root = $('#app'); if (!root) return;

/* ---------- funnel: started signal + completion panel ---------- */
var fnlStarted = false;
function fnlStart(){ if (fnlStarted) return; fnlStarted = true; mtrack('tool_started'); }
root.addEventListener('input', fnlStart);
root.addEventListener('change', fnlStart);
var fnlPanel = document.createElement('div');
fnlPanel.className = 'fnl-panel'; fnlPanel.id = 'fnl-panel'; fnlPanel.hidden = true;
fnlPanel.innerHTML = '<button type="button" class="fnl-x" aria-label="Dismiss">&times;</button>' +
  '<p class="fnl-ready"></p>' +
  '<p class="fnl-sub">Pro unlocks:</p>' +
  '<ul class="ticks fnl-ticks"><li>Modern, Executive and Compact templates</li><li>Your choice of accent color</li><li>No &quot;Made with Mila Resume&quot; footer on your PDFs</li><li>Save multiple resumes, one per job you apply to</li><li>5 cover letter starter templates</li><li>No ads</li></ul>' +
  '<p class="fnl-price">Pro is a one-time $9.</p>' +
  '<div class="fnl-row"><a class="btn primary" href="/buy">Get Pro</a><button type="button" class="ghost fnl-again">Make another</button></div>';
var fnlAnchor = $('.actions', root) || root;
fnlAnchor.parentNode.insertBefore(fnlPanel, fnlAnchor.nextSibling);
$('.fnl-x', fnlPanel).onclick = function(){ fnlPanel.hidden = true; };
$('.fnl-again', fnlPanel).onclick = function(){ fnlPanel.hidden = true; window.scrollTo({ top: 0, behavior: 'smooth' }); var f = $('#p-name'); if (f) f.focus(); };
function fnlCompleted(kind){
  mtrack('tool_completed');
  if (pro) return;
  $('.fnl-ready', fnlPanel).textContent = kind === 'letter' ? 'Your cover letter PDF is ready.' : 'Your resume PDF is ready.';
  fnlPanel.hidden = false;
  mtrack('pro_viewed');
  try { fnlPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
}
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function uid(){ return Math.random().toString(36).slice(2, 9); }
var FREE_TPL = {classic: 1, clean: 1};
var TPLS = ['classic', 'clean', 'modern', 'executive', 'compact'];
function todayLong(){ return new Date().toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric'}); }
function blankResume(){ return {id: uid(), tpl: 'classic', color: '#1d4ed8', paper: /^en-US|^en-CA|^es-MX/.test(navigator.language || '') ? 'letter' : 'a4',
  p: {name: '', title: '', email: '', phone: '', location: '', link1: '', link2: ''}, summary: '', exp: [{id: uid(), role: '', org: '', loc: '', start: '', end: '', cur: false, bul: ''}],
  edu: [{id: uid(), deg: '', school: '', loc: '', start: '', end: '', info: ''}], skills: '', proj: [], certs: '',
  letter: {date: todayLong(), to: '', greeting: 'Dear Hiring Manager,', body: '', closing: 'Sincerely,'}}; }
var EXAMPLE = {p: {name: 'Jordan Rivera', title: 'Marketing Manager', email: 'jordan.rivera@email.com', phone: '(555) 014-2290', location: 'Austin, TX', link1: 'linkedin.com/in/jordanrivera', link2: ''},
  summary: 'Marketing manager with 7 years of experience growing B2B software brands. Led campaigns that doubled qualified leads in 18 months while cutting cost per lead by 31%. Comfortable owning strategy, budget and execution, and known for clear reporting that sales teams actually use.',
  exp: [{id: uid(), role: 'Marketing Manager', org: 'Northwind Analytics', loc: 'Austin, TX', start: 'Mar 2021', end: '', cur: true, bul: 'Grew marketing-qualified leads from 410 to 860 per quarter by rebuilding the content and paid search program\nCut cost per lead 31% by reallocating $240K of annual spend to the three best-performing channels\nLaunched a customer webinar series that sourced $1.2M in pipeline in its first year\nManage a team of 4 and an annual budget of $900K'},
    {id: uid(), role: 'Digital Marketing Specialist', org: 'Bluebonnet Software', loc: 'Dallas, TX', start: 'Jun 2018', end: 'Feb 2021', cur: false, bul: 'Ran paid search and social campaigns across 6 products with a combined $35K monthly budget\nImproved landing page conversion rate from 2.1% to 3.8% through structured A/B testing\nBuilt the first marketing dashboard in HubSpot, adopted by sales leadership for weekly forecasting'}],
  edu: [{id: uid(), deg: 'B.B.A., Marketing', school: 'The University of Texas at Austin', loc: 'Austin, TX', start: '2014', end: '2018', info: 'Minor in Statistics'}],
  skills: 'Demand generation, Paid search (Google Ads), SEO, HubSpot, Salesforce, Google Analytics 4, A/B testing, Budget management, Team leadership',
  proj: [], certs: 'Google Ads Search Certification (2024)\nHubSpot Inbound Marketing Certification (2023)',
  letter: {to: 'Priya Shah\nHead of Marketing\nContoso Health\nAustin, TX', greeting: 'Dear Ms. Shah,', body: 'I am writing to apply for the Senior Marketing Manager role at Contoso Health. Over the past seven years I have built marketing programs that turn interest into revenue, and I would like to bring that experience to a team whose mission I care about.\n\nAt Northwind Analytics I rebuilt our content and paid search program, which doubled marketing-qualified leads in 18 months and lowered cost per lead by 31%. I also launched a webinar series that sourced $1.2 million in pipeline in its first year. Your job post mentions expanding into new provider segments, and that is exactly the kind of targeted, measurable growth I enjoy owning.\n\nI would welcome the chance to discuss how I could help Contoso Health reach more providers. Thank you for your time and consideration.', closing: 'Sincerely,'}};
var R = LS.get('mr_doc', null) || blankResume();
if (!R.letter) R.letter = blankResume().letter;
var tab = root.getAttribute('data-tab') || 'resume';

/* ---------- static field bindings ---------- */
var PF = ['name','title','email','phone','location','link1','link2'];
function bindAll(){
  PF.forEach(function(k){ var el = $('#p-' + k); el.value = R.p[k] || ''; el.oninput = function(){ R.p[k] = el.value; change(); }; });
  [['summary','#f-summary'],['skills','#f-skills'],['certs','#f-certs']].forEach(function(x){ var el = $(x[1]); el.value = R[x[0]] || ''; el.oninput = function(){ R[x[0]] = el.value; change(); }; });
  ['date','to','greeting','body','closing'].forEach(function(k){ var el = $('#l-' + k); el.value = R.letter[k] || ''; el.oninput = function(){ R.letter[k] = el.value; change(); }; });
  $('#f-paper').value = R.paper; $('#f-paper').onchange = function(){ R.paper = this.value; change(); };
  $('#f-color').value = R.color || '#1d4ed8';
  $$('#tpls button').forEach(function(b){ b.classList.toggle('on', b.dataset.t === R.tpl); });
  lists();
}
var LISTS = {
  exp: {title: function(e){ return [e.role, e.org].filter(Boolean).join(' \u00b7 ') || 'New position'; }, fields: [['role','Job title'],['org','Company'],['loc','Location'],['start','Start date'],['end','End date'],['cur','I currently work here','check'],['bul','Achievements and responsibilities (one per line)','area']], blank: function(){ return {id: uid(), role: '', org: '', loc: '', start: '', end: '', cur: false, bul: ''}; }},
  edu: {title: function(e){ return [e.deg, e.school].filter(Boolean).join(' \u00b7 ') || 'New education'; }, fields: [['deg','Degree or certificate'],['school','School'],['loc','Location'],['start','Start year'],['end','End year (or expected)'],['info','Details: honors, GPA, relevant coursework (optional)','area']], blank: function(){ return {id: uid(), deg: '', school: '', loc: '', start: '', end: '', info: ''}; }},
  proj: {title: function(e){ return e.name || 'New project'; }, fields: [['name','Project name'],['link','Link (optional)'],['desc','What you did and the result (one point per line)','area']], blank: function(){ return {id: uid(), name: '', link: '', desc: ''}; }}
};
var PH = {start: 'e.g. Jan 2022', end: 'e.g. Mar 2024', bul: 'Increased sales 18% by...\nLed a team of 5 to...', info: 'Graduated cum laude', role: 'e.g. Sales Associate', org: 'e.g. Target', deg: 'e.g. B.S., Computer Science', school: 'e.g. Ohio State University', name: 'e.g. Inventory app', link: 'github.com/you/project', desc: 'Built a...', loc: 'City, State'};
function lists(){
  Object.keys(LISTS).forEach(function(key){
    var spec = LISTS[key], box = $('#list-' + key); box.innerHTML = '';
    R[key].forEach(function(e, i){
      var card = document.createElement('div'); card.className = 'entry';
      var h = '<div class="eh"><b>' + esc(spec.title(e)) + '</b><span><button type="button" class="ib" data-mv="-1" aria-label="Move up" title="Move up">&uarr;</button><button type="button" class="ib" data-mv="1" aria-label="Move down" title="Move down">&darr;</button><button type="button" class="ib x" data-rm aria-label="Remove" title="Remove">&times;</button></span></div><div class="eg">';
      spec.fields.forEach(function(f){
        if (f[2] === 'check') h += '<label class="ck"><input type="checkbox" data-k="' + f[0] + '"' + (e[f[0]] ? ' checked' : '') + '> ' + f[1] + '</label>';
        else if (f[2] === 'area') h += '<label class="full">' + f[1] + '<textarea rows="4" data-k="' + f[0] + '" placeholder="' + esc(PH[f[0]] || '') + '">' + esc(e[f[0]]) + '</textarea></label>';
        else h += '<label>' + f[1] + '<input data-k="' + f[0] + '" value="' + esc(e[f[0]]) + '" placeholder="' + esc(PH[f[0]] || '') + '"' + (f[0] === 'end' && e.cur ? ' disabled' : '') + '></label>';
      });
      card.innerHTML = h + '</div>';
      $$('[data-k]', card).forEach(function(el){ el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function(){ e[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; if (el.dataset.k === 'cur') { var en = $('[data-k=end]', card); en.disabled = el.checked; } $('.eh b', card).textContent = spec.title(e); change(); }); });
      $$('[data-mv]', card).forEach(function(b){ b.onclick = function(){ var j = i + Number(b.dataset.mv); if (j < 0 || j >= R[key].length) return; var t = R[key][i]; R[key][i] = R[key][j]; R[key][j] = t; lists(); change(); }; });
      $('[data-rm]', card).onclick = function(){ if (!MR.blank(e) && !confirm('Remove this entry?')) return; R[key].splice(i, 1); lists(); change(); };
      box.appendChild(card);
    });
  });
}
$$('[data-add]').forEach(function(b){ b.onclick = function(){ var k = b.dataset.add; R[k].push(LISTS[k].blank()); lists(); change(); var ins = $$('#list-' + k + ' .entry'); var last = ins[ins.length - 1]; if (last) { var f = $('input,textarea', last); if (f) f.focus(); } }; });

/* ---------- tabs ---------- */
function setTab(t){ tab = t; root.setAttribute('data-tab', t); $$('#tabs button').forEach(function(b){ b.classList.toggle('on', b.dataset.tab === t); }); $('#ed-resume').hidden = t !== 'resume'; $('#ed-letter').hidden = t !== 'letter'; $('#dl-btn').textContent = t === 'letter' ? 'Download cover letter PDF' : 'Download resume PDF'; render(); }
$$('#tabs button').forEach(function(b){ b.onclick = function(){ setTab(b.dataset.tab); }; });

/* ---------- pro gates ---------- */
function upsell(why){ $('#up-why').textContent = why || 'This is a Pro feature.'; $('#upsell').hidden = false; $('#up-buy').focus(); }
$$('[data-close]').forEach(function(b){ b.onclick = function(){ b.closest('.modal').hidden = true; }; });
$$('.modal').forEach(function(m){ m.addEventListener('click', function(e){ if (e.target === m) m.hidden = true; }); });
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') $$('.modal').forEach(function(m){ m.hidden = true; }); });
$$('#tpls button').forEach(function(b){ b.onclick = function(){ if (!FREE_TPL[b.dataset.t] && !pro) return upsell('The ' + b.textContent.trim() + ' template is part of Pro.'); R.tpl = b.dataset.t; $$('#tpls button').forEach(function(x){ x.classList.toggle('on', x === b); }); change(); }; });
$('#f-color').addEventListener('click', function(e){ if (!pro) { e.preventDefault(); upsell('Custom accent colors are part of Pro.'); } });
$('#f-color').addEventListener('input', function(){ R.color = this.value; change(); });
if (pro) { $$('.lock').forEach(function(l){ l.remove(); }); $$('.pro-only-cta').forEach(function(l){ l.hidden = true; }); }

/* ---------- cover letter starters (Pro) ---------- */
var STARTERS = {
  standard: {g: 'Dear Hiring Manager,', b: 'I am excited to apply for the [Job Title] position at [Company]. With [X] years of experience in [field], I have [one-line proof of your strongest relevant result].\n\nIn my current role at [Current Company], I [specific achievement with a number]. I also [second achievement that matches a requirement in the job post]. These experiences have prepared me to [what you would do in this role].\n\nI would welcome the opportunity to discuss how I can help [Company] [goal from the job post]. Thank you for your time and consideration.'},
  entry: {g: 'Dear Hiring Manager,', b: 'I am applying for the [Job Title] role at [Company]. I recently graduated from [School] with a degree in [Major], and I am eager to start my career on a team that [something specific about the company].\n\nDuring [internship, project or job], I [specific thing you did and what came of it]. In my coursework I [relevant skill or project], which taught me [skill the job post asks for].\n\nI am a quick learner who takes ownership of my work, and I would love to bring that energy to [Company]. Thank you for considering my application.'},
  change: {g: 'Dear Hiring Manager,', b: 'I am writing to apply for the [Job Title] position at [Company]. After [X] years in [previous field], I am moving into [new field], and I bring skills that transfer directly to this role.\n\nIn [previous role] I [achievement that uses a skill the new role needs]. To prepare for this move I [course, certification or project], where I [result].\n\nI believe my background gives me a different perspective that would be valuable at [Company]. I would welcome a conversation about how I can contribute. Thank you for your time.'},
  internal: {g: 'Dear [Manager Name],', b: 'I would like to be considered for the [Job Title] position on the [Team] team. Over my [X] years at [Company] as a [Current Title], I have come to know our customers, processes and people well.\n\nIn that time I [achievement with a number] and [second achievement]. I have also [example of leadership or initiative beyond your role].\n\nI am excited about the chance to take on more responsibility and keep growing with [Company]. Thank you for considering me, and I would be glad to discuss the role at your convenience.'},
  referral: {g: 'Dear [Hiring Manager Name],', b: '[Referrer Name], who works with you on the [Team] team, suggested I reach out about the [Job Title] opening. After learning more about the role from [him/her/them], I am confident it is a strong fit.\n\nAt [Current Company] I [specific achievement with a number]. I also [second achievement that matches the job post].\n\nI would welcome the chance to talk about how I can help your team. Thank you for your time.'}
};
$('#starters-btn').onclick = function(){ if (!pro) return upsell('Cover letter starter templates are part of Pro.'); $('#starters').hidden = false; };
$$('#starters [data-st]').forEach(function(b){ b.onclick = function(){ var s = STARTERS[b.dataset.st]; if (R.letter.body.trim() && !confirm('Replace your current letter text with this starter?')) return; R.letter.greeting = s.g; R.letter.body = s.b; bindAll(); change(); $('#starters').hidden = true; }; });

/* ---------- saved resumes (Pro) ---------- */
function docs(){ return LS.get('mr_docs', []); }
function docName(d){ return (d.p && d.p.name ? d.p.name : 'Untitled') + (d.p && d.p.title ? ' \u2013 ' + d.p.title : ''); }
function persistPro(){ if (!pro) return; var list = docs(), i = list.findIndex(function(d){ return d.id === R.id; }); var copy = JSON.parse(JSON.stringify(R)); copy.updated = new Date().toISOString(); if (i >= 0) list[i] = copy; else list.unshift(copy); LS.set('mr_docs', list.slice(0, 100)); }
$('#docs-btn').onclick = function(){
  if (!pro) return upsell('Saving multiple resumes is part of Pro.');
  persistPro(); var list = docs(), box = $('#docs-list'); box.innerHTML = '';
  list.forEach(function(d){ var li = document.createElement('div'); li.className = 'li' + (d.id === R.id ? ' cur' : '');
    li.innerHTML = '<button type="button" class="use">' + esc(docName(d)) + '<small>' + (d.id === R.id ? 'Open now' : 'Edited ' + esc(new Date(d.updated || Date.now()).toLocaleDateString())) + '</small></button><button type="button" class="ib" data-dup title="Duplicate" aria-label="Duplicate">&#x2398;</button><button type="button" class="ib x" data-del title="Delete" aria-label="Delete">&times;</button>';
    $('.use', li).onclick = function(){ R = JSON.parse(JSON.stringify(d)); if (!R.letter) R.letter = blankResume().letter; bindAll(); change(); $('#docs').hidden = true; };
    $('[data-dup]', li).onclick = function(){ var c = JSON.parse(JSON.stringify(d)); c.id = uid(); c.p.name = (c.p.name || 'Untitled'); c.p.title = (c.p.title ? c.p.title + ' ' : '') + '(copy)'; var l = docs(); l.unshift(c); LS.set('mr_docs', l); $('#docs-btn').click(); };
    $('[data-del]', li).onclick = function(){ if (!confirm('Delete "' + docName(d) + '"?')) return; LS.set('mr_docs', docs().filter(function(x){ return x.id !== d.id; })); if (d.id === R.id) { R = blankResume(); bindAll(); change(); } $('#docs-btn').click(); };
    box.appendChild(li); });
  $('#docs').hidden = false;
};
$('#doc-new').onclick = function(){ persistPro(); var keep = R; R = blankResume(); R.tpl = keep.tpl; R.color = keep.color; R.paper = keep.paper; bindAll(); change(); $('#docs').hidden = true; };
$('#new-btn').onclick = function(){
  if (pro) return $('#doc-new').click();
  if (!confirm('Clear everything and start a new resume?')) return; R = blankResume(); bindAll(); change(); };
$('#example-btn').onclick = function(){ var hasData = R.p.name || R.summary || R.exp.some(function(e){ return !MR.blank(e); }); if (hasData && !confirm('Replace what you have entered with the example resume?')) return; var keep = {id: R.id, tpl: R.tpl, color: R.color, paper: R.paper}; R = Object.assign(blankResume(), JSON.parse(JSON.stringify(EXAMPLE)), keep); R.letter.date = todayLong(); bindAll(); change(); };

/* ---------- preview ---------- */
var saveT, pageT;
function change(){ clearTimeout(saveT); saveT = setTimeout(function(){ LS.set('mr_doc', R); persistPro(); }, 300); render(); clearTimeout(pageT); pageT = setTimeout(pageCount, 700); }
function tplOf(){ return pro || FREE_TPL[R.tpl] ? R.tpl : 'classic'; }
function ph(v, p){ return v ? esc(v) : '<span class="ph">' + esc(p) + '</span>'; }
function headHTML(){ var c = MR.contact(R.p); return '<header class="cv-h"><div class="cv-n">' + ph(R.p.name, 'Your Name') + '</div>' + (R.p.title ? '<div class="cv-t">' + esc(R.p.title) + '</div>' : '') + '<div class="cv-c">' + (c.length ? c.map(esc).join('<i> | </i>') : '<span class="ph">email@example.com | (555) 555-0100 | City, State</span>') + '</div></header>'; }
function render(){
  var t = tplOf(), sheet = $('#sheet'), h = headHTML();
  sheet.className = 'sheet cv tpl-' + t + ' paper-' + R.paper; sheet.style.setProperty('--ac', pro ? (R.color || '#1d4ed8') : '#1d4ed8');
  if (tab === 'letter') {
    var L = R.letter, ps = MR.paras(L.body);
    h += '<div class="lt">' + (L.date ? '<p>' + esc(L.date) + '</p>' : '') + (MR.lines(L.to).length ? '<p>' + L.to.split('\n').map(esc).join('<br>') + '</p>' : '') + '<p>' + ph(L.greeting, 'Dear Hiring Manager,') + '</p>' +
      (ps.length ? ps.map(function(p){ return '<p>' + esc(p) + '</p>'; }).join('') : '<p class="ph">Write your letter here. Leave a blank line between paragraphs.</p>') + '<p>' + esc(L.closing || '') + '<br><br>' + esc(R.p.name || '') + '</p></div>';
  } else {
    var sec = function(title, body){ return body ? '<section><h2>' + title + '</h2>' + body + '</section>' : ''; };
    h += sec('Summary', R.summary.trim() ? '<p>' + esc(R.summary.trim()).replace(/\n/g, '<br>') + '</p>' : '');
    var ex = R.exp.filter(function(e){ return !MR.blank(e); }).map(function(e){ var b = MR.lines(e.bul); return '<div class="cv-e"><div class="cv-r"><b>' + esc(e.role) + '</b><span>' + esc(MR.range(e.start, e.end, e.cur)) + '</span></div><div class="cv-s">' + esc([e.org, e.loc].filter(Boolean).join(', ')) + '</div>' + (b.length ? '<ul>' + b.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>'; }).join('');
    h += sec('Experience', ex);
    var ed = R.edu.filter(function(e){ return !MR.blank(e); }).map(function(e){ var b = MR.lines(e.info); return '<div class="cv-e"><div class="cv-r"><b>' + esc(e.deg) + '</b><span>' + esc(MR.range(e.start, e.end)) + '</span></div><div class="cv-s">' + esc([e.school, e.loc].filter(Boolean).join(', ')) + '</div>' + (b.length ? '<ul>' + b.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>'; }).join('');
    h += sec('Education', ed);
    var sk = MR.skills(R.skills); h += sec('Skills', sk.length ? '<p>' + sk.map(esc).join(' &bull; ') + '</p>' : '');
    var pj = R.proj.filter(function(e){ return !MR.blank(e); }).map(function(e){ var b = MR.lines(e.desc); return '<div class="cv-e"><div class="cv-r"><b>' + esc(e.name) + '</b><span>' + esc(e.link) + '</span></div>' + (b.length ? '<ul>' + b.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>'; }).join('');
    h += sec('Projects', pj);
    var ce = MR.lines(R.certs); h += sec('Certifications', ce.length ? '<ul>' + ce.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '');
    if (!R.p.name && !R.summary && !ex && !ed) h += '<p class="ph hint">Start typing on the left, or press <b>Load example</b> to see a finished resume.</p>';
  }
  if (!pro) h += '<div class="cv-brand">Made with Mila Resume &middot; resume.milatech.tech</div>';
  sheet.innerHTML = h;
  var w = MR.words(R.summary); $('#sum-count').textContent = w ? w + ' words' + (w > 90 ? ' (aim for 40 to 80)' : '') : '';
}

/* ---------- PDF ---------- */
function hex(c){ var m = /^#?([0-9a-f]{6})$/i.exec(c || ''); var n = parseInt(m ? m[1] : '1d4ed8', 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
var TP = {
  classic: {font: 'helvetica', center: true, name: 21, base: 10.2, head: 10.5, upper: true, rule: true, gap: 13},
  clean: {font: 'helvetica', center: false, name: 23, base: 10.2, head: 11.5, upper: false, rule: false, gap: 14, headGray: true},
  modern: {font: 'helvetica', center: false, name: 25, base: 10.2, head: 10.5, upper: true, rule: true, gap: 13, accentName: true, accentHead: true, bar: true},
  executive: {font: 'times', center: true, name: 22, base: 11, head: 11.5, upper: true, rule: true, gap: 13, upperName: true, double: true, accentHead: true},
  compact: {font: 'helvetica', center: false, name: 18, base: 9.4, head: 9.6, upper: true, rule: true, gap: 9, split: true, accentHead: true, margin: 40}
};
function buildPDF(kind){
  var J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error('PDF engine not loaded');
  var P = MR.pdfSafe, t = TP[tplOf()], ac = pro ? hex(R.color) : hex('#1d4ed8');
  var ink = [24,27,33], mute = [88,94,108], line = [190,195,205];
  var doc = new J({unit: 'pt', format: R.paper === 'a4' ? 'a4' : 'letter'});
  var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = t.margin || 50, X = M, RX = W - M, CW = RX - X, y = M - 6;
  var F = t.font, bs = t.base, lh = bs * 1.36, bottom = H - M - (pro ? 0 : 12);
  doc.setProperties({title: (R.p.name || 'Resume') + (kind === 'letter' ? ' - Cover Letter' : ' - Resume'), author: R.p.name || '', creator: 'Mila Resume (resume.milatech.tech)'});
  function f(st, sz, col){ doc.setFont(F, st); doc.setFontSize(sz); var c = col || ink; doc.setTextColor(c[0], c[1], c[2]); }
  function need(h){ if (y + h > bottom) { doc.addPage(); y = M - 6; } }
  function wrap(s, w){ return doc.splitTextToSize(P(s), w); }
  function txt(s, x, opt){ doc.text(s, x, y, opt || {}); }
  // header
  var name = R.p.name || 'Your Name'; if (t.upperName) name = name.toUpperCase();
  var contact = MR.contact(R.p).map(P);
  if (t.bar) { doc.setFillColor(ac[0], ac[1], ac[2]); doc.rect(0, 0, W, 6, 'F'); }
  if (t.split) {
    var hy = y; f('bold', t.name, ink); y = hy + t.name; txt(P(name), X); y += 4;
    if (R.p.title) { f('normal', bs + 1.5, ac); y += bs + 3; txt(P(R.p.title), X); }
    var cy = hy + 8; f('normal', bs, mute); contact.forEach(function(c){ cy += bs * 1.3; doc.text(c, RX, cy, {align: 'right'}); });
    y = Math.max(y, cy) + 8; doc.setDrawColor(ac[0], ac[1], ac[2]); doc.setLineWidth(1.2); doc.line(X, y, RX, y); y += 4;
  } else {
    var cx = t.center ? W / 2 : X, al = t.center ? {align: 'center'} : {};
    y += t.name; f('bold', t.name, t.accentName ? ac : ink); txt(P(name), cx, Object.assign({charSpace: t.upperName ? 1.5 : 0}, al));
    if (R.p.title) { y += bs + 6; f('normal', bs + 2, t.accentName ? ink : mute); txt(P(R.p.title), cx, al); }
    if (contact.length) { f('normal', bs - 0.4, mute); var cl = doc.splitTextToSize(contact.join('  |  '), CW); cl.forEach(function(l, i){ y += i ? bs * 1.3 : bs + 7; txt(l, cx, al); }); }
    y += 9;
    if (t.double) { doc.setDrawColor(ink[0], ink[1], ink[2]); doc.setLineWidth(1.1); doc.line(X, y, RX, y); doc.setLineWidth(0.4); doc.line(X, y + 2.6, RX, y + 2.6); y += 4; }
  }
  if (kind === 'letter') {
    var L = R.letter; y += 18; f('normal', bs + 0.6, ink); var llh = (bs + 0.6) * 1.45;
    function block(s){ wrap(s, CW).forEach(function(l){ need(llh); y += llh; txt(l, X); }); }
    if (L.date) { block(L.date); y += llh * 0.6; }
    var to = String(L.to || '').split('\n').map(function(s){ return s.trim(); }).filter(Boolean); if (to.length) { to.forEach(block); y += llh * 0.6; }
    block(L.greeting || 'Dear Hiring Manager,'); y += llh * 0.5;
    MR.paras(L.body).forEach(function(p){ block(p); y += llh * 0.55; });
    block(L.closing || 'Sincerely,'); y += llh * 1.6; if (R.p.name) block(R.p.name);
  } else {
    function heading(label){ need(bs * 5); y += t.gap; var c = t.accentHead ? ac : (t.headGray ? [60,64,80] : ink); f('bold', t.head, c); y += t.head; txt(t.upper ? label.toUpperCase() : label, X, {charSpace: t.upper ? 0.7 : 0}); y += 4;
      if (t.rule) { var rc = t.accentHead ? ac : line; doc.setDrawColor(rc[0], rc[1], rc[2]); doc.setLineWidth(t.accentHead ? 0.9 : 0.7); doc.line(X, y, RX, y); y += 2; } }
    function para(s){ f('normal', bs, ink); wrap(s, CW).forEach(function(l){ need(lh); y += lh; txt(l, X); }); }
    function bullets(arr){ f('normal', bs, ink); arr.forEach(function(b){ var ls = wrap(b, CW - 13); ls.forEach(function(l, i){ need(lh); y += lh; if (!i) txt('\u2022', X + 2); txt(l, X + 13); }); }); }
    function entry(left, right, sub){ need(lh * 3); y += lh + 3; f('normal', bs, mute); var rw = right ? doc.getTextWidth(P(right)) : 0; if (right) txt(P(right), RX, {align: 'right'});
      f('bold', bs + 0.5, ink); var ll = wrap(left || '', CW - rw - 14); ll.forEach(function(l, i){ if (i) { y += lh; } txt(l, X); });
      if (sub) { f('italic', bs, mute); wrap(sub, CW).forEach(function(l){ y += lh; txt(l, X); }); } }
    if (R.summary.trim()) { heading('Summary'); para(R.summary.trim().replace(/\s*\n\s*/g, ' ')); }
    var ex = R.exp.filter(function(e){ return !MR.blank(e); });
    if (ex.length) { heading('Experience'); ex.forEach(function(e){ entry(e.role, MR.range(e.start, e.end, e.cur), [e.org, e.loc].filter(Boolean).join(', ')); bullets(MR.lines(e.bul)); y += 3; }); }
    var ed = R.edu.filter(function(e){ return !MR.blank(e); });
    if (ed.length) { heading('Education'); ed.forEach(function(e){ entry(e.deg, MR.range(e.start, e.end), [e.school, e.loc].filter(Boolean).join(', ')); bullets(MR.lines(e.info)); y += 3; }); }
    var sk = MR.skills(R.skills); if (sk.length) { heading('Skills'); para(sk.join('  \u2022  ')); }
    var pj = R.proj.filter(function(e){ return !MR.blank(e); });
    if (pj.length) { heading('Projects'); pj.forEach(function(e){ entry(e.name, e.link, ''); bullets(MR.lines(e.desc)); y += 3; }); }
    var ce = MR.lines(R.certs); if (ce.length) { heading('Certifications'); bullets(ce); }
  }
  var n = doc.getNumberOfPages();
  for (var p = 1; p <= n; p++) { doc.setPage(p); doc.setFont(F, 'normal'); doc.setFontSize(7.5); doc.setTextColor(150, 155, 168);
    if (!pro) doc.text('Made with Mila Resume  -  resume.milatech.tech', W / 2, H - 26, {align: 'center'});
    if (n > 1) doc.text((R.p.name ? P(R.p.name) + '  -  ' : '') + 'Page ' + p + ' of ' + n, RX, H - 26 + (pro ? 0 : 0), {align: 'right'}); }
  return doc;
}
function ensurePDF(cb){ if (window.jspdf) return cb(); var b = $('#dl-btn'), label = b.textContent; b.disabled = true; b.textContent = 'Preparing PDF...'; var s = document.createElement('script'); s.src = window.MR_JSPDF; s.integrity = window.MR_JSPDF_SRI; s.crossOrigin = 'anonymous';
  s.onload = function(){ b.disabled = false; b.textContent = label; cb(); }; s.onerror = function(){ b.disabled = false; b.textContent = label; alert('Could not load the PDF engine. Check your connection and try again, or use Print and choose Save as PDF.'); }; document.head.appendChild(s); }
function pageCount(){ if (!window.jspdf) return; try { var n = buildPDF(tab).getNumberOfPages(); var el = $('#pages'); el.textContent = n + (n === 1 ? ' page' : ' pages'); el.className = 'pages' + (tab === 'resume' && n > 2 ? ' warn' : ''); } catch(e){} }
$('#dl-btn').onclick = function(){ ensurePDF(function(){ try { buildPDF(tab).save(MR.fileName(R.p.name, tab)); LS.set('mr_doc', R); persistPro(); pageCount(); fnlCompleted(tab); } catch(e){ alert('Sorry, the PDF could not be created: ' + e.message); } }); };
$('#print-btn').onclick = function(){ window.print(); fnlCompleted(tab); };
setTimeout(function(){ ensurePDF(pageCount); }, 1800);
bindAll(); setTab(tab);
window.__MR = {R: function(){ return R; }, buildPDF: buildPDF, setTab: setTab};
})();
