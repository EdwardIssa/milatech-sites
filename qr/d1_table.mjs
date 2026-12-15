// Create the per-tool licenses_qr table in the shared mila-cite D1 host.
// Zero-cost shared-D1 pattern (see QUEUE.md): no new database is created.
import fs from 'node:fs';
const token = fs.readFileSync('D:\\Dev\\mila-growth\\secrets\\cloudflare_token.txt', 'utf8').trim();
const ACCT = '30127899277dd1d5cde03d70a8e9541a';
const HOST = 'ddee3a8f-ffe7-44d5-acdf-48baf6b7d93f'; // mila-cite
const api = (p, init = {}) => fetch('https://api.cloudflare.com/client/v4' + p, { ...init, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', ...(init.headers || {}) } }).then(r => r.json());
const query = async (sql, params) => { const j = await api(`/accounts/${ACCT}/d1/database/${HOST}/query`, { method: 'POST', body: JSON.stringify({ sql, params }) }); if (!j.success) throw new Error('D1 query failed ' + JSON.stringify(j.errors)); return j.result[0].results; };
const schema = 'CREATE TABLE IF NOT EXISTS licenses_qr (key TEXT PRIMARY KEY, session TEXT UNIQUE NOT NULL, payment_intent TEXT, email TEXT, amount INTEGER, currency TEXT, livemode INTEGER, event TEXT, created TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0)';
await query(schema);
const t = await query("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
console.log('host tables now:', t.map(r => r.name).join(', '));
const c = await query('SELECT COUNT(*) AS c FROM licenses_qr');
console.log('licenses_qr count:', JSON.stringify(c));
const cite = await query('SELECT COUNT(*) AS c FROM licenses');
console.log('cite licenses count (must be unchanged):', JSON.stringify(cite));
console.log('D1 TABLE OK');
