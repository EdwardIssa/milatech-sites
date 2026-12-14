# python test/live_checks.py <outdir>  -- live: checkout page loads (no purchase), activation with test key, mobile layout
import os, sys, json, time
from playwright.sync_api import sync_playwright
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); B='https://images.milatech.tech'
KEY=open(r'D:\Dev\mila-growth\image\test\_testkey.txt').read().strip()
res={'errors':[]}
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    m=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
    pg=m.new_page(); pg.on('pageerror',lambda e:res['errors'].append(str(e)))
    for path in ['/','/heic-to-pdf','/compress-image-to-50kb','/pro']:
        pg.goto(B+path,wait_until='load'); pg.wait_for_timeout(1200)
        res['overflow'+path]=pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+1")
        pg.screenshot(path=os.path.join(OUT,'m'+path.replace('/','_')+'.png'))
    res['ads_script_free']=pg.evaluate("[...document.scripts].some(s=>s.src.includes('googlesyndication'))")
    pg.goto(B+'/',wait_until='load'); res['ads_script_home']=pg.evaluate("[...document.scripts].some(s=>s.src.includes('adsbygoogle.js?client=ca-pub-3173775162505932'))"); res['ins_home']=pg.evaluate("document.querySelectorAll('ins.adsbygoogle').length")
    d=b.new_context(viewport={'width':1280,'height':900}); q=d.new_page()
    q.goto(B+'/pro',wait_until='load'); q.click('a[href="/buy"] >> nth=0')
    for i in range(60):
        q.wait_for_timeout(500)
        if 'checkout.stripe.com' in q.url or 'buy.stripe.com' in q.url: break
    q.wait_for_timeout(8000)
    t=q.inner_text('body'); res['checkout_host']=q.url.split('/')[2]; res['checkout_name']='Mila Image Pro' in t; res['checkout_price']='9.00' in t
    q.screenshot(path=os.path.join(OUT,'checkout.png'))
    q.goto(B+'/activate',wait_until='load'); q.evaluate("k=>miAct(k)",KEY); q.wait_for_timeout(2500); res['activate']=q.inner_text('#act-msg')
    q.goto(B+'/compress-image',wait_until='load'); q.wait_for_timeout(2000)
    res['pro_ins']=q.evaluate("document.querySelectorAll('ins.adsbygoogle').length"); res['pro_ads_script']=q.evaluate("[...document.scripts].some(s=>s.src.includes('googlesyndication'))"); res['pro_class']=q.evaluate("document.documentElement.classList.contains('is-pro')")
    q.goto(B+'/success?session_id=cs_test_bogus1234567890',wait_until='load'); q.wait_for_timeout(2500); res['success_bogus']=q.inner_text('#s-st')[:80]
    b.close()
print(json.dumps(res,indent=0))
