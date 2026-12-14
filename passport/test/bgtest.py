import sys,os,base64,io,json
from playwright.sync_api import sync_playwright
from PIL import Image
OUT=r'D:\Dev\mila-growth\passport\test\out_bg'; os.makedirs(OUT,exist_ok=True); FD=r'D:\Dev\mila-growth\passport\test\faces\\'
faces=sys.argv[2:] or ['helms','jemison','rubio','chilton','kelly','aunon']
mode=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True); c=b.new_context(viewport={'width':1280,'height':1000}); c.add_init_script("localStorage.setItem('pp_pro_key', JSON.stringify('MILA-TEST'))"); pg=c.new_page()
    pg.goto('http://127.0.0.1:8792/us-passport-photo',wait_until='load')
    for f in faces:
        pg.set_input_files('#file',FD+f+'.jpg'); pg.wait_for_function("window.__pp.S.people.length>0 && !window.__pp.S.busy",timeout=240000); pg.wait_for_timeout(500)
        pg.evaluate("m=>window.__pp.setBg(m)",mode)
        d=pg.evaluate("async()=>{const r=await window.__pp.digital(false);const u=r.enc.u8;let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return {b64:btoa(s),note:r.note}}")
        open(os.path.join(OUT,f+'_'+mode+'.jpg'),'wb').write(base64.b64decode(d['b64'])); print(f,d['note'])
    b.close()
ims=[Image.open(os.path.join(OUT,f+'_'+mode+'.jpg')) for f in faces]
W=Image.new('RGB',(600*3,600*((len(ims)+2)//3)),'white')
for i,im in enumerate(ims): W.paste(im,((i%3)*600,(i//3)*600))
W.save(r'C:\Users\Edwar\mila-tmp\bg_'+mode+'.png')
