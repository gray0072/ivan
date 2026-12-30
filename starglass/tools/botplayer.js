'use strict';

// Starglass — two players for the measurements, through the same functions the screens use (Path, Heroes, Castles, Turn) and
// with the player's fog. careful: upgrades, waits for a clear edge, brings troops, guards the home. careless: attacks at
// "fair", builds only the first homes, never upgrades, never goes home on purpose. Loaded into the context of testworld.js
// by bot.js and the checks: play(ctx, { mission, difficulty, seed, style, days }) → a row of the table.

const CODE = `const Bot = (() => {
  const STYLE = {
    careful: { edge: 1.6, siege: 1.45, hero: 1.35, second: true, home: 0.1, fear: 1.1,
      build: ['home1', 'home2', 'home3', 'hall2', 'market', 'home4', 'hall3', 'home1b', 'home3b', 'wall1', 'forge', 'home2b', 'home5', 'tower1', 'home4b', 'home6', 'home5b', 'tower2', 'hall4', 'home7'] },
    careless: { edge: 1.0, siege: 1.0, hero: 0.95, second: false, home: 0, fear: Infinity, build: ['home1', 'home2', 'home3', 'hall2', 'tower1', 'market', 'home4', 'hall3'] }
  };
  let S, errors;
  const you = () => G.heroes.filter((h) => h.side === 'you');
  const foes = () => G.heroes.filter((h) => h.side === 'regent' && Fog.inSight('you', h.x, h.y, h.l));
  function castle(c) {
    if (c.lens && c.lens.length) Castles.bless(c, c.lens[0]);
    for (const b of S.build) { if (c.built[b]) continue; const r = Castles.canBuild(c, b); if (r.ok) { Castles.build(c, b); break; } if (!r.why || !r.go) errors.push('refusal ' + b); }
    if (!c.guest && G.tavern.offer.length && (!you().length || (S.second && you().length < 2 && c.built.hall3 && Economy.stock('you').gold > 4500))) Castles.hireHero(c, G.tavern.offer[0]);
    for (const r of Castles.hirelings(c).reverse()) { const n = Castles.most(c, r.unit); if (n > 0) Castles.hire(c, r.unit, n, 'garrison'); }
    const h = World.hero(c.guest);
    if (!h) return;
    // the strongest hero takes the troops; a part of the garrison stays with a careful player
    const main = you().slice().sort((a, b) => Heroes.power(b) - Heroes.power(a))[0];
    if (h === main || Heroes.power(h) < 60) {
      const keep = h === main ? Army.power(c.garrison) * S.home * (G.day < 7 ? 0 : 1) : Army.power(c.garrison) * 0.8;
      for (let i = ARMY_SLOTS - 1; i >= 0; i--) { const s = c.garrison[i]; if (!s) continue; const n = Math.min(s.n, Math.floor((Army.power(c.garrison) - keep) / Army.unitPower(s.u) + 1e-6)); if (n > 0 && Army.add(h.army, s.u, n)) { s.n -= n; if (!s.n) c.garrison[i] = null; } }
      if (S.second) for (let i = 0; i < ARMY_SLOTS; i++) if (h.army[i]) Castles.upgrade(c, h.army, i);
    }
  }
  function waiting() { let p = 0; for (const c of G.castles) if (c.side === 'you') p += Army.power(c.garrison); return p; }
  function target(h, skip) {
    const reach = Path.flood(h), power = Heroes.power(h), list = [];
    const near = (o) => { let v = Infinity; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) v = Math.min(v, reach(o.x + x, o.y + y)); return Math.min(v, reach(o.x, o.y)); };
    const put = (o, value, id) => { const oil = near(o); if (oil < Infinity && !skip.has(id)) list.push({ x: o.x, y: o.y, id, score: value / (1.5 + oil / h.oilMax) }); };
    const main = you().every((o) => Heroes.power(o) <= power);
    const bad = foes().find((f) => Heroes.power(f) > power * S.fear && Math.abs(f.x - h.x) < 9 && Math.abs(f.y - h.y) < 9);
    for (const c of G.castles) {
      if (c.side === 'regent') {
        if (!main || power < S.siege * Fights.guess(h, c)) continue;
        const t = near(c) === Infinity ? Regent.toward(h, c, reach) : null;
        if (t) put(t, 5000, 'to' + c.id + t.x + ':' + t.y); else put(c, 14000, c.id);
      }
      else if (!c.guest) {
        const own = Army.power(c.garrison), threat = foes().some((f) => Math.abs(f.x - c.x) < 16 && Math.abs(f.y - c.y) < 16 && Heroes.power(f) > own)
          || Regent.plans().some((p) => p.kind === 'besiege' && p.target.castle === c.id);
        if (S.fear < Infinity) put(c, bad ? 1e6 : threat && main ? 20000 : main && waiting() > power * 0.35 ? 4000 : 0.1, c.id);
        else if (power < 40 || (main && waiting() > power * 1.2)) put(c, 3000, c.id);
      }
    }
    if (!bad) {
      for (const f of foes()) if (power >= S.hero * Heroes.power(f)) put(f, 6000, f.id);
      for (const id in G.objects) {
        const o = G.objects[id], worth = o.t === 'keeper' ? 4000 : o.t === 'guards' ? 1100 : World.rule(o).worth;
        if (!worth || o.owner === 'you' || o.t === 'dwelling' || !Fog.knows('you', o) || (o.by && o.by.includes && (o.by.includes(h.id) || o.by.includes('you')))) continue;
        if (Fights.guarded(h, o) && power < S.edge * Fights.guess(h, o)) continue;
        if (o.t === 'shrine' && h.spells.includes(o.spell)) continue;
        put(o, worth, id);
      }
      const e = Regent.edge(h, reach);
      if (e) put(e, 500, 'edge' + e.x + ':' + e.y);
    }
    return list.sort((a, b) => b.score - a.score)[0];
  }
  function answer(h, id, r) {
    if (!r || !r.ok || !r.ask) return;
    const o = G.objects[id];
    if (o && r.ask.options.length) Heroes.visit(h, o, o.t === 'chest' ? (S.second && Economy.stock('you').gold > 2500 ? 'xp' : 'gold') : r.ask.options[0].id);
  }
  function hero(h) {
    const skip = new Set();
    for (let act = 0; act < 16 && World.hero(h.id) && !G.over; act++) {
      while (h.offers.length) { const o = h.offers[0]; const r = Heroes.pickLevel(h, { ability: o.abilities[0], skill: o.skills.find((s) => ['shieldwork', 'archery', 'tactics', 'supply'].includes(s)) || o.skills[0] }); if (!r.ok) { errors.push(r.why); break; } }
      const t = target(h, skip);
      if (!t) return;
      const way = Path.find(h, t.x, t.y);
      if (!way) { skip.add(t.id); continue; }
      const r = Heroes.move(h, way.steps);
      if (r.end === 'fight') {
        const F = r.fight, foe = F.kind === 'castle' ? World.castle(F.target) : F.kind === 'hero' ? World.hero(F.target) : G.objects[F.target];
        const edge = F.kind === 'castle' ? S.siege : F.kind === 'hero' ? S.hero : S.edge;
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
    start(o) { S = STYLE[o.style]; errors = []; Save.auto = false; Turn.newGame(o); },
    today() { for (const c of G.castles) if (c.side === 'you') castle(c); for (const h of you()) hero(h); },
    row(o) { const r = Turn.result(), m = you().sort((a, b) => b.level - a.level)[0]; return { style: o.style, difficulty: o.difficulty, seed: o.seed, over: G.over || 'time', day: G.day, fights: r.fights, lost: r.lost, level: m ? m.level : 0, castles: G.castles.filter((c) => c.side === 'you').length, errors }; }
  };
})();`;

module.exports = function play(ctx, o) {
  if (ctx.run('typeof Bot') === 'undefined') ctx.run(CODE);
  const arg = JSON.stringify(o), days = o.days || 90;
  ctx.run('Bot.start(' + arg + ')');
  for (let d = 0; d < days && !ctx.run('G.over'); d++) { ctx.run('Bot.today()'); if (!ctx.run('G.over')) ctx.run('Turn.endDay()'); if (o.each) o.each(d); }
  return JSON.parse(ctx.run('JSON.stringify(Bot.row(' + arg + '))'));
};
