# Mila Audio (audio.milatech.tech)

Free audio cutter and MP3 trimmer that runs entirely in the browser: waveform trim, fades, normalize, MP3/WAV export. No upload, no signup. Pro ($9 one-time) adds batch trimming with ZIP download, silence detection and removal, split by silence with segment ZIP export, saved presets and multi-segment export.

## Layout
- `src/` core.js (pure audio math), app.js (Web Audio trimmer), build.mjs (pages + worker), style.css, worker_tpl.js (Stripe webhook/license backend)
- `test/` core.test.mjs, smoke.test.mjs, e2e.py (Playwright, headless Chrome), webhook-live.mjs (live signed-webhook suite), serve.mjs (local preview)
- `site.config.json` name/host/price config; `d1_create.mjs` creates the mila-audio D1 + licenses schema

## Build and test
```
node src/build.mjs
node test/core.test.mjs
node test/smoke.test.mjs
node ..\toolkit\stripe-license\license.test.mjs worker.js
```

## Deploy
PC-side Cloudflare token only (never the connector):
```
node d1_create.mjs   (once)
node ..\toolkit\deploy_worker.mjs --name mila-audio --script worker.js --d1 DB=<id> --var PAYMENT_LINK_ID=... --var PAYMENT_LINK_URL=... --secret STRIPE_WEBHOOK_SECRET=<from secrets\mila-audio_whsec.txt> --domain audio.milatech.tech
python ..\toolkit\verify_site.py https://audio.milatech.tech
node test/webhook-live.mjs
```
