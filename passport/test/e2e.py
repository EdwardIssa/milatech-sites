# python test/e2e.py <base> <outdir> [faces...]  real face photos -> exported photos; verifies size, dpi, file limits, head size by re-detection on the exported file
import sys,os,json,base64,io,time,math
from playwright.sync_api import sync_playwright
from PIL import Image
BASE=sys.argv[1]; OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
FD=r'D:\Dev\mila-growth\passport\test\faces\\'
faces=sys.argv[3:] or ['jemison','rubio','chilton','helms','kelly','rochester','aunon','wisoff']
SPECS=['us-passport','us-visa','dv-lottery','uk-passport','canada-passport','schengen-visa','india-passport','china-visa','china-visa-paper','australia-passport']
REDET="""async (b64)=>{const im=new Image();im.src='data:image/jpeg;base64,'+b64;await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);const f=await PPDetect.findFace(c);if(!f)return null;return {chin:f.chin,crown:f.crown,eyeL:f.eyeL,eyeR:f.eyeR,from:f.crownFrom,W:c.width,H:c.height}}"""
rows=[];fails=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    ctx=b.new_context(viewport={'width':1280,'height':1000}); pg=ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    pg.goto(BASE+'/',wait_until='load')
    for f in faces:
        pg.goto(BASE+'/us-passport-photo',wait_until='load')
        pg.set_input_files('#file',FD+f+'.jpg')
        pg.wait_for_function("window.__pp && window.__pp.S.people.length>0 && !window.__pp.S.busy",timeout=240000)
        pg.wait_for_timeout(400)
        face_ok=pg.evaluate("!!window.__pp.S.people[0].face")
        if not face_ok: fails.append((f,'NO FACE')); continue
        for sid in SPECS:
            pg.evaluate("id=>window.__pp.setSpec(id)",sid); pg.wait_for_timeout(150)
            m=pg.evaluate("window.__pp.measure()"); ck=pg.evaluate("window.__pp.checks()")
            d=pg.evaluate("async()=>{const r=await window.__pp.digital(false);const u=r.enc.u8;let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return {b64:btoa(s),w:r.w,h:r.h,dpi:r.dpi,q:r.enc.q,fits:r.enc.fits,note:r.enc.note}}")
            raw=base64.b64decode(d['b64']); im=Image.open(io.BytesIO(raw)); sp=pg.evaluate("window.__pp.S.spec")
            path=os.path.join(OUT,'%s_%s.jpg'%(f,sid)); open(path,'wb').write(raw)
            r2=pg.evaluate(REDET,d['b64'])
            hf2=None
            if r2: hf2=abs(r2['chin'][1]-r2['crown'][1])/r2['H']
            lo,hi=(sp['headFrac'] or [None,None]) if sp.get('headFrac') else (None,None)
            dpi=im.info.get('dpi',(0,0))[0]
            row={'face':f,'spec':sid,'px':'%dx%d'%im.size,'expect':'%dx%d'%tuple(sp['outPx']),'dpi':round(dpi),'dpi_expect':d['dpi'],'kb':round(len(raw)/1000,1),'head_pred':round(m['headFrac'],3),'head_redetect':round(hf2,3) if hf2 else None,'checks_ok':all(c['ok'] for c in ck if c['id']!='cover'),'q':round(d['q'],2)}
            rows.append(row)
            if im.size!=tuple(sp['outPx']): fails.append((f,sid,'size',im.size))
            if abs(dpi-d['dpi'])>1: fails.append((f,sid,'dpi',dpi,d['dpi']))
            fl=sp.get('file') or {}
            if fl.get('maxKB') and len(raw)>fl['maxKB']*1000: fails.append((f,sid,'too big',len(raw)))
            if fl.get('minKB') and len(raw)<fl['minKB']*1024: fails.append((f,sid,'too small',len(raw)))
            if hf2 and abs(hf2-m['headFrac'])>0.035: fails.append((f,sid,'head mismatch',m['headFrac'],hf2))
            if lo is not None and hf2 and not (lo-0.03<=hf2<=hi+0.03): fails.append((f,sid,'head outside range (re-detected)',hf2,lo,hi))
    pr=json.dumps({'errs':errs[:5]}); print(pr)
    b.close()
json.dump({'rows':rows,'fails':fails},open(os.path.join(OUT,'summary.json'),'w'),indent=0)
print('rows',len(rows),'fails',len(fails))
for x in fails[:40]: print('FAIL',x)
import collections
for r in rows[:200]:
    if r['spec'] in ('us-passport','uk-passport','india-passport','china-visa') : print(r)
