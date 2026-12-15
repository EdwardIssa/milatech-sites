import os, re, json, html, shutil
D=os.path.dirname(os.path.abspath(__file__))
g={'__file__':os.path.join(D,'gen_head.py')}
for f in ['gen_head.py','tools1.py','tools2.py','tools3.py','tools4.py','tools5.py','tools6.py','tools7.py','tools_related.py']:
    exec(compile(open(os.path.join(D,f),encoding='utf-8').read(),f,'exec'),g)
import hashlib
g['VER']=hashlib.md5(open(os.path.join(D,'app.js'),'rb').read()+open(os.path.join(D,'qr.js'),'rb').read()).hexdigest()[:8]
T=g['T']; head=g['head']; foot=g['foot']; SITE=g['SITE']; APP=g['APP']
OUT=os.path.join(D,'..','site'); shutil.rmtree(OUT,ignore_errors=True); os.makedirs(OUT)
BY={t['slug']:t for t in T}
for t in T:
    for r in t['related']: assert r in BY,(t['slug'],r)
INV_CARD='<a class="card" href="https://invoice.milatech.tech/"><b>Free Invoice Generator</b><span>Make and download a PDF invoice, estimate or receipt</span></a>'
RES_CARD='<a class="card" href="https://resume.milatech.tech/"><b>Free Resume Builder</b><span>Build an ATS-friendly resume and cover letter, download as PDF</span></a>'
IMG_CARD='<a class="card" href="https://images.milatech.tech/"><b>HEIC to JPG Converter</b><span>Convert iPhone photos to JPG, PNG or PDF, or compress an image to a KB limit</span></a>'
PASS_CARD='<a class="card" href="https://passport.milatech.tech/"><b>Passport Photo Maker</b><span>Crop a passport or visa photo to the official size and print it at home</span></a>'
PAY_CARD='<a class="card" href="https://paystub.milatech.tech/"><b>Free Pay Stub Generator</b><span>Make pay stubs with 2026 federal tax, Social Security and Medicare, download as PDF</span></a>'
PDF_CARD='<a class="card" href="https://pdf.milatech.tech/"><b>Free PDF Tools</b><span>Merge, split, rotate and organize PDFs in your browser, nothing is uploaded</span></a>'
files={}
def strip(h): return re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',html.unescape(h))).strip()
report=[]
for t in T:
    path='/'+t['slug']
    faqld={'@type':'FAQPage','mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':strip(a)}} for q,a in t['faqs']]}
    app={'@type':'WebApplication','name':t['name'],'url':SITE+path,'description':t['desc'],'applicationCategory':'UtilitiesApplication','operatingSystem':'Any','browserRequirements':'Requires JavaScript','offers':{'@type':'Offer','price':'0','priceCurrency':'USD'},'publisher':{'@type':'Organization','name':'Mila Tech LLC','url':'https://milatech.tech'}}
    bc={'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'Mila Tools','item':SITE+'/'},{'@type':'ListItem','position':2,'name':t['name'],'item':SITE+path}]}
    ld={'@context':'https://schema.org','@graph':[app,faqld,bc]}
    s=head(t['title'],t['desc'],path,ld)
    s+='<div class="crumbs"><a href="/">All tools</a> &rsaquo; '+html.escape(t['cat'])+'</div><h1>'+html.escape(t['name'])+'</h1><p class="lead">'+t['lead']+'</p>'+t['tool']
    s+='<div class="content">'+t['article']+'<h2>Frequently asked questions</h2>'
    for q,a in t['faqs']: s+='<details><summary>'+q+'</summary><p>'+a+'</p></details>'
    s+='<h2>Related tools</h2><div class="related">'
    for r in t['related']:
        R=BY[r]; s+='<a class="card" href="/'+r+'"><b>'+html.escape(R['name'])+'</b><span>'+html.escape(R['short'])+'</span></a>'
    if t['cat']=='Money': s+=INV_CARD
    if t['cat'] in ('Money','Text'): s+=RES_CARD
    if t['cat']=='Converters': s+=IMG_CARD+PASS_CARD
    if t['cat']=='Money': s+=PAY_CARD
    if t['cat']=='Utilities': s+=PDF_CARD
    s+='</div></div>'+foot(t['js'],t.get('extra',''))
    files[path]=s
    report.append((t['slug'],len(strip(t['article']+' '.join(q+' '+a for q,a in t['faqs'])).split()),len(s)))
CATS=['Money','Math','Dates & Time','Converters','Health','Text','Random','Utilities','Security']
def page(path,title,desc,body,ld=None):
    files[path]=head(title,desc,path,ld)+body+foot()
body='<h1>Free online tools that just work</h1><p class="lead">Fast, private calculators and converters for everyday questions. No sign-up, no downloads, and everything runs right in your browser.</p>'
body+='<a class="mila" href="https://invoice.milatech.tech/" style="margin:0 0 6px"><svg width="40" height="40" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#4f46e5"/><path d="M10 7h9l4 4v14H10z" fill="#fff"/><path d="M13 15h7M13 18h7M13 21h4" stroke="#4f46e5" stroke-width="1.6"/></svg><div><b>New: Free Invoice Generator</b><span>Create a professional invoice, estimate or receipt and download it as a PDF. No sign-up.</span></div></a>'
body+='<a class="mila" href="https://resume.milatech.tech/" style="margin:0 0 6px"><svg width="40" height="40" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f766e"/><circle cx="16" cy="12" r="4" fill="#fff"/><path d="M9 24c1-4 4-6 7-6s6 2 7 6z" fill="#fff"/></svg><div><b>New: Free Resume Builder</b><span>Write an ATS-friendly resume and cover letter with a live preview and download a clean PDF. No sign-up.</span></div></a>'
body+='<a class="mila" href="https://paystub.milatech.tech/" style="margin:0 0 6px"><svg width="40" height="40" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0369a1"/><path d="M8 9h16v14H8z" fill="#fff"/><path d="M11 13h10M11 16.5h10M11 20h5" stroke="#0369a1" stroke-width="1.6"/></svg><div><b>New: Free Pay Stub Generator</b><span>Make a pay stub with 2026 federal withholding, Social Security and Medicare, and download a clean PDF. No sign-up.</span></div></a>'
body+='<a class="mila" href="https://images.milatech.tech/" style="margin:0 0 6px"><svg width="40" height="40" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#7c3aed"/><path d="M7 23l6-7 4 4.5 3-3.5 5 6z" fill="#fff"/><circle cx="21.5" cy="10.5" r="2.6" fill="#fff"/></svg><div><b>New: HEIC to JPG Converter + Image Compressor</b><span>Convert iPhone HEIC photos to JPG, PNG or PDF, or compress any image under a KB limit. Nothing is uploaded.</span></div></a>'
body+='<a class="mila" href="https://pdf.milatech.tech/" style="margin:0 0 6px"><svg width="40" height="40" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#4f46e5"/><path d="M9 5h11l5 5v17H9z" fill="#fff"/><path d="M20 5v5h5" fill="#c7ccf5"/><path d="M12 15h8M12 19h8M12 23h5" stroke="#4f46e5" stroke-width="1.6"/></svg><div><b>New: Free PDF Tools</b><span>Merge, split, rotate and organize PDFs right in your browser. Nothing is uploaded. No sign-up.</span></div></a>'
body+='<a class="mila" href="https://passport.milatech.tech/" style="margin:0 0 6px"><svg width="40" height="40" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0e7490"/><circle cx="16" cy="12.5" r="4.2" fill="#fff"/><path d="M8 25c1-4.5 4.4-6.5 8-6.5s7 2 8 6.5z" fill="#fff"/></svg><div><b>New: Passport Photo Maker</b><span>Crop a passport or visa photo to the official size and print it at home. Nothing is uploaded.</span></div></a>'
for c in CATS:
    ts=[t for t in T if t['cat']==c]
    if not ts: continue
    body+='<section class="cat"><h2>'+html.escape(c)+'</h2><div class="related">'+''.join('<a class="card" href="/'+t['slug']+'"><b>'+html.escape(t['name'])+'</b><span>'+html.escape(t['short'])+'</span></a>' for t in ts)+(INV_CARD+PAY_CARD if c=='Money' else '')+(PDF_CARD if c=='Utilities' else '')+(RES_CARD if c in ('Money','Text') else '')+((IMG_CARD+PASS_CARD) if c=='Converters' else '')+'</div></section>'
body+='<div class="content"><h2>Why Mila Tools?</h2><p>Every tool here is built to answer one question quickly and accurately. Pages load fast on any phone, the math happens on your own device so your numbers stay private, and each tool explains how it works, so you can check the result yourself. Mila Tools is made by Mila Tech LLC, the team behind the MILA polling app.</p></div>'
page('/','Mila Tools: Free Online Calculators & Converters','Free, fast and private online tools: tip and split-bill calculators, percentage, age and date calculators, unit converters, word counter, password generator and more.',body,
 {'@context':'https://schema.org','@type':'WebSite','name':'Mila Tools','url':SITE+'/','publisher':{'@type':'Organization','name':'Mila Tech LLC','url':'https://milatech.tech'}})
page('/about','About Mila Tools | Mila Tech LLC','Mila Tools is a collection of free, private online calculators and converters made by Mila Tech LLC.',
 '<h1>About Mila Tools</h1><div class="content"><p>Mila Tools is a free collection of everyday calculators and converters made by <a href="https://milatech.tech">Mila Tech LLC</a>, a small software company founded by Edward Issa. We also make <a href="'+APP+'" rel="noopener">MILA</a>, an iPhone app for settling debates by letting people vote.</p><h2>What we care about</h2><ul><li><strong>Accuracy.</strong> Every tool uses standard, published formulas and exact conversion factors, and each page explains how the result is worked out so you can check it.</li><li><strong>Privacy.</strong> The tools run entirely in your browser. The numbers and text you enter are not sent to us or stored.</li><li><strong>Speed.</strong> Pages are small and load quickly, even on a slow mobile connection.</li><li><strong>Free.</strong> The site is supported by advertising, so every tool is free to use without an account.</li></ul><h2>Found a mistake or have an idea?</h2><p>We would love to hear about it. See our <a href="/contact">contact page</a>.</p></div>')
page('/privacy','Privacy Policy | Mila Tools','How Mila Tools handles your data, including cookies used by Google AdSense advertising.',
 '<h1>Privacy Policy</h1><div class="content"><p>Last updated: December 14, 2026. This policy covers tools.milatech.tech ("Mila Tools"), operated by Mila Tech LLC.</p><h2>Information you enter into the tools</h2><p>All calculators, converters and generators run in your web browser. The values, text, dates and lists you enter are processed on your device and are not sent to our servers or stored by us.</p><h2>Advertising and cookies</h2><p>We use Google AdSense to show ads. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites. Google\'s use of advertising cookies enables it and its partners to serve ads to you based on your visits to this site and/or other sites on the Internet.</p><p>You may opt out of personalized advertising by visiting <a href="https://adssettings.google.com" rel="noopener">Google Ads Settings</a>, or opt out of some third-party vendors\' use of cookies for personalized advertising at <a href="https://www.aboutads.info/choices/" rel="noopener">www.aboutads.info</a>. To learn more, see <a href="https://policies.google.com/technologies/ads" rel="noopener">how Google uses information from sites that use its services</a>. Where required by law, such as in the European Economic Area and the United Kingdom, you will be asked for consent before personalized ads are shown.</p><h2>Server logs</h2><p>Our hosting provider, Cloudflare, may process standard technical information such as IP address, browser type and the pages requested, in order to deliver the site securely and protect it from abuse.</p><h2>Children</h2><p>This site is intended for a general audience and is not directed at children under 13.</p><h2>Changes and contact</h2><p>We may update this policy from time to time and will change the date above when we do. Questions can be sent to <a href="mailto:edward@milatech.tech">edward@milatech.tech</a>.</p></div>')
page('/terms','Terms of Use | Mila Tools','The terms for using the free Mila Tools calculators and converters.',
 '<h1>Terms of Use</h1><div class="content"><p>Last updated: December 14, 2026. These terms cover tools.milatech.tech ("Mila Tools"), operated by Mila Tech LLC. By using this site you agree to them.</p><h2>What Mila Tools is</h2><p>Mila Tools is a free collection of online calculators, converters and generators. Every tool runs in your web browser on your own device. There are no accounts, no sign-up and nothing to download. The site is supported by advertising shown through Google AdSense.</p><h2>Results are general information</h2><p>The tools use standard, published formulas and conversion factors, and each page explains how its result is worked out. Even so, results are estimates and general information only. They are not financial, tax, medical, legal or other professional advice, and we do not guarantee that every result is complete or correct for your situation. Check anything important with an independent source or a qualified professional before relying on it.</p><h2>Acceptable use</h2><p>You may use the tools for your own personal or business purposes. Please do not misuse the site: no attempts to break, overload or probe the site or its hosting, no automated scraping that degrades the service for others, and no use that is unlawful.</p><h2>Availability and changes</h2><p>We may add, change or remove tools, and may update these terms, at any time. The date above changes when the terms do. The site is provided "as is" and "as available", without warranties of any kind to the extent permitted by law, and to that same extent Mila Tech LLC is not liable for losses arising from use of the site or reliance on a tool result.</p><h2>Our content</h2><p>The pages, text and design of Mila Tools belong to Mila Tech LLC. The values you enter into the tools stay on your device and are not sent to us, as described in our <a href="/privacy">Privacy Policy</a>.</p><h2>Contact</h2><p>Questions about these terms can be sent to <a href="mailto:edward@milatech.tech">edward@milatech.tech</a>. See also our <a href="/contact">contact page</a>.</p></div>')
page('/contact','Contact | Mila Tools','Contact Mila Tech LLC about Mila Tools: report a bug, suggest a tool or ask a question.',
 '<h1>Contact us</h1><div class="content"><p>Spotted a bug, a wrong result or a typo? Have an idea for a tool you would like to see? We read every message.</p><p>Email: <a href="mailto:edward@milatech.tech">edward@milatech.tech</a></p><p>Mila Tech LLC<br><a href="https://milatech.tech">milatech.tech</a></p><p>When reporting a problem with a tool, it helps to include the page, the values you entered, and the result you expected.</p></div>')
files['/404']=head('Page not found | Mila Tools','This page could not be found.','/404')+'<h1>Page not found</h1><p class="lead">That page does not exist. Try one of our tools instead.</p><div class="related">'+''.join('<a class="card" href="/'+t['slug']+'"><b>'+html.escape(t['name'])+'</b><span>'+html.escape(t['short'])+'</span></a>' for t in T[:8])+'</div>'+foot()
for p,s in files.items():
    fn=os.path.join(OUT,'index.html' if p=='/' else p.strip('/')+'.html'); open(fn,'w',encoding='utf-8').write(s)
urls=['/']+['/'+t['slug'] for t in T]+['/about','/privacy','/terms','/contact']
sm='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('<url><loc>'+SITE+u+'</loc><lastmod>2026-12-14</lastmod></url>\n' for u in urls)+'</urlset>\n'
robots='User-agent: *\nAllow: /\n\nSitemap: '+SITE+'/sitemap.xml\n'
ads='google.com, pub-3173775162505932, DIRECT, f08c47fec0942fa0\n'
appjs=open(os.path.join(D,'app.js'),encoding='utf-8').read()
qrjs=open(os.path.join(D,'qr.js'),encoding='utf-8').read().replace('__TABLES__',open(os.path.join(D,'qrtables.json'),encoding='utf-8').read().strip())
for fn,c in [('sitemap.xml',sm),('robots.txt',robots),('ads.txt',ads),('app.js',appjs),('qr.js',qrjs)]: open(os.path.join(OUT,fn),'w',encoding='utf-8').write(c)
F={p:{'t':'text/html; charset=utf-8','b':s} for p,s in files.items()}
F['/sitemap.xml']={'t':'application/xml; charset=utf-8','b':sm}; F['/robots.txt']={'t':'text/plain; charset=utf-8','b':robots}; F['/ads.txt']={'t':'text/plain; charset=utf-8','b':ads}; F['/app.js']={'t':'application/javascript; charset=utf-8','b':appjs}; F['/qr.js']={'t':'application/javascript; charset=utf-8','b':qrjs}
w=open(os.path.join(D,'worker_tpl.js'),encoding='utf-8').read().replace('__FILES__',json.dumps(F,ensure_ascii=False))
open(os.path.join(D,'..','worker.js'),'w',encoding='utf-8').write(w)
for r in report:
    if r[1]<340 or r[1]>520: print('WORDS',r)
print('tools',len(T),'min/max words',min(r[1] for r in report),max(r[1] for r in report))
print('pages',len(files),'worker bytes',len(w.encode()))
