'use strict';

// Starglass — what the two players of tools/botplayer.js do in a city under siege (mission 5: sim/siege.js), until the ring breaks; afterwards they play on
// as everywhere, and a camp that has stayed is a guard like others (BotSiege.worth). Loaded into the context of testworld.js by botplayer.js, which
// gives its own hands: BotSiege.today({ second, level, run }).
//   careful   hires every day, sends the stronger hero to the gate of the next captain and the other one to the gate after it, gives the masons the job the window advises,
//             goes out to a captain he can clearly beat, burns a camp when that costs little, lights the lamps again when no captain is on their road,
//             above all on the last three days, and has everybody inside when somebody is in the streets
//   careless  buys troops as the gold comes, walks to a gate only on the day of its storm, takes the first job the window offers there, goes out at "fair",
//             never thinks of the lamps
const CODE = `var BotSiege = (() => {
  const EDGE = { captain: 1.25, camp: 2.2, streets: 1.1 }, PURSE = 900, LAMPS = 11, KEEP = 0.2;
  let A;
  const home = () => G.castles.find((c) => c.side === 'you');
  const you = () => G.heroes.filter((h) => h.side === 'you').sort((a, b) => Heroes.power(b) - Heroes.power(a));
  const storms = () => G.plans.filter((p) => (p.kind === 'storm' || p.kind === 'inside') && World.hero(p.hero)).sort((a, b) => (a.kind === 'inside' ? -1 : 0) - (b.kind === 'inside' ? -1 : 0) || a.due - b.due || a.id - b.id);
  // walks to a place, today's part of the way: 'there', or the end of the walk
  function go(h, x, y) {
    for (let k = 0; k < 6; k++) {
      if (h.x === x && h.y === y) return { end: 'there' };
      const w = Path.find(h, x, y); if (!w) return { end: 'no' };
      const r = Heroes.move(h, w.steps);
      if (r.end !== 'seen') return r;
    }
    return { end: 'seen' };
  }
  function castle(c) {
    if (c.lens && c.lens.length) Castles.bless(c, c.lens[0]);
    for (const b of A.second ? ['market', 'home4', 'home1b', 'home3b', 'hall3', 'home2b', 'wall2', 'home4b', 'home5'] : ['home4', 'hall3', 'market']) if (Castles.build(c, b).ok) break;
    let spare = Economy.stock('you').gold - (A.second ? PURSE : 0);
    for (const r of Castles.hirelings(c).reverse()) { const n = Math.min(Castles.most(c, r.unit), Math.floor(spare / UNITS[r.unit].cost.gold)); if (n > 0 && Castles.hire(c, r.unit, n, 'garrison').ok) spare -= n * UNITS[r.unit].cost.gold; }
  }
  // the hero takes what stands in the castle; the careful player leaves a little
  function collect(h, c) {
    if (c.guest !== h.id) return;
    if (A.second) for (let i = 0; i < ARMY_SLOTS; i++) { if (c.garrison[i]) Castles.upgrade(c, c.garrison, i); if (h.army[i]) Castles.upgrade(c, h.army, i); }
    for (let i = ARMY_SLOTS - 1; i >= 0; i--) { const s = c.garrison[i], n = s ? Math.floor(s.n * (A.second ? 1 - KEEP : 1)) : 0; if (n > 0 && Army.add(h.army, s.u, n)) { s.n -= n; if (!s.n) c.garrison[i] = null; } }
  }
  function job(id) { for (const j of ['mend', 'raise', 'call', 'snow']) if (Siege.price(id, j) && Siege.job(id, j).ok) return; }
  // a lamp that is out, nobody on its road, near enough for today
  function lamps(h) {
    const Z = Siege.data(), all = Object.keys(Z.works).map((id) => G.objects[id]).filter((o) => o.owner !== 'you' && o.state !== 'down' && !storms().some((p) => p.kind === 'storm' && p.way.includes(o.id)));
    const reach = Path.flood(h, h.oil), near = all.map((o) => ({ o, oil: reach(o.x, o.y) })).filter((k) => k.oil <= h.oil).sort((a, b) => a.oil - b.oil);
    for (const { o } of near) { if (Economy.short('you', SIEGE.relight)) return; go(h, o.x, o.y); if (h.x === o.x && h.y === o.y) Visits.work(h, o, 'light'); }
  }
  function camp(h) {
    const near = beside(h);
    for (const id in Siege.data().camps) {
      const o = G.objects[id]; if (!o || G.siege.burnt.includes(id) || Heroes.power(h) < EDGE.camp * Fights.guess(h, o) || near(o) > h.oil) continue;
      const r = go(h, o.x, o.y); if (r.fight && r.fight.target === id) A.run(h, r.fight); return;
    }
  }
  // the careless player: the main hero alone, and he goes to a gate on the day of its storm
  function careless(h, list) {
    const c = home(), p = list[0];
    if (!p) { if (c) { go(h, c.x, c.y); collect(h, c); } return; }
    const foe = World.hero(p.hero), g = G.objects[p.target.gate];
    if (p.kind === 'inside') return streets(h, p);
    if (c && p.due > G.day) { go(h, c.x, c.y); collect(h, c); if (Heroes.power(h) > Heroes.power(foe) * 0.95) hit(h, foe); return; }
    go(h, g.x, g.y); if (h.x === g.x && h.y === g.y) job(g.id);
  }
  function hit(h, foe) { const r = go(h, foe.x, foe.y); if (r.fight && r.fight.target === foe.id) A.run(h, r.fight); }
  function streets(h, p) {
    const foe = World.hero(p.hero), c = home();
    if (Heroes.power(h) > Heroes.power(foe) * EDGE.streets) hit(h, foe); else if (c) go(h, c.x, c.y);
  }
  // oil to a tile beside a thing or a hero
  const beside = (h) => { const reach = Path.flood(h); return (o) => { let v = Infinity; for (let d = 0; d < 9; d++) v = Math.min(v, reach(o.x + d % 3 - 1, o.y + Math.floor(d / 3) - 1)); return v; }; };
  // the careful player's day: today's storms first (meet him, or stand in the gate), then a captain who waits, a camp, the lamps; in the evening
  // everybody is at the gate that comes next
  function careful(list) {
    const inside = list.find((p) => p.kind === 'inside');
    if (inside) { you().forEach((h) => { if (World.hero(inside.hero)) streets(h, inside); }); if (World.hero(inside.hero)) return; }
    const left = () => storms().filter((p) => p.kind === 'storm'), today = () => left().filter((p) => p.due <= G.day), gate = (h, p) => { const g = G.objects[p.target.gate]; go(h, g.x, g.y); };
    const main = you()[0], c = home(); if (!main) return;
    if (c && Army.power(c.garrison) > 60) { const far = today().length ? beside(main)(c) : 0; if (far < main.oil * 0.5) { go(main, c.x, c.y); collect(main, c); } }
    for (let k = 0; k < 4 && World.hero(main.id); k++) {
      const near = beside(main), can = (p) => { const f = World.hero(p.hero); return Heroes.power(main) > Heroes.power(f) * EDGE.captain && near(f) <= main.oil; };
      const p = today().find(can) || (!today().length && left().find(can)); if (!p) break;
      hit(main, World.hero(p.hero)); if (World.hero(p.hero)) break;
    }
    const due = today().sort((a, b) => Heroes.power(World.hero(b.hero)) - Heroes.power(World.hero(a.hero))), rest = you();
    due.forEach((p, i) => { if (rest[i]) gate(rest[i], p); });
    for (const h of rest.slice(due.length)) {
      const main = h === rest[0], next = left().filter((p) => p.due > G.day)[0];
      if (main) camp(h);
      if (!World.hero(h.id)) continue;
      if (!next || next.due - G.day > 1 || G.day >= LAMPS) lamps(h);
      if (next) gate(h, next); else if (c && main) { go(h, c.x, c.y); collect(h, c); } else gate(h, { target: { gate: Object.keys(G.siege.gates).sort((a, b) => Siege.wall(a) - Siege.wall(b))[0] } });
    }
  }
  return {
    today(api) {
      A = api;
      // the careful player opens the window of the city and gives the masons what it advises; the other one asks them only where he stands
      if (A.second) { const k = Siege.advice(); if (k) Siege.job(k.gate, k.job); }
      for (const c of G.castles) if (c.side === 'you') castle(c);
      const c = home();
      if (c && !c.guest && !you().length && G.tavern.offer.length) Castles.hireHero(c, G.tavern.offer[0]);
      const list = storms(); you().forEach((h) => A.level(h));
      if (A.second) careful(list); else if (you()[0]) careless(you()[0], list);
    },
    // what the row of a game says about it
    row: () => ({ siege: { fallen: G.siege.fallen, held: G.siege.held, met: Object.values(G.orders).filter((o) => o.out === 'met').length, lamps: G.siege.helped, burnt: G.siege.burnt.length, lost: Object.values(G.orders).some((o) => o.out === 'taken'),
      beaten: MISSIONS[G.mission].things.filter((t) => t.t === 'guard' && t.owner === 'regent' && !G.objects[t.id]).map((t) => t.id) } }),
    // after the ring: a camp that has stayed bars its road
    // … and the friends by the lamps come first: they cost nothing
    worth: (o) => (o.t === 'keeper' && String(o.id).startsWith('guest-') ? 6000 : o.t === 'siegecamp' ? (G.siege && !G.siege.burnt.includes(o.id) ? 3000 : 0) : null)
  };
})();`;
// the lines below the table (tools/bot.js): what became of the city before the ring broke, and which guards the winners beat on their way
const text = (rows, styles, levels) => {
  const out = ['', 'the siege         gates fallen  storms held  captains met  lamps  city lost  camps burnt · roads of the wins'];
  for (const style of styles) for (const difficulty of levels) {
    const a = rows.filter((r) => r.style === style && r.difficulty === difficulty && r.siege); if (!a.length) continue;
    const mean = (f) => (a.reduce((n, r) => n + f(r.siege), 0) / a.length).toFixed(1), ways = {};
    for (const r of a) if (r.over === 'won') for (const g of r.siege.beaten) ways[g] = (ways[g] || 0) + 1;
    out.push((style + ' ' + difficulty).padEnd(18) + mean((s) => s.fallen).padStart(8) + mean((s) => s.held).padStart(14) + mean((s) => s.met).padStart(13) + mean((s) => s.lamps.length).padStart(9) + String(a.filter((r) => r.siege.lost).length).padStart(9) + mean((s) => s.burnt).padStart(12) + '    ' + (Object.entries(ways).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + v).join(', ') || '-'));
  }
  return out;
};
module.exports = { CODE, text };
