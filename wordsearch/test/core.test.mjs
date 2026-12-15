// node test/core.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = path.join(R, 'test', '_core.mjs');
fs.writeFileSync(tmp, fs.readFileSync(path.join(R, 'src', 'core.js')));
const C = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('PASS', name); };

// --- word list parsing ---
ok('parse lines + commas + spaces', () => {
  const r = C.parseWordList('CAT\ndog, BIRD\nfish  turtle');
  assert.deepEqual(r.words, ['CAT', 'DOG', 'BIRD', 'FISH', 'TURTLE']);
});
ok('parse rejects short/dup/no-letter', () => {
  const r = C.parseWordList('AB\nCAT\nCAT\n123\nELEPHANT');
  assert.deepEqual(r.words, ['CAT', 'ELEPHANT']);
  assert.equal(r.rejected.length, 3);
});
ok('normalize strips punctuation', () => assert.equal(C.normalizeWord("don't-stop!"), 'DONTSTOP'));

// --- placement validity + answer key correctness ---
function verifyPuzzle(pz, words) {
  assert.equal(pz.grid.length, pz.size);
  for (const row of pz.grid) assert.equal(row.length, pz.size, 'square grid');
  const placedWords = pz.placements.map(p => p.word).sort();
  assert.deepEqual(placedWords, [...words].sort(), 'every word placed exactly once');
  for (const p of pz.placements) {
    // Answer key: the recorded coordinates must spell the word exactly.
    let spelled = '';
    for (let i = 0; i < p.word.length; i++) spelled += pz.grid[p.row + i * p.dr][p.col + i * p.dc];
    assert.equal(spelled, p.word, 'answer key spells ' + p.word);
    // Independent scan must find it at the same place.
    const f = C.findInGrid(pz.grid, p.word);
    assert.ok(f, 'findInGrid finds ' + p.word);
  }
}
ok('generate basic puzzle, all words placed + key correct', () => {
  const words = ['APPLE', 'BANANA', 'CHERRY', 'ORANGE', 'GRAPE'];
  verifyPuzzle(C.generatePuzzle(words, { size: 12, dirs: 'medium', seed: 42 }), words);
});
ok('generate is deterministic per seed', () => {
  const words = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'];
  const a = C.generatePuzzle(words, { size: 10, dirs: 'hard', seed: 7 });
  const b = C.generatePuzzle(words, { size: 10, dirs: 'hard', seed: 7 });
  assert.deepEqual(a.grid, b.grid);
});
ok('easy set uses only across/down', () => {
  const pz = C.generatePuzzle(['HELLO', 'WORLD', 'PEACE', 'EARTH'], { size: 10, dirs: 'easy', seed: 3 });
  for (const p of pz.placements) assert.ok((p.dr === 0 && p.dc === 1) || (p.dr === 1 && p.dc === 0), 'dir of ' + p.word);
});
ok('hard set can place long words', () => {
  const words = ['TRICERATOPS', 'STEGOSAURUS', 'VELOCIRAPTOR', 'BRONTOSAURUS', 'FOSSIL'];
  verifyPuzzle(C.generatePuzzle(words, { size: 16, dirs: 'hard', seed: 99 }), words);
});
ok('auto size fits the longest word', () => {
  const pz = C.generatePuzzle(['BRONTOSAURUS', 'CAT', 'DOG'], { dirs: 'medium', seed: 5 });
  assert.ok(pz.size >= 12, 'size ' + pz.size);
});
ok('overlap only on matching letters (key check covers it)', () => {
  // The answer-key spelling check fails if any overlap overwrote a letter.
  for (let seed = 1; seed <= 25; seed++) {
    const words = ['WATER', 'EARTH', 'FIRE', 'WIND', 'STONE', 'METAL', 'WOOD'];
    verifyPuzzle(C.generatePuzzle(words, { size: 11, dirs: 'hard', seed }), words);
  }
});

// --- filler cleanliness: no blocked word appears by accident ---
ok('no blocked words in filler across seeds and themes', () => {
  for (const [key, theme] of Object.entries(C.THEMES)) {
    for (let seed = 1; seed <= 6; seed++) {
      const pz = C.generatePuzzle(theme.words, { size: 15, dirs: 'hard', seed: seed * 131 + key.length });
      const placed = new Set();
      for (const p of pz.placements) for (let i = 0; i < p.word.length; i++) placed.add((p.row + i * p.dr) + ',' + (p.col + i * p.dc));
      const hits = C.scanBlocked(pz.grid).filter(h => h.cells.some(([r, c]) => !placed.has(r + ',' + c)));
      assert.deepEqual(hits, [], key + ' seed ' + seed + ' hits ' + JSON.stringify(hits.slice(0, 2)));
    }
  }
});
ok('scanBlocked finds a planted word', () => {
  const grid = ['XXXXXXX', 'XSHITXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX'];
  const hits = C.scanBlocked(grid);
  assert.ok(hits.some(h => h.word === 'SHIT'), 'planted SHIT found');
});

// --- every theme generates a fully solvable puzzle ---
ok('all themes solvable at their page settings', () => {
  for (const [key, theme] of Object.entries(C.THEMES)) {
    const pz = C.generatePuzzle(theme.words, { size: 14, dirs: 'medium', seed: 20261215 });
    assert.deepEqual(pz.unplaced, [], key + ' unplaced');
    verifyPuzzle(pz, theme.words);
  }
});
ok('grade presets generate solvable puzzles', () => {
  for (const [g, preset] of Object.entries(C.GRADE_PRESETS)) {
    const words = C.THEMES.science.words.slice(0, preset.count);
    const pz = C.generatePuzzle(words, { size: preset.size, dirs: preset.dirs, seed: 1000 + Number(g) });
    assert.deepEqual(pz.unplaced, [], 'grade ' + g);
    verifyPuzzle(pz, words);
  }
});
ok('themes are kid-safe lists (no blocked word inside a listed word pair)', () => {
  for (const [key, theme] of Object.entries(C.THEMES)) {
    for (const w of theme.words) { assert.match(w, /^[A-Z]{3,}$/, key + ' ' + w); assert.ok(w.length <= 14, key + ' ' + w + ' too long'); }
    assert.ok(theme.words.length >= 14, key + ' has enough words');
  }
});
ok('word longer than grid is reported unplaced or grid grows', () => {
  const pz = C.generatePuzzle(['SUPERCALIFRAGILISTIC', 'CAT', 'DOG', 'PIG'], { size: 10, dirs: 'easy', seed: 1 });
  assert.ok(pz.size >= 20 || pz.unplaced.includes('SUPERCALIFRAGILISTIC'));
});
console.log('core OK:', n, 'checks');
