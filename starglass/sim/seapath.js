'use strict';

// Starglass — ways over sea and land in one search, for heroes who have a ship (sim/sea.js). The same answers as sim/path.js: a step costs what
// Heroes.move takes for it, so the way knows by itself where it pays to unfold the ship, where to land and which lamps to pass. Whoever has no
// ship, and every map without a sea, is left to the ways of before (the only hook: the last lines of this file).
//   a step = { x, y, cost, day, sea?: afloat after it, fold?: the ship is unfolded or folded on it }

const SeaPath = (() => {
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
  let n = 0, g = null, from = null, state = null, heapI = null, heapF = null, len = 0;
  function room(size) {
    if (n !== size) { n = size; g = new Float64Array(n); from = new Int32Array(n); state = new Uint8Array(n); heapI = new Int32Array(n * 8 + 8); heapF = new Float64Array(n * 8 + 8); }
    state.fill(0); len = 0;
  }
  function push(i, f) { let k = len++; while (k > 0) { const p = (k - 1) >> 1; if (heapF[p] <= f) break; heapF[k] = heapF[p]; heapI[k] = heapI[p]; k = p; } heapF[k] = f; heapI[k] = i; }
  function pop() {
    const top = heapI[0], f = heapF[--len], i = heapI[len]; let k = 0;
    for (;;) { let c = 2 * k + 1; if (c >= len) break; if (c + 1 < len && heapF[c + 1] < heapF[c]) c++; if (heapF[c] >= f) break; heapF[k] = heapF[c]; heapI[k] = heapI[c]; k = c; }
    heapF[k] = f; heapI[k] = i;
    return top;
  }

  // the tables for one hero: step (oil of entering a tile, 0 = closed or unseen), wet, quay (no oil for folding), who stands and who watches where
  function tables(hero) {
    const L = World.layer(0), W = World.w, wet = Sea.water(), sea = Sea.costs(hero), ground = Heroes.ground(hero), seen = Fog.bits(hero.side), N = W * World.h, memo = new Map(), step = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      if (L.occ[i] < 0 || !seen[i]) continue;
      if (wet[i]) step[i] = sea[i];
      else if (L.cost[i]) { let v = memo.get(L.cost[i]); if (v === undefined) memo.set(L.cost[i], v = ground(L.cost[i])); step[i] = v; }
    }
    const quay = new Set(), body = new Set();
    for (const id in G.objects) { const o = G.objects[id]; if (o.t === 'harbour') quay.add(o.y * W + o.x); }
    for (const h of G.heroes) if (h !== hero && h.l === hero.l && Fog.inSight(hero.side, h.x, h.y, h.l)) body.add(h.y * W + h.x);
    return { W, H: World.h, step, wet, quay, body, occ: L.occ, zone: Path.watched(hero, L), start: hero.y * W + hero.x };
  }
  const cost = (T, i, j, slant) => T.step[j] * (slant ? DIAGONAL : 1) + (T.wet[i] === T.wet[j] || T.quay.has(i) || T.quay.has(j) ? 0 : SEA.fold);

  // goal −1: every tile up to `limit`. through: the ground guards watch may be crossed (to find who is in the way)
  function search(T, goal, through, limit) {
    const { W, H, step, wet, occ, zone, body, start } = T, gx = goal % W, gy = Math.floor(goal / W), half = DIAGONAL - 1;
    room(W * H);
    g[start] = 0; from[start] = -1; state[start] = 1; push(start, 0);
    while (len) {
      const i = pop();
      if (state[i] === 2) continue;
      state[i] = 2;
      if (i === goal) return true;
      if (g[i] > limit) { g[i] = Infinity; continue; }
      if (i !== start && ((occ[i] && !(through && World.rule(World.thing(occ[i])).zone)) || body.has(i) || (zone[i] && !through))) continue;
      const x = i % W, y = (i - x) / W;
      for (let d = 0; d < 8; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx, c = step[j];
        if (!c || state[j] === 2) continue;
        const v = g[i] + (d > 3 ? c * DIAGONAL : c) + (wet[i] === wet[j] || T.quay.has(i) || T.quay.has(j) ? 0 : SEA.fold);
        if (state[j] === 1 && g[j] <= v) continue;
        g[j] = v; from[j] = i; state[j] = 1;
        if (goal < 0) push(j, v); else { const ax = Math.abs(nx - gx), ay = Math.abs(ny - gy); push(j, v + Math.max(ax, ay) + half * Math.min(ax, ay)); }
      }
    }
    return false;
  }

  function find(hero, x, y) {
    if (!World.inside(x, y, 0) || (x === hero.x && y === hero.y)) return null;
    const T = tables(hero), W = T.W, goal = y * W + x;
    if (!T.step[goal]) return null;
    let tiles = null, stop = null;
    const trail = () => { const t = []; for (let i = goal; from[i] >= 0; i = from[i]) t.push(i); return t.reverse(); };
    if (search(T, goal, false, Infinity)) tiles = trail();
    else if (search(T, goal, true, Infinity)) {
      tiles = trail();
      const at = tiles.findIndex((i) => T.zone[i]);
      if (at < 0) return null;
      stop = World.thing(T.zone[tiles[at]]); tiles = tiles.slice(0, at + 1);
    } else return null;
    const full = Heroes.oilMax(hero), carry = Heroes.carry(hero), steps = [];
    let oil = hero.oil, day = 0, last = T.start, total = 0;
    for (const i of tiles) {
      const slant = i % W !== last % W && Math.floor(i / W) !== Math.floor(last / W), c = cost(T, last, i, slant);
      if (oil + 1e-9 < c) { day++; oil = full + Math.min(carry, oil); }
      oil -= c; total += c;
      steps.push({ x: i % W, y: Math.floor(i / W), cost: c, day, ...(T.wet[i] ? { sea: true } : null), ...(T.wet[i] !== T.wet[last] ? { fold: true } : null) });
      last = i;
    }
    const lx = last % W, ly = Math.floor(last / W), out = { steps, cost: total, days: day };
    const guard = World.guardNear(lx, ly, 0, hero), thing = World.objectAt(lx, ly, 0), other = Fog.inSight(hero.side, lx, ly, 0) ? World.heroAt(lx, ly, 0) : null;
    out.ends = guard || (thing && Fights.guarded(hero, thing)) || (other && other.side !== hero.side) ? 'fight' : thing || other ? 'visit' : 'free';
    if (stop) out.stop = stop.id;
    return out;
  }
  function flood(hero, limit = Infinity) {
    const T = tables(hero), { W, H } = T;
    search(T, -1, false, limit);
    const out = new Float64Array(n).fill(Infinity);
    for (let i = 0; i < n; i++) if (state[i] === 2) out[i] = g[i];
    return (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? out[y * W + x] : Infinity);
  }
  return { find, flood };
})();

// the hook: a hero with a ship on a map with a sea
(() => {
  const { find, flood } = Path;
  Path.find = (hero, x, y, l) => (hero.l || l || !Sea.has(hero) ? find(hero, x, y, l) : SeaPath.find(hero, x, y));
  Path.flood = (hero, limit) => (hero.l || !Sea.has(hero) ? flood(hero, limit) : SeaPath.flood(hero, limit));
})();
