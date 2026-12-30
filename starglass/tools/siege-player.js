'use strict';

// Starglass — players for a siege (mission 5), through the same functions the screens use: the two of tools/botplayer.js know nothing of gates, works
// and sallies, these do. Used by tools/checks/siege.js and by tools/siege-table.js: play(ctx, { style, difficulty, seed, days }) → a row.
//   nothing   ends the day, thirteen times · wall: hires, stands at the gate of the next captain, gives the masons a job every day ·
//   sally     like wall, goes out to a captain he can clearly beat and lights the lamps again · oneSlip: wall, but on day 6 he forgets everything
const CODE = `const SiegeBot = (() => {
  const you = () => G.heroes.filter((h) => h.side === 'you').sort((a, b) => Heroes.power(b) - Heroes.power(a));
  const home = () => G.castles.find((c) => c.side === 'you');
  const go = (h, x, y) => { for (let k = 0; k < 6; k++) { if (h.x === x && h.y === y) return 'there'; const w = Path.find(h, x, y); if (!w) return 'no'; const r = Heroes.move(h, w.steps); if (r.end === 'fight') return r; if (r.end === 'visit') return r; if (r.end !== 'seen') return r.end; } return 'on'; };
  function level(h) { while (h.offers.length) { const o = h.offers[0]; if (!Heroes.pickLevel(h, { ability: o.abilities[0], skill: o.skills[0] }).ok) break; } }
  function castle() {
    const c = home(); if (!c) return;
    for (const b of ['market', 'home1b', 'hall3', 'home3b', 'home4', 'home2b', 'wall2']) if (Castles.build(c, b).ok) break;
    let spare = Economy.stock('you').gold - (G.siege.on ? 900 : 0);
    for (const r of Castles.hirelings(c).reverse()) { const n = Math.min(Castles.most(c, r.unit), Math.floor(spare / UNITS[r.unit].cost.gold)); if (n > 0 && Castles.hire(c, r.unit, n, 'garrison').ok) spare -= n * UNITS[r.unit].cost.gold; }
  }
  // the hero takes what stands in the castle; a little stays
  function collect(h) { const c = home(); if (!c || c.guest !== h.id) return; for (let i = ARMY_SLOTS - 1; i >= 0; i--) { const s = c.garrison[i]; if (!s) continue; const n = Math.floor(s.n * 0.8); if (n > 0 && Army.add(h.army, s.u, n)) { s.n -= n; if (!s.n) c.garrison[i] = null; } } }
  const plans = () => G.plans.filter((p) => p.kind === 'storm' || p.kind === 'inside').sort((a, b) => a.due - b.due || a.id - b.id);
  function job(h, id) { for (const j of ['mend', 'raise', 'call', 'snow']) if (Siege.price(id, j) && Siege.job(id, j).ok) return; }
  // a lamp that is out and near enough to be lit again today, if no captain is on that road before the last night but one
  function lamp(h) {
    if (Economy.stock('you').timber < SIEGE.relight.timber) return;
    const Z = Siege.data(), list = Object.keys(Z.works).map((id) => G.objects[id]).filter((o) => o.owner === 'regent' && !G.plans.some((p) => p.kind === 'storm' && p.way.includes(o.id))).map((o) => ({ o, d: Math.abs(o.x - h.x) + Math.abs(o.y - h.y) })).sort((a, b) => a.d - b.d);
    for (const { o } of list) { const r = go(h, o.x, o.y); if (h.x === o.x && h.y === o.y) { Visits.work(h, o, 'light'); return; } if (r === 'on') return; }
  }
  function today(style) {
    castle();
    const list = plans(), hs = you(), c = home(); hs.forEach(level);
    hs.forEach((h, i) => {
      if (!World.hero(h.id)) return;
      if (style === 'sally' && i === 1 && G.day >= 11) { lamp(h); lamp(h); return; }      // the last nights: the lamps count more than one more sword
      const p = list[i] || list[0];
      if (!p) { if (c) { go(h, c.x, c.y); collect(h); } if (style === 'sally') lamp(h); return; }
      const foe = World.hero(p.hero);
      if (p.kind === 'inside') { const r = foe && Heroes.power(h) > Heroes.power(foe) * 1.1 ? go(h, foe.x, foe.y) : c && go(h, c.x, c.y); if (r && r.fight) Fights.run(r.fight); return; }
      const g = G.objects[p.target.gate], left = p.due - G.day;
      if (c && left >= 1 && Army.power(c.garrison) > 60) { go(h, c.x, c.y); collect(h); }
      if (style === 'sally' && i === 0 && foe && Heroes.power(h) > Heroes.power(foe) * 1.25) { const r = go(h, foe.x, foe.y); if (r && r.fight && r.fight.target === foe.id) { Fights.run(r.fight); if (!World.hero(h.id)) return; } return; }
      go(h, g.x, g.y);
      if (h.x === g.x && h.y === g.y) job(h, g.id);
      if (style === 'sally' && left >= 1) lamp(h);
    });
  }
  // after the ring: a camp that has stayed bars a road, and the player of tools/botplayer.js does not know what a camp is
  function camps() {
    const h = you()[0]; if (!h) return;
    for (const id in Siege.data().camps) { const o = G.objects[id]; if (!o || Heroes.power(h) < 1.3 * Fights.guess(h, o)) continue; const r = go(h, o.x, o.y); if (r && r.fight) { const d = Fights.run(r.fight); if (d.won && G.objects[id]) Visits.siegecamp(h, o); } return; }
  }
  return { today, camps };
})();`;

module.exports = function play(ctx, o) {
  if (ctx.run('typeof SiegeBot') === 'undefined') ctx.run(CODE);
  const style = o.style || 'wall', out = [];
  ctx.run(`Save.auto = false; Turn.newGame({ mission: 'm5', difficulty: '${o.difficulty || 'medium'}', seed: ${o.seed || 1} }); var row = { gates: [], castle: 0, lamps: 0 };`);
  for (let d = 1; d <= (o.days || 13) && !ctx.run('G.over'); d++) {
    if (style !== 'nothing' && !(style === 'oneSlip' && d === 6)) ctx.run(`SiegeBot.today('${style === 'oneSlip' ? 'wall' : style}')`);
    ctx.run(`if (!G.over) { const n = G.siege.fallen; Turn.endDay(); if (G.siege.fallen > n) row.gates.push(G.day - 1); if (!row.castle && !G.castles.some((c) => c.side === 'you')) row.castle = G.day - 1; }`);
    if (o.each) o.each(d);
  }
  return JSON.parse(ctx.run(`JSON.stringify({ ...row, day: G.day, over: G.over, held: G.siege.held, helped: G.siege.helped, orders: Object.fromEntries(Object.entries(G.orders).map(([k, v]) => [k, v.out])), power: Math.round(G.heroes.filter((h) => h.side === 'you').reduce((n, h) => n + Heroes.power(h), 0)), gold: Economy.stock('you').gold })`));
};
