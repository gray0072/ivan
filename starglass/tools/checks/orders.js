'use strict';

// Starglass — the order of mission 1 on Easy (sim/orders.js): one captain comes for a fee. It is told three days ahead, he
// comes on the day he said, his troops are the Regent's own, he goes home and is a captain like the others; whatever the
// player does or leaves undone, the castle stays his. Played with players who do nothing at all, who leave the gate empty,
// who build a wall, who hire. SHOW=1 prints the table.
const SEEDS = 12;
const PLAYERS = {
  'does nothing':      { do: '', held: [0.8, 1] },
  'takes all along':   { do: `if (G.day === 1) { const h = G.heroes.find((o) => o.side === 'you'); Army.merge(c.garrison, h.army); const w = Path.find(h, 4, 37); Heroes.move(h, w.steps); }`, held: [0, 0] },
  'builds a wall':     { do: `if (G.day === 9) Castles.build(c, 'wall1');`, held: [1, 1] },
  'hires lamplighters': { do: `if (G.day === 9) Castles.hire(c, 'lamplighter', 10, 'garrison');`, held: [1, 1] }
};

module.exports = { name: 'orders', run() {
  const ctx = require('../testworld')(), need = (ok, text) => { if (!ok) throw new Error(text); }, said = [];
  ctx.run('Save.auto = false;');
  for (const name in PLAYERS) {
    const r = JSON.parse(ctx.run(`(() => { const rows = [];
      for (let seed = 1; seed <= ${SEEDS}; seed++) {
        Turn.newGame({ mission: 'm1', difficulty: 'easy', seed });
        const c = World.castle('vesper'), s = MISSIONS.m1.script[0], row = { seed, told: 0, due: 0, came: 0, paid: 0, taken: false, back: 0, guards: 0, more: '' };
        const count = () => { const n = {}; for (const a of [...G.heroes.filter((h) => h.side === 'regent').map((h) => h.army), ...G.castles.filter((k) => k.side === 'regent').map((k) => k.garrison)]) for (const q of a) if (q) n[q.u] = (n[q.u] || 0) + q.n; return n; };
        // no hero of the player beside the castle: the garrison alone has to do it
        { const h = G.heroes.find((o) => o.side === 'you'); if (${JSON.stringify(name)} !== 'takes all along') { h.x = 4; h.y = 37; Heroes.place(h, 4, 37); } }
        for (let d = 0; d < 21; d++) {
          ${PLAYERS[name].do}
          const plan = G.plans.find((p) => p.order === s.id), gold = Economy.stock('you').gold, income = Economy.income('you').total.gold, before = count();
          const it = Turn.endDaySteps(); let v = it.next();
          while (!v.done) { if (v.value.t === 'fight' && v.value.fight.raid) row.came = G.day; if (v.value.t === 'fight' && v.value.fight.def.side === 'neutral' && plan && v.value.fight.hero === plan.hero) row.guards++; v = it.next(); }
          if (plan && plan.kind === 'raid') { const now = count(); if (G.day <= plan.leave) for (const u in before) if ((now[u] || 0) < before[u]) row.more = 'troops lost at home on day ' + G.day; }
          const fresh = G.plans.find((p) => p.order === s.id);
          if (fresh && !row.told) { row.told = G.day; row.due = fresh.due; }
          const lost = gold + income - Economy.stock('you').gold; if (lost > 0) row.paid += lost;
          if (row.told && !row.came && G.orders[s.id].out === 'open') row.came = G.day - 1;
          if (row.came && !row.back && !G.heroes.some((h) => h.passes)) row.back = G.day;
          if (c.side !== 'you') row.taken = true;
        }
        row.out = G.orders[s.id].out; rows.push(row);
      }
      return JSON.stringify(rows); })()`));
    const held = r.filter((x) => x.out === 'held').length / r.length, [lo, hi] = PLAYERS[name].held;
    if (process.env.SHOW) for (const x of r) console.log(name, JSON.stringify(x));
    for (const x of r) {
      const at = name + ', seed ' + x.seed + ': ';
      need(!x.taken, at + 'the castle was lost');
      need(x.told === 9 && x.due === 12, at + 'told on day ' + x.told + ' for day ' + x.due);
      need(x.came === x.due, at + 'he came on day ' + x.came + ', not ' + x.due);
      need(!x.guards, at + 'he had to fight guards who know him');
      need(!x.more, at + x.more);
      need(x.back && x.back <= x.due + 5, at + 'he is not home by day ' + (x.due + 5));
      if (name !== 'builds a wall' && name !== 'hires lamplighters') need(x.paid <= 400, at + 'it cost ' + x.paid + ' gold');
    }
    need(held >= lo && held <= hi, name + ': the garrison held ' + Math.round(held * 100) + ' %, expected ' + lo * 100 + '–' + hi * 100);
    said.push(name + ' ' + Math.round(held * 100) + ' %');
  }
  // the other levels have no such order
  need(ctx.run(`(() => { Turn.newGame({ mission: 'm1', difficulty: 'medium', seed: 1 }); for (let d = 0; d < 13; d++) Turn.endDay(); return Object.keys(G.orders).length; })()`) === 0, 'an order of Easy on Medium');
  // a game saved while he is on the road goes on the same way
  const end = (save) => ctx.run(`(() => { Turn.newGame({ mission: 'm1', difficulty: 'easy', seed: 3 }); for (let d = 1; d < 25; d++) { if (${save} && d === 12) { Fog.pack(); Save.use(JSON.parse(JSON.stringify(G))); } Turn.endDay(); } Fog.pack(); return JSON.stringify([G.orders, G.heroes, G.plans, G.sides]); })()`);
  need(end(0) === end(1), 'a loaded game goes on in another way');
  return 'the castle never lost, held: ' + said.join(', ');
} };
