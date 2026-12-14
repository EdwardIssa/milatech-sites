
import json, subprocess, random, numpy as np, cv2
random.seed(5);tests=[]
al='abcdefghijklmnopqrstuvwxyz0123456789 /:.-_?=&%é'
for i in range(80):
    L=random.choice([1,10,30,60,100,130,180,250,400,800]);tests.append((''.join(random.choice(al) for _ in range(L)),random.choice('LMQH')))
json.dump(tests,open('/tmp/qrtests.json','w'))
out=json.loads(subprocess.check_output(['node','/tmp/qrrun.js']))
det=cv2.QRCodeDetector();bad=0;vs=set()
for (txt,lvl),o in zip(tests,out):
    if o is None: print('none',len(txt),lvl);continue
    n=int(len(o['mod'])**0.5);arr=np.array([int(c) for c in o['mod']],dtype=np.uint8).reshape(n,n)
    img=np.kron(np.pad((1-arr)*255,4,constant_values=255).astype(np.uint8),np.ones((6,6),dtype=np.uint8))
    val,_,_=det.detectAndDecode(img);vs.add(o['v'])
    if val!=txt: bad+=1;print('FAIL',len(txt),lvl,o['v'])
print('tested',len(tests),'bad',bad,'versions',sorted(vs))

import qrcode
for (txt,lvl),o in zip(tests,out):
    n=int(len(o['mod'])**0.5);arr=np.array([int(c) for c in o['mod']],dtype=np.uint8).reshape(n,n)
    q=qrcode.QRCode(version=o['v'],mask_pattern=o['m'],error_correction={'L':1,'M':0,'Q':3,'H':2}[lvl],border=0,box_size=1);q.add_data(txt.encode('utf-8'),optimize=0);q.make(fit=False)
    ref=np.array(q.get_matrix(),dtype=np.uint8);d=np.argwhere(ref!=arr)
    if len(d): print('DIFF',len(txt),lvl,'v',o['v'],len(d),d[:6].tolist())
