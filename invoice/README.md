# Mila Invoice (invoice.milatech.tech)

Free invoice, estimate, quote and receipt generator with PDF export, plus a one-time **Pro** upgrade ($9) sold through Stripe.

- Free: unlimited documents, PDF + print, 16 currencies, tax/discount/shipping/partial payments, auto-saved draft and numbering. AdSense on free pages.
- Pro: logo, Modern + Minimal templates, brand color, no "Made with Mila Invoice" footer, saved clients, invoice history, no ads.
- Everything a user types stays in their browser (localStorage). PDFs are generated client-side with jsPDF 4.2.1 (jsDelivr, SRI pinned).

## Payment + delivery
1. "Get Pro" -> `/buy` -> Stripe Payment Link (live) `plink_1UmUxSB5inixwIAVYcaLDGm7`, price `price_1UmUxIB5inixwIAV4b6v3KFr` (product `prod_Vo7Bu4U6E7fYlp`).
2. Stripe redirects to `/success?session_id={CHECKOUT_SESSION_ID}`.
3. Stripe webhook `we_1UmUxjB5inixwIAVErEkCVJW` -> `POST /api/stripe-webhook` (signature verified with HMAC-SHA256, 5 min tolerance). On `checkout.session.completed` / `async_payment_succeeded` for this payment link with `payment_status=paid`, a license key `MILA-XXXX-XXXX-XXXX-XXXX` is stored in D1 (`mila-invoice`, table `licenses`). `charge.refunded` (full) revokes the key.
4. The success page polls `/api/verify?session_id=` (server-side lookup, strongly consistent D1) and activates Pro; `/api/license?key=` re-validates on load. `/activate` restores Pro on another device.

No Stripe secret API key is stored anywhere; the Worker only holds the webhook signing secret (secret_text binding `STRIPE_WEBHOOK_SECRET`).

## Build / test / deploy
- `node src/build.mjs` -> `worker.js` (single Worker `mila-invoice`, pages inlined) and `site/` for inspection.
- `node test/all.test.mjs` -> math, rounding, formatting, webhook signature, idempotency, refund revocation, routes (uses node:sqlite as a D1 stand-in).
- `python test/e2e.py <session_id> <outdir>` -> browser run through the PC browser (port 9333): free flow, PDF, upsell, live Stripe checkout page load, success/activation, Pro PDF with logo, mobile receipt.
- Deploy: upload `worker.js` as Worker `mila-invoice` with bindings DB (d1 9d436f93-10de-435f-932d-4771e2c7c749), PAYMENT_LINK_ID, PAYMENT_LINK_URL, and keep the STRIPE_WEBHOOK_SECRET secret. Custom domain invoice.milatech.tech.

Lost key / refunds: look up `SELECT * FROM licenses WHERE email = ?` in D1; refund in Stripe (the webhook revokes the key automatically).
