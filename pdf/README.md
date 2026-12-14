# Mila PDF (pdf.milatech.tech)

Free PDF tools that run entirely in the browser: merge, split, rotate, delete pages, extract pages and reorder pages, plus a one-time **Pro** upgrade ($9) sold through Stripe.

- Free: merge up to 5 PDFs, one PDF at a time on the other tools, files up to 25 MB, up to 12 parts per split or extract. Split by page ranges or every page; rotate all, odd, even, a range, or single pages. Every result is re-opened and page-count-checked in the browser before download. AdSense on free pages.
- Pro: no file count or size limits, batch mode (the same change applied to many PDFs at once, one ZIP out), real page thumbnails (pdf.js) with drag and drop reordering including across files in the merge page view, split every N pages and split by bookmarks, no ads.
- Nothing is uploaded: PDFs are read, edited and saved on the user's device with self-hosted pdf-lib and pdf.js 3.11.174 (served by the Worker itself at `/vendor/*`, no CDN). Password-protected PDFs are refused with an explanation instead of being corrupted.
- Page-range language lives in `src/core.js` (shared by the browser app and the node tests): `1-3, 5, 8-`, `odd`, `even`, `last`, plus split planning, bookmark splits, rotation, ZIP writing (store-only, CRC-32).

## Payment + delivery
1. "Get Pro" -> `/buy` -> Stripe Payment Link (live) `plink_1Umh62B5inixwIAVk63sm12a` (https://buy.stripe.com/5kQ00i2MJfD35wk15K3gk0t).
   Product `prod_VoJjY2NRq7UdRc`, price `price_1Umh5zB5inixwIAVMkaZtGSF`.
2. Stripe redirects to `/success?session_id={CHECKOUT_SESSION_ID}`.
3. Stripe webhook `we_1Umh67B5inixwIAVhMS9kYbx` -> `POST /api/stripe-webhook` (HMAC-SHA256, 5 min tolerance). Only `checkout.session.completed` / `async_payment_succeeded` for this payment link with `payment_status=paid` store a key `MILA-XXXX-XXXX-XXXX-XXXX` in D1 (`mila-pdf`, table `licenses`). Events for other products are ignored, replays are idempotent, a full `charge.refunded` revokes the key.
4. The success page polls `/api/verify?session_id=`; `/api/license?key=` re-validates on load; `/activate` restores Pro on another device.

No Stripe secret API key is stored; the Worker only holds the webhook signing secret (secret_text binding `STRIPE_WEBHOOK_SECRET`, also in `D:\Dev\mila-growth\secrets\mila-pdf_whsec.txt`).

## Build / test / deploy
- `node src/build.mjs` -> `worker.js` (single Worker `mila-pdf`, pages and vendor libraries inlined) and `site/`.
- `node test/core.test.mjs` -> range parsing, split plans, bookmark plans, rotation, ZIP round-trip ("core OK").
- `node test/smoke.test.mjs` -> every sitemap page builds and serves 200 with title, description, canonical and the real AdSense client.
- `node test/make-fixtures.mjs` then `node test/serve.mjs` + `py -3.12 test/e2e.py` -> real-file browser e2e (merge 3+2 pages, split by ranges into a ZIP, rotate all pages 90 degrees, zero non-GET requests, 390px overflow), outputs verified by `node test/check-outputs.mjs`.
- `node ..\toolkit\stripe-license\license.test.mjs worker.js` -> 11 offline license/webhook checks.
- Deploy: Cloudflare connector pattern in `..\toolkit\README.md` (D1 binding `DB`, plain vars `PAYMENT_LINK_ID` / `PAYMENT_LINK_URL`, kept secret `STRIPE_WEBHOOK_SECRET`, custom domain `pdf.milatech.tech`), then `python ..\toolkit\verify_site.py https://pdf.milatech.tech --no-ads /success /activate`.
