# Mila Pay Stub (paystub.milatech.tech)

Free pay stub generator and paycheck calculator with PDF export, plus a one-time **Pro** upgrade ($9) sold through Stripe.

- Free: unlimited stubs, hourly or salary, overtime, pre-tax and post-tax deductions, federal income tax withholding (IRS Pub 15-T 2026, percentage method, W-4 2020+), Social Security 6.2% (wage-base cap) and Medicare 1.45% (plus Additional Medicare), YTD totals, PDF + print. State/local tax is manual entry (no tables are shipped). AdSense on free pages; free stubs carry a "Made with Mila Pay Stub" footer.
- Pro: premium templates, logo upload, saved employees, batch stubs (ZIP), no footer, no ads.
- Everything a user types stays in their browser (localStorage). PDFs are generated client-side with jsPDF 4.2.1 (jsDelivr, SRI pinned).
- Tax constants live in `src/core.js` with the official IRS/SSA URLs next to each figure. Nothing is guessed: anything not sourced is a manual field. Copy is for the user's own payroll records; terms prohibit misuse.

## Payment + delivery
1. "Get Pro" -> `/buy` -> Stripe Payment Link (live) `plink_1UmXAjB5inixwIAVnN8Msbjy`.
   Product `prod_Vo9TIF7uUkc3zx`, price `price_1UmXAeB5inixwIAVnZeNn1X0`.
2. Stripe redirects to `/success?session_id={CHECKOUT_SESSION_ID}`.
3. Stripe webhook `we_1UmXAoB5inixwIAVZe8dkLts` -> `POST /api/stripe-webhook` (HMAC-SHA256, 5 min tolerance). Only `checkout.session.completed` / `async_payment_succeeded` for this payment link with `payment_status=paid` store a key `MILA-XXXX-XXXX-XXXX-XXXX` in D1 (`mila-paystub`, table `licenses`). Events for other products are ignored, replays are idempotent, a full `charge.refunded` revokes the key.
4. The success page polls `/api/verify?session_id=`; `/api/license?key=` re-validates on load; `/activate` restores Pro on another device.

No Stripe secret API key is stored; the Worker only holds the webhook signing secret (secret_text binding `STRIPE_WEBHOOK_SECRET`).

## Build / test / deploy
- `node src/build.mjs` -> `worker.js` (single Worker `mila-paystub`, pages inlined) and `site/`. Fetches jsPDF into `vendor/` on first run and pins the SRI hash.
- `node test/core.test.mjs` -> payroll engine: hand-worked Pub 15-T Worksheet 1A cases plus every IRS wage-bracket table cell (needs `research/tables.json`).
- `node test/worker.test.mjs` -> routes, webhook signature, wrong product, replay, refund, activation (node:sqlite as a D1 stand-in).
- `python test/e2e.py` -> browser run against a local server (`node test/serve.mjs`): free flow, PDFs, Pro, mobile 390px.
- `node test/live_webhook.mjs` -> signed webhook tests against the live site (needs the webhook secret in an env var; cleans up its rows).
- Deploy: upload `worker.js` as Worker `mila-paystub` with bindings DB (d1 f14c71a1-fb9b-48a3-b6ef-3fd76a75228a), PAYMENT_LINK_ID, PAYMENT_LINK_URL and the STRIPE_WEBHOOK_SECRET secret. Custom domain paystub.milatech.tech.

Lost key / refunds: `SELECT * FROM licenses WHERE email = ?` in D1; refund in Stripe (the webhook revokes the key).
