import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(R, 'site');
const sm = fs.readFileSync(path.join(site,'sitemap.xml'),'utf8');
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
let n=0; for(const u of urls){ const p=new URL(u).pathname; const fp=path.join(site, p==='/'?'index.html':p+'.html'); if(!fs.existsSync(fp)) throw new Error('missing page '+p); const h=fs.readFileSync(fp,'utf8'); if(!h.includes('<title>')) throw new Error('no title '+p); n++; }
console.log('smoke OK:', n, 'pages');
