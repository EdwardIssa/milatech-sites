// Make real PDF fixtures for the e2e: a.pdf (3 pages) and b.pdf (2 pages), drawn content, a.pdf page 2 is landscape.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { PDFDocument, StandardFonts, rgb } = require(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'vendor', 'pdf-lib.min.js'));
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures'); fs.mkdirSync(out, { recursive: true });
async function make(name, pages) {
  const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const [w, h, label] of pages) { const p = doc.addPage([w, h]); p.drawText(label, { x: 40, y: h - 60, size: 20, font, color: rgb(0.1, 0.1, 0.3) }); }
  fs.writeFileSync(path.join(out, name), await doc.save());
  console.log(name, pages.length, 'pages');
}
await make('a.pdf', [[612, 792, 'Alpha page 1'], [792, 612, 'Alpha page 2 landscape'], [612, 792, 'Alpha page 3']]);
await make('b.pdf', [[612, 792, 'Bravo page 1'], [612, 792, 'Bravo page 2']]);
