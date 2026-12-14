// Verify e2e outputs with pdf-lib: merged page count + rotation angles. node test/check-outputs.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { PDFDocument } = require(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'vendor', 'pdf-lib.min.js'));
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out_e2e');
const merged = await PDFDocument.load(fs.readFileSync(path.join(dir, 'merged.pdf')));
console.log('merged pages', merged.getPageCount());
if (merged.getPageCount() !== 5) throw new Error('merged must be 5 pages');
const rot = await PDFDocument.load(fs.readFileSync(path.join(dir, 'a-rotated.pdf')));
const angles = rot.getPages().map(p => p.getRotation().angle);
console.log('rotated angles', angles.join(','));
if (!angles.every(a => a === 90)) throw new Error('all pages must be rotated 90');
console.log('outputs OK');
