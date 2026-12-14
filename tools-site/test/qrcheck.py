
import json, subprocess, sys
import numpy as np, cv2, qrcode
tests=[('hello',  'M'),('https://tools.milatech.tech/qr-code-generator','L'),('https://apps.apple.com/us/app/id6831794707','Q'),('Héllo wörld ✓ 日本語','H'),('A'*150,'M'),('x'*600,'L'),('Wi-Fi: '+'z'*1200,'M'),('1','H')]
json.dump(tests,open('/tmp/qrtests.json','w'))
js="const Q=require('/workspace/tools-site/src/qr_built.js');const t=require('/tmp/qrtests.json');console.log(JSON.stringify(t.map(x=>{const q=Q.encode(x[0],x[1]);return q?{v:q.version,m:q.mask,mod:q.modules.map(r=>r.join('')).join('')}:null;})));"
open('/tmp/qrrun.js','w').write(js)
out=json.loads(subprocess.check_output(['node','/tmp/qrrun.js']))
det=cv2.QRCodeDetector();ok=0
for (txt,lvl),o in zip(tests,out):
    n=int(len(o['mod'])**0.5);arr=np.array([int(c) for c in o['mod']],dtype=np.uint8).reshape(n,n)
    img=np.pad((1-arr)*255,4,constant_values=255).astype(np.uint8);img=np.kron(img,np.ones((6,6),dtype=np.uint8))
    val,_,_=det.detectAndDecode(img)
    # reference compare
    q=qrcode.QRCode(version=o['v'],mask_pattern=o['m'],error_correction={'L':1,'M':0,'Q':3,'H':2}[lvl],border=0,box_size=1);q.add_data(txt.encode('utf-8'),optimize=0);q.make(fit=False)
    ref=np.array(q.get_matrix(),dtype=np.uint8)
    same=(ref.shape==arr.shape and (ref==arr).all())
    print(lvl,len(txt),'v',o['v'],'refv',q.version,'decoded_ok',val==txt,'matches_ref',same)

for (txt,lvl),o in zip(tests,out):
    n=int(len(o['mod'])**0.5);arr=np.array([int(c) for c in o['mod']],dtype=np.uint8).reshape(n,n)
    q=qrcode.QRCode(version=o['v'],mask_pattern=o['m'],error_correction={'L':1,'M':0,'Q':3,'H':2}[lvl],border=0,box_size=1);q.add_data(txt.encode('utf-8'),optimize=0);q.make(fit=False)
    ref=np.array(q.get_matrix(),dtype=np.uint8);d=np.argwhere(ref!=arr)
    print(lvl,o['v'],'mask',o['m'],'diffs',len(d),d[:12].tolist())
