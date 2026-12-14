# python test/e2e_tools.py <base_url> <outdir>  -- real-file run of both tools in a private headless Chrome on the PC (the shared 9333 browser throttles Web Workers)
import sys, os, json, base64, time
from playwright.sync_api import sync_playwright
B = sys.argv[1].rstrip('/'); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'samples')
ext = lambda p: (p + '.html') if B.startswith('http://127') and p != '/' else p
res = {'errors': []}
def wait_done(pg, key, n, timeout=300):
    t0 = time.time()
    while time.time() - t0 < timeout:
        d = pg.evaluate("k=>{const s=window.__MI&&window.__MI[k];return s?s.items.filter(x=>x.res||x.err).length:-1}", key)
        if d >= n and not pg.evaluate("k=>window.__MI[k].busy", key): return round(time.time() - t0, 1)
        pg.wait_for_timeout(300)
    raise Exception('timeout waiting for %s' % key)
def nav(pg, url):
    pg.goto(url, wait_until='load'); return
    pg.evaluate('u=>{location.href=u}', url)
    for i in range(120):
        pg.wait_for_timeout(500)
        try:
            h, rs = pg.evaluate('[location.href, document.readyState]')
            if h.split('?')[0] == url.split('?')[0] and rs != 'loading' and pg.query_selector('#app'): return
        except Exception: pass
    raise Exception('nav timeout ' + url)
INFO = "k=>Promise.all(window.__MI[k].items.map(async it=>{if(it.err)return{name:it.file.name,err:it.err};const r=it.res;let ok2=false;try{const b=await createImageBitmap(r.blob);ok2=b.width===r.w&&b.height===r.h}catch(e){}return{name:it.file.name,inB:it.file.size,outB:r.blob.size,type:r.blob.type,w:r.w,h:r.h,q:r.q,ok:r.ok,orig:!!r.original,decodes:ok2,target:it.target}}))"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    ctx = b.new_context(accept_downloads=True); pg = ctx.new_page()
    pg.on('pageerror', lambda e: res['errors'].append(str(e)))
    pg.on('console', lambda m: res['errors'].append('console: ' + m.text) if m.type == 'error' and 'adsbygoogle' not in m.text and 'googlesyndication' not in m.text else None)
    pg.set_viewport_size({'width': 1280, 'height': 900})
    nav(pg, B + '/'); pg.evaluate("localStorage.removeItem('mi_pro_key')")
    # ---- HEIC -> JPG (free, 5 files)
    nav(pg, B + '/?t=' + str(time.time()))
    files = [os.path.join(S, f) for f in ['example.heic', 'iphone_like.heic', 'portrait.heic', 'rotated.heic', 'photo_4032.jpg']]
    pg.set_input_files('#file', files)
    res['heic_jpg_secs'] = wait_done(pg, 'hs', 5)
    res['heic_jpg'] = pg.evaluate(INFO, 'hs')
    res['heic_lib_loaded'] = pg.evaluate("!!window.HeicTo")
    pg.screenshot(path=os.path.join(OUT, 'heic_jpg.png'), full_page=False)
    # free limit: 7 files -> 5 + upsell
    pg.set_input_files('#file', files + [os.path.join(S, 'screenshot.png'), os.path.join(S, 'transparent.png')])
    pg.wait_for_timeout(500); res['free_limit_upsell'] = pg.is_visible('#upsell'); res['free_limit_count'] = pg.evaluate("window.__MI.hs.items.length")
    pg.click('#upsell .mx'); wait_done(pg, 'hs', 5)
    # PNG
    pg.click('#fmts button[data-f="image/png"]'); wait_done(pg, 'hs', 5); res['heic_png'] = pg.evaluate(INFO, 'hs')[:2]
    # PDF
    pg.click('#fmts button[data-f="application/pdf"]'); wait_done(pg, 'hs', 5)
    d = pg.evaluate("async()=>{const b=await window.__MI.buildPdf();const a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s)}")
    open(os.path.join(OUT, 'heic.pdf'), 'wb').write(base64.b64decode(d)); res['pdf_bytes'] = len(base64.b64decode(d))
    res['pdf_button'] = pg.inner_text('#all')
    # WebP locked for free
    pg.click('#fmts button[data-f="image/webp"]'); pg.wait_for_timeout(300); res['webp_locked'] = pg.is_visible('#upsell'); pg.click('#upsell .mx')
    # ---- compress to target
    nav(pg, B + ext('/compress-image-to-200kb'))
    res['cmp_default_chip'] = pg.inner_text('#targets button.on')
    out = []
    for f in ['photo_4032.jpg', 'alps_big.jpg', 'screenshot.png', 'transparent.png', 'iphone_like.heic', 'dog_portrait.jpg']:
        for t in [20000, 50000, 100000, 200000, 500000, 1000000]:
            pg.click('#targets button[data-t="%d"]' % t)
            pg.set_input_files('#file', os.path.join(S, f))
            secs = wait_done(pg, 'st', 1)
            i = pg.evaluate(INFO, 'st')[0]; i['t'] = t; i['secs'] = secs; i['under'] = i.get('outB', 1e12) <= t
            out.append(i)
    res['compress'] = out
    # webp + custom 150 KB
    pg.select_option('#fmt', 'image/webp'); pg.click('#targets button[data-t="custom"]'); pg.fill('#cval', '150'); pg.dispatch_event('#cval', 'change')
    pg.set_input_files('#file', os.path.join(S, 'transparent.png')); wait_done(pg, 'st', 1)
    w = pg.evaluate(INFO, 'st')[0]; w['under'] = w['outB'] <= 150000; res['webp_custom150'] = w
    pg.select_option('#fmt', 'image/jpeg')
    pg.set_input_files('#file', [os.path.join(S, 'photo_4032.jpg'), os.path.join(S, 'dog_portrait.jpg')]); pg.wait_for_timeout(400)
    res['cmp_batch_upsell'] = pg.is_visible('#upsell'); res['cmp_batch_count'] = pg.evaluate("window.__MI.st.items.length")
    pg.screenshot(path=os.path.join(OUT, 'compress.png'))
    b.close()
bad = [c for c in res['compress'] if not c.get('under') or not c.get('decodes')]
res['compress_summary'] = '%d runs, %d not under/decoding' % (len(res['compress']), len(bad))
json.dump(res, open(os.path.join(OUT, 'e2e_tools.json'), 'w'), indent=1)
print(json.dumps({k: v for k, v in res.items() if k != 'compress'}, indent=0)[:6000])
for c in res['compress']: print(c['name'], c['t'], c.get('outB'), c.get('w'), c.get('h'), c.get('q'), 'OK' if c.get('under') and c.get('decodes') else 'BAD', c.get('orig'), c.get('secs'))
