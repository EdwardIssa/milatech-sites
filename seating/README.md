# New-site template

Single-Worker static site with AdSense, legal pages, sitemap/robots/ads.txt, optional $-one-time Pro with license keys.
Create a new site: python ..\new_site.py --slug mila-thing --name "Mila Thing" --host thing.milatech.tech --tagline "Free thing maker"
Then edit src/build.mjs pages + src/app.js, run node src/build.mjs and node test/smoke.test.mjs, deploy with ..\deploy_worker.mjs, verify with ..\verify_site.py.
