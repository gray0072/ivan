'use strict';

// Starglass — ways over ground that hangs on the sky (mission.phases: a river that is a road in eclipse). Such a way is a plan over
// days: it knows the ground and the oil of each day, may wait on a bank for the ice, and never sleeps where the ground is water in
// the morning. The earliest arrival wins, then the most oil left. On maps without phases Path (sim/path.js) works as before; here
// its find and flood are led to PhasePath on the others (the only hook: the last lines of this file).
//   a step = { x, y, cost, day, wait? }: wait = the hero stops before it until that day (Heroes.move ends with 'oil', wait: true)

const PhasePath = (() => {
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DAY = 1000;
  let n = 0, key = null, from = null, state = null, waits = null, spent = null, heapI = null, heapK = null, len = 0;

  function room(size) {
    if (n !== size) { n = size; key = new Float64Array(n); from = new Int32Array(n); state = new Uint8Array(n); waits = new Uint8Array(n); spent = new Float64Array(n); heapI = new Int32Array(n * 8 + 8); heapK = new Float64Array(n * 8 + 8); }
    state.fill(0); len = 0;
  }
  function push(i, k) { let a = len++; while (a > 0) { const p = (a - 1) >> 1; if (heapK[p] <= k) break; heapK[a] = heapK[p]; heapI[a] = heapI[p]; a = p; } heapK[a] = k; heapI[a] = i; }
  function pop() {
    const top = heapI[0], k = heapK[--len], i = heapI[len]; let a = 0;
    for (;;) { let c = 2 * a + 1; if (c >= len) break; if (c + 1 < len && heapK[c + 1] < heapK[c]) c++; if (heapK[c] >= k) break; heapK[a] = heapK[c]; heapI[a] = heapI[c]; a = c; }
    heapK[a] = k; heapI[a] = i;
    return top;
  }
  // the days ahead: the costs of the ground and the oil of a morning (dawn gives more)
  function calendar(hero) {
    const list = [], today = G.day;
    return (d) => {
      while (list.length <= d) { const k = list.length; G.day = today + k; try { list.push({ cost: World.costsOn(today + k, hero.l), full: Heroes.oilMax(hero) }); } finally { G.day = today; } }
      return list[d];
    };
  }

  // the search. A label is (day, oil left) in one number, day × DAY − oil: smaller is better. goal −1: everything within `last` days.
  function search(hero, goal, through, last, cal) {
    const W = World.w, H = World.h, L = World.layer(hero.l), occ = L.occ, zone = Path.watched(hero, L), seen = Fog.bits(hero.side), base = hero.l * W * H;
    const k = Heroes.ground(hero), carry = Heroes.carry(hero), start = hero.y * W + hero.x, body = new Set();
    for (const h of G.heroes) if (h !== hero && h.l === hero.l && Fog.inSight(hero.side, h.x, h.y, h.l)) body.add(h.y * W + h.x);
    room(W * H);
    key[start] = -hero.oil; from[start] = -1; state[start] = 1; waits[start] = 0; push(start, key[start]);
    while (len) {
      const i = pop();
      if (state[i] === 2) continue;
      state[i] = 2;
      if (i === goal) return true;
      if (i !== start && ((occ[i] && !(through && World.rule(World.thing(occ[i])).zone)) || body.has(i) || (zone[i] && !through))) continue;
      const day = Math.max(0, Math.ceil(key[i] / DAY)), left = day * DAY - key[i], x = i % W, y = (i - x) / W;
      for (let d = 0; d < 8; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (state[j] === 2 || occ[j] < 0 || !seen[base + j]) continue;
        const slant = d > 3 ? DIAGONAL : 1;
        // the first day on which this step can be made: today, or after nights at i, which must be ground each of those mornings
        for (let e = day, oil = left; e <= last && e <= day + WEEK * 2; e++) {
          if (e > day) { const c = cal(e); if (!c.cost[i]) break; oil = c.full + Math.min(carry, oil); }
          const c0 = cal(e).cost[j], c = k(c0) * slant;
          if (!c0 || oil + 1e-9 < c) continue;
          const v = e * DAY - (oil - c);
          if (state[j] === 1 && key[j] <= v) break;
          key[j] = v; from[j] = i; state[j] = 1; spent[j] = c;
          // he could walk on today but the way is better tomorrow, or closed until then
          const c1 = cal(day).cost[j]; waits[j] = e > day && (!c1 || left + 1e-9 >= k(c1) * slant) ? 1 : 0;
          push(j, v);
          break;
        }
      }
    }
    return false;
  }
  const dayOf = (i) => Math.max(0, Math.ceil(key[i] / DAY));
  function trail(goal) { const t = []; for (let i = goal; from[i] >= 0; i = from[i]) t.push(i); return t.reverse(); }

  // past = only the way up to the guard who stands before the goal, also when a free way opens later (Regent.way asks for it)
  function find(hero, x, y, past = false) {
    if (!World.inside(x, y, hero.l) || (x === hero.x && y === hero.y)) return null;
    const W = World.w, goal = y * W + x, cal = calendar(hero);
    if (!Fog.seen(hero.side, x, y, hero.l) || World.layer(hero.l).occ[goal] < 0) return null;
    let stop = null, tiles = null;
    if (!past && search(hero, goal, false, PHASE_DAYS, cal)) tiles = trail(goal);
    else if (search(hero, goal, true, PHASE_DAYS, cal)) {
      tiles = trail(goal);
      const zone = Path.watched(hero, World.layer(hero.l)), at = tiles.findIndex((i) => zone[i]);
      if (at < 0) return null;
      stop = World.thing(zone[tiles[at]]);
      tiles = tiles.slice(0, at + 1);
    } else return null;
    const steps = tiles.map((i) => ({ x: i % W, y: Math.floor(i / W), cost: spent[i], day: dayOf(i), ...(waits[i] ? { wait: true } : null) }));
    const last = steps[steps.length - 1], out = { steps, cost: steps.reduce((v, s) => v + s.cost, 0), days: last.day };
    const guard = World.guardNear(last.x, last.y, hero.l, hero), thing = World.objectAt(last.x, last.y, hero.l), other = Fog.inSight(hero.side, last.x, last.y, hero.l) ? World.heroAt(last.x, last.y, hero.l) : null;
    out.ends = guard || (thing && Fights.guarded(hero, thing)) || (other && other.side !== hero.side) ? 'fight' : thing || other ? 'visit' : 'free';
    const w = steps.find((s) => s.wait);
    if (w) out.waits = w.day;                                // the day (0 = today) he goes on after waiting for the ground
    if (stop) out.stop = stop.id;
    return out;
  }
  // as Path.flood: oil to every tile, where a night counts as the whole oil of a day, so that Path.daysFor gives the right day
  function flood(hero, limit = Infinity) {
    const first = hero.oil, full = Heroes.oilMax(hero), cal = calendar(hero);
    search(hero, -1, false, limit === Infinity ? PHASE_DAYS : Path.daysFor(hero, limit), cal);
    const W = World.w, out = new Float64Array(n).fill(Infinity);
    for (let i = 0; i < n; i++) if (state[i] === 2) {
      const d = dayOf(i), used = d ? cal(d).full - (d * DAY - key[i]) : first + key[i];
      out[i] = d ? first + (d - 1) * full + clamp(used / cal(d).full, 0.01, 1) * full : Math.max(0, used);
    }
    return (x, y) => (World.inside(x, y) ? out[y * W + x] : Infinity);
  }
  return { find, flood, past: (hero, x, y) => find(hero, x, y, true) };
})();

// the hook: a map with phases asks PhasePath
(() => {
  const { find, flood } = Path;
  Path.find = (hero, x, y) => (World.phased ? PhasePath : { find }).find(hero, x, y);
  Path.flood = (hero, limit) => (World.phased ? PhasePath : { flood }).flood(hero, limit);
})();
