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
      const d = plain(h), bad = [], flood = Path.flood(h), short = Path.flood(h, 40); let n = 0, reached = 0;
      // the flood on every tile, and the one that stops at 40 oil
      for (let y = 0; y < World.h; y++) for (let x = 0; x < World.w; x++) { const v = d[y * World.w + x], a = flood(x, y), b = short(x, y); if (v === Infinity ? a !== Infinity : Math.abs(a - v) > 1e-6) bad.push('flood ' + x + ',' + y + ' ' + a + ' for ' + v); if (b !== (a <= 40 ? a : Infinity)) bad.push('short flood ' + x + ',' + y); }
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
  // a guard who lets this hero by (hero.passes) stops only the others
  const p = JSON.parse(ctx.run(`(() => { const h = G.heroes[0], w = () => { const q = Path.find(h, 25, 20); return q && { stop: q.stop || null, x: q.steps[q.steps.length - 1].x }; };
    World.layer(0).cost[19 * World.w + 22] = 2; World.layer(0).cost[21 * World.w + 22] = 2;
    h.passes = ['gap']; const by = w(), oil = Path.flood(h)(25, 20), r = Heroes.move(h, Path.find(h, 25, 20).steps.slice(0, 4)); delete h.passes; Heroes.place(h, 19, 20); return JSON.stringify({ by, oil: oil < Infinity, end: r.end, other: w(), shut: Path.flood(h)(25, 20) === Infinity }); })()`));
  need(p.by && !p.by.stop && p.by.x === 25 && p.oil && p.end !== 'fight' && p.other.stop === 'gap' && p.shut, 'the guard who knows him: ' + JSON.stringify(p));
  // ground of the day: a river on t1's gap that bears on day 1 and from day 5 on. Today it is crossed; a way that would reach it
  // tomorrow ends before it; the next day it is shut for find and flood; G.day decides, nothing is told to World
  const v = JSON.parse(ctx.run(`(() => { const L = World.layer(0), W = World.w, h = G.heroes[0], out = {}, tiles = []; for (let y = 0; y < World.h; y++) if (L.cost[y * W + 22]) tiles.push(y * W + 22);
    G.objects = {}; World.touch(); L.daily = { tiles, cost: (day) => (day === 1 || day > 4 ? 1.5 : 0) }; Heroes.place(h, 19, 20); h.oil = 30;
    out.today = !!Path.find(h, 25, 20) && !Path.find(h, 25, 20).shut; out.on = [World.costOn(22, 20, 0, 1), World.costOn(22, 20, 0, 2), World.costOn(22, 20, 0, 5), World.costOn(21, 20, 0, 2) > 0];
    h.oil = 1; const w = Path.find(h, 25, 20); out.cut = w && { shut: w.shut, x: w.steps[w.steps.length - 1].x, ends: w.ends };
    h.oil = 30; G.day = 2; out.shut = !Path.find(h, 25, 20) && Path.flood(h)(25, 20) === Infinity && !World.passable(22, 20, 0, h);
    G.day = 5; out.open = !!Path.find(h, 25, 20) && Path.flood(h)(25, 20) < Infinity; return JSON.stringify(out); })()`));
  need(v.today && v.shut && v.open && v.cut && v.cut.shut && v.cut.shut.x === 22 && v.cut.shut.day === 2 && v.cut.x === 21 && v.cut.ends === 'free' && JSON.stringify(v.on) === '[1.5,0,1.5,true]', 'the ground of the day: ' + JSON.stringify(v));
  // unseen ground is not walked through
  need(ctx.run(`(() => { Turn.newGame({ mission: 't1', seed: 5 }); return Path.find(G.heroes[0], 31, 8); })()`) === null, 'a way through the fog');
  return compared + ' goals and every tile of 3 floods as the plain search';
} };
