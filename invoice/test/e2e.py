import sys, json, time, os, base64
from playwright.sync_api import sync_playwright
SID = sys.argv[1]; OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
B = 'https://invoice.milatech.tech'
res = {}; errs = []
def nav(pg, url, need=None):
    pg.evaluate("u=>{location.href=u}", url)
    for i in range(60):
        pg.wait_for_timeout(500)
        try:
            h, rs = pg.evaluate("[location.href, document.readyState]")
            if h.startswith(url.split('?')[0][:40]) and rs != 'loading' and (need is None or pg.query_selector(need)): return
        except Exception: pass
    raise Exception('nav timeout ' + url)
def pdf(pg, name):
    pg.evaluate("()=>new Promise((ok,no)=>{if(window.jspdf)return ok();const s=document.createElement('script');s.src=window.MI_JSPDF;s.integrity=window.MI_JSPDF_SRI;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>no('jspdf load/SRI failed');document.head.appendChild(s)})")
    d = pg.evaluate("window.__MI.buildPDF().output('datauristring')")
    data = base64.b64decode(d.split(',', 1)[1]); open(os.path.join(OUT, name), 'wb').write(data); return len(data)
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333')
    pg = [x for x in b.contexts[0].pages if 'invoice.milatech' in x.url][-1]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    cdp = pg.context.new_cdp_session(pg)
    cdp.send('Network.clearBrowserCache')
    cdp.send('Emulation.setDeviceMetricsOverride', {'width': 1366, 'height': 900, 'deviceScaleFactor': 1, 'mobile': False})
    nav(pg, B + '/', '#app')
    pg.evaluate("()=>{['mi_pro_key','mi_draft','mi_last','mi_hist','mi_clients','mi_next_Invoice','mi_next_Receipt'].forEach(k=>localStorage.removeItem(k))}")
    nav(pg, B + '/?r=1', '#app'); pg.wait_for_timeout(800)
    pg.fill('#f-from', 'Acme Design Studio\n12 Main St\nAustin, TX 78701\nhello@acme.test')
    pg.fill('#f-to', 'Globex Corp\n500 Market St\nSan Francisco, CA')
    pg.fill('#items .d', 'Website redesign'); pg.fill('#items .q', '2'); pg.fill('#items .r', '1250')
    pg.click('#add-item'); ds = pg.query_selector_all('#items .item')
    ds[1].query_selector('.d').fill('Hosting (12 months)'); ds[1].query_selector('.q').fill('1'); ds[1].query_selector('.r').fill('99.99')
    pg.fill('#f-disc', '10'); pg.fill('#f-taxRate', '8.25'); pg.fill('#f-paid', '500'); pg.fill('#f-notes', 'Thank you for your business!'); pg.fill('#f-terms', 'Payment due within 14 days by bank transfer.')
    pg.wait_for_timeout(500)
    res['totals'] = [pg.inner_text('#t-sub'), pg.inner_text('#t-total'), pg.inner_text('#t-bal')]
    res['free_footer'] = 'Made with Mila Invoice' in pg.inner_text('#sheet')
    pg.evaluate("window.scrollTo(0, document.querySelector('#app').offsetTop-80)"); pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(OUT, 'desk_free.png'))
    res['free_pdf'] = pdf(pg, 'free.pdf')
    pg.click('#tpls button[data-t=modern]'); pg.wait_for_timeout(300); res['upsell_shown'] = pg.is_visible('#upsell')
    pg.screenshot(path=os.path.join(OUT, 'upsell.png'))
    pg.click('#up-buy')
    for i in range(40):
        pg.wait_for_timeout(500)
        if 'stripe.com' in pg.url: break
    pg.wait_for_timeout(7000)
    res['checkout_url'] = pg.url.split('?')[0]; txt = pg.inner_text('body'); res['checkout_has_price'] = '9.00' in txt; res['checkout_has_name'] = 'Mila Invoice Pro' in txt
    pg.screenshot(path=os.path.join(OUT, 'checkout.png'))
    nav(pg, B + '/success?session_id=' + SID, '#s-st')
    for i in range(30):
        pg.wait_for_timeout(500)
        if pg.is_visible('#s-k'): break
    res['success_text'] = pg.inner_text('#s-st')
    nav(pg, B + '/?r=2', '#app'); pg.wait_for_timeout(1200)
    res['pro_footer_gone'] = 'Made with Mila Invoice' not in pg.inner_text('#sheet'); res['locks_gone'] = len(pg.query_selector_all('.lock')) == 0
    lg=r'D:\Dev\mila-growth\pcbrowser\screenshots'; pg.set_input_files('#logo-file', os.path.join(lg, sorted(f for f in os.listdir(lg) if f.endswith('.png'))[0])); pg.wait_for_timeout(1000); res['logo_set'] = pg.evaluate('!!window.__MI.S().logo')
    pg.click('#tpls button[data-t=modern]'); pg.evaluate("()=>{const c=document.querySelector('#f-color');c.value='#0f766e';c.dispatchEvent(new Event('input'))}")
    pg.wait_for_timeout(400); pg.evaluate("window.scrollTo(0, document.querySelector('#app').offsetTop-80)"); pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(OUT, 'desk_pro_modern.png'))
    res['pro_pdf'] = pdf(pg, 'pro.pdf')
    pg.evaluate("()=>{const s=window.__MI.S();}")
    pg.click('#print-btn') if False else None
    nav(pg, B + '/pro', 'main'); res['pro_state'] = pg.inner_text('[data-pro-state]')
    # mobile, free receipt
    pg.evaluate("()=>{['mi_pro_key','mi_draft','mi_hist','mi_last'].forEach(k=>localStorage.removeItem(k))}")
    cdp.send('Emulation.setDeviceMetricsOverride', {'width': 390, 'height': 844, 'deviceScaleFactor': 2, 'mobile': True})
    nav(pg, B + '/receipt-generator', '#app'); pg.wait_for_timeout(800)
    pg.fill('#f-from', 'Jane Tutoring\njane@tutor.test'); pg.fill('#f-to', 'Sam Lee'); pg.fill('#items .d', 'Math tutoring, 4 sessions'); pg.fill('#items .q', '4'); pg.fill('#items .r', '45')
    pg.wait_for_timeout(400); res['receipt_paid'] = 'PAID' in pg.inner_text('#sheet'); res['receipt_bal'] = pg.inner_text('#t-bal')
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, 'mob_top.png'))
    pg.evaluate("document.querySelector('.pv').scrollIntoView()"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, 'mob_preview.png'))
    res['receipt_pdf'] = pdf(pg, 'receipt.pdf')
    nav(pg, B + '/pro', 'main'); pg.wait_for_timeout(500); pg.screenshot(path=os.path.join(OUT, 'mob_pro.png'), full_page=True)
    pg.evaluate("()=>{['mi_pro_key','mi_draft','mi_hist','mi_last','mi_clients','mi_next_Invoice','mi_next_Receipt'].forEach(k=>localStorage.removeItem(k))}")
    cdp.send('Emulation.clearDeviceMetricsOverride')
res['errors'] = errs[:20]
print(json.dumps(res, indent=1))
