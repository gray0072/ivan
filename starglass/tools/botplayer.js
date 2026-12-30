'use strict';

// Starglass — two players for the measurements, through the same functions the screens use (Path, Heroes, Castles, Turn) and
// with the player's fog. careful: saves for buildings, trades, upgrades, uses dwellings, waits for a clear edge, brings
// troops, guards the home. careless: attacks at "fair", builds only the first homes, never upgrades or trades, spends his
// gold as it comes and goes home only when more waits there than he leads. Loaded into the context of testworld.js
// by bot.js and the checks: play(ctx, { mission, difficulty, seed, style, days }) → a row of the table.

const CODE = `const Bot = (() => {
  const STYLE = {
    careful: { edge: 1.6, siege: 1.45, hero: 1.35, second: true, home: 0.1, fear: 1.1,
      build: ['home3', 'hall2', 'market', 'hall3', 'home4', 'home1b', 'home3b', 'wall1', 'home2b', 'forge', 'tower1', 'home4b', 'home5', 'home6', 'home5b', 'tower2', 'hall4', 'home7'] },
    careless: { edge: 1.0, siege: 1.0, hero: 0.95, second: false, home: 0, fear: Infinity, build: ['home3', 'hall2', 'tower1', 'market', 'home4', 'hall3'] }
  };
  let S, errors, goal, gates;
  const you = () => G.heroes.filter((h) => h.side === 'you');
  const foes = () => G.heroes.filter((h) => h.side === 'regent' && Fog.inSight('you', h.x, h.y, h.l));
  const main = () => you().slice().sort((a, b) => Heroes.power(b) - Heroes.power(a))[0];
  const gold = () => Economy.stock('you').gold;
  // is his castle in danger: a stronger captain in sight near it, or a plan against it that is known. The announced raid is
  // no siege: raid() leaves troops for it, the main hero does not turn round
  const threat = (c) => foes().some((f) => !f.passes && Math.abs(f.x - c.x) < 16 && Math.abs(f.y - c.y) < 16 && Heroes.power(f) > Army.power(c.garrison)) || Regent.plans().some((p) => p.kind === 'besiege' && p.target.castle === c.id);
  // the careful player leaves troops for a captain who comes for a fee (sim/orders.js)
  const raid = (c) => S.second && Regent.plans().some((p) => p.kind === 'raid' && p.target.castle === c.id);
  const next = (c) => S.build.find((b) => !c.built[b] && (BUILDINGS[b].need || []).every((n) => c.built[n]));
  // the careful player at the market: sells what no planned building needs, buys the thing the next building lacks
  function market(c) {
    if (!S.second || !Economy.markets('you')) return;
    const need = {}, st = Economy.stock('you');
    for (const b of S.build) if (!c.built[b]) for (const r in BUILDINGS[b].cost) need[r] = (need[r] || 0) + BUILDINGS[b].cost[r];
    for (const r of ['timber', 'stone', 'glass', 'copper', 'stardust', 'frostsalt']) { const spare = st[r] - Math.min(need[r] || 0, 14) - 2; if (spare > 0) Economy.trade('you', r, 'gold', spare); }
    const b = next(c), short = b && Economy.short('you', BUILDINGS[b].cost);
    if (!short || short.gold) return;
    const rate = MARKET_RATE[Math.min(Economy.markets('you'), MARKET_RATE.length - 1)];
    let price = BUILDINGS[b].cost.gold;
    for (const r in short) price += Math.ceil(short[r] * RES[r].worth / rate) + 1;
    if (price <= st.gold) for (const r in short) Economy.trade('you', 'gold', r, Math.ceil(short[r] * RES[r].worth / rate) + 1);
  }
  function castle(c) {
    if (c.lens && c.lens.length) Castles.bless(c, c.lens[0]);
    market(c);
    // dear buildings wait while many creatures are free to hire: walls of gold do not fight
    const free = Castles.hirelings(c).reduce((n, r) => n + r.n * UNITS[r.unit].cost.gold, 0);
    for (const b of S.build) { if (c.built[b]) continue; const r = Castles.canBuild(c, b), dear = BUILDINGS[b].cost.gold; if (S.second && dear > 2000 && !BUILDINGS[b].gold && gold() - dear < free * 0.6) continue; if (r.ok) { Castles.build(c, b); break; } if (!r.why || !r.go) errors.push('refusal ' + b); }
    if (!c.guest && G.tavern.offer.length && (!you().length || (S.second && you().length < 2 && c.built.hall3 && gold() > 4500))) Castles.hireHero(c, G.tavern.offer[0]);
    // the careful player keeps the gold for the next building and hires the free ones when his army is there to take them
    const h = World.hero(c.guest), m = main(), b = S.second && next(c);
    let spare = gold() - (b && !threat(c) && !(h && h === m) ? BUILDINGS[b].cost.gold : 0);
    if (S.second && !h && !threat(c) && G.day > 1) spare = raid(c) && Army.power(c.garrison) < 100 ? Math.min(gold(), 900) : 0;
    for (const r of Castles.hirelings(c).reverse()) { const n = Math.min(Castles.most(c, r.unit), Math.floor(spare / UNITS[r.unit].cost.gold)); if (n > 0 && Castles.hire(c, r.unit, n, 'garrison').ok) spare -= n * UNITS[r.unit].cost.gold; }
    if (!h) return;
    // the strongest hero takes the troops; a part of the garrison stays with a careful player
    if (h === m || Heroes.power(h) < 60) {
      const keep = h === m ? raid(c) ? Math.min(100, Army.power(c.garrison)) : Army.power(c.garrison) * S.home * (G.day < 7 ? 0 : 1) : Army.power(c.garrison) * 0.8;
      if (S.second) for (let i = 0; i < ARMY_SLOTS; i++) { if (c.garrison[i]) Castles.upgrade(c, c.garrison, i); if (h.army[i]) Castles.upgrade(c, h.army, i); }
      // six places are full: the weakest stack changes places with a much stronger one of the garrison
      if (S.second && h === m) for (let k = 0; k < 3; k++) {
        const v = (q) => (q ? q.n * Army.unitPower(q.u) : 0), full = h.army.every(Boolean);
        const weak = h.army.reduce((b, q, i) => (v(q) < v(h.army[b]) ? i : b), 0), best = c.garrison.reduce((b, q, i) => (q && !h.army.some((x) => x && x.u === q.u) && v(q) > v(c.garrison[b]) ? i : b), 0);
        if (!full || !c.garrison[best] || h.army.some((x) => x.u === c.garrison[best].u) || v(c.garrison[best]) < v(h.army[weak]) * 1.5) break;
        Castles.swap(h.army, weak, c.garrison, best, undefined, h);
      }
      for (let i = ARMY_SLOTS - 1; i >= 0; i--) { const s = c.garrison[i]; if (!s) continue; const n = Math.min(s.n, Math.floor((Army.power(c.garrison) - keep) / Army.unitPower(s.u) + 1e-6)); if (n > 0 && Army.add(h.army, s.u, n)) { s.n -= n; if (!s.n) c.garrison[i] = null; } }
    }
  }
  // the troops that would come along from home now: the garrison and what the gold can hire
  function waiting() {
    let p = 0, left = gold();
    for (const c of G.castles) if (c.side === 'you') {
      p += Math.max(0, Army.power(c.garrison) - (raid(c) ? 100 : 0));
      for (const r of Castles.hirelings(c).reverse()) { const n = Math.min(r.n, Math.floor(left / UNITS[r.unit].cost.gold)); p += n * Army.unitPower(r.unit); left -= n * UNITS[r.unit].cost.gold; }
    }
    return p;
  }
  // what a thing is worth to a player: a gold working most, the first of its kind more than the second
  function worth(h, o) {
    if (o.t === 'keeper') return 4000;
    if (o.t === 'guards') return 1500;
    if (o.t === 'mine') return o.res === 'gold' ? 4000 : Object.values(G.objects).some((q) => q.t === 'mine' && q.res === o.res && q.owner === 'you') ? 1200 : 2000;
    if (o.t === 'mill') return o.week === Math.ceil(G.day / WEEK) ? 0 : MILL_GOLD;
    if (o.t === 'dwelling') return S.second && o.pool >= UNITS[o.unit].growth && Army.room(h.army, o.unit) && gold() > UNITS[o.unit].cost.gold * o.pool * 1.5 ? 900 : 0;
    if (o.t === 'tower' && o.keeper) return 3000;
    return World.rule(o).worth;
  }
  function target(h, skip) {
    const reach = Path.flood(h), power = Heroes.power(h), list = [], head = main() === h;
    const near = (o) => { let v = Infinity; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) v = Math.min(v, reach(o.x + x, o.y + y)); return Math.min(v, reach(o.x, o.y)); };
    // a goal of yesterday is kept unless something much better has come up
    const put = (o, value, id, oil = near(o)) => { if (value && oil < Infinity && !skip.has(id)) list.push({ x: o.x, y: o.y, id, score: value * (goal[h.id] === id ? 1.4 : 1) / (0.4 + oil / h.oilMax) }); };
    const bad = foes().find((f) => Heroes.power(f) > power * S.fear && Math.abs(f.x - h.x) < 9 && Math.abs(f.y - h.y) < 9);
    let march = null;
    for (const c of G.castles) {
      if (c.side === 'regent') {
        // a castle that was his is taken back at a smaller edge: without it there is no income
        const home = G.changes.some((q) => q.t === 'castle' && q.id === c.id), edge = home ? 1.1 : S.siege;
        if (!head || power < edge * Fights.guess(h, c)) continue;
        if (home && near(c) < Infinity) { put(c, 30000, c.id); continue; }
        march = c;
        if (near(c) < Infinity) { put(c, 14000, c.id); continue; }
        // a guard in the only way: he comes first, when he can be beaten
        const w = Path.find(h, c.x, c.y), g = w && w.stop && G.objects[w.stop];
        if (g && power >= S.edge * Fights.guess(h, g)) put(g, 9000, g.id);
      } else if (!c.guest) {
        const wait = waiting();
        if (S.fear < Infinity) put(c, bad ? 1e6 : threat(c) && head ? 20000 : head && wait > power * 0.3 ? 10000 * Math.min(2, wait / power) : 0.1, c.id);
        else if (power < 40 || (head && wait > power)) put(c, 3000, c.id);
      }
    }
    if (!bad) {
      for (const f of foes()) if (power >= S.hero * Heroes.power(f)) put(f, 6000, f.id);
      for (const id in G.objects) {
        const o = G.objects[id], v = o.owner === 'you' || !Fog.knows('you', o) || (o.by && o.by.includes && (o.by.includes(h.id) || o.by.includes('you'))) ? 0 : worth(h, o);
        if (!v || (Fights.guarded(h, o) && power < S.edge * Fights.guess(h, o)) || (o.t === 'shrine' && h.spells.includes(o.spell))) continue;
        put(o, v, id);
      }
      // new ground: the nearest edge; on the march the one nearest to the castle
      let best = null;
      for (let y = 1; y < World.h - 1; y++) for (let x = 1; x < World.w - 1; x++) {
        const oil = reach(x, y);
        if (oil === Infinity || oil < 3 || !World.passable(x, y, h.l, h) || World.guardNear(x, y, h.l) || skip.has('edge' + x + ':' + y)) continue;
        if (Fog.seen('you', x + 1, y, h.l) && Fog.seen('you', x - 1, y, h.l) && Fog.seen('you', x, y + 1, h.l) && Fog.seen('you', x, y - 1, h.l)) continue;
        const far = oil / h.oilMax + (march ? Math.hypot(x - march.x, y - march.y) / 8 : 0);
        if (!best || far < best.far) best = { x, y, far, oil };
      }
      if (best) put(best, march ? 2500 : 500, 'edge' + best.x + ':' + best.y, best.oil);
    }
    return list.sort((a, b) => b.score - a.score)[0];
  }
  function answer(h, id, r) {
    if (!r || !r.ok || !r.ask) return;
    const o = G.objects[id];
    if (o && r.ask.hire) { if (r.ask.hire.most > 0) Heroes.visit(h, o, { n: r.ask.hire.most }); }
    else if (o && r.ask.options.length) Heroes.visit(h, o, o.t === 'chest' ? (S.second && Economy.stock('you').gold > 2500 ? 'xp' : 'gold') : r.ask.options[0].id);
  }
  function hero(h) {
    const skip = new Set();
    for (let act = 0; act < 16 && World.hero(h.id) && !G.over; act++) {
      while (h.offers.length) { const o = h.offers[0]; const r = Heroes.pickLevel(h, { ability: o.abilities[0], skill: o.skills.find((s) => ['shieldwork', 'archery', 'tactics', 'supply'].includes(s)) || o.skills[0] }); if (!r.ok) { errors.push(r.why); break; } }
      const t = target(h, skip);
      if (!t) return;
      goal[h.id] = t.id;
      const way = Path.find(h, t.x, t.y);
      if (!way) { skip.add(t.id); continue; }
      const r = Heroes.move(h, way.steps);
      if (r.end === 'fight') {
        const F = r.fight, foe = F.kind === 'castle' ? World.castle(F.target) : F.kind === 'hero' ? World.hero(F.target) : G.objects[F.target];
        const edge = F.kind === 'castle' ? (G.changes.some((q) => q.t === 'castle' && q.id === F.target) ? 1.1 : S.siege) : F.kind === 'hero' ? S.hero : S.edge;
        if (F.talk && S.second && Fights.accept(h, foe).ok) continue;
        if (Heroes.power(h) < edge * Fights.guess(h, foe)) { skip.add(t.id); if (!r.moved) skip.add(F.target); continue; }
        const done = Fights.run(F);
        if (!done.won) return;
        answer(h, F.target, done.visit);
      } else if (r.end === 'visit') { answer(h, r.thing, r.visit); if (World.castle(r.thing)) castle(World.castle(r.thing)); }
      else if (r.end === 'oil') return;
      if (r.end !== 'seen') skip.add(t.id);
    }
  }
  return {
    start(o) { S = STYLE[o.style]; errors = []; goal = {}; gates = 0; Save.auto = false; Turn.newGame(o); },
    // the first day a captain stands within 5 tiles of the player's own castle (not of one he has taken; not the announced raid)
    watch() { if (!gates && G.castles.some((c) => c.side === 'you' && !G.changes.some((q) => q.t === 'castle' && q.id === c.id) && G.heroes.some((h) => h.side === 'regent' && !h.passes && Math.max(Math.abs(h.x - c.x), Math.abs(h.y - c.y)) <= 5))) gates = G.day; },
    today() { for (const c of G.castles) if (c.side === 'you') castle(c); for (const h of you()) hero(h); },
    row(o) { const r = Turn.result(), m = you().sort((a, b) => b.level - a.level)[0]; return { style: o.style, difficulty: o.difficulty, seed: o.seed, over: G.over || 'time', day: G.day, fights: r.fights, lost: r.lost, level: m ? m.level : 0, gates, orders: Object.fromEntries(Object.entries(G.orders).map(([k, v]) => [k, v.out + ':' + v.day])), castles: G.castles.filter((c) => c.side === 'you').length, errors }; }
  };
})();`;

module.exports = function play(ctx, o) {
  if (ctx.run('typeof Bot') === 'undefined') ctx.run(CODE);
  const arg = JSON.stringify(o), days = o.days || 90;
  ctx.run('Bot.start(' + arg + ')');
  for (let d = 0; d < days && !ctx.run('G.over'); d++) { ctx.run('Bot.today()'); if (!ctx.run('G.over')) ctx.run('Turn.endDay()'); ctx.run('Bot.watch()'); if (o.each) o.each(d); }
  return JSON.parse(ctx.run('JSON.stringify(Bot.row(' + arg + '))'));
};
