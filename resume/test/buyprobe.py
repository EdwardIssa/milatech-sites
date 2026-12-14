from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9333')
    pg = [x for x in b.contexts[0].pages if 'resume.milatech' in x.url][-1]
    pg.goto('https://resume.milatech.tech/?r=9', wait_until='commit'); pg.wait_for_timeout(2500)
    pg.click('#tpls button[data-t=modern]'); pg.wait_for_timeout(500); print('upsell', pg.is_visible('#upsell'))
    pg.click('#up-buy')
    for i in range(60):
        pg.wait_for_timeout(500)
        if 'stripe.com' in pg.url: break
    pg.wait_for_timeout(8000); t = pg.inner_text('body')
    print(pg.url.split('?')[0], 'Mila Resume Pro' in t, '9.00' in t)
    pg.screenshot(path=r'C:\Users\Edwar\mr-stage\shots\checkout.png')
    pg.goto('https://resume.milatech.tech/', wait_until='commit')
