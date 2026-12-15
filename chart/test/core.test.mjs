// node test/core.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = path.join(R, 'test', '_core.mjs');
fs.writeFileSync(tmp, fs.readFileSync(path.join(R, 'src', 'core.js')));
const C = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('PASS', name); };

ok('parseTable: CSV with header row and label column', () => {
  const t = C.parseTable('Month,Sales,Costs\nJan,120,80\nFeb,190,95');
  assert.deepEqual(t.labels, ['Jan', 'Feb']);
  assert.equal(t.datasets.length, 2);
  assert.equal(t.datasets[0].name, 'Sales');
  assert.equal(t.datasets[1].name, 'Costs');
  assert.deepEqual(t.datasets[0].values, [120, 190]);
  assert.deepEqual(t.datasets[1].values, [80, 95]);
});
ok('parseTable: TSV paste from a spreadsheet', () => {
  const t = C.parseTable('Month\tSales\nJan\t120\nFeb\t190');
  assert.deepEqual(t.labels, ['Jan', 'Feb']);
  assert.equal(t.datasets[0].name, 'Sales');
  assert.deepEqual(t.datasets[0].values, [120, 190]);
});
ok('parseTable: no header, labels + one series gets default name', () => {
  const t = C.parseTable('Apples,320\nOranges,210');
  assert.deepEqual(t.labels, ['Apples', 'Oranges']);
  assert.equal(t.datasets.length, 1);
  assert.equal(t.datasets[0].name, 'Series 1');
  assert.deepEqual(t.datasets[0].values, [320, 210]);
});
ok('parseTable: single column of numbers becomes one series with numbered labels', () => {
  const t = C.parseTable('10\n25\n40');
  assert.deepEqual(t.labels, ['1', '2', '3']);
  assert.equal(t.datasets.length, 1);
  assert.deepEqual(t.datasets[0].values, [10, 25, 40]);
});
ok('parseTable: money, percent, blanks and junk cells', () => {
  const t = C.parseTable('Item,Amount\nRent,"$1,200"\nFood,30%\nFun,\nMisc,abc');
  assert.deepEqual(t.datasets[0].values, [1200, 30, null, null]);
  assert.deepEqual(t.labels, ['Item'.length ? 'Rent' : '', 'Food', 'Fun', 'Misc']);
});
ok('parseTable: quoted label with comma survives', () => {
  const t = C.parseTable('"Smith, Ann",5\nBob,7');
  assert.deepEqual(t.labels, ['Smith, Ann', 'Bob']);
  assert.deepEqual(t.datasets[0].values, [5, 7]);
});
ok('specToCsv round-trips through parseTable', () => {
  const spec = { title: '', type: 'bar', theme: 'lagoon', legend: true, labels: ['A', 'B'], datasets: [{ name: 'One', color: null, values: [1, 2] }, { name: 'Two', color: null, values: [3, null] }] };
  const back = C.parseTable(C.specToCsv(spec));
  assert.deepEqual(back.labels, ['A', 'B']);
  assert.deepEqual(back.datasets.map(d => d.name), ['One', 'Two']);
  assert.deepEqual(back.datasets[0].values, [1, 2]);
  assert.deepEqual(back.datasets[1].values, [3, null]);
});
ok('niceScale: 0..97 rounds to 0..100 by 20', () => {
  const s = C.niceScale(0, 97, 5);
  assert.equal(s.min, 0); assert.equal(s.max, 100); assert.equal(s.step, 20);
  assert.deepEqual(s.ticks, [0, 20, 40, 60, 80, 100]);
});
ok('niceScale: negatives and small decimals', () => {
  const s = C.niceScale(-35, 40, 5);
  assert.ok(s.min <= -35 && s.max >= 40);
  assert.ok(s.ticks.includes(0));
  const d = C.niceScale(0, 0.9, 5);
  assert.ok(d.max >= 0.9 && d.step <= 0.25);
  const z = C.niceScale(0, 0, 5);
  assert.equal(z.max, 1);
});
ok('dataRange always includes zero', () => {
  const spec = { datasets: [{ values: [5, 9] }, { values: [-3, null] }] };
  assert.deepEqual(C.dataRange(spec), { min: -3, max: 9 });
  assert.deepEqual(C.dataRange({ datasets: [] }), { min: 0, max: 1 });
});
ok('pieSlices: fractions sum to 1, angles sweep from top', () => {
  const { total, slices } = C.pieSlices([50, 25, 25]);
  assert.equal(total, 100);
  assert.ok(Math.abs(slices.reduce((a, s) => a + s.frac, 0) - 1) < 1e-12);
  assert.ok(Math.abs(slices[0].start + Math.PI / 2) < 1e-12);
  assert.ok(Math.abs(slices[2].end - Math.PI * 1.5) < 1e-9);
  const neg = C.pieSlices([10, -5, null]);
  assert.equal(neg.total, 10);
  assert.equal(neg.slices[1].frac, 0);
});
ok('colors: theme cycle, dataset override, slice cycle, normalize', () => {
  const spec = { theme: 'lagoon', datasets: [{ color: null }, { color: '#FF0000' }] };
  assert.equal(C.datasetColor(spec, 0), '#2563eb');
  assert.equal(C.datasetColor(spec, 1), '#ff0000');
  assert.equal(C.sliceColor(spec, 1), '#0891b2');
  assert.equal(C.sliceColor(spec, 9), C.THEMES.lagoon[1]);
  assert.equal(C.normalizeColor('#abc'), '#aabbcc');
  assert.equal(C.normalizeColor('red'), null);
  assert.equal(C.normalizeColor('#12345'), null);
});
ok('validateSpec: empty, no numbers, negative pie', () => {
  assert.equal(C.validateSpec(C.createSpec()).length, 1);
  const junk = { ...C.createSpec(), labels: ['A'], datasets: [{ name: 'S', values: [null] }] };
  assert.equal(C.validateSpec(junk).length, 1);
  const neg = { ...C.createSpec(), type: 'pie', labels: ['A', 'B'], datasets: [{ name: 'S', values: [5, -1] }] };
  assert.equal(C.validateSpec(neg).length, 1);
  const good = { ...C.createSpec(), labels: ['A'], datasets: [{ name: 'S', values: [5] }] };
  assert.equal(C.validateSpec(good).length, 0);
});
ok('featuresFor: free vs pro gates', () => {
  const f = C.featuresFor(false);
  assert.deepEqual(f.types, ['bar', 'line', 'pie']);
  assert.equal(f.maxDatasets, 1);
  assert.equal(f.csvImport, false); assert.equal(f.svg, false); assert.equal(f.hires, false);
  const p = C.featuresFor(true);
  assert.deepEqual(p.types, ['bar', 'line', 'pie', 'doughnut']);
  assert.equal(p.maxDatasets, C.MAX_DATASETS);
  assert.equal(p.csvImport && p.svg && p.hires && p.customColors && p.themes, true);
  assert.equal(C.typeAllowed('doughnut', false), false);
  assert.equal(C.typeAllowed('doughnut', true), true);
});
ok('buildSvg bar: rects per value, escaped title, axis ticks', () => {
  const spec = { title: 'Sales <2026>', type: 'bar', theme: 'lagoon', legend: true, labels: ['Jan', 'Feb'], datasets: [{ name: 'Sales', color: null, values: [100, 50] }] };
  const svg = C.buildSvg(spec);
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('Sales &lt;2026&gt;'));
  assert.equal((svg.match(/<rect x=/g) || []).length >= 2, true);
  assert.ok(svg.includes('>100</text>'), 'top tick label');
  assert.ok(svg.includes('>Jan</text>'));
});
ok('buildSvg pie and doughnut: slice paths and center hole', () => {
  const spec = { title: '', type: 'pie', theme: 'lagoon', legend: true, labels: ['A', 'B'], datasets: [{ name: 'S', color: null, values: [75, 25] }] };
  const svg = C.buildSvg(spec);
  assert.equal((svg.match(/<path/g) || []).length, 2);
  assert.ok(svg.includes('A 75%'), 'legend shows pct');
  const dg = C.buildSvg({ ...spec, type: 'doughnut' });
  assert.ok(/<circle[^>]*fill="#ffffff"/.test(dg), 'doughnut hole');
});
ok('buildSvg line: polyline with points', () => {
  const spec = { title: '', type: 'line', theme: 'sunset', legend: true, labels: ['A', 'B', 'C'], datasets: [{ name: 'S', color: null, values: [1, 3, 2] }] };
  const svg = C.buildSvg(spec);
  assert.ok(svg.includes('<polyline'));
  assert.ok(svg.includes(C.THEMES.sunset[0]));
});
ok('legendLayout wraps long legends and honors legend=false', () => {
  const spec = { type: 'pie', theme: 'lagoon', legend: true, labels: Array.from({ length: 12 }, (_, i) => 'Category ' + i), datasets: [{ name: 'S', color: null, values: Array(12).fill(10) }] };
  const lay = C.legendLayout(spec, 920);
  assert.ok(lay.rows.length >= 2, 'wraps to 2+ rows');
  assert.ok(lay.height > 24);
  assert.equal(C.legendLayout({ ...spec, legend: false }, 920).height, 0);
});
console.log('core OK:', n, 'checks');
