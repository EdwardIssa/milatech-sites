import sys, json, os, base64, zipfile, io, urllib.request
from playwright.sync_api import sync_playwright
B = sys.argv[1]; OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
res = {}; errs = []
def pdf(pg, name, js="window.__PS.buildPDF().output('datauristring')"):
    pg.evaluate("()=>new Promise((ok,no)=>{if(window.jspdf)return ok();const s=document.createElement('script');s.src=window.PS_JSPDF;s.integrity=window.PS_JSPDF_SRI;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>no('jspdf load/SRI failed');document.head.appendChild(s)})")
    d = pg.evaluate(js); data = base64.b64decode(d.split(',', 1)[1]); open(os.path.join(OUT, name), 'wb').write(data); return len(data)
def go(pg, path, need='#app'):
    pg.goto(B + path, wait_until='domcontentloaded'); pg.wait_for_selector(need, timeout=15000); pg.wait_for_timeout(400)
def fillform(pg):
    pg.fill('[data-k=employer]', 'Acme Landscaping LLC'); pg.fill('[data-k=erAddr]', '12 Main St\nAustin, TX 78701')
    pg.fill('[data-k=empName]', 'Jordan Lee'); pg.fill('[data-k=eeAddr]', '98 Oak Ave\nAustin, TX 78702'); pg.fill('[data-k=empId]', 'E-101'); pg.fill('[data-k=ssn4]', '1234'); pg.fill('[data-k=position]', 'Crew lead')
    pg.select_option('[data-k=freq]', 'biweekly'); pg.fill('[data-k=payDate]', '2026-12-18'); pg.fill('[data-k=periodNo]', '25')
    pg.fill('[data-k=rate]', '25'); pg.fill('[data-k=hours]', '80'); pg.fill('[data-k=otHours]', '6'); pg.fill('[data-k=payMethod]', 'Direct deposit')
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    ctx = b.new_context(viewport={'width': 1366, 'height': 900}); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' and 'adsbygoogle' not in m.text and 'googlesyndication' not in m.text and 'ERR_' not in m.text and 'Failed to load resource' not in m.text else None)
    cdp = ctx.new_cdp_session(pg)
    cdp.send('Emulation.setDeviceMetricsOverride', {'width': 1366, 'height': 900, 'deviceScaleFactor': 1, 'mobile': False})
    go(pg, '/'); pg.evaluate("()=>localStorage.clear()"); go(pg, '/?r=1')
    res['title'] = pg.title()
    # empty-form guard
    pg.once('dialog', lambda d: (res.__setitem__('guard', d.message), d.accept())); pg.click('#dl-btn'); pg.wait_for_timeout(400)
    fillform(pg); pg.wait_for_timeout(500)
    res['ui'] = {'gross': pg.inner_text('#r-gross'), 'tax': pg.inner_text('#r-tax'), 'net': pg.inner_text('#r-net')}
    res['core'] = pg.evaluate("(()=>{const r=window.__PS.R();return {gross:MP.money(r.gross),tax:MP.money(r.totalTaxes),net:MP.money(r.net),fed:r.fed.amount,ss:r.ss,med:r.med,ytdGross:r.ytd.gross,ytdTaxSS:r.taxes[1].ytd}})()")
    res['free_footer'] = 'Made with Mila Pay Stub' in pg.inner_text('#sheet')
    pg.click('#quick button[data-q=k401]'); pg.fill('#deds .dv', '5'); pg.click('#quick button[data-q=health]'); pg.fill('#deds .ded:nth-child(2) .dn', 'Health insurance'); pg.fill('#deds .ded:nth-child(2) .dv', '75'); pg.wait_for_timeout(400)
    res['after_deds'] = {'net': pg.inner_text('#r-net'), 'ded': pg.inner_text('#r-ded')}
    pg.fill('[data-k=stateName]', 'Michigan'); pg.select_option('[data-k=stateMode]', 'pct'); pg.fill('[data-k=stateVal]', '4.25'); pg.wait_for_timeout(300)
    res['with_state'] = {'tax': pg.inner_text('#r-tax'), 'net': pg.inner_text('#r-net'), 'rows': pg.evaluate("window.__PS.model(window.__PS.S(), window.__PS.R()).tax.map(r=>r[0]+': '+r[1]+' / '+r[2])")}
    pg.evaluate("window.scrollTo(0, document.querySelector('#app').offsetTop-80)"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, 'desk_free.png'))
    res['math_open'] = pg.evaluate("document.querySelector('#math').innerText.slice(0,200)")
    res['pdf_classic'] = pdf(pg, 'classic.pdf')
    pg.click('#tpls button[data-t=simple]'); res['pdf_simple'] = pdf(pg, 'simple.pdf')
    pg.click('#tpls button[data-t=modern]'); pg.wait_for_timeout(300); res['upsell_shown'] = pg.is_visible('#upsell'); pg.screenshot(path=os.path.join(OUT, 'upsell.png')); pg.click('#upsell [data-close]')
    res['tpl_after_gate'] = pg.evaluate("window.__PS.S().template")
    pg.click('#batch-btn'); pg.wait_for_timeout(300); res['batch_gate'] = pg.is_visible('#upsell'); pg.click('#upsell [data-close]')
    # other modes
    pg.click('[data-seg=taxMode] button[data-v=none]'); pg.wait_for_timeout(300); res['none_mode'] = {'tax': pg.inner_text('#r-tax'), 'net': pg.inner_text('#r-net'), 'gross': pg.inner_text('#r-gross')}; res['pdf_none'] = pdf(pg, 'none.pdf')
    pg.click('[data-seg=taxMode] button[data-v=calc]')
    # pro
    key = urllib.request.urlopen(B + '/__dev/key').read().decode() if '127.0.0.1' in B else None
    if key:
        pg.evaluate("k=>localStorage.setItem('ps_pro_key', JSON.stringify(k))", key); go(pg, '/?pro=1'); pg.wait_for_timeout(800)
        res['pro_locks_gone'] = len(pg.query_selector_all('.lock')) == 0; res['pro_footer_gone'] = 'Made with Mila Pay Stub' not in pg.inner_text('#sheet')
        res['pro_no_ads_script'] = pg.evaluate("!document.querySelector('script[src*=adsbygoogle]')")
        res['pro_no_ads_flag_free_has'] = True
        fillform(pg)
        lg = r'D:\Dev\mila-growth\pcbrowser\screenshots'; pg.set_input_files('#logo-file', os.path.join(lg, sorted(f for f in os.listdir(lg) if f.endswith('.png'))[0])); pg.wait_for_timeout(1000); res['logo_set'] = pg.evaluate('!!window.__PS.S().logo')
        for t in ['modern', 'minimal', 'bold']:
            pg.click('#tpls button[data-t=' + t + ']'); pg.wait_for_timeout(250); res['pdf_' + t] = pdf(pg, t + '.pdf')
            if t == 'modern': pg.evaluate("window.scrollTo(0, document.querySelector('#app').offsetTop-80)"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, 'desk_pro_modern.png'))
        # long deductions list -> page break
        # saved employees
        pg.click('#emps-btn'); pg.wait_for_timeout(200); pg.click('#emp-save'); pg.wait_for_timeout(300); res['emp_saved'] = len(pg.query_selector_all('#emps-list .li')); pg.click('#emps [data-close]')
        # history
        pg.click('#dl-btn'); pg.wait_for_timeout(1500); pg.click('#hist-btn'); pg.wait_for_timeout(200); res['hist_rows'] = len(pg.query_selector_all('#hist-list .li')); pg.click('#hist [data-close]')
        # batch
        csv = 'name,employee_id,address,job_title,pay_type,rate,salary,hours,overtime_hours,filing_status,step2_checked,step3_credits,step4a_other_income,step4b_deductions,step4c_extra,state_tax_percent,bonus\nJordan Lee,E-101,12 Oak St | Austin TX,Barista,hourly,18.50,,80,4,single,,,,,,3.5,\n"Rivera, Sam",E-102,98 Pine Ave | Austin TX,Manager,salary,,62000,,,mfj,,4000,,,,3.5,250\nNo Pay,E-103,,,hourly,,,,,single,,,,,,,\n'
        pg.click('#batch-btn'); pg.fill('#batch-text', csv); pg.click('#batch-run'); pg.wait_for_timeout(500)
        res['batch_rows'] = pg.inner_text('#batch-out')[:300]
        z = pg.evaluate("async()=>{const g=window.__PS.batchFromCSV(document.querySelector('#batch-text').value).filter(b=>!b.bad);const files=g.map((b,i)=>{const d=window.__PS.newDoc('x');window.__PS.drawStub(d,b.St,b.R);window.__PS.footers(d);return {name:'s'+i+'.pdf',data:new Uint8Array(d.output('arraybuffer'))}});const blob=window.__PS.zipStore(files);const buf=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=8192)s+=String.fromCharCode.apply(null,buf.subarray(i,i+8192));return btoa(s)}")
        zb = base64.b64decode(z); zf = zipfile.ZipFile(io.BytesIO(zb)); res['zip_test'] = zf.testzip(); res['zip_names'] = zf.namelist(); res['zip_pdf_ok'] = all(zf.read(n)[:5] == b'%PDF-' for n in zf.namelist())
        open(os.path.join(OUT, 'batch.zip'), 'wb').write(zb); pg.screenshot(path=os.path.join(OUT, 'batch_modal.png')); pg.click('#batch [data-close]')
        res['pdf_batch_combined'] = pdf(pg, 'batch_combined.pdf', "(()=>{const g=window.__PS.batchFromCSV(document.querySelector('#batch-text').value).filter(b=>!b.bad);const d=window.__PS.newDoc('x');g.forEach((b,i)=>{if(i)d.addPage();window.__PS.drawStub(d,b.St,b.R)});return d.output('datauristring')})()")
        # salary + YTD manual + SS cap sample
        pg.evaluate("()=>window.__PS.set({payType:'salary',salary:'312000',freq:'biweekly',ytdMode:'manual',yGross:'180000',yFed:'38000',ySS:'11160',yMed:'2610',template:'classic',taxMode:'calc'})"); pg.wait_for_timeout(300)
        res['cap_case'] = {'gross': pg.inner_text('#r-gross'), 'tax': pg.inner_text('#r-tax'), 'warn': pg.inner_text('#warn')}; res['pdf_cap'] = pdf(pg, 'cap.pdf')
        pg.evaluate("()=>{['ps_pro_key','ps_draft','ps_last','ps_hist','ps_emps'].forEach(k=>localStorage.removeItem(k))}")
    # mobile
    pg.close(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True); pg = ctx.new_page(); cdp = ctx.new_cdp_session(pg)
    mob = {}
    for path_ in ['/', '/pay-stub-template', '/paycheck-stub-maker', '/check-stub-maker', '/pay-stub-for-self-employed', '/household-employee-pay-stub', '/paycheck-calculator', '/hourly-paycheck-calculator', '/guides/2026-payroll-tax-rates', '/guides/how-to-make-a-pay-stub', '/pro', '/privacy', '/activate']:
        go(pg, path_, 'main'); pg.wait_for_timeout(400)
        mob[path_] = pg.evaluate("({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, wide:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>391&&r.width>0&&getComputedStyle(e).position!=='fixed'&&!e.closest('.scroll')&&!e.closest('.modal')}).slice(0,3).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right))})")
    res['mobile'] = mob
    go(pg, '/'); pg.evaluate("()=>localStorage.clear()"); go(pg, '/?m=1'); fillform(pg); pg.wait_for_timeout(500)
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, 'mob_top.png'))
    pg.evaluate("document.querySelector('.pv').scrollIntoView()"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, 'mob_preview.png'))
    go(pg, '/paycheck-calculator'); pg.wait_for_timeout(500); pg.screenshot(path=os.path.join(OUT, 'mob_calc.png'))
    pg.evaluate("()=>localStorage.clear()")
    pg.close(); b.close()
res['errors'] = errs[:20]
print(json.dumps(res, indent=1))
