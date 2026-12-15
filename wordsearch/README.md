# Mila Word Search (wordsearch.milatech.tech)

Free printable word search puzzle generator for teachers, parents and homeschool
families. Type a word list or pick a theme, play on screen (click the first and
last letter of a word), or print / save as PDF. Everything runs in the browser;
word lists are never uploaded.

- Free: custom lists, 11 built-in themes, grid sizes 10-20, three difficulty
  levels (directions), grade presets for 1st-5th grade, on-screen play, print.
  Free prints carry one small footer line naming the site.
- Pro ($9 one-time, Stripe): answer keys (on screen + printable), batch packs
  (many puzzles from one list in a single printable PDF bundle, answer keys at
  the end), custom fonts and color themes, no footer line on prints, no ads.

Pages: home generator, /printable-word-search, /word-search-for-kids,
/word-search-by-grade, 11 themed generators, 2 guides, Pro / success /
activate / privacy / terms / refund-policy / contact.

## Build and test
```
node src/build.mjs                 -> site/ + worker.js
node test/core.test.mjs            -> generator, answer-key and filler checks
node test/smoke.test.mjs           -> built pages, sitemap, ads, 404
node ..\..\toolkit\stripe-license\license.test.mjs worker.js
node test/serve.mjs 8821           -> local preview, then py -3 test/e2e.py
```

## Deploy (when a D1 slot is free)
Account is capped at 10 D1 databases; see WORDSEARCH-RESUME.md in the queue
folder for the exact remaining steps. In short: `node d1_create.mjs` (creates
mila-wordsearch + licenses schema, writes d1_id.txt), then deploy worker.js
with toolkit\deploy_worker.mjs (bindings DB, PAYMENT_LINK_ID, PAYMENT_LINK_URL,
secret STRIPE_WEBHOOK_SECRET from secrets\mila-wordsearch_whsec.txt), attach
wordsearch.milatech.tech, run the live signed-webhook suite, verify_site.py,
cross-links from Tools / Invoice / Image, submit the sitemap.
