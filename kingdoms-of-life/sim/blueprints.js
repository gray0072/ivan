'use strict';

// Kingdoms of Life — molecule blueprints, their assembly and the artifact molecules of the Leaders
// (spec/molecules.md, spec/code.md › Blueprints). No DOM: the assembly screen (ui/assembly.js), the Blueprint Book
// (ui/blueprints.js), the cheats and the Node tools (tools/blueprint-check.js, tools/economy-check.js) all go through
// the same functions here.
//   - A blueprint is found on the map (sim/leader.js visit() adds it to G.bp.known) or given by the mentor (glucose).
//   - The layout of a blueprint (bpLayout) is the list of places of the assembly screen, built from data/molecules.js:
//     an open model gives a place per atom (heavy atoms 'atom', hydrogens 'h'), a whole block gives one place
//     ('block'); `bonds` of a place is its number of bonds (inside the model, the links between blocks, the free
//     bonds of a chain link) — what the Advanced mode shows. At most ASM_MAX_SLOTS atom and block places.
//   - A placement is a list with a piece per place ('C', 'H', 'phosphate' or null). placeCheck() says whether a piece
//     fits a place: in the Basic mode the place has the colour of its element; in the Advanced mode the atom must have
//     as many bonds (its valence) as the place shows — both give the same answer, data/molecules.js keeps the
//     valences unique within a molecule (tools/data-check.js). A wrong piece may sit in a place (the screen marks it);
//     the molecule is finished when every place holds the right piece (asmState().done).
//   - The ready part (session 10a): a big molecule opens partly placed — asmReadyLevel / asmReady / asmStart (the first
//     assembly of the game in Basic: all but the –OH / –NH groups; later: the carbon skeleton; Advanced: less).
//   - assemble(id, placed, leader) pays the formula's stored atoms (MOLECULES[id].cost), marks the molecule
//     assembled (G.bp.assembled: a building molecule opens its building, sim/colony.js), and for an artifact
//     molecule puts it on the Leader (if it has a free slot and no such molecule yet) or in the store, G.bp.store.
//   - A Leader carries up to MOLECULE_SLOTS artifact molecules in l.mol, never two of the same. equip / unequip move
//     one between the store and a Leader, anywhere on the map. leaderBonus(l, stat) sums the bonuses of what a Leader
//     carries — battle (session 4) reads it; leaderStat(l, 'att') is the stat with its bonus.
// Every can… returns { ok: true, … } or a refusal { ok: false, why, params, missing, go } (spec/code.md › Ground
// rules). Emits `assembled`, `equipped`, `unequipped`, `refused`.

// ── formulas ──

// 'C6H12O6' → { C: 6, H: 12, O: 6 }
function formulaAtoms(f) {
  const out = {};
  for (const a of String(f).matchAll(/([A-Z][a-z]?)(\d*)/g)) if (a[1]) out[a[1]] = (out[a[1]] || 0) + (a[2] ? +a[2] : 1);
  return out;
}
// the order pieces are listed in the tray: blocks first, then the atoms
const ASM_ATOM_ORDER = ['C', 'N', 'O', 'P', 'S', 'Ca', 'Mg', 'Fe', 'Na', 'Cl', 'H'];
// session 13c: an ion (Na⁺, Cl⁻ of the salt crystal: data/atoms.js `ion`) is its own kind of piece and place — no
// bonds, a charge; the Advanced mode shows the charge of the place (+ or −) and an ion fits the place of its charge
function pieceKind(piece) { return ATOMS[piece] ? (piece === 'H' ? 'h' : ATOMS[piece].ion ? 'ion' : 'atom') : 'block'; }

// ── the layout of the assembly screen ──

const bpLayouts = {};
// → { mol, slots: [{ kind: 'atom'|'h'|'block', piece, x, y, r, bonds, part, atoms, model?, at?, color?, name?, hull? }],
//     lines: [{ a, b, order, x1, y1, x2, y2 }] (bonds between places; a whole block's own bonds are in its model),
//     ext: [{ x, y, dx, dy }] (free bonds of a chain link), box: { x0, y0, x1, y1 }, need: { C: 6 … },
//     pieces: [{ piece, kind, n, name?, color?, model? }] }
// Coordinates are in bond lengths, y down (data/molecules.js).
function bpLayout(id) {
  if (bpLayouts[id]) return bpLayouts[id];
  const m = MOLECULES[id];
  const parts = m.blocks || [{ id: 'model', open: true, at: [0, 0], model: m.model }];
  // the bonds of every atom: inside its model, the links between blocks, the free bonds of a chain link
  const deg = parts.map((b) => b.model.atoms.map(() => 0));
  parts.forEach((b, bi) => b.model.bonds.forEach(([i, j, o]) => { deg[bi][i] += o; deg[bi][j] += o; }));
  (m.links || []).forEach(([a, i, b, j, o]) => { deg[a][i] += o; deg[b][j] += o; });
  (m.ext || []).forEach(([a, i]) => { deg[a][i] += 1; });
  const slots = [], lines = [], where = [];
  parts.forEach((b, bi) => {
    const ax = b.at[0], ay = b.at[1], map = [];
    if (b.open) {
      b.model.atoms.forEach(([el, x, y], i) => {
        map[i] = { slot: slots.length, x: x + ax, y: y + ay };
        // session 11c: an atom with a charge (ozone's O⁺ / O⁻) needs its valence: its bonds less the charge; a metal in
        // the centre of a ring (Mg, Fe) has a bigger place
        const ch = b.model.atoms[i][3] || 0;
        slots.push({ kind: pieceKind(el), piece: el, x: x + ax, y: y + ay, r: el === 'H' ? 0.24 : ASM_BIG_ATOMS.includes(el) ? 0.6 : asmLarge(id, el) ? 0.48 : 0.36, big: asmBig(id, el), bonds: deg[bi][i] - ch, charge: ch, part: bi, atoms: { [el]: 1 } });
      });
      b.model.bonds.forEach(([i, j, o]) => lines.push({ a: map[i].slot, b: map[j].slot, order: o, x1: map[i].x, y1: map[i].y, x2: map[j].x, y2: map[j].y }));
    } else {
      const pts = b.model.atoms.map(([, x, y]) => [x + ax, y + ay]);
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      const r = Math.max(...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy))) + 0.3;
      let links = 0;
      (m.links || []).forEach(([a, , c, , o]) => { if (a === bi || c === bi) links += o; });
      (m.ext || []).forEach(([a]) => { if (a === bi) links++; });
      const idx = slots.length;
      slots.push({ kind: 'block', piece: b.id, x: cx, y: cy, r, bonds: links, part: bi, atoms: formulaAtoms(b.formula),
        model: b.model, at: b.at, color: b.color, name: b.name, hull: hullOf(pts, 0.42), ready: !!b.ready });
      pts.forEach((p, i) => { map[i] = { slot: idx, x: p[0], y: p[1] }; });
    }
    where[bi] = map;
  });
  (m.links || []).forEach(([a, i, b, j, o]) => {
    const p = where[a][i], q = where[b][j];
    lines.push({ a: p.slot, b: q.slot, order: o, x1: p.x, y1: p.y, x2: q.x, y2: q.y });
  });
  // a free bond of a chain link points away from the atom's other bonds
  const ext = (m.ext || []).map(([a, i]) => {
    const b = parts[a], [, x0, y0] = b.model.atoms[i];
    let dx = 0, dy = 0;
    b.model.bonds.forEach(([p, q]) => {
      if (p !== i && q !== i) return;
      const o = b.model.atoms[p === i ? q : p];
      const d = Math.hypot(o[1] - x0, o[2] - y0) || 1;
      dx -= (o[1] - x0) / d; dy -= (o[2] - y0) / d;
    });
    const d = Math.hypot(dx, dy) || 1;
    return { x: x0 + b.at[0], y: y0 + b.at[1], dx: dx / d, dy: dy / d };
  });
  // the box of every atom drawn (a whole block's atoms too) and the free bonds
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const grow = (x, y, r) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
  parts.forEach((b) => b.model.atoms.forEach(([el, x, y]) => grow(x + b.at[0], y + b.at[1], el === 'H' ? 0.3 : 0.42)));
  for (const e of ext) grow(e.x + e.dx * 0.9, e.y + e.dy * 0.9, 0.2);
  // the tray: one kind of piece per button, with how many places it fills
  const count = {};
  for (const s of slots) count[s.piece] = (count[s.piece] || 0) + 1;
  const pieces = [];
  for (const s of slots) if (s.kind === 'block' && !pieces.some((p) => p.piece === s.piece)) pieces.push({ piece: s.piece, kind: 'block', n: count[s.piece], name: s.name, color: s.color, model: s.model });
  for (const a of ASM_ATOM_ORDER) if (count[a]) pieces.push({ piece: a, kind: pieceKind(a), n: count[a] });
  const L = { mol: id, slots, lines, ext, box: { x0, y0, x1, y1 }, need: formulaAtoms(m.formula), pieces };
  bpLayouts[id] = L;
  return L;
}

// the outline of a block: the convex hull of its atoms, pushed out by pad (a list of [x, y])
function hullOf(pts, pad) {
  const ring = [];
  for (const [x, y] of pts) for (let k = 0; k < 8; k++) ring.push([x + pad * Math.cos(k * Math.PI / 4), y + pad * Math.sin(k * Math.PI / 4)]);
  ring.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const p of ring) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
  for (let i = ring.length - 1; i >= 0; i--) { const p = ring[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
  return lower.slice(0, -1).concat(upper.slice(0, -1)).map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
}

// the places that need a decision (atoms and blocks; the hydrogens are filled in one go)
function asmSlotCount(id) { return bpLayout(id).slots.filter((s) => s.kind !== 'h').length; }
// session 11c: the atoms that get a bigger place (a metal in the centre of a ring)
const ASM_BIG_ATOMS = ['Mg', 'Fe'];
// session 12c: in chapter 3's molecules S and Ca are large atoms (they really are bigger than O): their places are bigger,
// so the Advanced mode tells them from O, which makes as many bonds (cysteine's S, calcium carbonate's Ca)
const ASM_LARGE_ATOMS = ['S', 'Ca'];
function asmLarge(id, el) { return (MOLECULES[id].chapter || 1) >= 3 && ASM_LARGE_ATOMS.includes(el); }
// a big place: a metal in a ring's centre, or a large atom of chapter 3
function asmBig(id, el) { return ASM_BIG_ATOMS.includes(el) || asmLarge(id, el); }
// the most places a blueprint may have: chapter 2's are short (spec/chapter2.md › 7.5)
function asmMaxSlots(id) { return MOLECULES[id].chapter >= 2 ? ASM_MAX_SLOTS_CH2 : ASM_MAX_SLOTS; }
// the blueprints of the game's chapter (the Blueprint Book, the cheats): chapter 1's (no `chapter`) in chapter 1; in a
// later chapter its own and those known (the legacy of the chapter before)
function bookMolecules() {
  const ch = (G && G.chapter) || 1;
  return Object.keys(MOLECULES).filter((id) => (MOLECULES[id].chapter || 1) === ch || (G && G.bp.known.includes(id)));
}

// ── a placement ──

function asmEmpty(id) { return bpLayout(id).slots.map(() => null); }

// ── the ready part (session 10a): a big molecule does not start empty ──
// How much comes ready when an assembly opens → 'most' | 'skeleton' | 'none':
// a big molecule is one with at least ASM_READY_MIN atom places (hydrogens too: glucose, creatine, adrenaline, Vitamin A)
//   - 'most' — a big molecule as the first assembly of the game in the Basic mode (day 1's glucose): the carbon
//     skeleton, the hydrogens on its carbons and every other heavy atom that holds no hydrogen (glucose's ring oxygen) —
//     only the –OH / –NH groups are left: glucose = 5 O and 5 H, two taps of "all";
//   - 'skeleton' — a big molecule later in the Basic mode, or first in the Advanced mode: its carbons are ready
//     ("carbon is the skeleton of life's molecules");
//   - 'none' — small molecules, and big ones in the Advanced mode after the first assembly.
// Whole blocks come ready only when marked so (below; else each is one tap). `first` is true while no molecule is assembled yet (G.bp.assembled).
// Session 11c: a whole block with `ready: true` (chapter 2's big rings: chlorophyll, haem, the lignin link's carbon ring)
// always comes placed, in both modes, first or later — the 'part' level when it is all that comes ready (chlorophyll:
// only its Mg is left to place).
function asmReadyLevel(id, mode, first) {
  const L = bpLayout(id), open = L.slots.filter((s) => s.kind !== 'block').length;
  if (first === undefined) first = !(G && G.bp && G.bp.assembled.length);
  const part = L.slots.some((s) => s.ready) ? 'part' : 'none';
  if (open < ASM_READY_MIN) return part;
  if (mode !== 'advanced') return first ? 'most' : 'skeleton';
  return first ? 'skeleton' : part;
}
// the places that come ready → [slot index]; never every place (at least one is left to the player)
function asmReady(id, mode, first) {
  const L = bpLayout(id), level = asmReadyLevel(id, mode, first);
  const out = L.slots.map((s, i) => (s.ready ? i : -1)).filter((i) => i >= 0);
  if (level === 'none' || level === 'part') return out.length < L.slots.length ? out : [];
  const nb = L.slots.map(() => []);
  for (const ln of L.lines) { nb[ln.a].push(ln.b); nb[ln.b].push(ln.a); }
  const isC = (i) => L.slots[i].kind === 'atom' && L.slots[i].piece === 'C';
  L.slots.forEach((s, i) => {
    if (s.kind === 'block') return;
    if (isC(i)) { out.push(i); return; }
    if (level !== 'most') return;
    if (s.kind === 'h' && nb[i].some(isC)) out.push(i);
    else if (s.kind === 'atom' && !nb[i].some((j) => L.slots[j].kind === 'h')) out.push(i);
  });
  return out.length < L.slots.length ? out : [];
}
// the placement an assembly opens with: the ready pieces in their places, the rest empty
function asmStart(id, mode, first) {
  const placed = asmEmpty(id), L = bpLayout(id);
  for (const i of asmReady(id, mode, first)) placed[i] = L.slots[i].piece;
  return placed;
}
// the right piece in every place (the tools, the cheats, a finished molecule shown again)
function asmSolve(id) { return bpLayout(id).slots.map((s) => s.piece); }

// does the piece fit place i → { ok: true } or a refusal; `mode` 'basic' | 'advanced' only changes the explanation.
// A piece of another kind (an atom on a block's place, H on a heavy atom's place) is not a target: { ok: false, kind: true }.
function placeCheck(id, i, piece, mode) {
  const s = bpLayout(id).slots[i];
  if (!s) return refuse('No such place.');
  if (pieceKind(piece) !== s.kind) {
    return refuse('This piece does not go here.', {}, { kind: true });
  }
  if (s.kind === 'block') {
    if (piece === s.piece) return { ok: true };
    return refuse('This place is shaped for the {block}.', { block: s.name });
  }
  if (s.kind === 'ion') {
    if (mode === 'advanced') return ATOMS[piece].ion === ATOMS[s.piece].ion ? { ok: true } : refuse(ATOMS[s.piece].ion > 0 ? 'This corner is for a + ion: {got} is −.' : 'This corner is for a − ion: {got} is +.', { got: piece });
    return piece === s.piece ? { ok: true } : refuse('This corner is for {atom}, not {got}: no two of a kind side by side.', { atom: s.piece, got: piece });
  }
  if (mode === 'advanced') {
    // (session 12c: a big place takes a big atom, a small place a small one — S and Ca beside O in chapter 3)
    if (ATOMS[piece].valence === s.bonds && asmBig(id, piece) !== !!s.big) return refuse(s.big ? 'This place is for a big atom: {got} is small.' : 'This place is for a small atom: {got} is big.', { got: piece });
    if (ATOMS[piece].valence === s.bonds) return { ok: true };
    return refuse('{got} makes {v} bonds, but this place has {n}.', { got: piece, v: ATOMS[piece].valence, n: s.bonds });
  }
  if (piece === s.piece) return { ok: true };
  return refuse('This place is for {atom}, not {got}.', { atom: s.piece, got: piece });
}

// the state of a placement → { total, filled, correct, wrong: [i], atoms: { C: 4 } (of the right pieces),
// left: { C: 2 } (places of each piece still empty or wrong), done }
function asmState(id, placed, mode) {
  const L = bpLayout(id), atoms = {}, left = {}, wrong = [];
  let filled = 0, correct = 0;
  L.slots.forEach((s, i) => {
    const p = placed[i];
    const ok = p !== null && p !== undefined && placeCheck(id, i, p, mode).ok;
    if (p !== null && p !== undefined) filled++;
    if (ok) { correct++; for (const a in s.atoms) atoms[a] = (atoms[a] || 0) + s.atoms[a]; } else left[s.piece] = (left[s.piece] || 0) + 1;
    if (p !== null && p !== undefined && !ok) wrong.push(i);
  });
  return { total: L.slots.length, filled, correct, wrong, atoms, left, need: L.need, done: correct === L.slots.length };
}

// a second tap on a piece of the tray: the places it fills at once → { ok, slots: [i] } or a refusal. Basic: every
// place of its colour; Advanced: the hydrogens and whole blocks only — an atom is placed by its bonds, one by one.
function asmFill(id, placed, piece, mode) {
  const L = bpLayout(id);
  if (mode === 'advanced' && pieceKind(piece) === 'ion') {
    return refuse('In the Advanced mode find each corner by its charge: {atom} is {sign}.', { atom: piece, sign: ATOMS[piece].ion > 0 ? '+' : '−' });
  }
  if (mode === 'advanced' && pieceKind(piece) === 'atom') {
    return refuse('In the Advanced mode find each place by its bonds: {atom} makes {v}.', { atom: piece, v: ATOMS[piece].valence });
  }
  const list = [];
  L.slots.forEach((s, i) => { if (s.piece === piece && placed[i] !== piece) list.push(i); });
  return { ok: true, slots: list };
}

// a tap on a place with no piece picked: the next piece of its kind (an empty place first gets the first one;
// after the last one the place is empty again)
function asmCycle(id, i, current) {
  const L = bpLayout(id), s = L.slots[i];
  const list = L.pieces.filter((p) => p.kind === s.kind).map((p) => p.piece);
  const k = current === null || current === undefined ? -1 : list.indexOf(current);
  return k + 1 < list.length ? list[k + 1] : null;
}

// ── assembling ──

// how many of an artifact molecule the kingdom has: in the store and carried by the Leaders
function artifactCount(id) {
  let n = (G.bp.store && G.bp.store[id]) || 0;
  for (const l of G.leaders) if (l.mol.includes(id)) n++;
  return n;
}

// can the molecule be assembled now → { ok, cost } or a refusal (not found; a building molecule assembled already;
// each Leader has this artifact; atoms short — with the way to them)
function canAssemble(id) {
  const m = MOLECULES[id];
  if (!m) return refuse('Unknown molecule.');
  if (!G.bp.known.includes(id)) {
    const w = bpWhere(id);
    return refuse('Find the {mol} blueprint first.', { mol: id }, { go: w.go, lock: 'find', way: w });
  }
  if (m.kind === 'building' && G.bp.assembled.includes(id)) {
    return refuse('The {mol} is assembled: the {b} is open.', { mol: id, b: m.opens }, { done: true, go: { kind: 'build', key: m.opens } });
  }
  if (m.kind === 'artifact' && artifactCount(id) >= G.leaders.length) {
    return refuse('Every Leader has {mol} already: a Leader never carries two of the same.', { mol: id }, { done: true, go: { kind: 'leader' } });
  }
  const missing = shortOf(m.cost);
  if (missing) {
    const way = wayToAtom(Object.keys(missing)[0], capital());
    return refuse('Needs {cost}: short of {missing}.', { cost: m.cost, missing }, { missing, go: way.go, way });
  }
  return { ok: true, cost: m.cost };
}

// assembles the molecule: `placed` (when given) must be finished; pays its atoms; an artifact goes on `leader` when
// it can, else to the store → { ok, cost, to: 'leader' | 'store' | null, leader } or a refusal
function assemble(id, placed, leader) {
  const r = canAssemble(id);
  if (!r.ok) { GameEvents.emit('refused', r); return r; }
  if (placed) {
    const st = asmState(id, placed, 'basic');
    if (!st.done) return refuse('Not finished: {n} places are empty or wrong.', { n: st.total - st.correct });
  }
  const m = MOLECULES[id];
  pay(m.cost);
  if (!G.bp.assembled.includes(id)) G.bp.assembled.push(id);
  G.stats.assembled = (G.stats.assembled || 0) + 1;
  let to = null;
  if (m.kind === 'artifact') {
    G.bp.store[id] = (G.bp.store[id] || 0) + 1;
    to = 'store';
    if (leader && canEquip(leader, id).ok) { equip(leader, id); to = 'leader'; }
  }
  GameEvents.emit('assembled', { mol: id, leader: to === 'leader' ? leader : null, to });
  return { ok: true, cost: m.cost, to, leader: to === 'leader' ? leader : null };
}

// the known blueprints that can be assembled now and never were (the dot on the Blueprint Book's button)
function bpReady() { return G.bp.known.filter((id) => !G.bp.assembled.includes(id) && canAssemble(id).ok); }

// where a blueprint not found yet lies → { why, params, go } — never the tile of an unseen place: the biome only
function bpWhere(id) {
  const m = MOLECULES[id];
  if (m.where === 'boss') return { why: 'The reward of the Master of the Era.', params: {}, go: null };
  const obj = G.objects.find((o) => o.t === 'blueprint' && o.mol === id);
  if (!obj) return { why: 'Not on this map.', params: {}, go: null };
  const biome = biomeAt(obj.x, obj.y);
  if (!isSeen(obj.x, obj.y)) return { why: 'Somewhere in the {biome}: explore the map.', params: { biome }, go: null };
  const guard = guardOf(obj);
  if (guard) return { why: 'In the {biome}, guarded by {unit}.', params: { biome, unit: guard.army[0].u }, go: { kind: 'tile', x: obj.x, y: obj.y, id: obj.id } };
  return { why: 'In the {biome}: go and pick it up.', params: { biome }, go: { kind: 'tile', x: obj.x, y: obj.y, id: obj.id } };
}

// a molecule assembled for free (the cheats): known, assembled; an artifact goes to the store while a Leader lacks it
function grantMolecule(id) {
  if (!G.bp.known.includes(id)) G.bp.known.push(id);
  if (!G.bp.assembled.includes(id)) G.bp.assembled.push(id);
  if (MOLECULES[id].kind === 'artifact' && artifactCount(id) < G.leaders.length) G.bp.store[id] = (G.bp.store[id] || 0) + 1;
}

// ── artifact molecules on the Leaders ──

function canEquip(l, id) {
  const m = MOLECULES[id];
  if (!m || m.kind !== 'artifact') return refuse('Only artifact molecules go on a Leader.');
  if (l.mol.includes(id)) return refuse('{name} carries {mol} already: a Leader never carries two of the same.', { name: l.name, mol: id });
  if (!G.bp.store[id]) return refuse('No {mol} in the store: assemble one.', { mol: id }, { go: { kind: 'blueprint', id } });
  if (l.mol.length >= MOLECULE_SLOTS) return refuse('All {n} molecule slots are taken: take one off first.', { n: MOLECULE_SLOTS }, { full: true });
  return { ok: true };
}
function equip(l, id) {
  const r = canEquip(l, id);
  if (!r.ok) { GameEvents.emit('refused', r); return r; }
  G.bp.store[id]--;
  if (!G.bp.store[id]) delete G.bp.store[id];
  l.mol.push(id);
  // Vitamin A: the Leader sees farther at once
  if (MOLECULES[id].bonus.sight) reveal(l.x, l.y, leaderSight(l));
  GameEvents.emit('equipped', { leader: l, mol: id });
  return { ok: true };
}
function unequip(l, id) {
  const i = l.mol.indexOf(id);
  if (i < 0) return refuse('{name} does not carry {mol}.', { name: l.name, mol: id });
  l.mol.splice(i, 1);
  G.bp.store[id] = (G.bp.store[id] || 0) + 1;
  GameEvents.emit('unequipped', { leader: l, mol: id });
  return { ok: true };
}

// session 15a (the owner's note 1, HMM3's meeting of heroes): two Leaders side by side hand an artifact molecule from
// one to the other (ui/meet.js); it moves — the second copy for both is assembled from its blueprint (canAssemble).
// A meeting costs no move points. → { ok } or a refusal with its way out
function canGiveMolecule(from, to, id) {
  if (!from || !to || from === to || Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y)) > 1) return refuse('The Leaders must stand side by side.');
  if (!from.mol.includes(id)) return refuse('{name} does not carry {mol}.', { name: from.name, mol: id });
  if (to.mol.includes(id)) return refuse('{name} carries {mol} already: a Leader never carries two of the same.', { name: to.name, mol: id });
  if (to.mol.length >= MOLECULE_SLOTS) return refuse('All {n} molecule slots of {name} are taken: take one off first.', { n: MOLECULE_SLOTS, name: to.name }, { full: true });
  return { ok: true };
}
function giveMolecule(from, to, id) {
  const r = canGiveMolecule(from, to, id);
  if (!r.ok) { GameEvents.emit('refused', r); return r; }
  from.mol.splice(from.mol.indexOf(id), 1);
  to.mol.push(id);
  if (MOLECULES[id].bonus.sight) reveal(to.x, to.y, leaderSight(to));
  GameEvents.emit('equipped', { leader: to, mol: id, from });
  return { ok: true };
}

// the bonus of the molecules a Leader carries for one stat (the keys of MOLECULES[…].bonus): a number is summed
// ('att', 'def', 'ins', 'sight', 'firstRoundSpeed', 'instinctSugar', 'revive'; 0 when none); a word or a flag
// ('body' → 'alkaline', 'firstRoundAcid' → true) is returned as it is, null when none
function leaderBonus(l, stat) {
  let sum = 0, val = null, numeric = true;
  for (const id of (l && l.mol) || []) {
    const b = MOLECULES[id] && MOLECULES[id].bonus;
    if (!b || b[stat] === undefined) continue;
    if (typeof b[stat] === 'number') sum += b[stat]; else { val = b[stat]; numeric = false; }
  }
  if (!numeric) return val;
  if (sum === 0 && BONUS_FLAGS.includes(stat)) return null;
  return sum;
}
// the bonuses that are a word or a flag, not a number
const BONUS_FLAGS = ['body', 'firstRoundAcid', 'tolerate', 'seaDrink', 'warmFree'];
// session 11c: the conditions a Leader's molecules let its army ignore (haem: ◌, urea: ☀) → [condition]
function leaderTolerates(l) {
  const out = [];
  for (const id of (l && l.mol) || []) { const t = MOLECULES[id] && MOLECULES[id].bonus.tolerate; if (t && !out.includes(t)) out.push(t); }
  // session 13c: a drink at a waterhole forgives ☀ for its days (sim/water.js)
  if (typeof drinkLeft === 'function' && G && drinkLeft(l) > 0 && !out.includes('drought')) out.push('drought');
  // session 16d: a condition that includes another forgives it too (glycerol's 🧊 Hard frost includes ❄ Cold)
  for (const c of out.slice()) for (const x of (CONDITIONS[c] && CONDITIONS[c].includes) || []) if (!out.includes(x)) out.push(x);
  return out;
}
// a Leader's stat with the bonus of its molecules: leaderStat(l, 'att') → l.att + chitin, creatine, ATP …
function leaderStat(l, stat) { return (l[stat] || 0) + leaderBonus(l, stat); }
