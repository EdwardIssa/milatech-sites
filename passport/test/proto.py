import json,sys,os
from playwright.sync_api import sync_playwright
faces=sorted(f for f in os.listdir(r'D:\Dev\mila-growth\passport\test\faces') if f.endswith('.jpg'))
res={}
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    pg=b.new_page(); pg.on('console',lambda m: print('console:',m.text[:200]) if m.type in('error',) else None); pg.on('pageerror',lambda e:print('pageerror',str(e)[:300]))
    pg.goto('http://127.0.0.1:8791/test/proto.html',wait_until='load')
    for f in faces:
        try:
            r=pg.evaluate("u=>window.runFace(u)", '/test/faces/'+f)
        except Exception as e: print(f,'ERR',str(e)[:300]); continue
        ff=r['f']
        if not ff: print(f,'NO FACE'); continue
        import math
        ch=ff['chin'];fo=ff['fore'];cr=ff['crown']
        fh=math.hypot(fo[0]-ch[0],fo[1]-ch[1]); up=math.hypot(cr[0]-fo[0],cr[1]-fo[1])
        print(f, 'ms',r['ms'],'faces',ff['count'],'crown',ff['crownFrom'],'k=%.3f'%(up/fh), 'headH=%.0f of %d'%(math.hypot(cr[0]-ch[0],cr[1]-ch[1]),r['H']))
        res[f]=r
    b.close()
json.dump(res,open(r'D:\Dev\mila-growth\passport\test\proto_out.json','w'))

