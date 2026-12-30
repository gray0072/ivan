'use strict';

// Starglass — the rules of the adventure: every refusal has why, params and go; building, income, streaks, hiring, growth,
// levels, gear, market, visits, the dial and the lens, win and lose.
module.exports = { name: 'rules', run() {
  const ctx = require('../testworld')();
  const r = JSON.parse(ctx.run(`(() => {
    const bad = []; let refused = 0, n = 0;
    const ok = (v, text) => { n++; if (!v) bad.push(text); };
    const no = (v, text) => { n++; refused++; if (!v || v.ok !== false) bad.push('not refused: ' + text); else if (!v.why || !v.params || !v.go || !v.go.screen) bad.push('a refusal without why, params or go: ' + text + ' ' + JSON.stringify(v));
      else for (const [, p] of v.why.matchAll(/\\{(\\w+)\\}/g)) if (v.params[p] === undefined || v.params[p] === null || Number.isNaN(v.params[p])) bad.push('no {' + p + '} in ' + v.why); };
    Save.auto = false;
    const fresh = (o = {}) => { Turn.newGame({ mission: 't1', seed: 4, difficulty: 'medium', ...o }); return [G.castles[0], G.heroes[0], G.sides.you.stock]; };
    let [c, h, s] = fresh();

    // building
    no(Castles.canBuild(c, 'nonsense'), 'unknown building'); no(Castles.canBuild(c, 'home1'), 'stands already'); no(Castles.canBuild(c, 'home4b'), 'needs another'); no(Castles.canBuild(c, 'well'), 'later mission');
    const gold = s.gold, price = BUILDINGS.hall2.cost.gold;
    ok(Economy.income('you').total.gold === 400, 'the first hall'); ok(Castles.build(c, 'hall2').ok, 'hall2'); ok(s.gold === gold - price, 'the price of hall2'); ok(Economy.income('you').total.gold === 750, 'the second hall');
    no(Castles.build(c, 'home3'), 'one a day');
    c.builtToday = false; s.gold = 10; no(Castles.build(c, 'home3'), 'no gold');
    for (const id in BUILDINGS) { const v = Castles.canBuild(c, id); if (!v.ok) no(v, id); }

    // the end of a day: income comes, one building again
    [c, h, s] = fresh(); const g0 = s.gold; h.oil = 10; Turn.endDay();
    ok(s.gold === g0 + 400, 'income ' + (s.gold - g0)); ok(h.oil === h.oilMax + OIL_CARRY, 'oil kept overnight'); ok(!c.builtToday, 'a new day to build');

    // workings: a streak, broken when taken
    [c, h, s] = fresh(); const saw = G.objects.saw;
    Heroes.visit(h, saw); ok(saw.owner === 'you' && Economy.mineGives(saw) === 3, 'a working is lit');
    G.day = 8; ok(Economy.mineGives(saw) === 4, 'a week of light'); G.day = 60; ok(Economy.mineGives(saw) === 5, 'the most of a streak');
    Visits.mine({ side: 'regent', who: 'rusk' }, saw); ok(Economy.mineGives(saw) === 3, 'the streak is broken');
    ok(Object.keys(RES).every((k) => RESOURCES.includes(k)) && RESOURCES.every((k) => RES[k]), 'every resource is described');

    // hiring
    [c, h, s] = fresh(); const u1 = Army.unitOf('you', 1), u4 = Army.unitOf('you', 4);
    no(Castles.canHire(c, u4, 1), 'no home'); no(Castles.canHire(c, u1, 999), 'not so many'); no(Castles.canHire(c, u1, 0), 'none'); no(Castles.canHire(c, Army.unitOf('regent', 1), 1), 'a foreign creature');
    if (UNITS[u1].up) no(Castles.canHire(c, UNITS[u1].up, 1), 'not taught');
    const pool = c.pool[u1], had = Army.count(c.garrison); ok(Castles.hire(c, u1, 5).ok && c.pool[u1] === pool - 5 && Army.count(c.garrison) === had + 5, 'five hired');
    s.gold = 0; no(Castles.hire(c, u1, 1), 'no gold to hire');
    if (UNITS[u1].up) { s.gold = 9000; const i = c.garrison.findIndex((x) => x && x.u === u1); no(Castles.upgrade(c, c.garrison, i), 'no school'); c.built.home1b = true; ok(Castles.upgrade(c, c.garrison, i).ok && c.garrison.some((x) => x && x.u === UNITS[u1].up), 'taught'); }
    // the week: growth, walls add
    [c, h, s] = fresh(); G.day = 7; const before = c.pool[u1], grow = UNITS[u1].growth; Turn.morning(); ok(c.pool[u1] === before + grow, 'growth on day 8');
    c.built.wall1 = true; ok(Castles.growth(c, 1) === Math.round(grow * (1 + WALL_GROWTH)), 'the wall adds growth');
    const guard = G.objects.gapW.guard[0]; ok(guard.n >= 31, 'guards grow with the weeks');

    // moving troops
    [c, h, s] = fresh(); const a = Army.from([[u1, 10]]), b = Army.empty();
    ok(Castles.swap(a, 0, b, 0, 4).ok && a[0].n === 6 && b[0].n === 4, 'a stack is split'); no(Castles.swap(a, 3, b, 0), 'an empty place'); no(Castles.swap(a, 0, b, 0, 99), 'more than there are'); no(Castles.swap(a, 0, b, 1, undefined, h), 'the last stack of a hero');

    // levels
    no(Heroes.pickLevel(h, { ability: 'drill', skill: 'roads' }), 'no level yet');
    ok(Heroes.xpFor(2) === LEVEL_FIRST && Heroes.xpFor(3) - Heroes.xpFor(2) === Math.round(LEVEL_FIRST * LEVEL_STEP), 'the steps of experience');
    Heroes.gainXp(h, LEVEL_FIRST); ok(h.level === 2 && h.offers.length === 1, 'level 2');
    const o = h.offers[0]; ok(o.abilities.length === 2 && o.abilities[0] !== o.abilities[1] && new Set(o.skills).size === 3, 'two abilities, three skills');
    no(Heroes.pickLevel(h, { ability: 'nothing', skill: o.skills[0] }), 'a wrong ability'); no(Heroes.pickLevel(h, { ability: o.abilities[0], skill: 'nothing' }), 'a wrong skill');
    ok(Heroes.reroll(h).ok, 'Ilva asks again'); no(Heroes.reroll(h), 'only once');
    const was = h[o.abilities[1]]; ok(Heroes.pickLevel(h, { ability: o.abilities[1], skill: h.offers[0].skills[2] }).ok && h[o.abilities[1]] === was + 1 && !h.offers.length, 'the level is taken');
    Heroes.gainXp(h, 60000); Heroes.autoLevel(h); ok(!h.offers.length && Object.keys(h.skills).length <= SKILL_LIMIT && Object.entries(h.skills).every(([k, v]) => v <= SKILLS[k].by.length), 'many levels at once');

    // gear
    for (const id in ARTIFACTS) ok(Object.values(GEAR_SLOTS).includes(ARTIFACTS[id].slot) && RANKS[ARTIFACTS[id].rank], 'the slot of ' + id);
    const drill = Heroes.stat(h, 'drill'); Heroes.takeArtifact(h, 'spanner'); ok(Heroes.stat(h, 'drill') === drill + 1, 'the spanner'); Heroes.takeArtifact(h, 'pointer'); ok(h.bag.includes('pointer'), 'the second one waits');
    ok(Heroes.wear(h, 'pointer').ok && h.bag.includes('spanner'), 'they change places'); no(Heroes.wear(h, 'almanac'), 'not in the bag'); no(Heroes.wear(h, 'spanner', 'boots'), 'a wrong place'); ok(Heroes.takeOff(h, 'main').ok, 'off'); no(Heroes.takeOff(h, 'main'), 'nothing there');

    // the market
    [c, h, s] = fresh(); no(Economy.trade('you', 'gold', 'glass', 100), 'no market'); c.built.market = true;
    no(Economy.trade('you', 'gold', 'gold', 100), 'the same'); no(Economy.trade('you', 'gold', 'glass', 5), 'too little'); no(Economy.trade('you', 'timber', 'gold', 999), 'not so much');
    const q = Economy.quote('you', 'timber', 'gold', 5); ok(q > 0 && q < 5 * RES.timber.worth && Economy.trade('you', 'timber', 'gold', 5).got === q, 'a trade'); G.castles[1].side = 'you'; ok(Economy.quote('you', 'timber', 'gold', 5) > q, 'a second castle: a better price');

    // the tavern
    [c, h, s] = fresh(); s.gold = 5000; const who = G.tavern.offer[0]; ok(G.tavern.offer.length === TAVERN_OFFER, 'two heroes wait');
    no(Castles.hireHero(c, 'nobody'), 'not here'); Heroes.place(h, c.x, c.y); no(Castles.hireHero(c, who), 'the gate is taken'); Heroes.place(h, 9, 29); ok(Castles.hireHero(c, who).ok && c.guest === who && s.gold === 5000 - HERO_PRICE, 'a hero is hired');
    delete c.built.tavern; no(Castles.hireHero(c, who), 'no tavern');

    // the dial and the lens
    no(Castles.turnDial(c, 1), 'no dial'); c.built.dial = true; const sky = Sky.phase(G.day + 1); ok(Castles.turnDial(c, 1).ok && Sky.phase(G.day + 1) !== sky, 'the sky moves'); no(Castles.turnDial(c, 1), 'once a week');
    no(Castles.bless(c, 'purse'), 'no lens'); c.built.lens = true; Castles.freshLens(c); ok(new Set(c.lens).size === 3, 'three blessings'); no(Castles.bless(c, 'nothing'), 'not offered'); ok(Castles.bless(c, c.lens[0]).ok, 'a blessing'); no(Castles.bless(c, 'purse'), 'taken');

    // gear from hand to hand
    [c, h, s] = fresh(); s.gold = 9999; c.guest = null; c.built.tavern = true; h.bag = []; h.gear = {}; h.bag.push('spanner');
    const h2 = Castles.hireHero(c, G.tavern.offer[0]).ok && G.heroes.find((q) => q.side === 'you' && q !== h);
    if (h2) {
      Heroes.place(h2, h.x, h.y + 1); const id = h.bag[0], all = h.bag.length;
      ok(Heroes.give(h, id, h2).ok && h.bag.length === all - 1 && (h2.bag.includes(id) || Object.values(h2.gear).includes(id)), 'a gift changes hands'); no(Heroes.give(h, id, h2), 'given away already');
      const slot = Object.keys(h2.gear).find((k) => h2.gear[k] === id); ok(Heroes.give(h2, id, h, slot).ok && !(slot && h2.gear[slot]), 'and back'); Heroes.place(h2, h.x, h.y + 5); no(Heroes.give(h, id, h2), 'too far away');
    } else ok(false, 'no second hero for the gift');

    // the things of mission 1
    [c, h, s] = fresh(); const at = (t) => Object.values(G.objects).find((x) => x.t === t);
    no(Heroes.visit(h, G.objects.mint), 'a guarded working');
    const chest = at('chest'), ask = Heroes.visit(h, chest); ok(ask.ask && ask.ask.options.length === 2 && G.objects[chest.id], 'the chest asks first'); const g1 = s.gold; Heroes.visit(h, chest, 'gold'); ok(s.gold > g1 && !G.objects[chest.id], 'gold of the chest');
    const chest2 = at('chest'), x1 = h.xp; Heroes.visit(h, chest2, 'xp'); ok(h.xp > x1, 'experience of the chest');
    const pile = Object.values(G.objects).find((x) => x.t === 'pile' && x.res === 'timber'), t1 = s.timber; Heroes.visit(h, pile); ok(s.timber === t1 + pile.n && !G.objects[pile.id], 'a pile');
    const d = at('dwelling'); ok(Heroes.visit(h, d).ask.hire.pool === d.pool, 'a dwelling asks'); ok(Heroes.visit(h, d, { n: 2 }).ok, 'two join'); s.gold = 0; no(Heroes.visit(h, d, { n: 2 }), 'no gold for the dwelling'); d.pool = 0; no(Heroes.visit(h, d, { n: 1 }), 'an empty dwelling');
    const seen = Fog.bits('you').reduce((x, y) => x + y, 0); Heroes.visit(h, at('tower')); ok(Fog.bits('you').reduce((x, y) => x + y, 0) > seen, 'the tower shows land');
    const w = at('workshop'), dr = h.drill; ok(Heroes.visit(h, w).ask, 'the workshop asks'); Heroes.visit(h, w, 'drill'); ok(h.drill === dr + 1, 'one lesson'); no(Heroes.visit(h, w, 'drill'), 'only once');
    const well = at('well'); h.glow = 0; const oil = h.oil; ok(Heroes.visit(h, well).ok && h.glow === Heroes.glowMax(h) && h.oil === oil + WELL_OIL, 'the well'); no(Heroes.visit(h, well), 'once a day');
    ok(Heroes.visit(h, at('sign')).say, 'the sign'); ok(Heroes.visit(h, at('shrine')).ok || h.spells.length, 'the shrine');
    const rams = Army.unitOf('you', 3); h.army = Army.from([[u1, 5]]); ok(Heroes.visit(h, G.objects.keeper).ok && h.army.some((x) => x && x.u === rams), 'the keeper joins with rams');

    // oil and sight
    [c, h, s] = fresh(); ok(Sky.phase(1) === 'dawn' && h.oilMax === Math.round((OIL_BASE + Army.slowest(h.army)) * OIL_DAWN), 'oil at dawn'); G.day = 2; ok(Heroes.oilMax(h) === OIL_BASE + Army.slowest(h.army), 'oil of a day'); const sight = Heroes.sight(h); G.day = 6; ok(Heroes.sight(h) === sight - SIGHT.noon + SIGHT.eclipse, 'sight in eclipse');

    // win and lose
    [c, h, s] = fresh(); Castles.capture(G.castles[1], 'you'); ok(G.over === 'won' && Turn.result().lamps === 3, 'won');
    [c, h, s] = fresh(); Heroes.leave(h); ok(!G.over, 'a castle still stands'); Castles.capture(c, 'regent'); ok(G.over === 'lost', 'lost');
    [c, h, s] = fresh(); Heroes.place(h, 1, 38); Castles.capture(c, 'regent'); ok(!G.over, 'a hero is still there'); for (let i = 0; i < LOST_DAYS && !G.over; i++) Turn.morning(); ok(G.over === 'lost', 'seven days without a castle');
    return JSON.stringify({ bad, refused, n });
  })()`));
  if (r.bad.length) throw new Error(r.bad.join('\n      '));
  return r.n + ' checks, ' + r.refused + ' of them refusals with why and go';
} };
