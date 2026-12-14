// MILA blog — a self-contained Cloudflare Worker.
//
// Server-renders the blog at blog.app.milatech.tech from the article
// data in articles.mjs. No build step, no assets, no database:
// publishing = edit articles.mjs and redeploy (see README.md).

import { articles } from './articles.mjs';

const ORIGIN = 'https://blog.app.milatech.tech';
const APP_ORIGIN = 'https://app.milatech.tech';
const LOGO_URL = 'https://app.milatech.tech/icons/icon-512.png';
const SITE_NAME = 'MILA';
const TAGLINE = 'Real opinions, in real time.';
const SITE_DESCRIPTION =
  'The MILA blog: live polls, real-time voting, and what people actually think — guides and explainers from Mila Tech LLC.';

// ---------------------------------------------------------------------------
// SECURITY HEADERS (2026-11-16, fleet headers bundle). Every response
// carries HSTS, an enforced CSP audited against what the blog actually
// loads (BLOG_CSP below), nosniff, X-Frame-Options SAMEORIGIN,
// Referrer-Policy, and Permissions-Policy. XFO SAMEORIGIN is safe
// here: nothing iframes the blog cross-origin (verified 2026-11-16 —
// no iframe references to blog.app.milatech.tech anywhere in the
// fleet, and articles contain no embeds).
// ---------------------------------------------------------------------------

const HSTS_VALUE = 'max-age=31536000; includeSubDomains';
const REFERRER_POLICY_VALUE = 'strict-origin-when-cross-origin';
const PERMISSIONS_POLICY_VALUE =
  'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()';

// BLOG_CSP — audited 2026-11-16 against the live homepage + one live
// article + articles.mjs: all CSS/JS is inline ('unsafe-inline');
// the only external asset is the MILA logo from
// app.milatech.tech/icons/icon-512.png; the only fetch is the family
// bar's visit counter to visits.milatech.tech. No fonts, no analytics,
// no ads, no external article images, no iframes. Links to the other
// milatech.tech properties are navigations, not loads, so they need
// no CSP entry. If a future article embeds an external image or
// frame, img-src / frame-src must be extended first.
// 2026-12-13: CSP loosened only as far as Google AdSense Auto ads need (script/
// frame/child/connect/img). Everything else is unchanged.
const APP_STORE_URL = 'https://apps.apple.com/us/app/id6831794707';
const ADSENSE_CLIENT = 'ca-pub-3173775162505932';
const ADS_TXT = 'google.com, pub-3173775162505932, DIRECT, f08c47fec0942fa0\n';
const BLOG_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https: https://app.milatech.tech",
  "font-src 'self' data:",
  "connect-src 'self' https://visits.milatech.tech https://*.google.com https://*.googlesyndication.com https://*.doubleclick.net https://*.adtrafficquality.google",
  "frame-src https://*.doubleclick.net https://*.googlesyndication.com https://www.google.com https://*.adtrafficquality.google",
  "child-src https://*.doubleclick.net https://*.googlesyndication.com https://www.google.com https://*.adtrafficquality.google",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

/**
 * The six fleet security headers as a plain object for spreading
 * into a `new Response(..., { headers })` init.
 */
export function securityHeaders() {
  return {
    'strict-transport-security': HSTS_VALUE,
    'content-security-policy': BLOG_CSP,
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'SAMEORIGIN',
    'referrer-policy': REFERRER_POLICY_VALUE,
    'permissions-policy': PERMISSIONS_POLICY_VALUE,
  };
}

/**
 * Return a copy of `response` carrying the fleet security headers.
 * Preserves status, status text, and body.
 */
export function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(securityHeaders())) {
    headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function fmtDate(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

const COVER_GRADIENTS = [
  'linear-gradient(135deg, #7A25F4 0%, #22D3EE 100%)',
  'linear-gradient(135deg, #22D3EE 0%, #7A25F4 100%)',
  'linear-gradient(120deg, #4A12B8 0%, #7A25F4 55%, #22D3EE 130%)',
  'linear-gradient(120deg, #0E2A4A 0%, #155E75 45%, #22D3EE 120%)',
];

function coverGradient(article) {
  let h = 0;
  for (const ch of article.slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVER_GRADIENTS[h % COVER_GRADIENTS.length];
}

function sortedArticles() {
  return [...articles].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function findArticle(slug) {
  return articles.find((a) => a.slug === slug) ?? null;
}

// ---------------------------------------------------------------------------
// Styles — MILA dark theme, inline, system font stack, no external assets.
// ---------------------------------------------------------------------------

const CSS = `
:root{
  --bg:#0A0614; --surface:#171029; --surface-alt:#221845;
  --text:#FFFFFF; --muted:#ABA3C4;
  --violet:#7A25F4; --cyan:#22D3EE;
  --grad:linear-gradient(90deg,#7A25F4,#22D3EE);
}
*{box-sizing:border-box}
html{margin:0;padding:0}
body{
  margin:0;background:var(--bg);color:var(--text);
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  -webkit-font-smoothing:antialiased;
}
a{color:var(--cyan);text-decoration:none}
a:hover{text-decoration:underline}
.wrap{max-width:1060px;margin:0 auto;padding:0 20px}
header.site{
  border-bottom:1px solid var(--surface-alt);
  background:rgba(10,6,20,.92);
}
.header-in{display:flex;align-items:center;gap:14px;padding:14px 0;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:11px;color:var(--text)}
.brand:hover{text-decoration:none}
.brand img{width:38px;height:38px;border-radius:10px;display:block}
.brand .name{font-size:22px;font-weight:800;letter-spacing:.14em}
.brand .name span{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
nav.main{margin-left:auto;display:flex;gap:22px;flex-wrap:wrap}
nav.main a{color:var(--muted);font-size:15px;font-weight:600}
nav.main a:hover{color:var(--text);text-decoration:none}
.hero{padding:56px 0 8px;text-align:left}
.hero h1{
  font-size:clamp(38px,7vw,58px);line-height:1.05;margin:0 0 10px;font-weight:900;letter-spacing:.06em;
}
.hero h1 .grad{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p.tag{font-size:clamp(18px,3vw,22px);color:var(--muted);margin:0 0 14px}
.hero p.sub{font-size:17px;line-height:1.65;color:var(--muted);max-width:640px;margin:0}
.cards{display:grid;grid-template-columns:1fr;gap:22px;padding:34px 0 60px}
@media(min-width:720px){.cards{grid-template-columns:1fr 1fr}}
.card{
  background:var(--surface);border:1px solid var(--surface-alt);border-radius:16px;
  overflow:hidden;display:flex;flex-direction:column;
}
.card .cover{height:120px}
.card .body{padding:22px 22px 24px;display:flex;flex-direction:column;gap:10px;flex:1}
.card h2{font-size:22px;line-height:1.3;margin:0}
.card h2 a{color:var(--text)}
.card h2 a:hover{text-decoration:none;color:var(--cyan)}
.card .meta{font-size:13.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.card p{margin:0;color:var(--muted);font-size:16px;line-height:1.6;flex:1}
.card .read{font-weight:700;font-size:15px}
.tags{display:flex;gap:8px;flex-wrap:wrap}
.tag{
  font-size:12.5px;color:var(--muted);border:1px solid var(--surface-alt);
  border-radius:999px;padding:3px 10px;background:var(--surface-alt);
}
main.article{max-width:720px;margin:0 auto;padding:0 20px}
.article-head{padding:44px 0 6px}
.article-head h1{font-size:clamp(30px,5.5vw,42px);line-height:1.18;margin:0 0 14px;font-weight:850}
.article-head .meta{color:var(--muted);font-size:15px;margin-bottom:18px}
.article-cover{height:170px;border-radius:16px;margin:10px 0 30px}
article.post{font-size:18.5px;line-height:1.7;color:#EDEAF6}
article.post h2{font-size:26px;line-height:1.3;margin:38px 0 12px;color:var(--text)}
article.post p{margin:0 0 18px}
article.post ul{margin:0 0 18px;padding-left:22px}
article.post li{margin-bottom:10px}
article.post strong{color:var(--text)}
article.post em{color:var(--text)}
.cta{
  margin:44px 0 60px;background:var(--surface);
  border:1px solid var(--surface-alt);border-radius:16px;padding:28px 26px;
  position:relative;overflow:hidden;
}
.cta::before{content:"";position:absolute;inset:0 0 auto 0;height:4px;background:var(--grad)}
.cta h2{margin:0 0 8px;font-size:24px;line-height:1.3}
.cta p{margin:0 0 20px;color:var(--muted);font-size:16.5px;line-height:1.6}
.cta a.btn{
  display:inline-block;background:var(--grad);color:#fff;font-weight:800;
  padding:13px 24px;border-radius:999px;font-size:16.5px;
}
.cta a.btn:hover{text-decoration:none;filter:brightness(1.1)}
.notfound{padding:70px 0;text-align:center}
.notfound h1{font-size:40px;margin:0 0 12px}
.notfound p{color:var(--muted);font-size:17px}
footer.site{border-top:1px solid var(--surface-alt);margin-top:10px}
.footer-in{
  padding:26px 0 34px;display:flex;gap:14px;flex-wrap:wrap;align-items:center;
  color:var(--muted);font-size:14.5px;
}
footer.site a{color:var(--muted)}
footer.site a:hover{color:var(--text)}
.footer-in .sp{margin-left:auto;display:flex;gap:18px;flex-wrap:wrap}
.footer-polls{padding:24px 0 2px;color:var(--muted);font-size:14.5px}
.footer-polls h2{font-size:15px;margin:0 0 10px;color:var(--text)}
.footer-polls ul{list-style:none;margin:0 0 8px;padding:0;display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline}
.footer-polls .fp-label{font-weight:700;color:var(--text)}
/* Canonical family bar (2026-10-30): identical on every Mila Tech property —
   one row at every width, brand + links left, visit counter pinned right. */
.mt-family{position:relative;z-index:60;display:flex;align-items:center;gap:10px;flex-wrap:nowrap;background:#07090a;color:#f7f5ef;padding:7px 16px;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:13.5px;line-height:1.3;border-bottom:1px solid rgba(255,255,255,.09)}
.mt-family a{color:rgba(247,245,239,.78);text-decoration:none;font-weight:600}
.mt-family a:hover{color:#fff}
.mt-family-brand{color:#f7f5ef !important;font-weight:800;letter-spacing:.14em;text-transform:uppercase;font-size:12px;white-space:nowrap}
.mt-family-links{display:flex;gap:4px;flex-wrap:nowrap;align-items:center}
.mt-family-links a{padding:4px 10px;border-radius:999px;white-space:nowrap}
.mt-family-links a:hover{background:rgba(255,255,255,.1)}
.mt-family-links a.is-current{color:#0a0e0b !important;background:#e8b33c}
.mt-family [data-vc]{font-weight:600;color:rgba(247,245,239,.78);white-space:nowrap;margin-left:auto}
.mt-family [data-vc] b{color:#f7f5ef}
@media (max-width:560px){.mt-family{padding:6px 10px;gap:6px;font-size:12.5px;flex-wrap:wrap}.mt-family-brand{display:none}.mt-family-links{gap:2px;flex-wrap:wrap;row-gap:4px}.mt-family-links a{padding:3px 7px}.mt-vc-word{display:none}}
@media (max-width:400px){.mt-family{padding:5px 8px;font-size:11.5px}.mt-family-links a{padding:3px 5px}}
`;

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

function layout({ title, description, canonical, jsonLd, bodyHtml, noAds = false }) {
  const ld = jsonLd
    ? `\n  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="icon" type="image/png" href="${LOGO_URL}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="MILA">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${LOGO_URL}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${LOGO_URL}">${ld}
  <meta name="apple-itunes-app" content="app-id=6831794707">
  <meta name="google-adsense-account" content="${ADSENSE_CLIENT}">${noAds ? '' : `
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}" crossorigin="anonymous"></script>`}
  <style>${CSS}</style>
</head>
<body>
  <div class="mt-family" role="navigation" aria-label="Mila Tech sites">
    <a class="mt-family-brand" href="https://milatech.tech">Mila Tech</a>
    <nav class="mt-family-links">
      <a href="https://milatech.tech">Company</a>
      <a href="https://mila.milatech.tech">MILA</a>
      <a href="https://app.milatech.tech" class="is-current" aria-current="true">MILA App</a>
      <a href="https://drae.milatech.tech">DRAE</a>
      <a href="https://owed.milatech.tech">Owed</a>
      <a href="https://leadminerx.milatech.tech">LeadMiner X</a>
      <a href="https://loyal.milatech.tech">Loyal</a>
    </nav>
    <span data-vc hidden>👁 <b>…</b> <span class="mt-vc-word">visits</span></span>
  </div>
  <header class="site">
    <div class="wrap header-in">
      <a class="brand" href="/">
        <img src="${LOGO_URL}" alt="MILA logo" width="38" height="38">
        <span class="name">MIL<span>A</span></span>
      </a>
      <nav class="main">
        <a href="https://app.milatech.tech/">App</a>
        <a href="https://app.milatech.tech/topics">Topics</a>
        <a href="https://mila.milatech.tech/">Product</a>
        <a href="${APP_STORE_URL}">Get the iPhone app</a>
      </nav>
    </div>
  </header>
${bodyHtml}
  <footer class="site">
    <div class="wrap footer-polls">
      <h2>Polls on MILA</h2>
      <ul>
        <li><span class="fp-label">Topics:</span></li>
        <li><a href="https://app.milatech.tech/topics">All topics</a></li>
        <li><a href="https://app.milatech.tech/t/politics">Politics</a></li>
        <li><a href="https://app.milatech.tech/t/sports">Sports</a></li>
        <li><a href="https://app.milatech.tech/t/tech">Technology</a></li>
        <li><a href="https://app.milatech.tech/t/entertainment">Entertainment</a></li>
        <li><a href="https://app.milatech.tech/t/local">Local</a></li>
      </ul>
      <ul>
        <li><span class="fp-label">Notable polls:</span></li>
        <li><a href="https://app.milatech.tech/p/c32fd301-d1cb-4893-a1a4-bff54bdac5b8">Should Congress be banned from trading stocks?</a></li>
        <li><a href="https://app.milatech.tech/p/06d8a59a-8736-4875-8c29-b4e7fe5bc1bf">Would you rather live in Detroit or the suburbs?</a></li>
        <li><a href="https://app.milatech.tech/p/e6682f33-3f9c-46f0-9a89-e42d6dfffba5">The Red Wings suspended former captain Dylan Larkin without pay on Thursday after he told the team he will no longer play for Detroit until he is traded&hellip;</a></li>
        <li><a href="https://app.milatech.tech/p/995e130c-30ce-4311-9030-b1a40b9941e9">Elon Musk said on Friday that Tesla will wind down Cybertruck production at Gigafactory Texas around mid-2027 to make room for the Cybercab robotaxi&hellip;</a></li>
      </ul>
    </div>
    <div class="wrap footer-in">
      <span>&copy; Mila Tech LLC</span>
      <a href="mailto:edward@milatech.tech">edward@milatech.tech</a>
      <span class="sp">
        <a href="https://mila.milatech.tech/terms">Terms</a>
        <a href="https://mila.milatech.tech/privacy">Privacy</a>
      </span>
    </div>
  </footer>
  <script>
    (function () {
      try {
        var el = document.querySelector("[data-vc]");
        if (!el) return;
        var SITE = "blog";
        var KEY = "vc-" + SITE;
        var isHit = !sessionStorage.getItem(KEY);
        if (isHit) sessionStorage.setItem(KEY, "1");
        fetch("https://visits.milatech.tech" + (isHit ? "/hit" : "/count") + "?site=" + SITE)
          .then(function (r) { return r.json(); })
          .then(function (d) {
            if (d && typeof d.total === "number") {
              el.querySelector("b").textContent = d.total.toLocaleString("en-US");
              el.hidden = false;
            }
          })
          .catch(function () {});
      } catch (e) {}
    })();
  </script>
</body>
</html>`;
}

function htmlResponse(html, status = 200) {
  return new Response(html, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300',
      ...securityHeaders(),
    },
  });
}

function textResponse(text, contentType) {
  return new Response(text, {
    status: 200,
    headers: {
      'content-type': contentType,
      'cache-control': 'public, max-age=3600',
      ...securityHeaders(),
    },
  });
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

function renderIndex() {
  const list = sortedArticles();
  const cards = list
    .map(
      (a) => `
      <article class="card">
        <div class="cover" style="background:${coverGradient(a)}"></div>
        <div class="body">
          <div class="meta">${esc(fmtDate(a.date))}</div>
          <h2><a href="/${esc(a.slug)}">${esc(a.title)}</a></h2>
          <p>${esc(a.description)}</p>
          <div class="tags">${a.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
          <a class="read" href="/${esc(a.slug)}">Read the article</a>
        </div>
      </article>`,
    )
    .join('');
  const bodyHtml = `
  <div class="wrap">
    <section class="hero">
      <h1>MIL<span class="grad">A</span></h1>
      <p class="tag">${TAGLINE}</p>
      <p class="sub">Live polls, real-time voting, and what people actually think — guides and explainers from the team behind MILA.</p>
    </section>
    <section class="cards">${cards}
    </section>
  </div>`;
  // Structured data for the index (2026-11-13): the Blog itself and
  // its publisher. Article pages carry their own Article JSON-LD
  // (renderArticle) with the blog's standing attribution — author
  // Organization "MILA", publisher Mila Tech LLC — mirrored here.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        '@id': `${ORIGIN}/#blog`,
        url: `${ORIGIN}/`,
        name: 'MILA Blog',
        description: SITE_DESCRIPTION,
        inLanguage: 'en',
        publisher: { '@id': `${ORIGIN}/#organization` },
      },
      {
        '@type': 'Organization',
        '@id': `${ORIGIN}/#organization`,
        name: 'Mila Tech LLC',
        url: 'https://milatech.tech/',
        logo: { '@type': 'ImageObject', url: LOGO_URL },
      },
    ],
  };
  return layout({
    title: 'MILA Blog — Real Opinions, In Real Time',
    description: SITE_DESCRIPTION,
    canonical: `${ORIGIN}/`,
    jsonLd,
    bodyHtml,
  });
}

function renderArticle(article) {
  const url = `${ORIGIN}/${article.slug}`;
  const ctaUrl = article.ctaUrl || 'https://app.milatech.tech/';
  const ctaLabel = article.ctaLabel || 'Open MILA and vote';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    image: LOGO_URL,
    datePublished: article.date,
    dateModified: article.updated || article.date,
    author: {
      '@type': 'Organization',
      name: 'MILA',
      url: 'https://app.milatech.tech/',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Mila Tech LLC',
      logo: {
        '@type': 'ImageObject',
        url: LOGO_URL,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
  };
  const bodyHtml = `
  <main class="article">
    <div class="article-head">
      <h1>${esc(article.title)}</h1>
      <div class="meta">${esc(fmtDate(article.date))} &middot; MILA</div>
      <div class="tags">${article.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
    </div>
    <div class="article-cover" style="background:${coverGradient(article)}"></div>
    <article class="post">${article.bodyHtml}
    </article>
    <section class="cta appstore">
      <h2>Get MILA on the App Store</h2>
      <p>MILA is a free iPhone app: ask a question, vote with one tap, and see how the answers split.</p>
      <a class="btn" href="${APP_STORE_URL}">Get MILA on the App Store</a>
    </section>
    <section class="cta">
      <h2>Vote on live polls — free, no signup</h2>
      <p>Every MILA poll lives at a link. Open one and you can vote in about five seconds — no account, no wall. Start with the Daily One, or jump into a live question now.</p>
      <a class="btn" href="${esc(ctaUrl)}">${esc(ctaLabel)}</a>
    </section>
  </main>`;
  // og:type for an article page should be "article"; layout defaults to
  // website, so swap it for this page.
  return layout({
    title: `${article.title} — MILA Blog`,
    description: article.description,
    canonical: url,
    jsonLd,
    bodyHtml,
  }).replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">');
}

function render404() {
  const bodyHtml = `
  <div class="wrap notfound">
    <h1>That page is not here</h1>
    <p>The article you are looking for does not exist. Head back to the <a href="/">blog index</a>, or go <a href="https://app.milatech.tech/">vote on a live poll</a>.</p>
  </div>`;
  return layout({
    title: 'Not Found — MILA Blog',
    description: 'That page does not exist on the MILA blog.',
    canonical: `${ORIGIN}/`,
    bodyHtml,
    noAds: true, // no ads on the not-found page (AdSense policy: no ads on pages without content)
  });
}

// ---------------------------------------------------------------------------
// Crawler files
// ---------------------------------------------------------------------------

function renderSitemap() {
  const list = sortedArticles();
  const latest = list.length ? list[0].updated || list[0].date : '2026-01-01';
  const urls = [
    `  <url><loc>${ORIGIN}/</loc><lastmod>${latest}</lastmod></url>`,
    ...list.map(
      (a) =>
        `  <url><loc>${ORIGIN}/${a.slug}</loc><lastmod>${a.updated || a.date}</lastmod></url>`,
    ),
  ];
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.join('\n') +
    '\n</urlset>\n'
  );
}

function renderRobots() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;
}

function renderLlms() {
  const list = sortedArticles();
  const articleLines = list
    .map((a) => `- [${a.title}](${ORIGIN}/${a.slug}): ${a.description}`)
    .join('\n');
  return [
    '# MILA Blog',
    '',
    '> The blog of MILA, a real-time social polling app by Mila Tech LLC. Anyone can vote on a live poll from any link in about five seconds — free, with no signup. Tagline: "Real opinions, in real time."',
    '',
    '## Key pages',
    '',
    `- [Blog index](${ORIGIN}/): All articles.`,
    '- [MILA app](https://app.milatech.tech/): Live polls, the Daily One, group-link polls, and result cards.',
    '- [Topics](https://app.milatech.tech/topics): Poll sentiment by topic.',
    '- [Product site](https://mila.milatech.tech/): What MILA is, its features, and pricing.',
    '',
    '## Articles',
    '',
    articleLines,
    '',
    '## Optional',
    '',
    '- [Terms of Service](https://mila.milatech.tech/terms)',
    '- [Privacy Policy](https://mila.milatech.tech/privacy)',
    '- Contact: edward@milatech.tech',
    '',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Request handling
// ---------------------------------------------------------------------------

// IndexNow key file (fleet SEO coordination, 2026-11-13): the same
// fleet key the app worker serves — IndexNow pings reference it as
// the ownership proof for this host too.
const INDEXNOW_KEY = 'c93d6a9420cb40309bb2608375b7c458';

export default {
  async fetch(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return withSecurityHeaders(new Response('Method not allowed', { status: 405 }));
    }
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === `/${INDEXNOW_KEY}.txt`) {
      return textResponse(INDEXNOW_KEY, 'text/plain; charset=utf-8');
    }
    if (path === '/sitemap.xml') {
      return textResponse(renderSitemap(), 'application/xml; charset=utf-8');
    }
    if (path === '/ads.txt') {
      return textResponse(ADS_TXT, 'text/plain; charset=utf-8');
    }
    if (path === '/robots.txt') {
      return textResponse(renderRobots(), 'text/plain; charset=utf-8');
    }
    if (path === '/llms.txt') {
      return textResponse(renderLlms(), 'text/plain; charset=utf-8');
    }
    if (path === '/' || path === '') {
      return htmlResponse(renderIndex());
    }

    const slug = path.replace(/^\/+/, '').replace(/\/+$/, '');
    if (slug && !slug.includes('/')) {
      const article = findArticle(slug);
      if (article) return htmlResponse(renderArticle(article));
    }
    return htmlResponse(render404(), 404);
  },
};
