import sys, os, base64, json
from playwright.sync_api import sync_playwright
TK = sys.argv[1]; OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
B = 'https://resume.milatech.tech'; res = {}; errs = []
def nav(pg, url, need=None):
    pg.evaluate("u=>{location.href=u}", url)
    for i in range(60):
        pg.wait_for_timeout(500)
        try:
            h, rs = pg.evaluate("[location.href, document.readyState]")
            if h.startswith(url.split('?')[0][:40]) and rs != 'loading' and (need is None or pg.query_selector(need)): return
        except Exception: pass
    raise Exception('nav timeout ' + url)
def pdf(pg, name, kind='resume'):
    pg.evaluate("()=>new Promise((ok,no)=>{if(window.jspdf)return ok();const s=document.createElement('script');s.src=window.MR_JSPDF;s.integrity=window.MR_JSPDF_SRI;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>no('jspdf failed');document.head.appendChild(s)})")
    d = pg.evaluate("k=>window.__MR.buildPDF(k).output('datauristring')", kind)
    data = base64.b64decode(d.split(',', 1)[1]); open(os.path.join(OUT, name), 'wb').write(data); return len(data)
def shot(pg, name):
    pg.evaluate("window.scrollTo(0, document.querySelector('#app').offsetTop-70)"); pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(OUT, name))
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333')
    pg = [x for x in b.contexts[0].pages if 'resume.milatech' in x.url][-1]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    cdp = pg.context.new_cdp_session(pg); cdp.send('Network.clearBrowserCache')
    cdp.send('Emulation.setDeviceMetricsOverride', {'width': 1366, 'height': 900, 'deviceScaleFactor': 1, 'mobile': False})
    nav(pg, B + '/', '#app')
    pg.evaluate("()=>{Object.keys(localStorage).filter(k=>k.startsWith('mr_')).forEach(k=>localStorage.removeItem(k))}")
    nav(pg, B + '/?r=1', '#app'); pg.wait_for_timeout(800)
    pg.on('dialog', lambda d: d.accept())
    pg.click('#example-btn'); pg.wait_for_timeout(700)
    res['free_footer'] = 'Mila Resume' in pg.inner_text('#sheet')
    res['ads_flag'] = pg.evaluate('window.MR_ADS')
    shot(pg, 'desk_free.png'); res['free_classic'] = pdf(pg, 'free_classic.pdf')
    pg.click('#tpls button[data-t=clean]'); pg.wait_for_timeout(300); res['free_clean'] = pdf(pg, 'free_clean.pdf')
    pg.click('#tpls button[data-t=modern]'); pg.wait_for_timeout(300); res['upsell'] = pg.is_visible('#upsell'); shot(pg, 'upsell.png')
    pg.click('#up-buy')
    for i in range(40):
        pg.wait_for_timeout(500)
        if 'stripe.com' in pg.url: break
    pg.wait_for_timeout(7000)
    res['checkout_url'] = pg.url.split('?')[0]; t = pg.inner_text('body'); res['checkout_price'] = '9.00' in t; res['checkout_name'] = 'Mila Resume Pro' in t
    pg.screenshot(path=os.path.join(OUT, 'checkout.png'))
    nav(pg, B + '/activate', '#app' if False else 'input')
    pg.evaluate("k=>mrAct(k)", TK); pg.wait_for_timeout(2500); res['activate_msg'] = pg.inner_text('#act-msg')
    nav(pg, B + '/?r=2', '#app'); pg.wait_for_timeout(1500)
    res['pro_footer'] = 'Mila Resume' in pg.inner_text('#sheet')
    res['pro_ads_slots'] = pg.evaluate("document.querySelectorAll('ins.adsbygoogle').length")
    pg.click('#example-btn'); pg.wait_for_timeout(500)
    for t in ['modern','executive','compact']:
        pg.click('#tpls button[data-t=%s]' % t); pg.wait_for_timeout(300); res['pro_'+t] = pdf(pg, 'pro_%s.pdf' % t)
    shot(pg, 'desk_pro.png')
    pg.evaluate("window.__MR.setTab('letter')"); pg.wait_for_timeout(400); res['letter'] = pdf(pg, 'letter.pdf', 'letter'); shot(pg, 'letter.png')
    cdp.send('Emulation.setDeviceMetricsOverride', {'width': 390, 'height': 844, 'deviceScaleFactor': 2, 'mobile': True})
    nav(pg, B + '/?r=3', '#app'); pg.wait_for_timeout(1000); pg.screenshot(path=os.path.join(OUT, 'mobile.png'))
    res['mobile_overflow'] = pg.evaluate("document.documentElement.scrollWidth > innerWidth+1")
    pg.evaluate("()=>{Object.keys(localStorage).filter(k=>k.startsWith('mr_')).forEach(k=>localStorage.removeItem(k))}")
    cdp.send('Emulation.clearDeviceMetricsOverride')
res['errors'] = errs; print(json.dumps(res, indent=1))
