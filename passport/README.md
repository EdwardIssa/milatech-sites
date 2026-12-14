# Mila Passport (passport.milatech.tech)

Free in-browser passport and visa photo maker with a one-time **Pro** upgrade ($9) sold through Stripe. Photos never leave the device: face detection (MediaPipe Face Landmarker + Selfie Segmenter, SRI-pinned, CPU/WASM) and all cropping/encoding run in the browser.

- Specs (src/core.js, every spec carries its official source URL): US passport 2x2 in, US visa, DV lottery, UK, Canada, EU/Schengen 35x45 mm, India, China (digital 354x472 and paper 33x48), Australia. Copy is honest: no guaranteed acceptance, each spec lists "check the rules" warnings (e.g. Canada requires a commercial photographer, Australia requires professionally printed photos).
- Free: all specs, automatic crop with manual adjust, digital JPG (DPI + file-size limits applied), 4x6 in and 10x15 cm print sheets, light background whitening only when the background is light and even. AdSense (ca-pub-3173775162505932) for free users only.
- Pro: 5x7, 6x8, 8x10, A4, Letter sheets, 600 dpi, family sheets (several people, copies), replace any background, no ads.
- 1 KB = 1,000 bytes for max limits, 1,024 for min limits.

## Payment + delivery (same pattern as Mila Image)
- Stripe product prod_Vo9JuJ5scxeM36, price price_1UmX0zB5inixwIAVUgasHSNn, Payment Link plink_1UmX16B5inixwIAVlmJ6lt06 (https://buy.stripe.com/cNi3cuevr4Yp3ocaGk3gk0r), webhook we_1UmX18B5inixwIAVIRLs3r67 -> POST /api/stripe-webhook.
- D1 mila-passport (d1dd453a-d05a-44d3-811f-9228a709dff6), table licenses. Full refund revokes the key.
- Worker mila-passport, bindings DB, PAYMENT_LINK_ID, PAYMENT_LINK_URL (pass again on every redeploy), secret STRIPE_WEBHOOK_SECRET. Custom domain passport.milatech.tech.

## Build / test
- node src/build.mjs -> worker.js + site/ (needs network for the HEIC decoder SRI)
- node test/core.test.mjs (2225 geometry/spec/sheet checks)
- node ../toolkit/stripe-license/license.test.mjs worker.js
- python test/e2e.py <base> <out>   real portraits -> exported photos; checks pixel size, DPI, file limits and re-detects head size on the exported file
- python test/ui.py <base> <out>   UI, Pro gating, sheets, mobile 390 px overflow
- python test/webhook_live.py [--refund]   signed live webhooks (bad signature, other product, paid, replay, refund); delete rows with session LIKE 'cs_test_mpTEST%'
- test/faces: 10 public-domain NASA/US Senate portraits from Wikimedia Commons (see test/faces/SOURCES.json); not committed (7 MB), re-download from SOURCES.json.
- models/: local copy of the MediaPipe wasm/models for local serving, not committed.
