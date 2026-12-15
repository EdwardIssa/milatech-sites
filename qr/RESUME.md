# Mila QR (qr.milatech.tech) - RESUME

Queue item 6c (research rank #5, QR Generator, long-tail only). Built 2026-12-15
by the money-maker lane in D:\Dev\mila-growth\milatech-sites-qr\qr, branch
feat/mila-qr, following the fleet pattern (toolkit scaffold, shared-D1 deploy).

## Product (as built, all e2e-verified)
- Free: URL + plain-text QR codes rendered live, standard PNG download (256/512),
  black on white, no watermark, no expiry, no sign-up, nothing uploaded.
- Pro ($9 one-time): Wi-Fi, vCard, email, SMS and phone payload types, custom
  colors, high-resolution PNG (1024/2048), SVG export. Pro is features, never
  ransom: free output is never watermarked.
- QR engine: vendored Arase qrcode-generator 1.4.4 (src/qrcode.js, MIT),
  byte mode with UTF-8, auto version, ECC M.
- Pages (14 HTML, 11 sitemap URLs): home (URL/text), /wifi-qr-code-generator,
  /vcard-qr-code-generator, /email-qr-code-generator (email/SMS/phone),
  /guides/how-to-make-a-qr-code, /guides/qr-code-print-size-guide,
  pro/success/activate/privacy/terms/refund-policy/contact.
- Fleet enforced CSP + HSTS in the worker SEC headers (same policy string as
  the audited fleet sites).

## Verified so far (2026-12-15)
- node test/core.test.mjs: 30 checks PASS (payload builders exact strings,
  version-1 geometry for HELLO WORLD at ECC M, finder/timing patterns,
  determinism, UTF-8 payload, SVG framing, oversize rejected).
- node test/smoke.test.mjs: PASS (11 pages). License test (toolkit, adapted
  table): 11 checks PASS. worker.js 251,232 bytes; licenses_qr refs exactly 5,
  bare `licenses` refs 0.
- Browser e2e (Playwright, local serve.mjs:8829): ALL PASS, 20 checks: live
  preview + payload readout, re-render on edit, free PNG 481x481 download,
  SVG + Wi-Fi gated for free, Wi-Fi payload + SVG + 2048px PNG + vCard with
  Pro active, zero non-GET requests, 390px no overflow on 4 pages.
  (OpenCV not installed on the PC, so the PNG decode cross-check was skipped;
  the encoder is pinned by the core geometry checks.)
- Stripe LIVE (MILA TECH LLC acct_1UWT0UB5inixwIAV): product
  prod_VoeyDNrfOQZt1A "Mila QR Pro", price price_1Un1ecB5inixwIAVPM9tqWyf
  ($9.00 USD one-time), Payment Link plink_1Un1egB5inixwIAV2KQcUbAz ->
  https://buy.stripe.com/7sY7sK5YV1Mde2Q01G3gk0A (redirect
  https://qr.milatech.tech/success?session_id={CHECKOUT_SESSION_ID}).
  Checkout page visually verified in headless Chrome: "Mila QR Pro" + "$9.00".
- D1: licenses_qr table CREATED in the shared mila-cite host
  (ddee3a8f-ffe7-44d5-acdf-48baf6b7d93f) via d1_table.mjs; host tables now
  licenses, licenses_favicon, licenses_qr, licenses_wordsearch; cite licenses
  count unchanged (0).

## BLOCKER (2026-12-15): Stripe webhook endpoint cap
Stripe account is at the maximum of 16 live webhook endpoints, so
PostWebhookEndpoints fails with "You have reached the maximum of 16 live
webhook endpoints", and the Stripe connector exposes no delete operation.
The 16 endpoints: 12 live tool sites (invoice, resume, image, passport,
paystub, pdf, cite, format, audio, wordsearch, favicon, seating) + 4 for
products shut down 2026-12-11:
- we_1UbSooB5inixwIAVxijG76co  https://api.owed.milatech.tech/stripe/webhook (DISABLED)
- we_1UbYApB5inixwIAV1w8LnqjP  https://api.owed.milatech.tech/stripe/webhook (enabled)
- we_1UbSuaB5inixwIAVPtMVQqVZ  https://replay.milatech.tech/api/stripe/webhook (enabled)
- we_1UbSomB5inixwIAVbFHJYCGT  https://loyal.milatech.tech/api/stripe/webhook (enabled)
FIX (one minute, Stripe Dashboard in a browser): delete the DISABLED Owed
endpoint we_1UbSooB5inixwIAVxijG76co (or any one of the four dead ones).
Then the deploy remainder below runs end to end.

## Deploy remainder (exact, once one endpoint slot is free)
1. Create the webhook via the Stripe connector: PostWebhookEndpoints, url
   https://qr.milatech.tech/api/stripe-webhook, events
   checkout.session.completed + checkout.session.async_payment_succeeded +
   charge.refunded, metadata app=mila-qr. Save the returned secret ONLY to
   D:\Dev\mila-growth\secrets\mila-qr_whsec.txt (expect 38 bytes).
2. Deploy: node toolkit\deploy_worker.mjs --name mila-qr --script qr\worker.js
   --d1 DB=ddee3a8f-ffe7-44d5-acdf-48baf6b7d93f
   --var PAYMENT_LINK_ID=plink_1Un1egB5inixwIAV2KQcUbAz
   --var PAYMENT_LINK_URL=https://buy.stripe.com/7sY7sK5YV1Mde2Q01G3gk0A
   --secret STRIPE_WEBHOOK_SECRET=<contents of secrets\mila-qr_whsec.txt>
   --domain qr.milatech.tech ; read back bindings.
3. Live signed-webhook suite (bad sig 400, other product ignored, unpaid
   ignored, paid -> key in licenses_qr ONLY, replay no dupe, refund revokes),
   delete test rows.
4. CROSS-KEY: QR key must NOT validate on wordsearch/favicon/cite/signature,
   and theirs must not validate on QR.
5. python toolkit\verify_site.py https://qr.milatech.tech -> PASS.
6. Live free-flow check on the real domain (generate a URL QR, confirm render
   + PNG download) - test/e2e.py with BASE pointed at the live host.
7. Cross-links from Tools/Invoice/Image were deliberately NOT done in the
   build run (a parallel lane owns footer edits); add in the next pass.
8. Mark QUEUE 6c QR entry DONE-LIVE + WORKLOG entry. Search Console sitemap
   submission has the known owner-account sign-in gap (same as all sisters).
