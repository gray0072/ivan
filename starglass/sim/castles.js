'use strict';

// Starglass — castles: building, growth, hiring, moving troops, the tavern, the Sky Dial, the Lens Hall, a change of hands.
// A castle gives the creatures of the side that holds it (SIDE_PEOPLE). pool = creatures free to hire by the id of the
// plain creature of a tier; the upgraded one is hired from the same pool. Refusals: { ok:false, why, params, go }.

const Castles = {
  // ── figures ──
  gold(c) { let g = 0; for (const id in c.built) if (BUILDINGS[id].gold) g = Math.max(g, BUILDINGS[id].gold); return g; },
  walls(c) { return c.built.wall3 ? 3 : c.built.wall2 ? 2 : c.built.wall1 ? 1 : 0; },
  growthRate(c) { return 1 + this.walls(c) * WALL_GROWTH + (c.built.lamp ? LAMP_GROWTH : 0); },
  // … of the Regent's castles less those who stay in the groves beside them (sim/treaty.js); all = as if nobody stayed
  growth(c, tier, all) {
    const u = Army.unitOf(c.side, tier), n = u ? Math.max(1, Math.round(UNITS[u].growth * this.growthRate(c) * (c.side === 'regent' ? Economy.share() : 1))) : 0;
    return all ? n : n - Math.round(n * Treaty.kept(c));
  },
  // what can be hired here: [{ tier, unit, base, n, up }], the best creature of each home
  hirelings(c) {
    const out = [];
    for (let tier = 1; tier <= 7; tier++) {
      const base = c.built['home' + tier] && Army.unitOf(c.side, tier);
      if (!base) continue;
      const better = c.built['home' + tier + 'b'] ? UNITS[base].up : null;
      out.push({ tier, base, unit: better || base, up: !!better, n: c.pool[base] || 0 });
    }
    return out;
  },
  canTeach(c, tier) { return !!Army.unitOf(c.side, tier, true); },
  text(id) {
    const b = BUILDINGS[id], wall = /^wall(\d)/.exec(id);
    return { text: b.text || '', params: { gold: b.gold, growth: Math.round((wall ? wall[1] * WALL_GROWTH : LAMP_GROWTH) * 100), sight: SIGHT.lamp } };
  },

  // ── building ──
  canBuild(c, id) {
    const b = BUILDINGS[id], here = { screen: 'castle', castle: c.id };
    if (!b) return { ok: false, why: 'There is no such building.', params: {}, go: here };
    if (c.built[id]) return { ok: false, why: '{name} stands already.', params: { name: b.name }, go: { ...here, build: id } };
    if (b.mission && CAMPAIGN.indexOf(G.mission) + 1 < b.mission) return { ok: false, why: '{name} comes in mission {n}.', params: { name: b.name, n: b.mission }, go: here };
    if (b.up && !this.canTeach(c, b.tier)) return { ok: false, why: 'These creatures cannot learn more.', params: {}, go: here };
    const miss = (b.need || []).find((n) => !c.built[n]);
    if (miss) return { ok: false, why: 'First build: {name}.', params: { name: BUILDINGS[miss].name }, go: { ...here, build: miss } };
    if (c.builtToday) return { ok: false, why: 'One building a day: the next one tomorrow.', params: {}, go: { screen: 'endDay' } };
    const short = Economy.short(c.side, b.cost);
    return short ? Economy.refuse(c.side, short) : { ok: true };
  },
  build(c, id) {
    const can = this.canBuild(c, id);
    if (!can.ok) return can;
    const b = BUILDINGS[id];
    Economy.pay(c.side, b.cost);
    c.built[id] = true;
    c.builtToday = true;
    if (b.tier && !b.up) c.pool[Army.unitOf(c.side, b.tier)] = this.growth(c, b.tier);
    if (/^tower/.test(id)) { this.addSpells(c, +id[5]); const h = World.hero(c.guest); if (h) for (const s of c.spells) Heroes.learn(h, s); }
    if (id === 'tavern') this.freshTavern(c.side);
    if (id === 'lens') this.freshLens(c);
    if (id === 'lamp') Fog.touch(c.side);
    if (id === 'well') Gates.morning();
    GameEvents.emit('built', { castle: c.id, id, side: c.side });
    return { ok: true };
  },
  // three spells of the level (SPELLS[id].level; none written yet = none learned)
  addSpells(c, level) {
    c.spells = c.spells || [];
    if (typeof SPELLS === 'undefined') return;
    const pool = Object.keys(SPELLS).filter((s) => (SPELLS[s].level || 1) === level && !c.spells.includes(s));
    for (let i = 0; i < 3 && pool.length; i++) c.spells.push(pool.splice(Rng.int(0, pool.length - 1), 1)[0]);
  },

  // ── hiring ──
  // `to`: 'guest' (the hero in the castle) or 'garrison'; without it the guest when there is one
  place(c, to) { return to !== 'garrison' && World.hero(c.guest) ? World.hero(c.guest).army : c.garrison; },
  canHire(c, unitId, n = 1, to) {
    const here = { screen: 'castle', castle: c.id }, base = Army.baseOf(unitId), u = UNITS[base], home = u && 'home' + u.tier;
    if (!u || Army.unitOf(c.side, u.tier) !== base) return { ok: false, why: 'Nobody here can teach this creature.', params: {}, go: here };
    if (!c.built[home]) return { ok: false, why: 'First build: {name}.', params: { name: BUILDINGS[home].name }, go: { ...here, build: home } };
    if (unitId !== base && !c.built[home + 'b']) return { ok: false, why: 'First build: {name}.', params: { name: BUILDINGS[home + 'b'].name }, go: { ...here, build: home + 'b' } };
    const free = c.pool[base] || 0;
    if (free < n || n < 1) return { ok: false, why: '{n} are free now; {more} more come in {days} day.|{n} are free now; {more} more come in {days} days.', params: { count: WEEK - (G.day - 1) % WEEK, n: free, more: this.growth(c, u.tier), days: WEEK - (G.day - 1) % WEEK }, go: { ...here, unit: base } };
    if (!Army.room(this.place(c, to), unitId)) return { ok: false, why: 'The army is full: {n} stacks.', params: { n: ARMY_SLOTS }, go: { ...here, troops: true } };
    const short = Economy.short(c.side, UNITS[unitId].cost, n);
    return short ? Economy.refuse(c.side, short) : { ok: true };
  },
  // the most that can be hired now (pool and stock)
  most(c, unitId) {
    let n = c.pool[Army.baseOf(unitId)] || 0;
    for (const r in UNITS[unitId].cost) if (UNITS[unitId].cost[r]) n = Math.min(n, Math.floor(Economy.stock(c.side)[r] / UNITS[unitId].cost[r]));
    return n;
  },
  hire(c, unitId, n, to) {
    const can = this.canHire(c, unitId, n, to);
    if (!can.ok) return can;
    Economy.pay(c.side, UNITS[unitId].cost, n);
    c.pool[Army.baseOf(unitId)] -= n;
    Army.add(this.place(c, to), unitId, n);
    GameEvents.emit('hired', { castle: c.id, unit: unitId, n, side: c.side });
    return { ok: true };
  },
  // a stack of the garrison or the guest learns: the difference of the prices
  // what the lesson of a stack costs, all of it · may it be taught and paid here now
  lesson(s) { const a = UNITS[s.u].cost, b = UNITS[UNITS[s.u].up].cost, cost = {}; for (const r in b) cost[r] = Math.max(0, Math.round((b[r] - (a[r] || 0)) * UPGRADE_FEE)) * s.n; return cost; },
  mayLearn(c, s) { const t = UNITS[s.u].tier; return Army.unitOf(c.side, t) === s.u && !!UNITS[s.u].up && !!c.built['home' + t + 'b'] && !Economy.short(c.side, this.lesson(s)); },
  upgrade(c, army, i) {
    const s = army[i], up = s && UNITS[s.u].up, here = { screen: 'castle', castle: c.id };
    if (!up) return { ok: false, why: 'These creatures cannot learn more.', params: {}, go: here };
    const home = 'home' + UNITS[s.u].tier + 'b';
    if (Army.unitOf(c.side, UNITS[s.u].tier) !== s.u) return { ok: false, why: 'Nobody here can teach this creature.', params: {}, go: here };
    if (!c.built[home]) return { ok: false, why: 'First build: {name}.', params: { name: BUILDINGS[home].name }, go: { ...here, build: home } };
    const cost = {};
    for (const r in UNITS[up].cost) cost[r] = Math.max(0, Math.round((UNITS[up].cost[r] - (UNITS[s.u].cost[r] || 0)) * UPGRADE_FEE));
    const short = Economy.short(c.side, cost, s.n);
    if (short) return Economy.refuse(c.side, short);
    Economy.pay(c.side, cost, s.n);
    army[i] = null;
    Army.add(army, up, s.n);
    return { ok: true, unit: up };
  },
  // moves n (all without n) of a stack between two armies or places; two different whole stacks change places.
  // hero = the owner of `from` when it is a hero's army: he keeps at least one creature
  swap(from, i, to, j, n, hero) {
    const s = from[i], d = to[j], go = { screen: 'troops' };
    if (!s) return { ok: false, why: 'This place is empty.', params: {}, go };
    n = n === undefined ? s.n : Math.floor(n);
    if (n < 1 || n > s.n) return { ok: false, why: 'There are {n} in this stack.', params: { n: s.n }, go };
    if (hero && from !== to && !d && n === Army.count(from)) return { ok: false, why: '{name} does not walk alone: leave one stack.', params: { name: Heroes.name(hero) }, go };
    if (hero && from !== to && d && d.u === s.u && n === Army.count(from)) return { ok: false, why: '{name} does not walk alone: leave one stack.', params: { name: Heroes.name(hero) }, go };
    if (from === to && i === j) return { ok: true };
    if (d && d.u !== s.u) {
      if (n !== s.n) return { ok: false, why: 'Another creature stands there.', params: {}, go };
      from[i] = d; to[j] = s;
      return { ok: true };
    }
    if (d) d.n += n; else to[j] = { u: s.u, n };
    s.n -= n;
    if (!s.n) from[i] = null;
    return { ok: true };
  },

  // ── the week ──
  week(c) {
    for (let tier = 1; tier <= 7; tier++) if (c.built['home' + tier]) { const u = Army.unitOf(c.side, tier); if (u) c.pool[u] = (c.pool[u] || 0) + this.growth(c, tier); }
    c.dialUsed = false;
    if (c.built.lens) this.freshLens(c);
  },

  // ── the tavern: heroes for hire (the player's; the Regent's captains come back through sim/regent.js) ──
  freshTavern(side) {
    if (side !== 'you') return;
    const out = G.tavern.out.map((h) => h.who), busy = new Set([...G.heroes.map((h) => h.who), ...out]);
    for (const id in G.objects) if (G.objects[id].hero) busy.add(G.objects[id].hero);      // somebody of the story waits on the map, not here
    const pool = Object.keys(HEROES).filter((w) => !busy.has(w));
    G.tavern.offer = out.slice(0, TAVERN_OFFER);
    while (G.tavern.offer.length < TAVERN_OFFER && pool.length) G.tavern.offer.push(pool.splice(Rng.int(0, pool.length - 1), 1)[0]);
  },
  canHireHero(c, who) {
    const here = { screen: 'castle', castle: c.id }, limit = MISSIONS[G.mission].heroes || HERO_LIMIT;
    if (!c.built.tavern) return { ok: false, why: 'First build: {name}.', params: { name: BUILDINGS.tavern.name }, go: { ...here, build: 'tavern' } };
    if (!G.tavern.offer.includes(who)) return { ok: false, why: 'This hero is not here now; others come each week.', params: {}, go: { screen: 'tavern', castle: c.id } };
    const n = G.heroes.filter((h) => h.side === c.side).length;
    if (n >= limit) return { ok: false, why: 'You have {n} heroes; {limit} is the most in this mission.', params: { n, limit }, go: { screen: 'hero' } };
    if (World.heroAt(c.x, c.y, c.l)) return { ok: false, why: 'Somebody stands in the gate: move {name} out first.', params: { name: Heroes.name(World.heroAt(c.x, c.y, c.l)) }, go: { screen: 'map', hero: World.heroAt(c.x, c.y, c.l).id } };
    const short = Economy.short(c.side, { gold: HERO_PRICE });
    return short ? Economy.refuse(c.side, short) : { ok: true };
  },
  hireHero(c, who) {
    const can = this.canHireHero(c, who);
    if (!can.ok) return can;
    Economy.pay(c.side, { gold: HERO_PRICE });
    const old = G.tavern.out.find((h) => h.who === who), h = Heroes.make(who, c.side, c.x, c.y, c.l);
    if (old) { h.army = Army.from(HEROES[who].army.slice(0, 1).map(([t, n]) => [Army.unitOf(c.side, t), Math.ceil(n / 2)])); for (const k of ['level', 'xp', 'drill', 'cover', 'focus', 'breath', 'skills', 'spells', 'gear', 'bag', 'offers']) h[k] = old[k]; }
    G.tavern.out = G.tavern.out.filter((o) => o !== old);
    G.tavern.offer = G.tavern.offer.filter((w) => w !== who);
    G.heroes.push(h);
    Heroes.place(h, c.x, c.y);
    Heroes.morning(h, true);
    Visits.castle(h, c);
    Fog.touch(c.side);
    GameEvents.emit('hired', { hero: h.id, side: c.side });
    return { ok: true, hero: h.id };
  },

  // ── the Sky Dial and the Lens Hall ──
  turnDial(c, step) {
    const here = { screen: 'castle', castle: c.id };
    if (!c.built.dial) return { ok: false, why: 'First build: {name}.', params: { name: BUILDINGS.dial.name }, go: { ...here, build: 'dial' } };
    if (c.dialUsed) return { ok: false, why: 'The dial turns once a week: again in {n} day.|The dial turns once a week: again in {n} days.', params: { n: WEEK - (G.day - 1) % WEEK }, go: here };
    c.dialUsed = true;
    return { ok: true, phase: Sky.shift(step < 0 ? -1 : 1) };
  },
  freshLens(c) { const pool = Object.keys(BLESSINGS); c.lens = []; while (c.lens.length < 3) c.lens.push(pool.splice(Rng.int(0, pool.length - 1), 1)[0]); },
  bless(c, id) {
    const here = { screen: 'castle', castle: c.id };
    if (!c.built.lens) return { ok: false, why: 'First build: {name}.', params: { name: BUILDINGS.lens.name }, go: { ...here, build: 'lens' } };
    if (!c.lens || !c.lens.length) return { ok: false, why: 'This week\'s blessing is taken; the next choice comes in {n} day.|This week\'s blessing is taken; the next choice comes in {n} days.', params: { n: WEEK - (G.day - 1) % WEEK }, go: here };
    if (!c.lens.includes(id)) return { ok: false, why: 'Choose one of the three blessings.', params: {}, go: here };
    const b = BLESSINGS[id];
    if (b.now) Economy.give(c.side, b.now);
    if (b.week) { G.bless = G.bless || {}; G.bless[c.side] = { k: b.week, n: b.n }; Fog.touch(c.side); }
    c.lens = null;
    return { ok: true };
  },

  // ── a change of hands: the buildings stay, the pools are empty until the next week, the garrison is gone ──
  capture(c, side) {
    const from = c.side;
    c.side = side; c.garrison = Army.empty(); c.pool = {}; c.guest = null; c.builtToday = true; c.lens = null; c.dialUsed = false;
    G.changes.push({ t: 'castle', id: c.id, side, day: G.day });
    Fog.touch(); World.touch();
    if (from === 'you') { const h = World.heroAt(c.x, c.y, c.l); Turn.news('{name} has taken {place}.', { name: h ? Heroes.name(h) : 'The Regent', place: c.name }, 'loss'); }
    GameEvents.emit('captured', { id: c.id, t: 'castle', side, from });
    Turn.check();
  }
};
