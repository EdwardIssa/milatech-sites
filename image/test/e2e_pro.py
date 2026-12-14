# python test/e2e_pro.py <base> <outdir> [key]  -- Pro features in a private headless Chrome
import os, sys, time, json, zipfile
from playwright.sync_api import sync_playwright
B=sys.argv[1].rstrip('/'); OUT=sys.argv[2]; KEY=sys.argv[3] if len(sys.argv)>3 else 'MILA-TEST-TEST-TEST-TEST'
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'samples'); os.makedirs(OUT,exist_ok=True)
ext=lambda p:(p+'.html') if B.startswith('http://127') else p
res={'errors':[]}
def wait(pg,k,n,t=300):
    t0=time.time()
    while time.time()-t0<t:
        if pg.evaluate("([k,n])=>window.__MI[k].items.filter(x=>x.res||x.err).length>=n && !window.__MI[k].busy",[k,n]): return round(time.time()-t0,1)
        pg.wait_for_timeout(300)
    raise Exception('timeout '+k)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True); ctx=b.new_context(accept_downloads=True); pg=ctx.new_page()
    pg.on('pageerror',lambda e:res['errors'].append(str(e)))
    pg.goto(B+'/',wait_until='load'); pg.evaluate("k=>localStorage.setItem('mi_pro_key',JSON.stringify(k))",KEY)
    pg.goto(B+'/?p=1',wait_until='load'); pg.wait_for_timeout(1500)
    res['is_pro_class']=pg.evaluate("document.documentElement.classList.contains('is-pro')"); res['ad_slots']=pg.evaluate("document.querySelectorAll('ins.adsbygoogle').length")
    res['adsense_loaded']=pg.evaluate("[...document.scripts].some(s=>s.src.includes('googlesyndication'))")
    files=[os.path.join(S,f) for f in ['example.heic','iphone_like.heic','portrait.heic','rotated.heic','photo_4032.jpg','dog_portrait.jpg','screenshot.png']]
    pg.select_option('#fit','200000'); pg.set_input_files('#file',files); res['heic7_secs']=wait(pg,'hs',7)
    res['heic7']=pg.evaluate("window.__MI.hs.items.map(i=>[i.file.name,i.res&&i.res.blob.size,i.res&&i.res.ok])")
    with pg.expect_download() as d: pg.click('#all')
    zp=os.path.join(OUT,'heic.zip'); d.value.save_as(zp); z=zipfile.ZipFile(zp); res['heic_zip']=[(n.filename,n.file_size,n.date_time) for n in z.infolist()]; res['heic_zip_test']=z.testzip()
    pg.click('#fmts button[data-f="image/webp"]'); wait(pg,'hs',7); res['webp_types']=pg.evaluate("window.__MI.hs.items.map(i=>i.res&&i.res.blob.type)")
    pg.goto(B+ext('/compress-image-to-100kb'),wait_until='load'); pg.wait_for_timeout(800)
    pg.fill('#pattern','job-{nn}-{target}'); pg.dispatch_event('#pattern','change')
    pg.set_input_files('#file',[os.path.join(S,f) for f in ['photo_4032.jpg','dog_portrait.jpg','transparent.png','iphone_like.heic']]); wait(pg,'st',4)
    pg.locator('.res select.ptarget').nth(1).select_option('20000'); pg.wait_for_timeout(300); wait(pg,'st',4)
    res['cmp']=pg.evaluate("window.__MI.st.items.map(i=>[i.file.name,i.target||window.__MI.st.target,i.res&&i.res.blob.size,i.res&&i.res.ok])")
    with pg.expect_download() as d: pg.click('#zip')
    zp=os.path.join(OUT,'cmp.zip'); d.value.save_as(zp); z=zipfile.ZipFile(zp); res['cmp_zip']=[(n.filename,n.file_size) for n in z.infolist()]; res['report']=z.read('report.csv').decode()
    b.close()
print(json.dumps(res,indent=0))
