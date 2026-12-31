'use strict';

// Starglass — ways that go through the rings (sim/gates.js): one search over both layers. Path.find(hero, x, y, l) and Path.flood come here on
// maps with rings; on the others Path works as before (the hook is at the end of this file). A step holds its layer: { x, y, l, cost, day }; the
// step through a ring stands on the same place of the other layer (Heroes.move goes through when the next step lies there).
//   find(hero, x, y, l = the hero's layer) as Path.find · flood(hero, limit) → reach(x, y, l = the hero's layer) → oil
// A ring counts only when it is open for this hero today and its near end has been seen. The search takes today's ground.

const LayerPath = (() => {
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
  let n = 0, g = null, from = null, done = null, heapI = null, heapF = null, len = 0, ends = [];

  function room(size) {
    if (n !== size) { n = size; g = new Float64Array(n); from = new Int32Array(n); done = new Uint8Array(n); heapI = new Int32Array(n * 9 + 9); heapF = new Float64Array(n * 9 + 9); }
    g.fill(Infinity); done.fill(0); len = 0;
  }
  function push(i, f) { let k = len++; while (k > 0) { const p = (k - 1) >> 1; if (heapF[p] <= f) break; heapF[k] = heapF[p]; heapI[k] = heapI[p]; k = p; } heapF[k] = f; heapI[k] = i; }
  function pop() {
    const top = heapI[0], f = heapF[--len], i = heapI[len]; let k = 0;
    for (;;) { let c = 2 * k + 1; if (c >= len) break; if (c + 1 < len && heapF[c + 1] < heapF[c]) c++; if (heapF[c] >= f) break; heapF[k] = heapF[c]; heapI[k] = heapI[c]; k = c; }
    heapF[k] = f; heapI[k] = i;
    return top;
  }
  // the rings this hero may use today; past: also those with a guard at the near end (to find who is in the way)
  function gates(hero, past) {
    const W = World.w, A = W * World.h, out = [];
    for (const { o, to } of Gates.list()) {
      if (!Fog.seen(hero.side, o.x, o.y, o.l) && !o.garrison) continue;
      const free = Gates.open(o, hero).ok, held = !free && past && Fights.guarded(hero, o) && !o.garrison && Gates.awake(o) && !(Fights.guarded(hero, to) && !to.garrison);
      const other = World.heroAt(to.x, to.y, to.l);
      if ((!free && !held) || (other && other !== hero && Fog.inSight(hero.side, other.x, other.y, other.l))) continue;
      out.push({ a: o.l * A + o.y * W + o.x, b: to.l * A + to.y * W + to.x, held: held ? o : null });
    }
    return out;
  }

  // Dijkstra. Node = l · A + tile; behind them one node an end of a ring: the hero has just come out there and may walk on, while whoever comes to
  // a ring on foot may only go through it (a thing is entered, not crossed)
  function search(hero, goal, through, limit = Infinity) {
    const W = World.w, H = World.h, A = W * H, N = A * World.depth, RING = GATE_OIL, X = DX, Y = DY, slant = DIAGONAL, seen = Fog.bits(hero.side), k = Heroes.ground(hero), start = hero.l * A + hero.y * W + hero.x;
    const L = []; for (let l = 0; l < World.depth; l++) {
      // what a step onto each tile costs this hero, worked out once: a tile is looked at from eight sides
      const y = World.layer(l), kinds = new Map(), cost = new Float64Array(A); for (let i = 0; i < A; i++) { const c = y.cost[i]; if (!c) continue; let v = kinds.get(c); if (v === undefined) { v = k(c); kinds.set(c, v); } cost[i] = v; }
      L.push({ cost, occ: y.occ, zone: Path.watched(hero, y) });
    }
    ends = gates(hero, through);
    const at = new Map(ends.map((e, i) => [e.a, i])), body = new Set();
    for (const h of G.heroes) if (h !== hero && Fog.inSight(hero.side, h.x, h.y, h.l)) body.add(h.l * A + h.y * W + h.x);
    room(N + ends.length);
    const mark = new Uint8Array(N), G0 = g, F = from, D = done; for (const i of at.keys()) mark[i] |= 1; for (const i of body) mark[i] |= 2;      // 1 = a ring he may use, 2 = somebody stands here
    g[start] = 0; from[start] = -1; push(start, 0);
    while (len) {
      const i = pop();
      if (D[i]) continue;
      D[i] = 1;
      const out = i >= N, id = out ? ends[i - N].b : i;
      if (id === goal) return i;
      if (G0[i] > limit) continue;
      const l = (id / A) | 0, t = id - l * A, { cost, occ, zone } = L[l];
      if (!out && mark[id] & 1) { const e = at.get(id), v = g[i] + RING; if (v < g[N + e]) { g[N + e] = v; from[N + e] = i; push(N + e, v); } }
      if (!out && i !== start && ((occ[t] && !(through && World.rule(World.thing(occ[t])).zone)) || mark[id] & 2 || (zone[t] && !through))) continue;
      const x = t % W, y = (t - x) / W, here = G0[i], base = l * A;
      for (let d = 0; d < 8; d++) {
        const nx = x + X[d], ny = y + Y[d];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx, J = base + j, c = cost[j];
        if (!c || D[J] || occ[j] < 0 || !seen[J]) continue;
        const v = here + c * (d > 3 ? slant : 1);
        if (v < G0[J]) { G0[J] = v; F[J] = i; push(J, v); }
      }
    }
    return -1;
  }
  // the nodes of a way → its places: { x, y, l, cost }
  function trail(end) {
    const W = World.w, A = W * World.h, N = A * World.depth, out = [];
    for (let i = end; from[i] >= 0; i = from[i]) { const id = i >= N ? ends[i - N].b : i, l = Math.floor(id / A), t = id - l * A; out.push({ x: t % W, y: Math.floor(t / W), l, cost: g[i] - g[from[i]], gate: i >= N ? ends[i - N] : null }); }
    return out.reverse();
  }

  function find(hero, x, y, l = hero.l) {
    if (!World.inside(x, y, l) || (x === hero.x && y === hero.y && l === hero.l) || !Fog.seen(hero.side, x, y, l) || !World.cost(x, y, l) || World.layer(l).occ[y * World.w + x] < 0) return null;
    const goal = l * World.w * World.h + y * World.w + x;
    let end = search(hero, goal, false), way, stop = null;
    if (end >= 0) way = trail(end);
    else {
      end = search(hero, goal, true);
      if (end < 0) return null;
      way = trail(end);
      const zones = [0, 1].map((q) => Path.watched(hero, World.layer(q)));
      const i = way.findIndex((s) => (s.gate && s.gate.held) || (!s.gate && zones[s.l][s.y * World.w + s.x]));
      if (i < 0) return null;
      if (way[i].gate) { stop = way[i].gate.held; way = way.slice(0, i); } else { stop = World.thing(zones[way[i].l][way[i].y * World.w + way[i].x]); way = way.slice(0, i + 1); }
      if (!way.length) return null;
    }
    const full = Heroes.oilMax(hero), carry = Heroes.carry(hero);
    let oil = hero.oil, day = 0, sum = 0;
    const steps = way.map((s) => { if (oil + 1e-9 < s.cost) { day++; oil = full + Math.min(carry, oil); } oil -= s.cost; sum += s.cost; return { x: s.x, y: s.y, l: s.l, cost: s.cost, day }; });
    const last = steps[steps.length - 1], guard = World.guardNear(last.x, last.y, last.l, hero), thing = World.objectAt(last.x, last.y, last.l), other = Fog.inSight(hero.side, last.x, last.y, last.l) ? World.heroAt(last.x, last.y, last.l) : null;
    const out = { steps, cost: sum, days: day, ends: (guard && !(thing && thing !== guard)) || (thing && Fights.guarded(hero, thing)) || (other && other !== hero && other.side !== hero.side) ? 'fight' : thing || (other && other !== hero) ? 'visit' : 'free' };
    if (stop) out.stop = stop.id;
    const gate = steps.findIndex((s, i) => s.l !== (i ? steps[i - 1].l : hero.l));
    if (gate >= 0) out.gate = { x: steps[gate].x, y: steps[gate].y, l: steps[gate].l, day: steps[gate].day };      // the first ring on the way
    return out;
  }
  function flood(hero, limit = Infinity) {
    search(hero, -1, false, limit);
    const W = World.w, H = World.h, A = W * H, N = A * World.depth, out = g.slice(0, N), own = hero.l;
    ends.forEach((e, i) => { if (g[N + i] < out[e.b]) out[e.b] = g[N + i]; });
    for (let i = 0; i < N; i++) if (out[i] > limit) out[i] = Infinity;
    return (x, y, l = own) => (World.inside(x, y, l) ? out[l * A + y * W + x] : Infinity);
  }
  return { find, flood };
})();

// the hook: a map with rings asks LayerPath, also when a part of its ground hangs on the sky (then with today's ground)
(() => {
  const { find, flood } = Path, on = () => World.depth > 1 && Object.values(G.objects).some((o) => o.t === 'portal' || o.t === 'shaft');
  Path.find = (hero, x, y, l) => (on() ? LayerPath.find(hero, x, y, l) : l !== undefined && l !== hero.l ? null : find(hero, x, y));
  Path.flood = (hero, limit) => (on() ? LayerPath.flood(hero, limit) : flood(hero, limit));
})();
