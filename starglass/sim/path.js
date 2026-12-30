'use strict';

// Starglass — the way of a hero with the least oil. A* on a heap over the tiles his side has seen; the last step may enter
// a thing, a hero or the ground a guard watches. When only a guard stands between, the way leads up to him and ends in a
// fight ({ stop: guard }). Path.flood gives the oil to every tile at once (for the Regent and the bot). Days are counted by
// walking the way: a step needs its whole oil, up to the hero's carry is kept overnight.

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

  // the search. goal = -1: everything within `limit`. through: guards' ground may be crossed (to find who is in the way)
  function search(hero, goal, through, limit = Infinity) {
    const W = World.w, H = World.h, L = World.layer(hero.l), cost = L.cost, occ = L.occ, zone = L.zone;
    const seen = Fog.bits(hero.side), base = hero.l * W * H, k = Heroes.ground(hero), start = hero.y * W + hero.x;
    const gx = goal % W, gy = Math.floor(goal / W), body = new Set();
    for (const h of G.heroes) if (h !== hero && h.l === hero.l && Fog.inSight(hero.side, h.x, h.y, h.l)) body.add(h.y * W + h.x);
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
      if (g[i] > limit) return false;
      // a thing, a hero or a watched tile ends a way: nothing goes on from here
      // (looking for who is in the way, a guard's own tile may be crossed too: he may fill the only gap)
      if (i !== start && ((occ[i] && !(through && World.rule(World.thing(occ[i])).zone)) || body.has(i) || (zone[i] && !through))) continue;
      const x = i % W, y = (i - x) / W;
      for (let d = 0; d < 8; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx, c0 = cost[j];
        if (!c0 || mark[j] === done || occ[j] < 0 || !seen[base + j]) continue;
        const c = k(c0) * (d > 3 ? DIAGONAL : 1), v = g[i] + c;
        if (mark[j] === open && g[j] <= v) continue;
        g[j] = v; from[j] = i; mark[j] = open;
        let est = 0;
        if (goal >= 0) { const ax = Math.abs(nx - gx), ay = Math.abs(ny - gy); est = Math.max(ax, ay) + (DIAGONAL - 1) * Math.min(ax, ay); }
        push(j, v + est);
      }
    }
    return false;
  }
  const stamp = () => (turn - 1) * 2 + 1 >>> 0;

  // the day count: { cost, day } of each step
  function days(hero, tiles) {
    const W = World.w, k = Heroes.ground(hero), full = Heroes.oilMax(hero), carry = Heroes.carry(hero), cost = World.layer(hero.l).cost;
    let oil = hero.oil, day = 0, x = hero.x, y = hero.y, total = 0;
    const steps = tiles.map((i) => {
      const nx = i % W, ny = (i - nx) / W, c = k(cost[i]) * (nx !== x && ny !== y ? DIAGONAL : 1);
      if (oil + 1e-9 < c) { day++; oil = full + Math.min(carry, oil); }
      oil -= c; total += c; x = nx; y = ny;
      return { x, y, cost: c, day };
    });
    return { steps, cost: total, days: day };
  }
  function trail(goal) { const t = []; for (let i = goal; from[i] >= 0; i = from[i]) t.push(i); return t.reverse(); }

  return {
    find(hero, x, y) {
      if (!World.inside(x, y, hero.l) || (x === hero.x && y === hero.y)) return null;
      const W = World.w, goal = y * W + x;
      if (!Fog.seen(hero.side, x, y, hero.l) || !World.cost(x, y, hero.l) || World.layer(hero.l).occ[goal] < 0) return null;
      let tiles = null, stop = null;
      if (search(hero, goal, false)) tiles = trail(goal);
      else if (search(hero, goal, true)) {
        tiles = trail(goal);
        const zone = World.layer(hero.l).zone, at = tiles.findIndex((i) => zone[i]);
        if (at < 0) return null;
        stop = World.thing(zone[tiles[at]]);
        tiles = tiles.slice(0, at + 1);
      } else return null;
      const last = tiles[tiles.length - 1], out = days(hero, tiles), lx = last % W, ly = Math.floor(last / W);
      const guard = World.guardNear(lx, ly, hero.l), thing = World.objectAt(lx, ly, hero.l), other = Fog.inSight(hero.side, lx, ly, hero.l) ? World.heroAt(lx, ly, hero.l) : null;
      out.ends = guard || (thing && Fights.guarded(hero, thing)) || (other && other.side !== hero.side) ? 'fight' : thing || other ? 'visit' : 'free';
      if (stop) out.stop = stop.id;
      return out;
    },
    // oil from the hero to every tile up to `limit`: reach(x, y) → oil or Infinity. Valid until the next search.
    flood(hero, limit = Infinity) {
      search(hero, -1, false, limit);
      const W = World.w, ok = stamp(), G0 = g.slice(), M0 = mark.slice();
      return (x, y) => (World.inside(x, y) && M0[y * W + x] === ok ? G0[y * W + x] : Infinity);
    },
    daysFor(hero, oil) { const first = hero.oil; return oil <= first ? 0 : Math.ceil((oil - first) / Heroes.oilMax(hero)); }
  };
})();
