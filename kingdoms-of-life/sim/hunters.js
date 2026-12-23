'use strict';

// Kingdoms of Life — the hunters (spec/adventure.md › Neutrals and hunters): wandering neutral stacks with one simple,
// predictable movement rule, not an AI opponent. A hunter wakes at the start of week HUNTER_START_WEEK (sim/economy.js
// startWeek). Each night (endDay → moveHunters) it takes up to HUNTER_STEPS steps (8 directions, any water biome) along
// the shortest way towards the nearest target within HUNTER_RANGE steps: a settlement of the player (not the capital)
// or a source the player owns. Its way avoids rock, the other neutrals and the colonies and objects that are not its
// target; a Leader does not turn it aside. What happens:
//   - it reaches the source: the source goes back to the neutrals (owner null) and the hunter stays next to it as
//     its guard (n.guards, like the guards of the map): it roams no more, and the player beats it to take the
//     source again. So a hunter never shuttles between two sources;
//   - it reaches the settlement: a silent battle against the garrison (makeBattle + bRun, the auto battle's rules,
//     no Leader; a Shell Wall gives the garrison + WALL_DEF Defence, session 8a); the garrison wins → the hunter is
//     gone for good; the hunter wins → the settlement is lost
//     (sim/settlement.js loseSettlement) and the hunter keeps its survivors next to the site;
//   - a Leader with an army stands on its way (the arrow on the map runs through it): the hunter stops next to it and
//     attacks — G.hunterAttack = { n, l }; the screen opens the battle at once (a forced battle: Fight or Quick
//     battle), the tools fight it with startBattle. A Leader off its way is never attacked: stepping aside is the
//     careful answer to a hunter that is too strong. A Leader without an army only stops it.
// With no target in range a hunter waits where it is. Its way for tomorrow (hunterPlan) is drawn on the map with an
// arrow, so the player can always see what it will do. A beaten hunter does not come back.
// Session 11b (chapter 2, two realms): a hunter moves only in its own realm (a water hunter never steps onto land, a
// land hunter never into the water; the meeting tiles are open to both) and goes only for a target it can breathe at —
// so a settlement on the coast can be raided by both kinds (sim/realms.js).
// No DOM: emits `hunterMoved {neutral}`, `sourceLost {obj, neutral}`, `hunterRaid {neutral, colony, won, losses,
// lost}`, `hunterAttack {neutral, leader}`. Used by sim/economy.js (endDay), render/adventure.js, ui/, the tools.

// the hunters on the map that roam now
function activeHunters() { return G.neutrals.filter((n) => n.hunter && n.active && !n.guards); }

// the Leader next to a hunter (in its zone: its tile and the eight around it), or null
function leaderNear(n) { return G.leaders.find((l) => Math.abs(l.x - n.x) <= 1 && Math.abs(l.y - n.y) <= 1) || null; }
const hasArmy = (l) => l.army.some((s) => s.n > 0);

// what a hunter may go for: the player's settlements, owned sources and creature dwellings → [{ kind, id, x, y }]
function hunterTargets() {
  const out = [];
  for (const c of G.colonies) if (!c.capital) out.push({ kind: 'colony', id: c.id, x: c.x, y: c.y });
  // a creature dwelling the player owns is taken back like a source (session 8a)
  for (const o of G.objects) if ((o.t === 'source' || o.t === 'dwelling') && o.owner === 'player') out.push({ kind: 'source', id: o.id, x: o.x, y: o.y });
  return out;
}

// can a hunter swim onto (x, y) on its way (the target tile is always allowed)
function hunterFree(n, x, y, target) {
  // session 11e: nothing lives in a dead biome, so no hunter swims into one (a dead sea stays passable in chapter 2)
  // (session 12d: a flying hunter — the Meganeura — flies over the river, sim/realms.js flyOnly)
  if (!passable(x, y) || deadAt(x, y) || (notBreathing(n.army, x, y).length && !flyOnly(n.army, x, y))) return false;
  if (target && x === target.x && y === target.y) return true;
  if (colonyAt(x, y) || objectAt(x, y)) return false;
  const o = neutralAt(x, y);
  return !o || o === n;
}

// the hunter's way for tomorrow → { target: { kind, id, x, y }, steps: [{ x, y }] (at most HUNTER_STEPS), dist } or null
// when nothing is in range. A breadth-first search in the fixed order of DIRS8 (sim/path.js), so it is always the same.
function hunterPlan(n) {
  if (!n.hunter || !n.active || n.guards) return null;
  const targets = hunterTargets();
  if (!targets.length) return null;
  const isT = new Map(targets.map((t) => [idx(t.x, t.y), t]));
  const w = G.map.w, start = idx(n.x, n.y);
  const dist = new Map([[start, 0]]), prev = new Map();
  const q = [start];
  let found = null;
  while (q.length && !found) {
    const cur = q.shift(), d = dist.get(cur);
    if (d >= HUNTER_RANGE) continue;
    const cx = cur % w, cy = (cur - cx) / w;
    for (const [dx, dy] of DIRS8) {
      const nx = cx + dx, ny = cy + dy;
      if (!inMap(nx, ny)) continue;
      const ni = idx(nx, ny);
      if (dist.has(ni)) continue;
      const t = isT.get(ni);
      if (!hunterFree(n, nx, ny, t)) continue;
      if (dx && dy && (!passable(cx + dx, cy) || !passable(cx, cy + dy))) continue;
      dist.set(ni, d + 1); prev.set(ni, cur);
      if (t) { found = t; break; }
      q.push(ni);
    }
  }
  if (!found) return null;
  const tiles = [];
  for (let i = idx(found.x, found.y); i !== start; i = prev.get(i)) tiles.push(i);
  tiles.reverse();
  const steps = tiles.slice(0, HUNTER_STEPS).map((i) => ({ x: i % w, y: (i - (i % w)) / w }));
  // a flyer never ends its night over the river: it stops on the bank before
  while (steps.length && flyOnly(n.army, steps[steps.length - 1].x, steps[steps.length - 1].y)) steps.pop();
  return { target: found, steps, dist: tiles.length };
}

// a hunter reaches a settlement: the battle with its garrison is resolved by itself → the result
function hunterRaid(n, col) {
  const garrison = col.garrison.filter((s) => s.n > 0);
  const B = makeBattle({ army: deepCopy(garrison), lead: null, enemy: deepCopy(n.army), x: col.x, y: col.y, biome: biomeAt(col.x, col.y),
    cond: condAt(col.x, col.y) || [], food: weekOf(G.day) >= FOOD_CHAIN_WEEK, seed: Rng.int(1, 0x7ffffffe), neutral: n.id, silent: true,
    wall: col.b.wall ? WALL_DEF : 0 });
  bRun(B);
  const won = !!B.over.won;
  const lostOf = (side) => {
    const m = {};
    for (const s of B.stacks) if (s.side === side && s.n0 > s.n && !s.spawnOf) m[s.u] = (m[s.u] || 0) + s.n0 - s.n;
    return Object.keys(m).map((u) => ({ u, n: m[u] }));
  };
  const res = { neutral: n.id, unit: n.army[0].u, colony: col.id, biome: biomeAt(col.x, col.y), x: col.x, y: col.y, won, losses: { p: lostOf('p'), n: lostOf('n') }, lost: false, wall: B.wall };
  if (won) {
    col.garrison = garrison.map((st, i) => { const b = B.stacks.find((s) => s.side === 'p' && s.src === i); return makeStack(st.u, b ? b.n : 0, st.v); }).filter((s) => s.n > 0);
    G.neutrals.splice(G.neutrals.indexOf(n), 1);
  } else {
    const left = {};
    for (const s of B.stacks) if (s.side === 'n' && s.n > 0) left[s.u] = (left[s.u] || 0) + s.n;
    n.army = Object.keys(left).map((u) => makeStack(u, left[u]));
    res.lost = loseSettlement(col, 'hunter');
  }
  GameEvents.emit('hunterRaid', res);
  return res;
}

// a hunter's night along its plan (made before any hunter moved, so the way drawn on the map is the way it swims): its
// steps, what it reaches, a Leader on its way → a list of what happened. A tile another hunter took in the night stops it.
function moveHunter(n, plan) {
  const out = [];
  if (!plan) return out;
  const t = plan.target;
  for (const st of plan.steps) {
    const other = neutralAt(st.x, st.y);
    if (other && other !== n) break;
    const l = leaderAt(st.x, st.y);
    if (l) { if (hasArmy(l)) out.push({ kind: 'attack', neutral: n.id, leader: l.id }); break; }
    if (st.x === t.x && st.y === t.y) {
      if (t.kind === 'source') {
        const o = objectById(t.id);
        if (o && o.owner === 'player' && !guardOf(o)) {
          o.owner = null; n.guards = o.id;
          out.push({ kind: 'source', neutral: n.id, obj: o.id });
          GameEvents.emit('sourceLost', { obj: o, neutral: n });
        }
      } else {
        const col = colonyById(t.id);
        if (col && !leaderAt(col.x, col.y)) out.push(Object.assign({ kind: 'raid' }, hunterRaid(n, col)));
      }
      break;
    }
    n.x = st.x; n.y = st.y;
  }
  if (G.neutrals.includes(n)) GameEvents.emit('hunterMoved', { neutral: n });
  return out;
}

// every hunter's night (sim/economy.js endDay); sets G.hunterAttack when one stopped at a Leader on its way → the list
function moveHunters() {
  G.hunterAttack = null;
  const out = [];
  const plans = new Map(activeHunters().map((n) => [n, hunterPlan(n)]));
  for (const [n, plan] of plans) {
    if (!G.neutrals.includes(n)) continue;
    out.push(...moveHunter(n, plan));
  }
  const a = out.find((e) => e.kind === 'attack');
  if (a) {
    G.hunterAttack = { n: a.neutral, l: a.leader };
    const n = G.neutrals.find((x) => x.id === a.neutral), l = G.leaders.find((x) => x.id === a.leader);
    GameEvents.emit('hunterAttack', { neutral: n, leader: l });
  }
  G.hunterLog = out;
  return out;
}

// the hunter that attacks a Leader now (a forced battle), or null
function pendingHunterAttack() {
  const a = G.hunterAttack;
  if (!a || G.battle) return null;
  const n = G.neutrals.find((x) => x.id === a.n), l = G.leaders.find((x) => x.id === a.l);
  if (!n || !l || !hasArmy(l) || Math.max(Math.abs(n.x - l.x), Math.abs(n.y - l.y)) > 1) return null;
  return { n, l };
}
