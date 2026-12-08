# milatech-sites

Source for Mila Tech LLC's websites. Static HTML, no build step, deployed as Cloudflare Workers static assets. There is no Cloudflare Pages project.

## Workers this repo is the source for

| Worker | Folder | Domain | Deploy |
|---|---|---|---|
| `milatech-root` | `root/` | milatech.tech and www.milatech.tech | Git-connected. A push to `main` deploys. |
| `mila-landing` | `mila/` | mila.milatech.tech | Git-connected. A push to `main` deploys. |
| `leadminerx-landing` | `leadminerx/` | leadminerx.milatech.tech | Source lives here. The worker is still a static-asset upload and is not Git-connected, so a push does not update that domain until its build root is `leadminerx/`. |

`root/wrangler.jsonc`, `mila/wrangler.jsonc`, and `leadminerx/wrangler.jsonc` are assets-only. Keep the empty `previews` block. `_redirects` is applied by Workers static assets before a file is served. Do not wrangler-deploy over a Git-connected worker.

`drae/` is not deployed from this repo. The live drae.milatech.tech site is the `drae-landing` worker, built from somewhere else. The HTML in `drae/` is only a retired stub.

## Company site

https://milatech.tech is one page for MILA Polls: iPhone on the App Store, Android coming soon to Google Play, no web app.

These pages stay, because an app store or an old link may still use them:

- `/`, `/support`
- `/privacy`, `/terms`
- `/dealhawk/privacy`
- `/leadminerx/privacy`, `/leadminerx/terms`

Other old company URLs 301 to `/`. That includes `/loyal`, `/drae`, `/leadminerx` (the old one-pager's index only), `/mila-tv`, and the brochure pages (products, services, brands, insights, liquor licenses, demos).

## Retired product pages in this repo

`leadminerx/` marketing pages 301 to https://milatech.tech/. `privacy.html` and `terms.html` stay.

## Hostnames this repo does not serve

Change these on their own workers. A merge here does not touch them.

- app.milatech.tech → `mila-app-beta` (the old web app). iPhone should go to the App Store; everyone else should go to https://milatech.tech/, which shows both store buttons.
- replay.milatech.tech → `replay`
- owed.milatech.tech → `owed-app` (api.owed.milatech.tech is `owed-api`)
- loyal.milatech.tech → `loyal-app`
- drae.milatech.tech → `drae-landing`
- stats.leadminerx.milatech.tech, blog.app.milatech.tech, visits.milatech.tech

Contact: edward@milatech.tech

The company homepage no longer has a Daily Updates block. Stop any job that rewrites `root/index.html`. MILA pricing on mila.milatech.tech should still match the app.
