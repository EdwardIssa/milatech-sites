# MILA Blog

A self-contained Cloudflare Worker that server-renders the MILA blog at
**blog.app.milatech.tech**. No build step, no database, no assets — the
worker imports its articles from `articles.mjs` and renders everything
itself.

## Files

- `worker.mjs` — the worker: routes, HTML rendering, styling, sitemap,
  robots.txt, llms.txt.
- `articles.mjs` — the article data. This is the only file you edit to
  publish.
- `wrangler.toml` — worker name `mila-blog`, entry `worker.mjs`. The
  custom domain is attached separately via the Cloudflare API, so there
  is deliberately no route/domain config here.

## Publishing

1. Edit `articles.mjs`: add a new object to the `articles` array (format
   below). Newest articles should carry the newest `date` — the index
   sorts by date, newest first.
2. Sanity-check the syntax: `node --check articles.mjs`
3. Redeploy from this directory, using the repo-pinned wrangler from the
   MILA repo:

   ```sh
   cd ~/workspace/mila-blog
   node ~/workspace/mila-live/MILA/node_modules/wrangler/bin/wrangler.js deploy
   ```

4. Check the live result: the index at `/`, the new article at `/<slug>`,
   and `/sitemap.xml` (it picks up new articles automatically).

## Article format

```js
{
  slug: 'url-slug-in-kebab-case',          // becomes /<slug>; must be unique
  title: 'The Article Title',
  description: 'One or two sentences. Used as the index excerpt, the meta description, and the Open Graph description.',
  date: '2026-10-30',                      // ISO date, first published
  updated: '2026-10-30',                   // ISO date, last revised
  tags: ['live polls', 'guide'],
  ctaUrl: 'https://app.milatech.tech/',    // optional; defaults to the app home
  ctaLabel: 'Open MILA and vote',          // optional; button text for the CTA block
  bodyHtml: `<p>Article body as HTML…</p>`, // <h2> subheadings, <p>, <ul>/<li>, <strong>, <em>
}
```

Rules for article content:

- **Real MILA facts only.** Free web app in beta; voting from any poll
  link takes about five seconds with no signup; the Daily One,
  group-link polls, predictions, and result cards exist. Never invent
  user counts, statistics, awards, funding, or a native iOS/Android app.
- Aim for roughly 600–900 words with real subheadings. Human tone, no
  fluff, no emojis.
- `bodyHtml` is trusted HTML written by us — do not paste unescaped
  third-party content into it.

## CTA rules

Every article page ends with the same CTA block, rendered by the worker:
**"Vote on live polls — free, no signup"**, with a button to the app.

- Default target: `https://app.milatech.tech/`.
- When an article is about a specific poll, set `ctaUrl` to that poll's
  canonical link, `https://app.milatech.tech/p/<poll-id>`, and give the
  button a label that names the action (e.g. "Vote in this poll"). The
  generic block text stays; only the button target/label change.
- Never link a CTA to a guessed or non-canonical URL (`?poll=` links are
  not canonical). If there is no specific poll, use the app home.

## Routes

| Path          | What it serves                                            |
| ------------- | --------------------------------------------------------- |
| `/`           | Blog index (name, tagline, article cards, newest first)   |
| `/<slug>`     | Article page with meta/OG tags and Article JSON-LD        |
| `/sitemap.xml`| Index + all article URLs with `lastmod`                   |
| `/robots.txt` | Allow all, plus the sitemap line                          |
| `/llms.txt`   | Plain-text site summary for AI crawlers                   |
| anything else | Styled 404 page                                           |

Branding is MILA's dark theme (bg `#0A0614`, surfaces `#171029` /
`#221845`, violet `#7A25F4` → cyan `#22D3EE` gradient), inline CSS only,
system font stack. The only external asset is the MILA logo, referenced
from `https://app.milatech.tech/icons/icon-512.png`.


## Status / deploy notes (added 2026-12-13)

This folder is the source of the live `mila-blog` Cloudflare Worker (blog.app.milatech.tech). It was previously only on a local PC folder. No GitHub Action deploys it; deploys are manual (wrangler, or a multipart PUT to the Workers API with `worker.mjs` + `articles.mjs` as modules, compatibility_date 2025-01-01, no bindings).

The live Worker additionally serves, on every HTML page: Apple Smart App Banner (app-id 6831794707), the Google AdSense account meta + Auto ads script (not on the 404 page), an App Store link in the header and an App Store block at the end of each article, and `/ads.txt`. The CSP is loosened only as far as AdSense needs.

