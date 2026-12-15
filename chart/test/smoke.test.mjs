// node test/smoke.test.mjs : every page builds, has title/description/canonical, sitemap lists indexable pages, routes work.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); const tmp = path.join(R, 'test', '_w.mjs');
fs.writeFileSync(tmp, fs.readFileSync(path.join(R, 'worker.js'))); const W = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
const env = { PAYMENT_LINK_URL: 'https://buy.stripe.com/x', PAYMENT_LINK_ID: 'plink_x', DB: null };
const get = p => W.default.fetch(new Request('https://x' + p), env);
const sm = await (await get('/sitemap.xml')).text(); const locs = [...sm.matchAll(/<loc>[^<]*?(\/[^<]*)<\/loc>/g)].map(m => new URL(m[0].slice(5, -6)).pathname);
assert.ok(locs.length >= 3, 'sitemap has pages');
for (const p of locs) { const r = await get(p); assert.equal(r.status, 200, p); const h = await r.text(); assert.match(h, /<title>[^<]{5,}<\/title>/, p); assert.match(h, /name="description"/, p); assert.match(h, /rel="canonical"/, p); assert.match(h, /ca-pub-3173775162505932/, p); }
assert.match(await (await get('/ads.txt')).text(), /pub-3173775162505932, DIRECT/);
assert.equal((await get('/nope')).status, 404);
console.log('smoke OK:', locs.length, 'pages');
