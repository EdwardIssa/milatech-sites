# -*- coding: utf-8 -*-
import json, os, re, html
SITE='https://tools.milatech.tech'
APP='https://apps.apple.com/us/app/id6831794707'
OUT=os.path.join(os.path.dirname(__file__),'..','site')
T=[]
def tool(**k): T.append(k)

CSS='''*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1c1f26;background:#f6f7fb}
a{color:#4f46e5}a:hover{color:#3730a3}header{background:#fff;border-bottom:1px solid #e6e8ef;position:sticky;top:0;z-index:5}
.bar{max-width:820px;margin:0 auto;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.logo{font-weight:800;font-size:19px;color:#1c1f26;text-decoration:none;letter-spacing:-.02em}.logo span{color:#4f46e5}
nav a{color:#555b6e;text-decoration:none;font-size:15px;margin-left:16px}nav a:hover{color:#4f46e5}
main{max-width:820px;margin:0 auto;padding:22px 18px 40px}h1{font-size:clamp(26px,5vw,36px);line-height:1.2;margin:6px 0 8px;letter-spacing:-.02em}
.lead{color:#555b6e;margin:0 0 18px;font-size:17px}h2{font-size:22px;margin:34px 0 10px;letter-spacing:-.01em}h3{font-size:17px;margin:20px 0 6px}
.crumbs{font-size:14px;color:#777d90}.crumbs a{color:#777d90}
.tool{background:#fff;border:1px solid #e6e8ef;border-radius:16px;padding:20px;box-shadow:0 1px 2px rgba(20,24,40,.04),0 8px 24px rgba(20,24,40,.05)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px}
label{display:block;font-size:14px;font-weight:600;color:#3b4050}
input,select,textarea{display:block;width:100%;margin-top:6px;padding:11px 12px;font:inherit;font-size:16px;color:#1c1f26;background:#fbfbfe;border:1px solid #d5d8e3;border-radius:10px;outline:none}
input:focus,select:focus,textarea:focus{border-color:#6366f1;box-shadow:0 0 0 3px rgba(99,102,241,.18);background:#fff}
input[type=checkbox]{display:inline;width:auto;margin:0 6px 0 0;vertical-align:-2px}label.ck{font-weight:500;display:flex;align-items:center}
textarea{min-height:170px;resize:vertical}
button,.btn{display:inline-block;padding:11px 18px;font:inherit;font-size:15px;font-weight:600;color:#fff;background:#4f46e5;border:0;border-radius:10px;cursor:pointer;text-decoration:none}
button:hover{background:#4338ca}button.ghost{background:#eef0fb;color:#3730a3}button.ghost:hover{background:#e0e3f8}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.chips button{padding:7px 13px;font-size:14px;background:#eef0fb;color:#3730a3}.chips button.on{background:#4f46e5;color:#fff}
.out{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:18px}
.out div{background:#f3f4fd;border-radius:12px;padding:12px 14px;font-size:14px;color:#555b6e}.out b{display:block;font-size:24px;color:#1c1f26;margin-top:2px;word-break:break-word}
.big{font-size:28px;font-weight:800;margin-top:16px;word-break:break-all}.note{font-size:13px;color:#777d90;margin-top:12px}
table{width:100%;border-collapse:collapse;margin-top:14px;font-size:15px}td,th{padding:8px 10px;border-bottom:1px solid #eceef4;text-align:left}th{font-size:13px;color:#777d90;font-weight:600}
.content{margin-top:10px}.content p,.content li{color:#30343f}
details{background:#fff;border:1px solid #e6e8ef;border-radius:12px;padding:12px 16px;margin:10px 0}summary{font-weight:600;cursor:pointer}details p{margin:8px 0 0}
.related{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
.card{display:block;background:#fff;border:1px solid #e6e8ef;border-radius:14px;padding:14px 16px;text-decoration:none;color:#1c1f26;transition:border-color .15s,transform .15s}
.card:hover{border-color:#a5b4fc;transform:translateY(-1px);color:#1c1f26}.card b{display:block;font-size:16px}.card span{font-size:14px;color:#666c7e}
.cat{margin-top:30px}.cat h2{font-size:18px;color:#555b6e;text-transform:uppercase;letter-spacing:.06em;margin:0 0 10px}
.mila{display:flex;align-items:center;gap:12px;background:linear-gradient(135deg,#eef0ff,#f7eefe);border:1px solid #e1e1f7;border-radius:14px;padding:14px 16px;margin-top:36px;text-decoration:none;color:#1c1f26}
.mila b{display:block}.mila span{font-size:14px;color:#555b6e}.mila:hover{color:#1c1f26;border-color:#c7c9f5}
footer{border-top:1px solid #e6e8ef;background:#fff}footer .bar{flex-wrap:wrap;font-size:14px;color:#777d90}footer a{color:#555b6e;margin-right:14px}
.coin{width:150px;height:150px}.pick{font-size:30px;font-weight:800;text-align:center;padding:22px;background:#f3f4fd;border-radius:14px;margin-top:16px;min-height:90px}
.keys{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:14px}.keys button{padding:13px 0;font-size:17px}
.dice{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;min-height:56px}.die{display:inline-flex;align-items:center;justify-content:center;min-width:52px;height:52px;padding:0 8px;background:#fff;border:2px solid #4f46e5;border-radius:12px;font-weight:800;font-size:22px;color:#3730a3;box-shadow:0 2px 0 #c7c9f5;animation:pop .25s}
@keyframes pop{from{transform:scale(.6) rotate(-20deg);opacity:0}to{transform:none;opacity:1}}
.coinwrap{perspective:800px;width:150px;height:150px;margin:6px auto 12px}.coin{position:relative;width:150px;height:150px;transform-style:preserve-3d;transition:transform .95s cubic-bezier(.3,.7,.3,1);cursor:pointer}
.face{position:absolute;inset:0;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:64px;font-weight:800;backface-visibility:hidden;-webkit-backface-visibility:hidden;border:6px solid #b45309;color:#7c2d12}
.fh{background:radial-gradient(circle at 35% 30%,#fde68a,#f59e0b)}.ft{background:radial-gradient(circle at 35% 30%,#e5e7eb,#9ca3af);border-color:#6b7280;color:#374151;transform:rotateY(180deg)}
.cat h2{margin-top:0}
@media(max-width:520px){nav a.hide{display:none}.tool{padding:16px}}'''

def head(title,desc,path,ld=None):
    url=SITE+path
    s='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    s+='<title>%s</title><meta name="description" content="%s"><link rel="canonical" href="%s">'%(html.escape(title),html.escape(desc),url)
    s+='<meta name="google-adsense-account" content="ca-pub-3173775162505932"><meta name="apple-itunes-app" content="app-id=6831794707">'
    s+='<meta property="og:type" content="website"><meta property="og:site_name" content="Mila Tools"><meta property="og:title" content="%s"><meta property="og:description" content="%s"><meta property="og:url" content="%s"><meta name="theme-color" content="#4f46e5">'%(html.escape(title),html.escape(desc),url)
    s+='<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%228%22 fill=%22%234f46e5%22/%3E%3Ctext x=%2216%22 y=%2223%22 font-size=%2218%22 font-family=%22Arial%22 font-weight=%22bold%22 fill=%22white%22 text-anchor=%22middle%22%3EM%3C/text%3E%3C/svg%3E">'
    s+='<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3173775162505932" crossorigin="anonymous"></script>'
    s+='<style>'+CSS+'</style>'
    if ld: s+='<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False).replace('</','<\\/')+'</script>'
    s+='</head><body><header><div class="bar"><a class="logo" href="/">Mila<span>Tools</span></a><nav><a href="/">All tools</a><a class="hide" href="/about">About</a><a href="'+APP+'" rel="noopener">MILA app</a></nav></div></header><main>'
    return s
def foot(js='',extra=''):
    s='<a class="mila" href="'+APP+'" rel="noopener"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#4f46e5"/><path d="M11 27V13h3l6 8 6-8h3v14h-3.5v-8.5L20 25l-5.5-6.5V27z" fill="#fff"/></svg><div><b>Settle debates with MILA</b><span>Ask a question, let people vote, see who is right. Free on iPhone.</span></div></a>'
    s+='</main><footer><div class="bar"><div><a href="/">All tools</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/contact">Contact</a><a href="https://invoice.milatech.tech/">Invoice generator</a><a href="https://resume.milatech.tech/">Resume builder</a><a href="https://images.milatech.tech/">HEIC to JPG</a><a href="https://paystub.milatech.tech/">Pay stub generator</a><a href="https://passport.milatech.tech/">Passport photo maker</a><a href="https://pdf.milatech.tech/">PDF tools</a><a href="https://cite.milatech.tech/">Citation generator</a><a href="https://format.milatech.tech/">Code formatter</a><a href="https://audio.milatech.tech/">Audio cutter</a><a href="https://wordsearch.milatech.tech/">Word search generator</a><a href="https://favicon.milatech.tech/">Favicon generator</a><a href="https://signature.milatech.tech/">Signature generator</a><a href="https://qr.milatech.tech/">QR code generator</a><a href="https://seating.milatech.tech/">Seating chart maker</a><a href="https://chart.milatech.tech/">Chart maker</a><a href="https://video.milatech.tech/">Video compressor</a><a href="'+APP+'" rel="noopener">Settle debates with MILA</a></div><div>&copy; 2026 Mila Tech LLC</div></div></footer>'
    if js: s+=('<script src="'+extra+'?v='+VER+'"></'+'script>' if extra else '')+'<script src="/app.js?v='+VER+'"></'+'script><script>'+js+'</'+'script>'
    return s+'</body></html>'
