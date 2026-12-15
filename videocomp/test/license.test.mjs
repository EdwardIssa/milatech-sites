// Generic test of the license backend in a built worker.js (node 22.5+ for node:sqlite).
// node license.test.mjs path\to\worker.js
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import crypto from 'node:crypto';
const wp = path.resolve(process.argv[2] || 'worker.js'); const tmp = wp + '.test.mjs'; fs.writeFileSync(tmp, fs.readFileSync(wp));
const W = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
const secret = 'whsec_test_dummy'; const sign = (body, ts) => 't=' + ts + ',v1=' + crypto.createHmac('sha256', secret).update(ts + '.' + body).digest('hex');
const { DatabaseSync } = await import('node:sqlite'); const db = new DatabaseSync(':memory:'); db.exec(W.SCHEMA);
const DB = {prepare: sql => { const st = db.prepare(sql); const mk = a => ({run: async () => st.run(...a), first: async () => st.get(...a) ?? null, all: async () => ({results: st.all(...a)})}); return Object.assign(mk([]), {bind: (...a) => mk(a)}); }};
const cnt = () => db.prepare('SELECT COUNT(*) c FROM licenses_videocomp').get().c;
const env = {STRIPE_WEBHOOK_SECRET: secret, PAYMENT_LINK_ID: 'plink_ok', PAYMENT_LINK_URL: 'https://buy.stripe.com/x', DB};
const now = Math.floor(Date.now() / 1000); const SID = 'cs_live_abcdefghijklmnop';
const ev = o => JSON.stringify({id: 'evt_1', type: 'checkout.session.completed', livemode: true, data: {object: Object.assign({id: SID, payment_link: 'plink_ok', payment_status: 'paid', amount_total: 900, currency: 'usd', customer_details: {email: 'a@b.com'}, payment_intent: 'pi_123'}, o)}});
const post = (body, sig) => W.default.fetch(new Request('https://x/api/stripe-webhook', {method: 'POST', body, headers: {'stripe-signature': sig}}), env);
const get = p => W.default.fetch(new Request('https://x' + p), env);
const steps = [];
const ok = (name, c) => { assert.ok(c, name); steps.push(name); };
ok('bad signature rejected', (await post(ev({}), 't=' + now + ',v1=deadbeef')).status === 400);
ok('stale timestamp rejected', (await post(ev({}), sign(ev({}), now - 1000))).status === 400);
await post(ev({payment_link: 'plink_other'}), sign(ev({payment_link: 'plink_other'}), now)); ok('other product ignored', cnt() === 0);
await post(ev({payment_status: 'unpaid'}), sign(ev({payment_status: 'unpaid'}), now)); ok('unpaid ignored', cnt() === 0);
await post(ev({}), sign(ev({}), now)); ok('paid session issues key', cnt() === 1);
await post(ev({}), sign(ev({}), now)); ok('replay does not duplicate', cnt() === 1);
const v = await (await get('/api/verify?session_id=' + SID)).json(); ok('verify returns key', v.paid && /^MILA-[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(v.key));
ok('license valid', (await (await get('/api/license?key=' + v.key.toLowerCase())).json()).valid === true);
const rf = JSON.stringify({id: 'evt_2', type: 'charge.refunded', data: {object: {id: 'ch_1', refunded: true, payment_intent: 'pi_123'}}});
await post(rf, sign(rf, now)); ok('refund revokes', (await (await get('/api/license?key=' + v.key)).json()).valid === false);
ok('/buy redirects to Stripe', (await get('/buy')).headers.get('location') === 'https://buy.stripe.com/x');
ok('unknown page 404', (await get('/no-such-page')).status === 404);
console.log('license backend OK: ' + steps.length + ' checks');
