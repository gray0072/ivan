'use strict';

// Starglass — the way-finding against a plain Dijkstra without a heap: the same oil for the same goal, on the test mission
// and on 128 × 128 × 2 with random rocks; every way is legal; the day count is right; the speed on the big map.
const need = (ok, text) => { if (!ok) throw new Error(text); };

module.exports = { name: 'path', run() {
  const ctx = require('../testworld')();
  ctx.run('Save.auto = false; GameEvents.clear();');
  // the reference: relax until nothing changes, over the same rules written out again
  ctx.run(`function plain(h) {
    const W = World.w, H = World.h, L = World.layer(h.l), k = Heroes.ground(h), d = new Float64Array(W * H).fill(Infinity), q = [h.y * W + h.x], start = q[0];
    d[start] = 0;
    for (let a = 0; a < q.length; a++) {
      const i = q[a], x = i % W, y = (i - x) / W;
      if (i !== start && (L.occ[i] || L.zone[i])) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, j = ny * W + nx;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= W || ny >= H || !L.cost[j] || L.occ[j] < 0 || !Fog.seen(h.side, nx, ny, h.l)) continue;
        const v = d[i] + k(L.cost[j]) * (dx && dy ? DIAGONAL : 1);
        if (v < d[j] - 1e-9) { d[j] = v; q.push(j); }
      }
    }
    return d;
  }`);
  let compared = 0;
  for (const [mission, l, tries] of [['t1', 0, 400], ['big', 0, 120], ['big', 1, 60]]) {
    const r = JSON.parse(ctx.run(`(() => {
      Turn.newGame({ mission: '${mission}', seed: 5 });
      const h = G.heroes[0]; Fog.lift('you'); h.l = ${l}; h.skills = { roads: 2 };
      const d = plain(h), bad = [], flood = Path.flood(h); let n = 0, reached = 0;
      for (let t = 0; t < ${tries}; t++) {
        const x = Math.floor(hash2(t, 1, 9) * World.w), y = Math.floor(hash2(t, 2, 9) * World.h), want = d[y * World.w + x];
        if (x === h.x && y === h.y) continue;
        const p = Path.find(h, x, y); n++;
        if (Math.abs((flood(x, y) === Infinity ? -1 : flood(x, y)) - (want === Infinity ? -1 : want)) > 1e-6) bad.push('flood ' + x + ',' + y);
        if (want === Infinity) { if (p && !p.stop) bad.push('a way where there is none ' + x + ',' + y); continue; }
        reached++;
        if (!p || p.stop || Math.abs(p.cost - want) > 1e-6) { bad.push(x + ',' + y + ' ' + (p && p.cost) + ' for ' + want); continue; }
        let px = h.x, py = h.y, oil = h.oil, day = 0;
        p.steps.forEach((s, i) => {
          if (Math.max(Math.abs(s.x - px), Math.abs(s.y - py)) !== 1) bad.push('a jump');
          // a hero out of sight may stand on the way: the path does not tell, the walk stops when he comes into sight
          const hidden = World.heroAt(s.x, s.y, h.l) && !Fog.inSight(h.side, s.x, s.y, h.l);
          if (i < p.steps.length - 1 && !hidden && !World.passable(s.x, s.y, h.l, h)) bad.push('through a thing ' + s.x + ',' + s.y);
          if (oil + 1e-9 < s.cost) { day++; oil = Heroes.oilMax(h) + Math.min(Heroes.carry(h), oil); }
          oil -= s.cost; if (day !== s.day) bad.push('wrong day');
          px = s.x; py = s.y;
        });
      }
      return JSON.stringify({ n, reached, bad });
    })()`));
    need(!r.bad.length, mission + ': ' + r.bad.slice(0, 5).join('; '));
    need(r.reached > r.n * 0.2, mission + ': only ' + r.reached + ' of ' + r.n + ' goals reached');
    compared += r.n;
  }
  // a guard in the only gap: the way leads to him and ends in a fight
  const g = JSON.parse(ctx.run(`(() => { Turn.newGame({ mission: 't1', seed: 5 }); Fog.lift('you');
    const c = World.layer(0).cost, W = World.w, h = G.heroes[0];
    for (let y = 0; y < World.h; y++) for (let x = 18; x <= 26; x++) c[y * W + x] = x === 22 && y !== 20 ? 0 : 2;
    G.objects = { gap: { id: 'gap', t: 'guards', x: 22, y: 20, l: 0, guard: [{ u: Army.unitOf('regent', 1), n: 9 }] } }; World.touch(); Heroes.place(h, 19, 20);
    const p = Path.find(h, 25, 20); return JSON.stringify(p && { stop: p.stop, ends: p.ends, x: p.steps[p.steps.length - 1].x }); })()`));
  need(g && g.ends === 'fight' && g.stop === 'gap' && g.x === 21, 'the gap is not watched: ' + JSON.stringify(g));
  // unseen ground is not walked through
  need(ctx.run(`(() => { Turn.newGame({ mission: 't1', seed: 5 }); return Path.find(G.heroes[0], 31, 8); })()`) === null, 'a way through the fog');
  // speed: the longest search on the big map
  // the best of 10 batches: the other checks share the CPUs, and an average would measure them too
  const ms = ctx.run(`(() => { Turn.newGame({ mission: 'big', seed: 5 }); Fog.lift('you'); const h = G.heroes[0]; let best = Infinity; for (let k = 0; k < 10; k++) { const t0 = Date.now(); for (let i = 0; i < 4; i++) Path.flood(h); best = Math.min(best, (Date.now() - t0) / 4); } return best; })()`);
  need(ms < 60, 'a flood of 128 × 128 takes ' + ms.toFixed(1) + ' ms');
  return compared + ' goals as the plain search; a flood of 128 × 128 in ' + ms.toFixed(1) + ' ms';
} };
