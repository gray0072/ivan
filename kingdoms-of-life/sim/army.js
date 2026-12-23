'use strict';

// Kingdoms of Life — armies and their strength: the power of a stack (the estimate's measure of what is left after a
// battle), the strength word over a neutral (from sim/battle.js battleEstimate), the rough count a neutral shows ("about 20"), merging stacks. Two stacks merge only with
// the same unit and variant (spec/code.md › Stack); session 15b: a stack's strength to compare (stackStrength) and
// dismissing a stack (canDismiss, dismiss; emits `dismissed`). No DOM. Used by render/adventure.js, ui/ and sim/.

// the fighting value of one creature: Health × average damage × the Attack and Defence it brings
function unitPower(id, att = 0, def = 0) {
  const u = UNITS[id];
  return u.hp * (u.dmg[0] + u.dmg[1]) / 2 * (1 + 0.05 * (u.att + u.def + att + def));
}
function stackPower(s, leader) { return s.n * unitPower(s.u, leader ? leader.att : 0, leader ? leader.def : 0); }
function armyPower(army, leader) { return army.reduce((a, s) => a + stackPower(s, leader), 0); }
function armyCount(army) { return army.reduce((a, s) => a + s.n, 0); }

// a neutral against the Leader's army: { ratio, word, full, tone, est } (STRENGTH_WORDS in constants.js). The ratio
// comes from a few quick battles (sim/battle.js battleEstimate, cached), so the word over a neutral, the confirm card
// and the battle itself never disagree
function strengthOf(neutral, leader) {
  const est = battleEstimate(leader, neutral);
  const ratio = est.ratio;
  const w = STRENGTH_WORDS.find((s) => ratio <= s.max) || STRENGTH_WORDS[STRENGTH_WORDS.length - 1];
  return { ratio, word: w.word, full: w.full, tone: w.tone, est };
}

// the rough number a neutral shows: exact under 10, then to the nearest 5 (a hidden exact count, as in HMM)
function aboutCount(n) { return n < 10 ? n : Math.round(n / 5) * 5; }

// adds a stack to an army, merging with one of the same unit and variant; false when no slot is left
function addStack(army, s) {
  const same = army.find((a) => a.u === s.u && (a.v || null) === (s.v || null));
  if (same) { same.n += s.n; return true; }
  if (army.length >= ARMY_SLOTS) return false;
  army.push(s);
  return true;
}

// ── moving creatures between slots, as in HMM3 (session 7a): split a stack, merge two of the same kind, swap ──
// A and B are armies (one and the same, or a Leader's army and a garrison), i a stack of A, j a slot of B (a stack, or
// null / B.length for a free slot), n the creatures to move (default: the whole stack). Into a free slot: a new stack
// (a split when part of it moves) — so one army may hold two stacks of the same kind, as in HMM3. Onto a stack of the
// same unit and variant: they merge. Onto another kind: the whole stacks swap places (a part cannot). A stack left
// with no creatures is removed. → { ok, a, b, moved } with the new arrays (A and B untouched), or a refusal; the
// callers add their own rules (a Leader keeps a creature, a settlement its SETTLE_MIN: sim/colony.js).
function troopsPlan(A, i, B, j, n) {
  const same = A === B, s = A[i];
  if (!s) return refuse('Nothing to move.');
  n = n === undefined || n === null ? s.n : Math.floor(n);
  if (n < 1 || n > s.n) return refuse('Move from 1 to {n} creatures.', { n: s.n });
  const a = A.map((x) => Object.assign({}, x)), b = same ? a : B.map((x) => Object.assign({}, x));
  if (j === null || j === undefined || j < 0 || j >= b.length) {
    // a free slot: a new stack (in the same army a whole stack only goes to the end)
    if (same && n === s.n) { const [x] = a.splice(i, 1); a.push(x); return { ok: true, a, b: a, moved: n }; }
    if (b.length >= ARMY_SLOTS) return refuse('No free slot: all {n} are taken. Merge two stacks of the same kind first.', { n: ARMY_SLOTS });
    a[i].n -= n;
    b.push(makeStack(s.u, n, s.v));
  } else {
    if (same && i === j) return refuse('Pick another slot.');
    const t = b[j];
    if (t.u === s.u && (t.v || null) === (s.v || null)) {
      t.n += n;
      a[i].n -= n;
    } else {
      if (n !== s.n) return refuse('Part of a stack goes to a free slot or onto a stack of the same kind.');
      const x = a[i];
      a[i] = t; b[j] = x;
      return { ok: true, a, b, moved: n, swap: true };
    }
  }
  const clean = (arr) => arr.filter((x) => x.n > 0);
  const a2 = clean(a);
  return { ok: true, a: a2, b: same ? a2 : clean(b), moved: n };
}

// inside one Leader's army (the Leader card): split, merge, swap; the Leader always keeps its creatures
function canRearrange(army, i, j, n) { return troopsPlan(army, i, army, j, n); }
function rearrange(army, i, j, n) {
  const r = canRearrange(army, i, j, n);
  if (!r.ok) return r;
  army.splice(0, army.length, ...r.a);
  GameEvents.emit('rearranged', { army });
  return r;
}

// ── session 15b (owner's notes 15, 16): a stack's strength to compare, and dismissing a stack ──
// the strength of a stack to compare it with the others of a row (the bar beside its slot, ui/troops.js): its creatures
// × unitPower, with a combat variant's Defence; the Leader's own stats are left out (they help every stack alike)
function stackStrength(s) {
  const U = UNITS[s.u], A = s.v && U && U.variants && ADAPTATIONS[U.variants[s.v]];
  return s.n * unitPower(s.u, 0, (A && A.def) || 0);
}
// dismissing a stack, as in HMM3: its creatures go back to the wild (nothing is paid back). owner: a Leader (its army)
// or a colony (its garrison); a Leader keeps at least one creature, a settlement its SETTLE_MIN that can live there
// (as a move to the army, sim/colony.js) → { ok, stack } or a refusal
function canDismiss(owner, i) {
  const isCol = !!owner.garrison, A = isCol ? owner.garrison : owner.army, s = A && A[i];
  if (!s) return refuse('Nothing to dismiss.');
  if (!isCol && armyCount(A) - s.n < 1) return refuse('A Leader keeps at least one creature.', {}, { keep: true });
  if (isCol && !owner.capital) {
    const cond = condAt(owner.x, owner.y), left = A.filter((x, k) => k !== i && canLive(x, cond)).reduce((a, x) => a + x.n, 0);
    if (canLive(s, cond) && left < SETTLE_MIN) return refuse('A settlement keeps at least {n} creatures that can live here.', { n: SETTLE_MIN });
  }
  return { ok: true, stack: s };
}
function dismiss(owner, i) {
  const r = canDismiss(owner, i);
  if (!r.ok) { GameEvents.emit('refused', r); return r; }
  (owner.garrison || owner.army).splice(i, 1);
  G.stats.dismissed = (G.stats.dismissed || 0) + r.stack.n;
  GameEvents.emit('dismissed', { owner, stack: r.stack });
  return r;
}
