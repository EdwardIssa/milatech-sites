# Mila Format (format.milatech.tech) - RESUME

Queue item 6, first build. Started 2026-12-14 23:55 ET run (money-maker-build-queue).

## Order locked
- Source research: D:\Dev\mila-growth\muse\reply-a6a3e156-81b3-498a-9e61-2612ea5d62fb-20261214-062852.md (Muse research, 2026-12-14 06:28 ET). Ranks: 1 Cite (DONE live), 2 PDF (DONE live), 3 Developer Formatter Suite, 4 Typing Speed Test, 5 Chart Maker, 6 Signature Generator, 7 Audio Cutter, 8 Video to GIF.
- Volumes/KD for all candidate keywords: UNKNOWN in that source (no verifiable Ahrefs/Semrush/Google Keyword Planner figure retrieved 2026-12-14). Fresh PC-side DuckDuckGo pull this run returned no parseable results, so volumes remain UNKNOWN. Do not invent numbers.
- Pick: Developer Formatter Suite. Rationale from the source: lowest build cost (30-55h estimate), dozens of aggregate long-tail keywords (json formatter / xml formatter / sql formatter, all UNKNOWN volume), fully in-browser, very low legal risk. Competitors named in source: BrowserStack free tools, toolkumo.com, dev101.io, each with stated gaps (no tree view / no syntax colouring / no JSON5-JSONC).

## Verified state 2026-12-14 23:55 ET
- format.milatech.tech: DNS does not resolve yet, not deployed, no dir existed before this run.
- Scaffold DONE on PC: `py -3 toolkit\new_site.py --slug mila-format --name "Mila Format" --host format.milatech.tech --tagline "Free JSON, XML, SQL and YAML formatter"` (note: `python` is not on PATH in the SSH session, use `py -3`).
- Created D:\Dev\mila-growth\format\ with src\ (app.js, build.mjs, style.css, worker_tpl.js), test\smoke.test.mjs, site.config.json (workerName mila-format, lsPrefix mf, pro true, $9).
- Template build PASS: `node src/build.mjs` -> pages 9, worker 40354 bytes. Smoke PASS: `node test/smoke.test.mjs` -> "smoke OK: 6 pages".

## Next steps (exact, in order)
1. Build the formatter engine in format\src\: core.js (JSON format/validate/minify + tree + error line/col, XML format/minify, SQL format, YAML<->JSON, Base64 encode/decode, URL encode/decode, JSON->CSV), unit tests in test\core.test.mjs, all local-only (no URL fetch feature, per research legal note; SQL formatted only, never executed).
2. Pages: one page per tool/keyword pair (json-formatter, json-validator, json-minifier, xml-formatter, sql-formatter, yaml-to-json, json-to-yaml, base64-encode-decode, json-to-csv, plus guides), Pro/success/activate/legal from template, sitemap.
3. Real browser e2e (private headless Chrome on PC, like PDF/Cite): format/validate/minify round-trips, error location, 390px no overflow, zero non-GET requests.
4. Stripe $9 Pro via toolkit stripe-license pattern (product/Payment Link/webhook, secret only to D:\Dev\mila-growth\secrets\mila-format_whsec.txt, never printed). Pro: batch files, conversions pack (JSON->CSV/YAML/TS/SQL), schema generation, large files, no ads.
5. D1 mila-format + licenses, deploy via PC-side token + deploy_worker.mjs (never the connector), domain format.milatech.tech, signed webhook suite green, test rows deleted, verify_site.py PASS.
6. Cross-links from Tools/Invoice/Image, git branch + PR + merge when CI clean, dated WORKLOG.md entry, mark queue item done in QUEUE.md only when verified live.
7. Then next in locked order: Typing Speed Test.
