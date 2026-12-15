# Mila QR (qr.milatech.tech)

Free QR code generator with a $9 one-time Pro. Single-Worker static site in the
Mila Tech fleet pattern: AdSense, legal pages, sitemap/robots/ads.txt, signed
Stripe webhook -> D1 license keys.

- Free: URL and plain-text QR codes, standard PNG download, no watermark, no expiry.
- Pro ($9 one-time): Wi-Fi, vCard, email, SMS and phone QR codes, custom colors,
  high-resolution PNG (1024/2048), SVG export.
- All generation is client-side (vendored Arase qrcode-generator in src/qrcode.js,
  MIT). Nothing entered is uploaded.
- Licenses live in the shared mila-cite D1 host, per-tool table `licenses_qr`
  (created by d1_table.mjs; the licenses schema has no product column, so tools
  never share a table).

Build: `node src/build.mjs` -> tests: `node test/core.test.mjs`,
`node test/smoke.test.mjs`, `node test/license-qr.test.mjs worker.js`,
browser e2e: `node test/serve.mjs 8829` + `py -3 test/e2e.py`.
Deploy: PC-side Cloudflare token + toolkit deploy_worker.mjs (see RESUME.md).
