# Mila Image (images.milatech.tech)

Free in-browser HEIC converter (HEIC to JPG / PNG / PDF) and compress-to-target-size tool, plus a one-time **Pro** upgrade ($9) sold through Stripe. Nothing is uploaded: decoding and encoding run in the browser (canvas + heic-to 1.6.7 / libheif WASM from jsDelivr, SRI pinned).

- Free: HEIC to JPG/PNG/PDF up to 5 photos per batch (unlimited batches); compress one image at a time to 20 KB-1 MB or a custom target. AdSense (ca-pub-3173775162505932) loaded by app.js for free users only.
- Pro: unlimited HEIC batches, folder conversion, ZIP keeping folders and file dates, WebP output, fit-under-size; batch compress with mixed targets, rename patterns, ZIP + report.csv; no ads.
- 1 KB = 1,000 bytes (stricter), so results pass sites that count 1,024 too.

## Payment + delivery (same pattern as Mila Invoice / Resume)
- Stripe product prod_Vo8GRZriRbFYgi, price price_1UmVzuB5inixwIAVYKMmunlH, Payment Link plink_1UmVzwB5inixwIAV6UUwrj1d (https://buy.stripe.com/5kQeVcdrngH71g429O3gk0q), webhook we_1UmWRWB5inixwIAVafjLiPdF -> POST /api/stripe-webhook.
- D1 mila-image (5967afa8-26cf-425c-8331-9534d745f47b), table licenses. Full refund revokes the key. Lost keys: edward@milatech.tech.
- Worker mila-image, bindings DB, PAYMENT_LINK_ID, PAYMENT_LINK_URL (pass again on every redeploy), secret STRIPE_WEBHOOK_SECRET (keep_bindings secret_text). Custom domain images.milatech.tech.

## Build / test
- node src/build.mjs -> worker.js + site/
- node test/core.test.mjs (targets, rename, ZIP, PDF; needs pypdf)
- node ../toolkit/stripe-license/license.test.mjs worker.js
- python test/e2e_tools.py <base> <out>   real JPG/PNG/HEIC files, 36 compress runs must land under target (private headless Chrome; the shared 9333 browser throttles Web Workers so HEIC decoding stalls there)
- python test/e2e_pro.py <base> <out> <key>   Pro: 7-file HEIC batch, fit-under, ZIP, WebP, mixed targets, report.csv
- python test/webhook_live.py [--refund]   signed live webhooks (secret from secrets/mila-image_whsec.txt), then delete test rows (session LIKE 'cs_test_miTEST%')
- python test/live_checks.py <out>   mobile layout, live Stripe checkout page (no purchase), activation, Pro hides ads
