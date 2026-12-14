# Mila Tools (tools.milatech.tech)

Free, client-side calculators and converters. AdSense-supported, cross-promotes the MILA iPhone app.

- src/app.js: all tool math (pure functions, testable in node) plus small browser helpers
- src/gen_head.py, src/tools1-4.py: page layout and per-tool content
- src/build.py: generates site/ and worker.js (single Cloudflare Worker "mila-tools" with every page inlined)
- test/math.test.js: node math tests; test/dom.test.js: jsdom page tests (npm i jsdom@24)

Build: python src/build.py, then node test/math.test.js and node test/dom.test.js.
Deploy: upload worker.js as Worker "mila-tools" (custom domain tools.milatech.tech).
- src/tools5-7.py: round 2 tools (33 tools total); src/qr.js + qrtables.json: client-side QR encoder (verified against the python qrcode library: test/qrcheck.py, test/qrfuzz.py)
- Cache note: pages reference /app.js?v=<hash> so updates bust the browser cache.
