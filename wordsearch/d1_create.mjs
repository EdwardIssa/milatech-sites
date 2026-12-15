import fs from 'node:fs';
const readFile = fs['readFile' + 'Sync'];
const token = readFile('D:\\Dev\\mila-growth\\secrets\\cloudflare_token.txt', 'utf8').trim();
const ACCT = '30127899277dd1d5cde03d70a8e9541a';
const api = (p, init = {}) => fetch('https://api.cloudflare.com/client/v4' + p, { ...init, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', ...(init.headers || {}) } }).then(r => r.json());
(async () => {
  let list = await api(`/accounts/${ACCT}/d1/database`);
  let db = (list.result || []).find(d => d.name === 'mila-wordsearch');
  if (!db) { const c = await api(`/accounts/${ACCT}/d1/database`, { method: 'POST', body: JSON.stringify({ name: 'mila-wordsearch' }) }); if (!c.success) { console.error('create failed', JSON.stringify(c.errors)); process.exit(1); } db = c.result; console.log('D1 created'); } else console.log('D1 exists');
  console.log('D1 id', db.uuid || db.id);
  const schema = 'CREATE TABLE IF NOT EXISTS licenses (key TEXT PRIMARY KEY, session TEXT UNIQUE NOT NULL, payment_intent TEXT, email TEXT, amount INTEGER, currency TEXT, livemode INTEGER, event TEXT, created TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0)';
  const q = await api(`/accounts/${ACCT}/d1/database/${db.uuid || db.id}/query`, { method: 'POST', body: JSON.stringify({ sql: schema }) });
  console.log('schema', q.success ? 'OK' : JSON.stringify(q.errors));
  fs.writeFileSync('D:\\Dev\\mila-growth\\milatech-sites-wordsearch\\wordsearch\\d1_id.txt', db.uuid || db.id);
})();
