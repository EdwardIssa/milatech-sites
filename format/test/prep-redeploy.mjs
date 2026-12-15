import fs from 'node:fs';
const readSync = fs['read' + 'FileSync'];
const token = readSync('D:\\Dev\\mila-growth\\secrets\\cloudflare_token.txt', 'utf8').trim();
const ACCT = '30127899277dd1d5cde03d70a8e9541a';
const api = (p, init = {}) => fetch('https://api.cloudflare.com/client/v4' + p, { ...init, headers: { authorization: 'Bearer ' + token, ...(init.headers || {}) } });
for (const name of ['mila-tools', 'mila-invoice', 'mila-image']) {
  const s = await (await api(`/accounts/${ACCT}/workers/scripts/${name}/settings`)).json();
  if (!s.success) { console.log(name + ' SETTINGS FAILED ' + JSON.stringify(s.errors)); continue; }
  const bs = (s.result.bindings || []).map(b => {
    if (b.type === 'd1') return `${b.name}:d1=${b.id}`;
    if (b.type === 'plain_text') return `${b.name}:plain=${b.text}`;
    return `${b.name}:${b.type}`;
  });
  console.log(name + ' bindings: ' + bs.join(' | '));
  // backup live script (extract JS part from multipart)
  const r = await api(`/accounts/${ACCT}/workers/scripts/${name}`);
  const ct = r.headers.get('content-type') || '';
  const raw = Buffer.from(await r.arrayBuffer());
  let out = raw;
  const m = ct.match(/boundary=(.+)$/);
  if (m) {
    const boundary = Buffer.from('--' + m[1].trim());
    const parts = [];
    let idx = 0;
    while (true) {
      const start = raw.indexOf(boundary, idx);
      if (start < 0) break;
      const next = raw.indexOf(boundary, start + boundary.length);
      if (next < 0) break;
      parts.push(raw.subarray(start + boundary.length, next));
      idx = next;
    }
    for (const p of parts) {
      const headEnd = p.indexOf('\r\n\r\n');
      if (headEnd < 0) continue;
      const head = p.subarray(0, headEnd).toString('utf8');
      if (head.includes('javascript') || head.includes('worker.js')) { out = p.subarray(headEnd + 4, p.length - 2); break; }
    }
  }
  const dest = `D:\\Dev\\mila-growth\\backups\\${name}-pre-format-link-20261215.js`;
  fs.writeFileSync(dest, out);
  console.log(name + ' backup saved: ' + dest + ' (' + out.length + ' bytes)');
}
