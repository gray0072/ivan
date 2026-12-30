'use strict';

// Starglass — the way of a hero with the least oil. A* on a heap over the tiles his side has seen; the last step may enter
// a thing, a hero or the ground a guard watches. When only a guard stands between, the way leads up to him and ends in a
// fight ({ stop: guard }). Path.flood gives the oil to every tile at once (for the Regent and the bot), without a heap: see
// there. The search takes today's ground; a tile that is closed on the day he would step on it ends the way before it
// ({ shut: { x, y, day } }, World.costOn). Days are counted by walking the way: a step needs its whole oil, up to the hero's carry is kept overnight.

const Path = (() => {
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
  let n = 0, g = null, from = null, mark = null, turn = 0, heapI = null, heapF = null, len = 0;

  function room(size) {
    if (n === size) return;
    n = size; g = new Float64Array(n); from = new Int32Array(n); mark = new Uint32Array(n); turn = 0;
    heapI = new Int32Array(n * 8 + 8); heapF = new Float64Array(n * 8 + 8);
  }
  function push(i, f) {
    let k = len++;
    while (k > 0) { const p = (k - 1) >> 1; if (heapF[p] <= f) break; heapF[k] = heapF[p]; heapI[k] = heapI[p]; k = p; }
    heapF[k] = f; heapI[k] = i;
  }
  function pop() {
    const top = heapI[0], f = heapF[--len], i = heapI[len];
    let k = 0;
    for (;;) {
      let c = 2 * k + 1;
      if (c >= len) break;
      if (c + 1 < len && heapF[c + 1] < heapF[c]) c++;
      if (heapF[c] >= f) break;
      heapF[k] = heapF[c]; heapI[k] = heapI[c]; k = c;
    }
    heapF[k] = f; heapI[k] = i;
    return top;
  }

  // the oil of a step on every tile for this hero (0 = blocked): the ground costs few different sums, so each is asked once
  function stepCosts(cost, k) {
    const memo = new Map(), out = new Float64Array(cost.length);
    let last = 0, v = 0;
    for (let i = 0; i < out.length; i++) {
      const c = cost[i];
      if (c !== last) { last = c; v = memo.get(c); if (v === undefined) memo.set(c, v = c ? k(c) : 0); }
      out[i] = v;
    }
    return out;
  }
  // the tiles guards watch, without the guards who let this hero by
  function watched(hero, L) {
    if (!hero.passes || !hero.passes.length) return L.zone;
    const free = new Set();
    for (const id of hero.passes) for (let k = 1; World.thing(k); k++) if (World.thing(k).id === id) free.add(k);
    return L.zone.map((k) => (free.has(k) ? 0 : k));
  }
  function others(hero, W) {
    const body = new Set();
    for (const h of G.heroes) if (h !== hero && h.l === hero.l && Fog.inSight(hero.side, h.x, h.y, h.l)) body.add(h.y * W + h.x);
    return body;
  }

  // the search for one goal. through: guards' ground may be crossed (to find who is in the way)
  function search(hero, goal, through) {
    const W = World.w, H = World.h, L = World.layer(hero.l), cost = L.cost, occ = L.occ, zone = watched(hero, L), slant = DIAGONAL;
    const seen = Fog.bits(hero.side), base = hero.l * W * H, k = Heroes.ground(hero), start = hero.y * W + hero.x;
    const gx = goal % W, gy = Math.floor(goal / W), body = others(hero, W);
    room(W * H);
    if (++turn > 2e9) { mark.fill(0); turn = 1; }
    len = 0;
    const done = turn * 2 + 1 >>> 0, open = turn * 2 >>> 0;
    turn++;
    g[start] = 0; from[start] = -1; mark[start] = open; push(start, 0);
    while (len) {
      const i = pop();
      if (mark[i] === done) continue;
      mark[i] = done;
      if (i === goal) return true;
      // a thing, a hero or a watched tile ends a way: nothing goes on from here
      // (looking for who is in the way, a guard's own tile may be crossed too: he may fill the only gap)
      if (i !== start && ((occ[i] && !(through && World.rule(World.thing(occ[i])).zone)) || body.has(i) || (zone[i] && !through))) continue;
      const x = i % W, y = (i - x) / W;
      for (let d = 0; d < 8; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx, c0 = cost[j];
        if (!c0 || mark[j] === done || occ[j] < 0 || !seen[base + j]) continue;
        const v = g[i] + k(c0) * (d > 3 ? slant : 1);
        if (mark[j] === open && g[j] <= v) continue;
        g[j] = v; from[j] = i; mark[j] = open;
        const ax = Math.abs(nx - gx), ay = Math.abs(ny - gy);
        push(j, v + Math.max(ax, ay) + (slant - 1) * Math.min(ax, ay));
      }
    }
    return false;
  }

  // the oil to every tile. Tiles wait in buckets a little narrower than the cheapest step: whoever could still make a tile of
  // this bucket cheaper lies in an earlier one, so every tile is settled once, in any order within the bucket. A dearest step
  // reaches only a few buckets ahead: they are used in a ring. The next tile of a bucket is a chain (next), one place a push.
  let node = null, next = null;
  function spread(hero, limit) {
    const W = World.w, H = World.h, n = W * H, L = World.layer(hero.l), occ = L.occ, zone = watched(hero, L), slant = DIAGONAL;
    const seen = Fog.bits(hero.side), base = hero.l * n, step = stepCosts(L.cost, Heroes.ground(hero)), start = hero.y * W + hero.x;
    const out = new Float64Array(n).fill(Infinity), settled = new Uint8Array(n), ends = new Uint8Array(n);
    let least = Infinity, most = 0;
    for (let i = 0; i < n; i++) {
      const c = step[i];
      if (c && (occ[i] < 0 || !seen[base + i])) step[i] = 0;
      else if (c) { if (c < least) least = c; if (c > most) most = c; }
      if (occ[i] || zone[i]) ends[i] = 1;
    }
    for (const i of others(hero, W)) ends[i] = 1;
    ends[start] = 0;
    if (least === Infinity) least = most = 1;
    const width = least * 0.999, ring = Math.ceil(most * slant / width) + 2, head = new Int32Array(ring).fill(-1);
    if (!node || node.length < n * 8 + 1) { node = new Int32Array(n * 8 + 1); next = new Int32Array(n * 8 + 1); }
    node[0] = start; next[0] = -1; head[0] = 0; out[start] = 0;
    let used = 1, waiting = 1;
    for (let b = 0; waiting; b++) {
      const at = b % ring;
      let e = head[at];
      head[at] = -1;
      for (; e >= 0; e = next[e]) {
        waiting--;
        const i = node[e], d = out[i];
        if (settled[i]) continue;
        settled[i] = 1;
        if (ends[i] || d > limit) continue;
        const x = i % W, x0 = x ? -1 : 0, x1 = x < W - 1 ? 1 : 0, y0 = i >= W ? -W : 0, y1 = i < n - W ? W : 0;
        for (let dy = y0; dy <= y1; dy += W) for (let dx = x0; dx <= x1; dx++) {
          const j = i + dy + dx, c = step[j];
          if (!c || settled[j]) continue;
          const v = d + (dx && dy ? c * slant : c);
          if (v >= out[j]) continue;
          out[j] = v;
          const to = Math.floor(v / width) % ring;
          node[used] = j; next[used] = head[to]; head[to] = used++; waiting++;
        }
      }
    }
    if (limit < Infinity) for (let i = 0; i < n; i++) if (out[i] > limit) out[i] = Infinity;
    return out;
  }

  // the day count: { cost, day } of each step; `shut` = the first tile that is closed on its day, the way ends before it
  function days(hero, tiles) {
    const W = World.w, k = Heroes.ground(hero), full = Heroes.oilMax(hero), carry = Heroes.carry(hero), L = World.layer(hero.l), cost = L.cost, steps = [];
    let shut = null, oil = hero.oil, day = 0, x = hero.x, y = hero.y, total = 0;
    for (const i of tiles) {
      const nx = i % W, ny = (i - nx) / W, slant = nx !== x && ny !== y ? DIAGONAL : 1;
      let c0 = L.daily ? World.costOn(nx, ny, hero.l, G.day + day) : cost[i], c = k(c0) * slant;
      if (oil + 1e-9 < c) { day++; oil = full + Math.min(carry, oil); if (L.daily) { c0 = World.costOn(nx, ny, hero.l, G.day + day); c = k(c0) * slant; } }
      if (!c0) { shut = { x: nx, y: ny, day: G.day + day }; break; }
      oil -= c; total += c; x = nx; y = ny;
      steps.push({ x, y, cost: c, day });
    }
    return { steps, cost: total, days: day, ...(shut ? { shut } : {}) };
  }
  function trail(goal) { const t = []; for (let i = goal; from[i] >= 0; i = from[i]) t.push(i); return t.reverse(); }

  return {
    watched,                                               // also for sim/phasepath.js
    find(hero, x, y) {
      if (!World.inside(x, y, hero.l) || (x === hero.x && y === hero.y)) return null;
      const W = World.w, goal = y * W + x;
      if (!Fog.seen(hero.side, x, y, hero.l) || !World.cost(x, y, hero.l) || World.layer(hero.l).occ[goal] < 0) return null;
      let tiles = null, stop = null;
      if (search(hero, goal, false)) tiles = trail(goal);
      else if (search(hero, goal, true)) {
        tiles = trail(goal);
        const zone = watched(hero, World.layer(hero.l)), at = tiles.findIndex((i) => zone[i]);
        if (at < 0) return null;
        stop = World.thing(zone[tiles[at]]);
        tiles = tiles.slice(0, at + 1);
      } else return null;
      const out = days(hero, tiles);
      if (!out.steps.length) return null;
      if (out.shut) { stop = null; tiles = tiles.slice(0, out.steps.length); }
      const last = tiles[tiles.length - 1], lx = last % W, ly = Math.floor(last / W);
      const guard = World.guardNear(lx, ly, hero.l, hero), thing = World.objectAt(lx, ly, hero.l), other = Fog.inSight(hero.side, lx, ly, hero.l) ? World.heroAt(lx, ly, hero.l) : null;
      out.ends = guard || (thing && Fights.guarded(hero, thing)) || (other && other.side !== hero.side) ? 'fight' : thing || other ? 'visit' : 'free';
      if (stop) out.stop = stop.id;
      return out;
    },
    // oil from the hero to every tile up to `limit`: reach(x, y) → oil or Infinity.
    flood(hero, limit = Infinity) {
      const W = World.w, H = World.h, oil = spread(hero, limit);
      return (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? oil[y * W + x] : Infinity);
    },
    daysFor(hero, oil) { const first = hero.oil; return oil <= first ? 0 : Math.ceil((oil - first) / Heroes.oilMax(hero)); }
  };
})();
