// Mila Word Search core: pure word-search puzzle generation. No network, no deps.
// A puzzle is { size, grid: [row strings], placements: [{word,row,col,dr,dc}], unplaced: [words] }.
// The answer key IS the placements list: grid[row + i*dr][col + i*dc] === word[i] for every placement.

export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeWord(w) {
  return String(w == null ? '' : w).toUpperCase().replace(/[^A-Z]/g, '');
}

// Parse a free-form word list (one word per line, or comma / space separated).
// Returns { words: [unique normalized words], rejected: [{ raw, reason }] }.
export function parseWordList(text, opts = {}) {
  const min = opts.minLen || 3, max = opts.maxLen || 24, cap = opts.maxWords || 60;
  const seen = new Set(), words = [], rejected = [];
  for (const raw of String(text || '').split(/[\n,;]+/)) {
    for (const piece of raw.split(/\s+/)) {
      const rawPiece = piece.trim(); if (!rawPiece) continue;
      const w = normalizeWord(rawPiece);
      if (!w) { rejected.push({ raw: rawPiece, reason: 'no letters' }); continue; }
      if (w.length < min) { rejected.push({ raw: rawPiece, reason: 'too short (min ' + min + ' letters)' }); continue; }
      if (w.length > max) { rejected.push({ raw: rawPiece, reason: 'too long (max ' + max + ' letters)' }); continue; }
      if (seen.has(w)) { rejected.push({ raw: rawPiece, reason: 'duplicate' }); continue; }
      if (words.length >= cap) { rejected.push({ raw: rawPiece, reason: 'list full (max ' + cap + ' words)' }); continue; }
      seen.add(w); words.push(w);
    }
  }
  return { words, rejected };
}

export const DIRS = {
  E: [0, 1], SE: [1, 1], S: [1, 0], SW: [1, -1],
  W: [0, -1], NW: [-1, -1], N: [-1, 0], NE: [-1, 1]
};
export const DIR_SETS = {
  easy: ['E', 'S'],
  medium: ['E', 'S', 'SE', 'NE'],
  hard: ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE']
};

// Filler letters weighted toward common English letters so grids read naturally.
const FILL = 'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';
function fillLetter(rng) { return FILL[Math.floor(rng() * FILL.length)]; }

// Words that must never appear by accident in the filler (checked as contiguous
// substrings in every row, column and diagonal, forwards and backwards).
export const BLOCKED = ['FUCK', 'SHIT', 'BITCH', 'BASTARD', 'WHORE', 'SLUT', 'DICK', 'COCK', 'PUSSY', 'CUNT', 'NIGGER', 'NIGGA', 'FAGGOT', 'RAPE', 'PORN', 'JIZZ', 'DILDO', 'ANUS', 'TIT', 'SEX', 'ASS', 'CUM', 'FAG', 'PISS', 'BOOB', 'DAMN', 'HELL', 'NAZI', 'KKK'];

// Scan a grid (array of row strings) for blocked substrings. Returns hits with
// the cells that form them, so the filler repair can change a filler cell.
export function scanBlocked(grid, list = BLOCKED) {
  const n = grid.length, hits = [];
  const lines = [];
  for (let r = 0; r < n; r++) lines.push([...grid[r]].map((ch, c) => [ch, r, c]));
  for (let c = 0; c < n; c++) { const L = []; for (let r = 0; r < n; r++) L.push([grid[r][c], r, c]); lines.push(L); }
  for (let d = -(n - 1); d < n; d++) { const L = []; for (let r = 0; r < n; r++) { const c = r - d; if (c >= 0 && c < n) L.push([grid[r][c], r, c]); } if (L.length >= 3) lines.push(L); }
  for (let d = 0; d < 2 * n - 1; d++) { const L = []; for (let r = 0; r < n; r++) { const c = d - r; if (c >= 0 && c < n) L.push([grid[r][c], r, c]); } if (L.length >= 3) lines.push(L); }
  for (const L of lines) {
    const fwd = L.map(x => x[0]).join(''), rev = fwd.split('').reverse().join('');
    for (const w of list) {
      for (const [s, flip] of [[fwd, false], [rev, true]]) {
        let i = s.indexOf(w);
        while (i >= 0) {
          const cells = [];
          for (let k = 0; k < w.length; k++) { const cell = flip ? L[L.length - 1 - (i + k)] : L[i + k]; cells.push([cell[1], cell[2]]); }
          hits.push({ word: w, cells });
          i = s.indexOf(w, i + 1);
        }
      }
    }
  }
  return hits;
}

// Independent checker: find a word in a grid scanning all 8 directions.
// Used by the tests to prove every placed word (and the answer key) is right.
export function findInGrid(grid, word) {
  const n = grid.length;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    for (const [dr, dc] of Object.values(DIRS)) {
      let i = 0;
      while (i < word.length) {
        const rr = r + i * dr, cc = c + i * dc;
        if (rr < 0 || cc < 0 || rr >= n || cc >= n || grid[rr][cc] !== word[i]) break;
        i++;
      }
      if (i === word.length) return { row: r, col: c, dr, dc };
    }
  }
  return null;
}

function tryPlaceAll(words, size, dirNames, rng) {
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  const placements = [];
  const dirs = dirNames.map(d => DIRS[d]);
  for (const w of words) {
    let placed = false;
    for (let t = 0; t < 300 && !placed; t++) {
      const [dr, dc] = dirs[Math.floor(rng() * dirs.length)];
      const r0 = Math.floor(rng() * size), c0 = Math.floor(rng() * size);
      const rEnd = r0 + dr * (w.length - 1), cEnd = c0 + dc * (w.length - 1);
      if (rEnd < 0 || cEnd < 0 || rEnd >= size || cEnd >= size) continue;
      let ok = true;
      for (let i = 0; i < w.length; i++) { const cell = grid[r0 + i * dr][c0 + i * dc]; if (cell !== '' && cell !== w[i]) { ok = false; break; } }
      if (!ok) continue;
      for (let i = 0; i < w.length; i++) grid[r0 + i * dr][c0 + i * dc] = w[i];
      placements.push({ word: w, row: r0, col: c0, dr, dc });
      placed = true;
    }
    if (!placed) return null;
  }
  return { grid, placements };
}

// Generate a puzzle. opts: { size, dirs: 'easy'|'medium'|'hard' or [dirNames], seed }
// Retries with a fresh layout, then with a slightly bigger grid, before giving up
// on a word (reported in unplaced). Filler is repaired so no BLOCKED word appears
// by accident across filler letters.
export function generatePuzzle(inputWords, opts = {}) {
  const words = [...new Set((inputWords || []).map(normalizeWord).filter(w => w.length >= 2))].sort((a, b) => b.length - a.length);
  if (!words.length) throw new Error('no usable words');
  const dirNames = Array.isArray(opts.dirs) ? opts.dirs : (DIR_SETS[opts.dirs] || DIR_SETS.medium);
  const longest = words.reduce((m, w) => Math.max(m, w.length), 0);
  const auto = Math.max(longest, Math.ceil(Math.sqrt(words.join('').length * 2.4)));
  let size = Math.max(opts.size || 0, longest, Math.min(auto, 20));
  size = Math.min(size, 30);
  const rng = mulberry32(opts.seed == null ? (Date.now() % 2147483647) : opts.seed);
  let best = null;
  for (const sz of [size, size + 2, size + 4]) {
    if (sz > 30) break;
    for (let attempt = 0; attempt < 30; attempt++) {
      const r = tryPlaceAll(words, sz, dirNames, rng);
      if (r) { best = { ...r, size: sz }; break; }
    }
    if (best) break;
    size = sz;
  }
  if (!best) {
    // Last resort: place what fits one by one on the biggest grid.
    const sz = Math.min(30, size + 4);
    const grid = Array.from({ length: sz }, () => Array(sz).fill(''));
    const placements = [], unplaced = [];
    const dirs = dirNames.map(d => DIRS[d]);
    for (const w of words) {
      let done = false;
      outer: for (let t = 0; t < 2000 && !done; t++) {
        const [dr, dc] = dirs[Math.floor(rng() * dirs.length)];
        const r0 = Math.floor(rng() * sz), c0 = Math.floor(rng() * sz);
        const rEnd = r0 + dr * (w.length - 1), cEnd = c0 + dc * (w.length - 1);
        if (rEnd < 0 || cEnd < 0 || rEnd >= sz || cEnd >= sz) continue;
        for (let i = 0; i < w.length; i++) { const cell = grid[r0 + i * dr][c0 + i * dc]; if (cell !== '' && cell !== w[i]) continue outer; }
        for (let i = 0; i < w.length; i++) grid[r0 + i * dr][c0 + i * dc] = w[i];
        placements.push({ word: w, row: r0, col: c0, dr, dc }); done = true;
      }
      if (!done) unplaced.push(w);
    }
    best = { grid, placements, size: sz, unplaced };
  }
  const placedCells = new Set();
  for (const p of best.placements) for (let i = 0; i < p.word.length; i++) placedCells.add((p.row + i * p.dr) + ',' + (p.col + i * p.dc));
  const grid = best.grid;
  for (let r = 0; r < best.size; r++) for (let c = 0; c < best.size; c++) if (grid[r][c] === '') grid[r][c] = fillLetter(rng);
  // Repair accidental blocked words in the filler (never touch placed letters).
  for (let round = 0; round < 80; round++) {
    const rows = grid.map(row => row.join(''));
    const hits = scanBlocked(rows);
    const fixable = hits.filter(h => h.cells.some(([r, c]) => !placedCells.has(r + ',' + c)));
    if (!fixable.length) break;
    for (const h of fixable) {
      const cell = h.cells.find(([r, c]) => !placedCells.has(r + ',' + c));
      if (!cell) continue;
      const [r, c] = cell;
      let nl = fillLetter(rng);
      if (nl === grid[r][c]) nl = nl === 'E' ? 'A' : 'E';
      grid[r][c] = nl;
    }
  }
  return { size: best.size, grid: grid.map(row => row.join('')), placements: best.placements, unplaced: best.unplaced || [] };
}

// Built-in themed word lists (kid-safe, classroom-safe). Used by the themed
// pages and the theme picker; every list is exercised by the core tests.
export const THEMES = {
  animals: { label: 'Animals', words: ['ELEPHANT', 'GIRAFFE', 'PENGUIN', 'DOLPHIN', 'TURTLE', 'RABBIT', 'MONKEY', 'ZEBRA', 'TIGER', 'PANDA', 'KOALA', 'CAMEL', 'DONKEY', 'FROG', 'OCTOPUS', 'HORSE'] },
  space: { label: 'Space', words: ['PLANET', 'ROCKET', 'ASTRONAUT', 'GALAXY', 'COMET', 'ORBIT', 'TELESCOPE', 'MOON', 'STAR', 'SATURN', 'JUPITER', 'MARS', 'VENUS', 'METEOR', 'LUNAR', 'SOLAR'] },
  ocean: { label: 'Ocean', words: ['WHALE', 'SHARK', 'CORAL', 'SEASHELL', 'OCTOPUS', 'TURTLE', 'WAVE', 'TIDE', 'PEARL', 'ANCHOR', 'SAILBOAT', 'DOLPHIN', 'STARFISH', 'SEAHORSE', 'JELLYFISH', 'SAND'] },
  christmas: { label: 'Christmas', words: ['SANTA', 'REINDEER', 'SNOWMAN', 'WREATH', 'GARLAND', 'STOCKING', 'MISTLETOE', 'JINGLE', 'SLEIGH', 'CAROL', 'COCOA', 'GINGERBREAD', 'ELF', 'PRESENT', 'CANDLE', 'HOLLY'] },
  halloween: { label: 'Halloween', words: ['PUMPKIN', 'GHOST', 'WITCH', 'BAT', 'SPIDER', 'SKELETON', 'VAMPIRE', 'MUMMY', 'CANDY', 'HAUNTED', 'BROOM', 'COSTUME', 'SPOOKY', 'GOBLIN', 'MOON', 'OWL'] },
  science: { label: 'Science', words: ['ATOM', 'MOLECULE', 'MAGNET', 'VOLCANO', 'FOSSIL', 'GRAVITY', 'ENERGY', 'CRYSTAL', 'PRISM', 'MINERAL', 'OXYGEN', 'CARBON', 'CIRCUIT', 'ROBOT', 'BEAKER', 'ORBIT'] },
  food: { label: 'Food', words: ['PIZZA', 'PASTA', 'BURGER', 'SALAD', 'APPLE', 'BANANA', 'CHEESE', 'BREAD', 'SOUP', 'TACO', 'SUSHI', 'PANCAKE', 'MUFFIN', 'CARROT', 'LEMON', 'HONEY'] },
  sports: { label: 'Sports', words: ['SOCCER', 'FOOTBALL', 'TENNIS', 'GOLF', 'SWIMMING', 'RUNNING', 'BOXING', 'SKIING', 'HOCKEY', 'KARATE', 'CYCLING', 'BASEBALL', 'BASKETBALL', 'VOLLEYBALL', 'ARCHERY', 'SURFING'] },
  school: { label: 'School', words: ['PENCIL', 'ERASER', 'RULER', 'NOTEBOOK', 'TEACHER', 'DESK', 'BACKPACK', 'CRAYON', 'MARKER', 'GLUE', 'SCISSORS', 'BOOK', 'LUNCH', 'RECESS', 'GLOBE', 'MAP'] },
  garden: { label: 'Garden', words: ['FLOWER', 'TULIP', 'GARDEN', 'SEED', 'RAIN', 'SUNSHINE', 'BUTTERFLY', 'BEE', 'BLOOM', 'PETAL', 'SPROUT', 'MEADOW', 'ROSE', 'SOIL', 'LEAF', 'VINE'] },
  dinosaurs: { label: 'Dinosaurs', words: ['TRICERATOPS', 'STEGOSAURUS', 'VELOCIRAPTOR', 'BRONTOSAURUS', 'FOSSIL', 'CLAW', 'ROAR', 'JURASSIC', 'EXTINCT', 'BONES', 'EGG', 'TAIL', 'SPIKES', 'HERD', 'SWAMP', 'FERN'] }
};

// Grade presets for the classroom pages: bigger grids, more directions and
// more words as the grade rises.
export const GRADE_PRESETS = {
  '1': { label: '1st grade', size: 10, dirs: 'easy', count: 8 },
  '2': { label: '2nd grade', size: 12, dirs: 'easy', count: 10 },
  '3': { label: '3rd grade', size: 14, dirs: 'medium', count: 12 },
  '4': { label: '4th grade', size: 15, dirs: 'medium', count: 14 },
  '5': { label: '5th grade', size: 16, dirs: 'hard', count: 16 }
};

const MilaCore = { mulberry32, normalizeWord, parseWordList, DIRS, DIR_SETS, BLOCKED, scanBlocked, findInGrid, generatePuzzle, THEMES, GRADE_PRESETS };
if (typeof globalThis !== 'undefined') globalThis.MilaCore = MilaCore;
export default MilaCore;
