# python test/webhook_live.py  -- signed live webhook checks against images.milatech.tech (secret read from secrets file, never printed)
import json, time, hmac, hashlib, urllib.request, sys, random, string
B='https://passport.milatech.tech'; SEC=open(r'D:\Dev\mila-growth\secrets\mila-passport_whsec.txt').read().strip()
PL='plink_1UmX16B5inixwIAVlmJ6lt06'
rid=''.join(random.choice(string.ascii_letters+string.digits) for _ in range(24))
SID='cs_test_mpTEST'+rid; PI='pi_mpTEST'+rid
def req(path, body=None, sig=None, method=None):
    h={'content-type':'application/json','user-agent':'MilaPassportTest/1.0'}
    if sig: h['stripe-signature']=sig
    r=urllib.request.Request(B+path, data=body.encode() if body is not None else None, headers=h, method=method or ('POST' if body is not None else 'GET'))
    try:
        with urllib.request.urlopen(r, timeout=20) as x: return x.status, x.read().decode()[:300]
    except urllib.error.HTTPError as e: return e.code, e.read().decode()[:300]
def signed(ev):
    body=json.dumps(ev); t=str(int(time.time())); s=hmac.new(SEC.encode(), (t+'.'+body).encode(), hashlib.sha256).hexdigest(); return body, 't=%s,v1=%s'%(t,s)
out={}
ev={'id':'evt_mpTEST'+rid,'type':'checkout.session.completed','livemode':False,'data':{'object':{'id':SID,'payment_link':PL,'payment_status':'paid','payment_intent':PI,'amount_total':900,'currency':'usd','customer_details':{'email':'test@milatech.tech'}}}}
body,sig=signed(ev)
out['bad_sig']=req('/api/stripe-webhook', body, 't=1,v1=00')[0]
other=json.loads(body); other['data']['object']['payment_link']='plink_other'; ob,os_=signed(other); out['other_product']=req('/api/stripe-webhook', ob, os_)
out['paid']=req('/api/stripe-webhook', body, sig)
out['replay']=req('/api/stripe-webhook', body, sig)[0]
st,v=req('/api/verify?session_id='+SID); out['verify']=st; key=json.loads(v).get('key') if st==200 else None
out['key_format']=bool(key and key.startswith('MILA-'))
out['license_valid']=req('/api/license?key='+key)[1] if key else None
if key: open(r'D:\Dev\mila-growth\passport\test\_testkey.txt','w').write(key)
out['session']=SID
if '--refund' in sys.argv:
    rb,rs=signed({'id':'evt_mpTESTr'+rid,'type':'charge.refunded','livemode':False,'data':{'object':{'id':'ch_mpTEST'+rid,'refunded':True,'payment_intent':PI}}})
    out['refund']=req('/api/stripe-webhook', rb, rs)[0]
    out['license_after_refund']=req('/api/license?key='+key)[1]
out['get_webhook']=req('/api/stripe-webhook')[0]
out['buy']=None
print(json.dumps(out, indent=0))

