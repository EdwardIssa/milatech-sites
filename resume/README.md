# Mila Resume (resume.milatech.tech)

Free resume and cover letter builder with a live preview and a clean, text-based (ATS-friendly) PDF export. Everything runs in the browser; resumes are stored only in the visitor's localStorage.

## Money
- Free: Classic and Clean templates, unlimited PDF downloads, cover letter builder, AdSense on free pages, small "Made with Mila Resume" PDF footer.
- Pro, $9 one-time (Stripe product prod_Vo7dPrehiu3Izn, Payment Link plink_1UmVOMB5inixwIAVgbH1cGC1): Modern, Executive and Compact templates, accent color, multiple saved resumes, cover letter starters, no footer, no ads.

## Payment and license flow
1. /buy redirects (303) to the Stripe Payment Link (env PAYMENT_LINK_URL).
2. Stripe sends checkout.session.completed to /api/stripe-webhook (HMAC-SHA256 signature checked against STRIPE_WEBHOOK_SECRET, 5-minute tolerance). Only sessions from PAYMENT_LINK_ID issue a key. Key MILA-XXXX-XXXX-XXXX-XXXX is stored in D1 (strongly consistent).
3. Success page /success?session_id=... polls /api/verify, shows the key and saves it in localStorage.
4. charge.refunded revokes the key; the app re-checks /api/license?key=... on load and drops Pro if revoked.
5. /activate restores Pro on another browser from the key.

## Files
- src/core.js: pure helpers (dates, file names, word counts, blank checks), tested in node
- src/app.js: editor, live preview, PDF builder (jsPDF, loaded on demand with SRI), Pro gating
- src/guides.mjs: SEO guide content (summary examples, action verbs, cover letter examples, ATS tips)
- src/build.mjs: builds site/ and worker.js (single Worker with every page inlined)
- src/worker_tpl.js: routing, webhook, license API, security headers
- test/all.test.mjs: node tests (core, signature check, license issue/replay/refund using node:sqlite as a D1 stand-in)
- test/e2e.py: Playwright over the PC browser (port 9333): fills the example, exports every template, upsell, checkout page, activation, mobile overflow

## Build and deploy
node src/build.mjs && node test/all.test.mjs
Upload worker.js as Worker "mila-resume" with bindings DB (D1 mila-resume 0601d8af-63b9-4e79-9acf-3c0526c3ec94), PAYMENT_LINK_ID, PAYMENT_LINK_URL (plain text) and keep the STRIPE_WEBHOOK_SECRET secret. Custom domain resume.milatech.tech. Toolkit: D:\Dev\mila-growth\toolkit.
