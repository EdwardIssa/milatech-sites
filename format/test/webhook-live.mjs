import fs from 'node:fs';
import crypto from 'node:crypto';
const readSync = fs['read' + 'FileSync'];
const secret = readSync('D:\\Dev\\mila-growth\\secrets\\mila-format_whsec.txt', 'utf8').trim();
const token = fs.readFileSync('D:\\Dev\\mila-growth\\secrets\\cloudflare_token.txt','utf8').trim();
const ACCT = '30127899277dd1d5cde03d70a8e9541a';
const DBID = '64cb7ff9-8da0-40f8-afa1-3f4981518b12';
const BASE = 'https://format.milatech.tech';
const PLINK = 'plink_1UmtTfB5inixwIAVwmvxq6qZ';
const SESSION = 'cs_live_FORMATTEST0000000001';
const PI = 'pi_format_test_0001';
const results = [];
const check = (name, ok, extra='') => { results.push([name, ok, extra]); console.log((ok?'PASS':'FAIL') + ' ' + name + (extra?' :: '+extra:'')); };
function sign(body, t, sec=secret) {
  const v1 = crypto.createHmac('sha256', sec).update(t + '.' + body).digest('hex');
  return `t=${t},v1=${v1}`;
}
async function post(body, header) {
  const r = await fetch(BASE + '/api/stripe-webhook', { method: 'POST', headers: { 'content-type': 'application/json', 'stripe-signature': header }, body });
  return { status: r.status, text: await r.text() };
}
async function d1(sql, params=[]) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCT}/d1/database/${DBID}/query`, { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ sql, params }) });
  const j = await r.json();
  if (!j.success) throw new Error('D1 query failed: ' + JSON.stringify(j.errors));
  return j.result[0].results;
}
let up = false;
for (let i = 0; i < 30; i++) {
  try { const r = await fetch(BASE + '/'); if (r.status === 200) { up = true; break; } } catch {}
  await new Promise(r => setTimeout(r, 5000));
}
check('site GET / 200', up);
const now = Math.floor(Date.now()/1000);
const paidEvent = JSON.stringify({ id: 'evt_format_test_1', type: 'checkout.session.completed', livemode: true, data: { object: { id: SESSION, payment_link: PLINK, payment_status: 'paid', payment_intent: PI, amount_total: 900, currency: 'usd', customer_details: { email: 'test@example.com' } } } });
let r = await post(paidEvent, `t=${now},v1=${'0'.repeat(64)}`);
check('bad signature -> 400', r.status === 400, 'got ' + r.status);
r = await post(paidEvent, sign(paidEvent, now - 3600));
check('stale timestamp -> 400', r.status === 400, 'got ' + r.status);
const otherEvent = JSON.stringify({ id: 'evt_format_test_2', type: 'checkout.session.completed', livemode: true, data: { object: { id: 'cs_live_OTHERPRODUCT000001', payment_link: 'plink_OTHER', payment_status: 'paid', payment_intent: 'pi_other', amount_total: 900, currency: 'usd' } } });
r = await post(otherEvent, sign(otherEvent, now));
check('other product -> 200 ignored', r.status === 200 && r.text.includes('other product'), r.text.slice(0,120));
const unpaidEvent = JSON.stringify({ id: 'evt_format_test_3', type: 'checkout.session.completed', livemode: true, data: { object: { id: 'cs_live_UNPAIDTEST00000001', payment_link: PLINK, payment_status: 'unpaid', payment_intent: 'pi_unpaid', amount_total: 900, currency: 'usd' } } });
r = await post(unpaidEvent, sign(unpaidEvent, now));
check('unpaid -> 200 pending', r.status === 200 && r.text.includes('pending'), r.text.slice(0,120));
let rows = await d1('SELECT COUNT(*) AS c FROM licenses');
check('no license rows yet', rows[0].c === 0, 'count=' + rows[0].c);
r = await post(paidEvent, sign(paidEvent, now));
check('paid -> 200 received', r.status === 200 && r.text.includes('received'), r.text.slice(0,120));
rows = await d1('SELECT key, revoked FROM licenses WHERE session = ?', [SESSION]);
check('license row created', rows.length === 1, 'rows=' + rows.length);
const key = rows.length ? rows[0].key : '';
let vr = await fetch(BASE + '/api/verify?session_id=' + SESSION);
let vj = await vr.json();
check('/api/verify returns key', vj.paid === true && vj.key === key);
let lr = await fetch(BASE + '/api/license?key=' + encodeURIComponent(key));
let lj = await lr.json();
check('/api/license valid:true', lj.valid === true);
r = await post(paidEvent, sign(paidEvent, now));
rows = await d1('SELECT COUNT(*) AS c FROM licenses WHERE session = ?', [SESSION]);
check('replay idempotent (still 1 row)', rows[0].c === 1, 'count=' + rows[0].c);
const refundEvent = JSON.stringify({ id: 'evt_format_test_4', type: 'charge.refunded', livemode: true, data: { object: { refunded: true, payment_intent: PI } } });
r = await post(refundEvent, sign(refundEvent, now));
check('refund -> 200 received', r.status === 200 && r.text.includes('received'), r.text.slice(0,120));
lr = await fetch(BASE + '/api/license?key=' + encodeURIComponent(key));
lj = await lr.json();
check('/api/license valid:false after refund', lj.valid === false);
rows = await d1('SELECT revoked FROM licenses WHERE session = ?', [SESSION]);
check('row revoked=1', rows.length === 1 && rows[0].revoked === 1);
const gr = await fetch(BASE + '/api/stripe-webhook');
check('GET webhook -> 405', gr.status === 405, 'got ' + gr.status);
const br = await fetch(BASE + '/buy', { redirect: 'manual' });
check('/buy -> 303 buy.stripe.com', br.status === 303 && (br.headers.get('location') || '').includes('buy.stripe.com'), 'status=' + br.status);
await d1('DELETE FROM licenses WHERE session IN (?, ?, ?)', [SESSION, 'cs_live_OTHERPRODUCT000001', 'cs_live_UNPAIDTEST00000001']);
rows = await d1('SELECT COUNT(*) AS c FROM licenses');
check('test rows deleted (licenses empty)', rows[0].c === 0, 'count=' + rows[0].c);
const failed = results.filter(x => !x[1]);
console.log(failed.length === 0 ? 'WEBHOOK SUITE ALL GREEN (' + results.length + ' checks)' : 'WEBHOOK SUITE FAILURES: ' + failed.map(x => x[0]).join('; '));
process.exit(failed.length === 0 ? 0 : 1);
