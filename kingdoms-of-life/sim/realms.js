'use strict';

// Kingdoms of Life — the two realms on the map (session 11b; spec/chapter2.md › 5.1, 9.1). In a chapter with both
// realms (CHAPTERS[n].realms: 💧 water and 🐾 land, the conditions with `realm: true`) the realm rule is HARD: an army
// cannot enter a tile of a realm one of its stacks cannot breathe in (sim/path.js walkable). A tile with no realm
// condition (the Tidal Coast, a ford) is a meeting tile: every army may stand there, and stacks change hands there —
// in a colony (its garrison), or between two Leaders side by side (moveBetween). An amphibious stack (both realms in
// its `tol`) goes everywhere; a mixed army (a fish and a millipede) only over meeting tiles. In chapter 1 (one realm)
// none of this applies and every function here is a no-op.
// A tap the realm refuses is never a dead end (docs/game-ui.md rule 4): realmBlock gives one line why, where the path
// stops (the last tile before the border) and one way out (`go`): leave the stacks that cannot go on in the garrison
// here, take the right creatures from it instead, give them to the Leader beside, send the other Leader, go round by
// the ford, go home to leave them, hatch a second Leader, hire or evolve a creature of that realm. realmFix applies
// the ways that act at once (leave, take, give). Also: who may join an army or be put into it on a tile
// (realmRefuse), the realm word of an army (armyRealmKey: the Leader card's icon). No DOM. Used by sim/path.js,
// sim/colony.js, sim/battle.js, sim/hunters.js, sim/state.js, ui/, game.js and the tools.

const REALM_IDS = Object.keys(CONDITIONS).filter((c) => CONDITIONS[c].realm);

// the realm rule is hard in this game's chapter (it has both realms)
function realmsHard() { return twoRealms(); }
// the realm conditions of a list of conditions
function realmConds(cond) { return (cond || []).filter((c) => CONDITIONS[c] && CONDITIONS[c].realm); }
// the realm conditions of a tile: [] on a meeting tile, in a chapter with one realm, or off the map. Session 11e: a
// dead biome (a dead sea, still passable) keeps its realm: dead water is still water
function tileRealm(x, y) { return realmsHard() && inMap(x, y) && !harbourAt(x, y) ? realmConds(condAt(x, y) || BIOMES[biomeAt(x, y)].cond) : []; }
// session 12a: the capital's own tile is a harbour on a map that says so (chapter 3, `capital.harbour`): both realms
// stand there all chapter, even after a pulse turns its biome into dry land
function harbourAt(x, y) { const c = mapData().capital; return !!c.harbour && c.x === x && c.y === y; }
// a tile where both realms meet (a passable tile with no realm condition in a chapter with realms)
function isMeeting(x, y) { return realmsHard() && passable(x, y) && !tileRealm(x, y).length; }
// can a stack breathe on (x, y)
function breathes(s, x, y) { const r = tileRealm(x, y); return !r.length || canLive(s, r); }
// the stacks of an army that cannot breathe on (x, y)
function notBreathing(army, x, y) { const r = tileRealm(x, y); return r.length ? army.filter((s) => s.n > 0 && !canLive(s, r)) : []; }
// session 12d, flyers (spec/chapter3.md › 9.2, decision 14): an army whose every stack has `fly` (the griffinflies,
// Stenodictya) flies over the river (river tiles, also its gorge through the ridge) where its stacks could not breathe,
// but never stops there: sim/path.js findPath ends a path before such a tile and splits the days so none ends on one.
// A mixed army walks. Hunters fly the same way (sim/hunters.js).
function armyFlies(army) { return army.some((s) => s.n > 0) && army.every((s) => s.n <= 0 || (UNITS[s.u].traits || []).includes('fly')); }
// (session 13c: a wadi in a wet week is a river tile too: flyers cross it)
function riverTile(x, y) { if (!inMap(x, y)) return false; const B = BIOMES[biomeAt(x, y)]; return B.pattern === 'flow' || (!!B.byWeek && (condAt(x, y) || []).includes('water')); }
// is (x, y) a tile this army may only fly over (a river tile one of its stacks cannot breathe on)
function flyOnly(army, x, y) { return riverTile(x, y) && notBreathing(army, x, y).length > 0 && armyFlies(army); }
// the realms every stack of the army can enter: ['water'], ['land'], both (amphibious, or no army), [] (a mixed army)
function armyRealms(army) { return REALM_IDS.filter((r) => army.every((s) => s.n <= 0 || canLive(s, [r]))); }
// one word for the Leader card: 'water' | 'land' | 'both' | 'mixed' (null in a chapter with one realm)
function armyRealmKey(army) {
  if (!realmsHard()) return null;
  const r = armyRealms(army);
  return r.length === REALM_IDS.length ? 'both' : r.length ? r[0] : 'mixed';
}
// the realm of a creature as a word for its card: 'water' | 'land' | 'both'
function unitRealmKey(u) { const r = realmConds(UNITS[u].tol); return r.length > 1 ? 'both' : r[0] || 'water'; }

// stacks put into an army that stands on (x, y): a refusal when one cannot breathe there, or would make the army one
// that cannot leave its tile (session 11b: a hired, joined or moved stack never leaves a Leader stuck) → refusal or null
function realmRefuse(army, add, x, y) {
  if (!realmsHard() || !add.length) return null;
  const bad = add.filter((s) => s.n > 0 && !breathes(s, x, y));
  if (bad.length) return refuse(tileRealm(x, y)[0] === 'land' ? '{units} cannot breathe on land: they stay in the water.' : '{units} cannot breathe in the water: they stay on land.',
    { units: unitList(bad) }, { realm: true });
  return null;
}
const unitList = (stacks) => [...new Set(stacks.map((s) => s.u))];

// the fords of the map (biome `ford`): the land armies' gates over the river
function fordTiles() {
  const out = [];
  for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) if (BIOMES[biomeAt(x, y)].pattern === 'ford' && isSeen(x, y)) out.push({ x, y });
  return out;
}

// a tap on (tx, ty) that the realm rule refuses → { ok: false, why, params, go, stop: {x, y} | null, block: {x, y},
// bad: [stack…], realm, path } or null (the tile can be reached, or the reason is not the realm). The way the army
// would take with the realms off shows where it meets the border: `block` is the first tile it cannot breathe on,
// `stop` the tile before it (where the drawn path ends; null when the border is next to the Leader).
function realmBlock(leader, tx, ty) {
  if (!realmsHard() || !inMap(tx, ty) || !isSeen(tx, ty) || !leader.army.some((s) => s.n > 0)) return null;
  if (findPath(leader, tx, ty)) return null;
  const free = findPath(leader, tx, ty, true);
  if (!free) {
    // no way over the seen tiles yet (the fog between): still refused at once when the army cannot breathe on the target
    const bad = notBreathing(leader.army, tx, ty), realm = tileRealm(tx, ty)[0];
    if (!bad.length || !realm) return null;
    const why = realm === 'land' ? '{units} cannot breathe on land: they stay in the water.' : '{units} cannot breathe in the water: they stay on land.';
    const out = refuse(why, { units: unitList(bad) }, { realm, stop: null, block: { x: tx, y: ty }, bad, target: { x: tx, y: ty }, path: null });
    out.go = realmWayOut(leader, out);
    if (out.go) Object.assign(out.go, { tx, ty });
    return out;
  }
  const k = free.steps.findIndex((s) => notBreathing(leader.army, s.x, s.y).length);
  if (k < 0) return null;
  const b = free.steps[k], bad = notBreathing(leader.army, b.x, b.y), realm = tileRealm(b.x, b.y)[0];
  const stop = k > 0 ? { x: free.steps[k - 1].x, y: free.steps[k - 1].y } : null;
  const at = stop || { x: leader.x, y: leader.y };
  const params = { units: unitList(bad), biome: biomeAt(at.x, at.y) };
  const why = realm === 'land' ? (stop ? '{units} cannot walk on land: the path stops at the {biome}.' : '{units} cannot walk on land: the army cannot go on from here.')
    : (stop ? '{units} cannot swim: the path stops at the {biome}.' : '{units} cannot swim: the army cannot go on from here.');
  const out = refuse(why, params, { realm, stop, block: { x: b.x, y: b.y }, bad, target: { x: tx, y: ty }, path: stop ? findPath(leader, stop.x, stop.y) : null });
  out.go = realmWayOut(leader, out);
  if (out.go) Object.assign(out.go, { tx, ty });
  // session 11i (the 11h playtest): when the way out is a guard to beat, the guard is the block, not the realm: the line
  // says so ("cannot swim" was wrong), the red mark stands on the guard (its button draws the path to it), and it is no
  // realm refusal for the hints and the atlas (`guardBlock`)
  // session 14d: the way is a drift raft (chapter 5): the line says the sea is crossed on it (and its guard first)
  if (out.go && out.go.raft) Object.assign(out, { why: out.go.guard ? 'The sea is in the way. A land army crosses it on the drift raft, but wild animals guard the raft: beat them first.' : 'The sea is in the way: a land army crosses it on the drift raft.', params: {}, raftWay: true });
  else if (out.go && out.go.guard) Object.assign(out, { why: 'A guard blocks the way: beat it first, then the army can go on.', params: {}, guardBlock: true, block: { x: out.go.x, y: out.go.y }, stop: null, path: null });
  return out;
}

// the one way out of a realm refusal (spec/chapter2.md › 14 Risk: one button that fixes it), in this order
function realmWayOut(leader, r) {
  const { realm, bad, target } = r, good = leader.army.filter((s) => s.n > 0 && !bad.includes(s));
  const col = colonyAt(leader.x, leader.y);
  const fit = (s) => canLive(s, [realm]);
  const units = unitList(bad);
  const others = G.leaders.filter((m) => m !== leader);
  if (good.length) {
    // a mixed army: the stacks that cannot go on stay behind
    const leave = { kind: 'leave', l: leader.id, realm, units };
    if (col && realmFixPlan(leave).ok) return leave;
    for (const m of others) { const give = { kind: 'give', l: leader.id, to: m.id, realm, units, name: m.name }; if (realmFixPlan(give).ok) return give; }
  } else {
    // the whole army is of the other realm: the right creatures wait in the garrison here, or another Leader goes
    const take = col && { kind: 'take', l: leader.id, realm, units: unitList(col.garrison.filter(fit)) };
    if (take && take.units.length && realmFixPlan(take).ok) return take;
    const m = others.find((o) => o.army.some((s) => s.n > 0) && (findPath(o, target.x, target.y) || pathToward(o, target.x, target.y)) && !notBreathing(o.army, target.x, target.y).length);
    if (m) return { kind: 'pick', l: m.id, name: m.name };
  }
  // session 14d (chapter 5, spec/chapter5.md › 9.3): a land army whose target is land across the sea — the drift raft
  // on this side whose pair lies nearer to the target (or the guard that stands by it)
  const raft = !good.length && realm === 'water' && raftWay(leader, target);
  if (raft) return raft;
  // a land army and the river: go round by the ford
  if (realm === 'water' && !good.length) {
    const tb = BIOMES[biomeAt(target.x, target.y)];
    if (tb.pattern === 'flow' || tb.pattern === 'ford' || !tileRealm(target.x, target.y).includes('water')) {
      let best = null;
      for (const f of fordTiles()) { const p = pathToward(leader, f.x, f.y); if (p && (!best || p.path.total < best.cost)) best = { x: f.x, y: f.y, cost: p.path.total }; }
      if (best) return { kind: 'tile', x: best.x, y: best.y, ford: true };
    }
  }
  // session 11h (the playtest): a one-realm army whose target lies in its own realm — the realm is not what stops it, a
  // guard's zone closes the way on its side of the border: the guard to beat (the reachable neutral nearest to the target
  // and nearer to it than the Leader), never creatures of the other realm to hire
  if (!good.length && !notBreathing(leader.army, target.x, target.y).length) {
    const d = (a) => Math.max(Math.abs(a.x - target.x), Math.abs(a.y - target.y)), me = d(leader);
    const g = G.neutrals.filter((n) => !n.hunter && !n.boss && d(n) < me && findPath(leader, n.x, n.y)).sort((a, b) => d(a) - d(b))[0];
    if (g) return { kind: 'tile', x: g.x, y: g.y, guard: true };
  }
  // a colony to leave them in (a mixed army away from home), the nearest one with a way there
  if (good.length) {
    let best = null;
    for (const c of G.colonies) { const p = findPath(leader, c.x, c.y); if (p && (!best || p.total < best.cost)) best = { c, cost: p.total }; }
    if (best) return { kind: 'tile', x: best.c.x, y: best.c.y, home: best.c.capital ? 'capital' : 'settlement', id: best.c.id };
  }
  // a second Leader for the other realm, when the capital's garrison has its creatures
  const cap = capital();
  if (G.leaders.length < LEADERS_MAX && cap.garrison.some(fit)) return { kind: 'build', key: 'incubator', realm };
  // creatures of that realm: hire them, or evolve the Nest whose developed form breathes there (its Nest built first)
  const w = wayToLive([realm]);
  if (w && w.kind === 'evolve') return cap.b['nest' + w.tier] ? { kind: 'evolve', tier: w.tier, unit: w.u, realm } : { kind: 'build', key: 'nest' + w.tier, realm };
  if (w) return { kind: 'build', key: 'nest' + w.tier, unit: w.u, realm };
  // the capital stands where both realms meet: a way home is a way to change the army
  if (!col) return { kind: 'tile', x: cap.x, y: cap.y, home: 'capital', id: cap.id };
  // session 14f: a kingdom with no creature of that realm in this chapter (chapter 5's Reptiles never swim): the survival
  // list, which shows where its creatures can live
  if (!w) return { kind: 'survival', realm };
  return null;
}
// session 14d: the way to a drift raft for a land army whose target is land on the far side of the sea → a 'tile' way
// (raft: true; guard: true when its guard must be beaten first) or null
function raftWay(leader, target) {
  if (notBreathing(leader.army, target.x, target.y).length) return null;
  const d = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  let best = null;
  for (const o of G.objects) {
    const p = o.t === 'raft' && objectById(o.pair);
    if (!p || d(p, target) >= d(o, target) || !isSeen(o.x, o.y)) continue;
    const g = guardOf(o), way = g ? findPath(leader, g.x, g.y) : (o.x === leader.x && o.y === leader.y) ? null : findPath(leader, o.x, o.y);
    if (way && (!best || way.total < best.cost)) best = { cost: way.total, go: g ? { kind: 'tile', x: g.x, y: g.y, guard: true, raft: true } : { kind: 'tile', x: o.x, y: o.y, raft: true } };
  }
  return best ? best.go : null;
}
// the ways out that act at once (the refusal's button): leave the stacks that cannot go on in the colony here, take the
// creatures of the realm from its garrison instead, give the stacks to the Leader beside → { ok, apply() } or a refusal
// (nothing changes until apply: realmWayOut offers only a way that works)
function realmFixPlan(go) {
  const l = G.leaders.find((x) => x.id === go.l);
  if (!l) return refuse('Nothing to move.');
  const fitR = (s) => canLive(s, [go.realm]);
  if (go.kind === 'leave' || go.kind === 'take') {
    const col = colonyAt(l.x, l.y);
    if (!col) return refuse('A Leader must stand in the colony.', {}, { go: { kind: 'tile', x: capital().x, y: capital().y } });
    const out = l.army.filter((s) => s.n > 0 && !fitR(s)), into = go.kind === 'take' ? col.garrison.filter(fitR) : [];
    const army = deepCopy(l.army.filter((s) => !out.includes(s))), garr = deepCopy(col.garrison.filter((s) => !into.includes(s)));
    for (const s of into) if (!addStack(army, deepCopy(s))) return refuse('The army has {n} stacks: no free place.', { n: ARMY_SLOTS });
    for (const s of out) if (!addStack(garr, deepCopy(s))) return refuse('The garrison has {n} stacks: no free place.', { n: ARMY_SLOTS });
    if (!armyCount(army)) return refuse('A Leader keeps at least one creature.', {}, { keep: true });
    if (!col.capital) {
      const cond = condAt(col.x, col.y), live = (g) => g.filter((x) => canLive(x, cond)).reduce((a, x) => a + x.n, 0);
      if (live(garr) < SETTLE_MIN && live(garr) < live(col.garrison)) return refuse('A settlement keeps at least {n} creatures that can live here.', { n: SETTLE_MIN });
    }
    return { ok: true, apply: () => {
      l.army.splice(0, l.army.length, ...army);
      col.garrison.splice(0, col.garrison.length, ...garr);
      GameEvents.emit('transferred', { colony: col, leader: l, dir: go.kind === 'take' ? 'toArmy' : 'toGarrison', n: armyCount(out) });
    } };
  }
  if (go.kind === 'give') {
    const m = G.leaders.find((x) => x.id === go.to);
    if (!m || Math.max(Math.abs(m.x - l.x), Math.abs(m.y - l.y)) > 1) return refuse('The Leaders must stand side by side.');
    const out = l.army.filter((s) => s.n > 0 && !fitR(s));
    if (!out.every((s) => breathes(s, m.x, m.y))) return realmRefuse(m.army, out, m.x, m.y);
    const a = deepCopy(m.army);
    if (!out.every((s) => addStack(a, deepCopy(s)))) return refuse('The army has {n} stacks: no free place.', { n: ARMY_SLOTS });
    const rest = l.army.filter((s) => !out.includes(s));
    if (!armyCount(rest)) return refuse('A Leader keeps at least one creature.', {}, { keep: true });
    return { ok: true, apply: () => {
      m.army.splice(0, m.army.length, ...a);
      l.army.splice(0, l.army.length, ...rest);
      GameEvents.emit('rearranged', { army: l.army });
    } };
  }
  return refuse('Nothing to move.');
}
function realmFix(go) {
  const r = realmFixPlan(go);
  if (!r.ok) return r;
  r.apply();
  return { ok: true };
}

// ── two Leaders side by side swap creatures (spec/chapter2.md › 5.1: stacks are swapped where the realms meet) ──
// the Leader next to this one (its 8 neighbours), or null
function leaderBeside(l) { return G.leaders.find((m) => m !== l && Math.max(Math.abs(m.x - l.x), Math.abs(m.y - l.y)) <= 1) || null; }
// from = { side: 'army' | 'other', i }, to = { side, j }: as moveTroops of a colony (sim/colony.js), both Leaders keep a
// creature, and a stack goes only to a Leader on a tile it can breathe on → { ok, a, b } or a refusal
function canMoveBetween(l, m, from, to, n) {
  if (!m || Math.max(Math.abs(m.x - l.x), Math.abs(m.y - l.y)) > 1) return refuse('The Leaders must stand side by side.');
  const arr = (side) => (side === 'army' ? l.army : m.army);
  const r = troopsPlan(arr(from.side), from.i, arr(to.side), to.j, n);
  if (!r.ok) return r;
  const A = from.side === 'army' ? r.a : to.side === 'army' ? r.b : l.army;
  const B = from.side === 'other' ? r.a : to.side === 'other' ? r.b : m.army;
  if (!armyCount(A) || (!armyCount(B) && armyCount(m.army))) return refuse('A Leader keeps at least one creature.', {}, { keep: true });
  const bad = realmRefuse(A, A.filter((s) => !l.army.some((x) => x.u === s.u && x.v === s.v)), l.x, l.y) || realmRefuse(B, B.filter((s) => !m.army.some((x) => x.u === s.u && x.v === s.v)), m.x, m.y);
  if (bad) return bad;
  return Object.assign(r, { A, B });
}
function moveBetween(l, m, from, to, n) {
  const r = canMoveBetween(l, m, from, to, n);
  if (!r.ok) return r;
  l.army.splice(0, l.army.length, ...r.A);
  m.army.splice(0, m.army.length, ...r.B);
  GameEvents.emit('rearranged', { army: l.army });
  return r;
}
