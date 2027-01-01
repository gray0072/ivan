'use strict';

// Kingdoms of Life — the map objects of session 8a, more of HMM3 (spec/adventure.md › Map objects), each with the
// choice or the hiring its card offers while a Leader stands on it (sim/leader.js visit stops the Leader there and
// captures a dwelling; ui/cards.js shows the choice):
//   - a Sunken Carcass (the treasure chest of HMM3): its atoms for the colony (bacteria and scavengers break the body
//     down: carbon and nitrogen of its protein, phosphorus of its DNA) or experience for the Leader (studying it);
//     then it is gone;
//   - a Tide Pool (the Arena): +TIDE_BONUS Attack (hunting the prey the tide trapped) or Defence (enduring the heat and
//     the salt), the Leader's choice, once per Leader;
//   - a creature dwelling (a creature generator of HMM3: Jellyfish Polyps): a guard stands next to it at first; a Leader
//     standing on it captures it; while the player owns it, it grows DWELLING_GROWTH × its creature's weekly growth at
//     the start of each week (sim/economy.js startWeek); a Leader standing on it hires them for their Protein + Sugar
//     into its army (merged with the same kind or a free slot). A hunter takes it back like a source (sim/hunters.js).
// Every can… returns { ok, … } or a refusal { ok: false, why, params, missing, go } (sim/colony.js refuse). No DOM:
// emits `carcass {leader, obj, pick, gain, exp}`, `trained {leader, obj, stat, n}`, `dwellingHired {leader, obj, unit,
// n, cost}`. Used by sim/leader.js, sim/state.js (newGame), sim/economy.js, ui/cards.js, game.js and the tools.

const onTile = (leader, obj) => !!leader && !!obj && leader.x === obj.x && leader.y === obj.y;
const notHere = (obj) => refuse('Stand your Leader on it first.', {}, { go: { kind: 'tile', x: obj.x, y: obj.y } });

// ── a Sunken Carcass ──
function carcassAtoms(obj) {
  const out = {};
  for (const k of ['C', 'N', 'P']) if (obj[k]) out[k] = obj[k];
  return out;
}
function canTakeCarcass(leader, obj, pick) {
  if (!obj || obj.t !== 'carcass' || !G.objects.includes(obj)) return refuse('Nothing is left here.');
  if (!onTile(leader, obj)) return notHere(obj);
  if (pick !== 'atoms' && pick !== 'exp') return refuse('Choose the atoms or the experience.');
  return { ok: true };
}
// pick: 'atoms' (to the stock) or 'exp' (to the Leader) → { ok, gain | exp }
function takeCarcass(leader, obj, pick) {
  const r = canTakeCarcass(leader, obj, pick);
  if (!r.ok) return r;
  const out = { ok: true, pick };
  if (pick === 'atoms') {
    out.gain = carcassAtoms(obj);
    for (const k in out.gain) G.stock[k] += out.gain[k];
  } else {
    out.exp = obj.exp || 0;   // (notes 2 · map: never undefined: the toast would show a raw {n})
    gainExp(leader, out.exp);
  }
  G.objects.splice(G.objects.indexOf(obj), 1);
  GameEvents.emit('carcass', { leader, obj, pick, gain: out.gain || null, exp: out.exp || 0 });
  return out;
}

// ── a Tide Pool ──
function canTrain(leader, obj, stat) {
  if (!obj || obj.t !== 'tidepool') return refuse('Nothing to learn here.');
  if (obj.used.includes(leader.id)) return refuse('Your Leader has already trained here.', {}, { done: true });
  if (!onTile(leader, obj)) return notHere(obj);
  if (stat !== 'att' && stat !== 'def') return refuse('Choose Attack or Defence.');
  return { ok: true };
}
function train(leader, obj, stat) {
  const r = canTrain(leader, obj, stat);
  if (!r.ok) return r;
  obj.used.push(leader.id);
  leader[stat] += TIDE_BONUS;
  GameEvents.emit('trained', { leader, obj, stat, n: TIDE_BONUS });
  return { ok: true, stat, n: TIDE_BONUS };
}

// ── a creature dwelling ──
function dwellingGrowth(obj) { return Math.max(1, Math.round(UNITS[obj.unit].growth * DWELLING_GROWTH)); }
// how many the stock can pay for now (≤ what the dwelling holds)
function maxHireAt(obj) {
  const c = unitPrice(obj.unit);
  return Math.max(0, Math.min(obj.avail || 0, Math.floor((G.stock.protein + 1e-9) / c.protein), Math.floor((G.stock.sugar + 1e-9) / c.sugar)));
}
// can the Leader standing on the dwelling hire n of its creatures → { ok, u, n, cost } or a refusal
// `door`: a Leader beside it may hire too, and steps onto it as it does (sim/leader.js doorStep)
function canHireAt(leader, obj, n, door) {
  if (!obj || obj.t !== 'dwelling') return refuse('Nobody to hire here.');
  const u = obj.unit;
  if (guardOf(obj)) return refuse('Beat the guard first.', {}, { go: { kind: 'tile', x: obj.x, y: obj.y } });
  if (!onTile(leader, obj) && !(door && doorStep(leader, obj))) return notHere(obj);
  if (obj.owner !== 'player') return refuse('Stand your Leader on it first.', {}, { go: { kind: 'tile', x: obj.x, y: obj.y } });
  const have = obj.avail || 0;
  if (!have) {
    const why = DWELLING_KINDS[u] && DWELLING_KINDS[u].divide ? 'No {unit} left here: new ones divide at the start of the week.' : 'No {unit} left here: new ones bud off at the start of the week.';
    return refuse(why, { unit: u }, { go: { kind: 'endDay' }, empty: true });
  }
  n = n === undefined ? have : Math.min(n, have);
  if (n < 1) return refuse('Choose how many to hire.');
  const cost = unitCost(u, n), missing = shortOf(cost);
  if (missing) {
    const one = unitCost(u, 1), m1 = shortOf(one);
    return refuse('One {unit} costs {cost}: short of {missing}.', { unit: u, cost: one, missing: m1 || missing }, { missing: m1 || missing, go: missing.protein ? proteinWay(capital()) : sugarWay(capital()) });
  }
  if (!hasRoom(leader.army, u, null)) return refuse('No free slot for {unit}: merge two stacks of the same kind first.', { unit: u }, { full: true, go: { kind: 'leader', id: leader.id } });
  // session 12d: a dwelling of another realm's creatures on a meeting tile (the Roachoid Litter in the Coal Swamp) —
  // they join only an army they can travel with (sim/colony.js realmJoins); the way out: a Leader whose army can
  if (!realmJoins(leader.army, u, null, obj)) {
    const other = G.leaders.find((m) => m !== leader && realmJoins(m.army, u, null, obj) && findPath(m, obj.x, obj.y));
    return refuse('{unit} cannot travel with this army: they live in another realm, and together they could not leave this tile.', { unit: u },
      { realm: true, go: other ? { kind: 'pick', l: other.id, name: other.name, tx: obj.x, ty: obj.y } : G.leaders.length < LEADERS_MAX ? { kind: 'build', key: 'incubator' } : null });
  }
  return { ok: true, u, n, cost };
}
function hireAt(leader, obj, n, door) {
  const r = canHireAt(leader, obj, n, door);
  if (!r.ok) return r;
  if (door) stepIn(leader, obj);
  pay(r.cost);
  obj.avail -= r.n;
  addStack(leader.army, makeStack(r.u, r.n));
  GameEvents.emit('dwellingHired', { leader, obj, unit: r.u, n: r.n, cost: r.cost });
  return r;
}
// the weekly growth of the dwellings the player owns (sim/economy.js startWeek) → the number that budded off
function growDwellings() {
  let n = 0;
  for (const o of G.objects) if (o.t === 'dwelling' && o.owner === 'player') { const g = dwellingGrowth(o); o.avail = (o.avail || 0) + g; n += g; }
  return n;
}
