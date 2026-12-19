// MILA blog — a self-contained Cloudflare Worker.
//
// Server-renders the blog at blog.app.milatech.tech from the article
// data in articles.mjs. No build step, no assets, no database:
// publishing = edit articles.mjs and redeploy (see README.md).

import { articles } from './articles.mjs';

const ORIGIN = 'https://blog.app.milatech.tech';
const APP_ORIGIN = 'https://app.milatech.tech';
// 2026-12-18: app.milatech.tech now redirects to the App Store, so the blog
// serves the MILA bar-chart M logo itself (same file as mila.milatech.tech/logo.png).
const LOGO_URL = ORIGIN + '/icons/icon-512.png';
const LOGO_PNG_B64 = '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';
function logoResponse() {
  const bin = atob(LOGO_PNG_B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return withSecurityHeaders(new Response(bytes, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } }));
}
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
  "script-src 'self' 'unsafe-inline' https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https: https://app.milatech.tech",
  "font-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com https://visits.milatech.tech https://*.google.com https://*.googlesyndication.com https://*.doubleclick.net https://*.adtrafficquality.google",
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
    if (path === '/icons/icon-512.png' || path === '/favicon.ico' || path === '/apple-touch-icon.png') {
      return logoResponse();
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
