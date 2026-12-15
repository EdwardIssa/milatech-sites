import fs from 'node:fs';
const token=fs.readFileSync('D:\\Dev\\mila-growth\\secrets\\cloudflare_token.txt','utf8').trim();
const ACCT='30127899277dd1d5cde03d70a8e9541a';
const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+ACCT+'/d1/database',{headers:{authorization:'Bearer '+token}}).then(x=>x.json());
for(const d of r.result||[]) console.log(d.name, d.uuid, 'created', d.created_at, 'tables?', d.num_tables, 'size', d.file_size);
