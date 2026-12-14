import sys,os,json,base64,io
from playwright.sync_api import sync_playwright
BASE=sys.argv[1]; OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True); FD=r'D:\Dev\mila-growth\passport\test\faces\\'
res={'errors':[]}
def wait_ready(pg): pg.wait_for_function("window.__pp && window.__pp.S.people.length>0 && !window.__pp.S.busy",timeout=240000); pg.wait_for_timeout(900)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    # desktop free
    d=b.new_context(viewport={'width':1280,'height':1000}); pg=d.new_page(); pg.on('pageerror',lambda e:res['errors'].append(str(e)[:200]))
    pg.goto(BASE+'/us-passport-photo',wait_until='load'); pg.screenshot(path=OUT+'/d_empty.png')
    pg.set_input_files('#file',FD+'helms.jpg'); wait_ready(pg)
    pg.screenshot(path=OUT+'/d_loaded.png',full_page=False)
    res['ads_free']=pg.evaluate("[...document.scripts].some(s=>s.src.includes('adsbygoogle.js?client=ca-pub-3173775162505932'))")
    res['sheet_info']=pg.inner_text('#sheetinfo'); res['checks']=pg.inner_text('#checks')
    # whiten on dark bg should refuse
    pg.click('#bgs button[data-bg=whiten]'); pg.wait_for_timeout(2500); res['whiten_dark_note']=pg.inner_text('#bgnote'); res['bg_after_refuse']=pg.evaluate("window.__pp.S.bg")
    # replace as free -> upsell
    pg.click('#bgs button[data-bg=replace]'); pg.wait_for_timeout(300); res['upsell_open']=not pg.evaluate("document.getElementById('upsell').hidden"); pg.keyboard.press('Escape')
    # extra sheet -> upsell, stays 4x6
    pg.select_option('#sheetsel','a4'); pg.wait_for_timeout(300); res['sheet_after']=pg.evaluate("window.__pp.S.sheet"); res['upsell_sheet']=not pg.evaluate("document.getElementById('upsell').hidden"); pg.keyboard.press('Escape')
    # whiten on light bg (helmet photo with white studio background)
    pg.set_input_files('#file',FD+'barron.jpg'); wait_ready(pg)
    res['barron_face']=pg.evaluate("!!window.__pp.S.people[0].face")
    pg.click('#bgs button[data-bg=whiten]'); pg.wait_for_timeout(3000); res['whiten_light_note']=pg.inner_text('#bgnote'); res['bg_after_light']=pg.evaluate("window.__pp.S.bg")
    pg.screenshot(path=OUT+'/d_whiten.png')
    # sheet download (free)
    with pg.expect_download() as dl: pg.click('#dlsheet')
    path=OUT+'/sheet_us.jpg'; dl.value.save_as(path)
    # digital download
    try:
        with pg.expect_download(timeout=20000) as dl2: pg.click('#dl')
        dl2.value.save_as(OUT+'/photo_us.jpg')
    except Exception as e: res['dl_fail']=pg.inner_text('#msg')+' | bg='+pg.evaluate('window.__pp.S.bg')
    # pro context
    pr=b.new_context(viewport={'width':1280,'height':1000}); pr.add_init_script("localStorage.setItem('pp_pro_key', JSON.stringify('MILA-TEST'))"); q=pr.new_page(); q.on('pageerror',lambda e:res['errors'].append(str(e)[:200]))
    q.goto(BASE+'/uk-passport-photo',wait_until='load'); q.wait_for_timeout(800)
    res['pro_class']=q.evaluate("document.documentElement.classList.contains('is-pro')"); res['pro_ins']=q.evaluate("document.querySelectorAll('ins.adsbygoogle').length"); res['pro_ads_script']=q.evaluate("[...document.scripts].some(s=>s.src.includes('googlesyndication'))")
    q.set_input_files('#file',FD+'rubio.jpg'); wait_ready(q)
    q.click('#bgs button[data-bg=replace]'); q.wait_for_timeout(4000); res['replace_note']=q.inner_text('#bgnote'); q.screenshot(path=OUT+'/p_replace.png')
    q.evaluate("window.__pp.S.bg"); 
    # add person (pro) and make A4 sheet 600 dpi
    q.set_input_files('#file-add',FD+'jemison.jpg'); q.wait_for_function("window.__pp.S.people.length===2 && !window.__pp.S.busy",timeout=120000); q.wait_for_timeout(600)
    q.select_option('#sheetsel','a4'); q.select_option('#dpi','600'); q.wait_for_timeout(1200)
    with q.expect_download() as dl3: q.click('#dlsheet')
    dl3.value.save_as(OUT+'/sheet_a4_family.jpg'); res['pro_people']=q.evaluate("window.__pp.S.people.length"); q.screenshot(path=OUT+'/p_family.png',full_page=True)
    with q.expect_download() as dl4: q.click('#dlhi')
    dl4.value.save_as(OUT+'/photo_uk_600dpi.jpg')
    # mobile
    m=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
    mp=m.new_page(); mp.on('pageerror',lambda e:res['errors'].append(str(e)[:200]))
    for path_ in ['/','/us-passport-photo','/passport-photo-size-guide','/pro','/uk-passport-photo','/canada-passport-photo']:
        mp.goto(BASE+path_,wait_until='load'); mp.wait_for_timeout(700); res['overflow'+path_]=mp.evaluate("document.documentElement.scrollWidth>window.innerWidth+1")
    mp.goto(BASE+'/us-passport-photo',wait_until='load'); mp.set_input_files('#file',FD+'chilton.jpg'); wait_ready(mp); mp.screenshot(path=OUT+'/m_loaded.png',full_page=True); res['overflow_loaded']=mp.evaluate("document.documentElement.scrollWidth>window.innerWidth+1")
    b.close()
print(json.dumps(res,indent=1))
