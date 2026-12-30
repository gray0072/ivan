'use strict';

// Starglass — what happens when a hero enters a thing (names and flags in data/objectrules.js). A handler returns
//   { ok:true, say, params, got? }                      done; the text tells what it gave
//   { ok:true, ask:{ text, params, options:[{ id, name, params, ok, why… }] } }   nothing yet: call again with the choice
//   { ok:false, why, params, go }                        a refusal
// Called through Heroes.visit. Used by Heroes.move, Fights.finish, the Regent, the bot, ui/dialogs.js.

const Visits = {
  run(h, o, choice) {
    if (o.garrison) return this.castle(h, o);
    if (Fights.guarded(h, o)) return { ok: false, why: 'It is guarded: {word} of {name}.', params: { word: Fights.look(h, o).word, name: UNITS[o.guard.find(Boolean).u].name }, go: { screen: 'map', x: o.x, y: o.y } };
    const f = this[o.t];
    const r = f && typeof f === 'function' ? f.call(this, h, o, choice) : { ok: true, say: '', params: {} };
    if (r.ok && !r.ask) GameEvents.emit('visited', { hero: h.id, id: o.id, t: o.t, side: h.side });
    return r;
  },
  // used up for this hero: the text says until when
  used(why, params, h) { return { ok: false, why, params, go: { screen: 'map', hero: h.id } }; },

  castle(h, c) {
    if (c.side !== h.side) {
      if (!Army.isEmpty(Fights.castleArmy(c))) return { ok: false, why: '{name} is defended.', params: { name: c.name }, go: { screen: 'map', x: c.x, y: c.y } };
      Castles.capture(c, h.side);
      Heroes.place(h, h.x, h.y);
      return { ok: true, say: '{name} is yours. Its windows light up.', params: { name: c.name }, got: { castle: c.id } };
    }
    Heroes.place(h, h.x, h.y);
    const fresh = (c.spells || []).filter((s) => Heroes.learn(h, s).ok);
    return { ok: true, say: fresh.length ? 'New spells learned: {n}.' : '', params: { n: fresh.length }, got: { spells: fresh } };
  },

  mine(h, o) {
    if (o.owner === h.side) return { ok: true, say: 'The {name} gives {n} {res} a day.', params: { name: RES[o.res].working, n: Economy.mineGives(o), res: RES[o.res].name } };
    const from = o.owner || null;
    o.owner = h.side; o.lit = G.day;
    Fog.touch();
    if (from === 'you') Turn.news('{name} has taken the {place} from you.', { name: Heroes.name(h), place: RES[o.res].working }, 'loss');
    GameEvents.emit('captured', { id: o.id, t: o.t, side: h.side, from });
    return { ok: true, say: 'The {name} is lit: {n} {res} a day, more each week.', params: { name: RES[o.res].working, n: Economy.mineGives(o), res: RES[o.res].name }, got: { mine: o.res } };
  },
  pile(h, o) {
    const n = Math.round(o.n * (h.side === 'regent' ? DIFFICULTY[G.difficulty].regent : 1)) || 1;
    Economy.give(h.side, { [o.res]: n });
    Fights.removeThing(o);
    return { ok: true, say: '+{n} {res}', params: { n, res: RES[o.res].name }, got: { [o.res]: n } };
  },
  chest(h, o, choice) {
    if (o.artifact) return this.artifact(h, o);
    const c = CHESTS[clamp(o.size || 0, 0, CHESTS.length - 1)];
    if (choice !== 'gold' && choice !== 'xp') {
      return { ok: true, ask: { text: 'The chest holds somebody\'s savings. Keep them, or give them to the village and be remembered?', params: {},
        options: [{ id: 'gold', name: '{n} gold', params: { n: c.gold }, ok: true }, { id: 'xp', name: '{n} experience', params: { n: c.xp }, ok: true }] } };
    }
    Fights.removeThing(o);
    if (choice === 'gold') { Economy.give(h.side, { gold: c.gold }); return { ok: true, say: '+{n} {res}', params: { n: c.gold, res: RES.gold.name }, got: { gold: c.gold } }; }
    const n = Heroes.gainXp(h, c.xp);
    return { ok: true, say: '+{n} experience', params: { n }, got: { xp: n } };
  },
  artifact(h, o) {
    Heroes.takeArtifact(h, o.artifact);
    Fights.removeThing(o);
    return { ok: true, say: 'Found: {name}.', params: { name: ARTIFACTS[o.artifact].name }, got: { artifact: o.artifact } };
  },

  // choice = { n }: how many join
  price(h, o) { const t = Heroes.trait(h, 'hire'), c = UNITS[o.unit].cost, k = Treaty.price(o), out = {}; for (const r in c) out[r] = Math.ceil(c[r] * k * (1 - (t ? t.pct : 0) / 100)); return out; },
  dwelling(h, o, choice) {
    const shut = Treaty.refuse(o); if (shut) return shut;
    const cost = this.price(h, o), name = UNITS[o.unit].name;
    if (!o.pool) return this.used('Nobody of the {name} is free now; new ones come in {n} day.|Nobody of the {name} is free now; new ones come in {n} days.', { name, n: WEEK - (G.day - 1) % WEEK }, h);
    let most = o.pool;
    for (const r in cost) if (cost[r]) most = Math.min(most, Math.floor(Economy.stock(h.side)[r] / cost[r]));
    if (!choice || !choice.n) return { ok: true, ask: { text: '{n} of the {name} would come with you.', params: { n: o.pool, name }, hire: { unit: o.unit, pool: o.pool, most, cost }, options: [] } };
    const n = Math.min(Math.floor(choice.n), o.pool);
    if (!Army.room(h.army, o.unit)) return { ok: false, why: 'The army is full: {n} stacks.', params: { n: ARMY_SLOTS }, go: { screen: 'hero', hero: h.id } };
    const short = Economy.short(h.side, cost, n);
    if (short) return Economy.refuse(h.side, short);
    Economy.pay(h.side, cost, n);
    Army.add(h.army, o.unit, n);
    o.pool -= n;
    GameEvents.emit('hired', { unit: o.unit, n, side: h.side, id: o.id });
    return { ok: true, say: '{n} of the {name} join you.', params: { n, name }, got: { [o.unit]: n } };
  },

  tower(h, o) {
    const fresh = Fog.reveal(h.side, o.x, o.y, o.l, WATCH_SIGHT);
    o.by = o.by || [];
    if (o.by.includes(h.side)) return { ok: true, say: 'From here you see everything you saw before.', params: {} };
    o.by.push(h.side);
    const joins = o.keeper && h.side === 'you' && !o.away ? this.keeper(h, { ...o, army: o.army || KEEPER_ARMY[o.keeper], text: '', stays: true }) : null;
    if (joins && !joins.ok) { o.by.pop(); return joins; }
    const plan = h.side === 'you' ? Regent.reveal() : null;
    if (joins) return { ok: true, say: joins.say, params: joins.params, also: plan ? { say: plan.text, params: plan.params } : null, got: { seen: fresh, ...joins.got } };
    if (plan) return { ok: true, say: 'From the top you see far.', params: {}, also: { say: plan.text, params: plan.params }, got: { seen: fresh, plan: plan.id } };
    return { ok: true, say: 'From the top you see far.', params: {}, got: { seen: fresh } };
  },
  shrine(h, o) {
    const S = typeof SPELLS === 'undefined' ? null : SPELLS[o.spell];
    if (!S) return { ok: true, say: 'The shrine is quiet.', params: {} };
    const r = Heroes.learn(h, o.spell);
    return r.ok ? { ok: true, say: '{hero} learns {name}.', params: { hero: Heroes.name(h), name: S.name }, got: { spell: o.spell } } : r;
  },
  workshop(h, o, choice) {
    o.by = o.by || [];
    if (o.by.includes(h.id)) return this.used('{name} has learned here what there is to learn.', { name: Heroes.name(h) }, h);
    const offers = o.offers || (o.give ? [o.give] : ['drill', 'cover']);
    if (offers.length === 1) choice = offers[0];
    if (!offers.includes(choice)) return { ok: true, ask: { text: 'The master has time for one lesson.', params: {}, options: offers.map((a) => ({ id: a, name: '+1 {name}', params: { name: HERO_ABILITIES[a].name }, ok: true })) } };
    o.by.push(h.id);
    h[choice]++;
    return { ok: true, say: '+1 {name}', params: { name: HERO_ABILITIES[choice].name }, got: { [choice]: 1 } };
  },
  well(h, o) {
    o.by = o.by || {};
    if (o.by[h.id] === G.day) return this.used('The well fills again tomorrow.', {}, h);
    o.by[h.id] = G.day;
    h.glow = Heroes.glowMax(h);
    h.oil += WELL_OIL;
    return { ok: true, say: 'All glow is back, and {n} oil for the way.', params: { n: WELL_OIL }, got: { oil: WELL_OIL } };
  },
  sign(h, o) { return { ok: true, say: o.text || '', params: {} }; },
  // what a camp left behind: gold and something for the yard
  camp(h, o) {
    const res = ['timber', 'stone'][Math.floor(hash2(o.x, o.y, G.seed) * 2)], gold = CAMP_GIFT.gold, n = CAMP_GIFT.yard;
    Economy.give(h.side, { gold, [res]: n });
    Fights.removeThing(o);
    return { ok: true, say: 'The camp is cold. Left behind: {gold} gold and {n} {res}.', params: { gold, n, res: RES[res].name }, got: { gold, [res]: n } };
  },
  // the mill pays the first hero who comes in a week
  mill(h, o) {
    const week = Math.ceil(G.day / WEEK);
    if (o.week === week) return this.used('The mill has been paid out; it grinds until next week: {n} day.|The mill has been paid out; it grinds until next week: {n} days.', { n: WEEK - (G.day - 1) % WEEK }, h);
    o.week = week;
    Economy.give(h.side, { gold: MILL_GOLD });
    return { ok: true, say: '+{n} {res}', params: { n: MILL_GOLD, res: RES.gold.name }, got: { gold: MILL_GOLD } };
  },
  // somebody who joins with creatures: army = [[unit | tier, n]]
  keeper(h, o) {
    if (h.side !== 'you') return this.used('The keeper does not open to a captain.', {}, h);
    const list = o.army.map(([u, n]) => [typeof u === 'number' ? Army.unitOf('you', u) : u, n]), army = deepCopy(h.army);
    if (!list.every(([u, n]) => Army.add(army, u, n))) return { ok: false, why: 'The army is full: {n} stacks.', params: { n: ARMY_SLOTS }, go: { screen: 'hero', hero: h.id } };
    h.army = army;
    if (!o.stays) Fights.removeThing(o);
    GameEvents.emit('quest', { id: o.id, done: true });
    return { ok: true, say: o.text || '{n} of the {unit} join you.', params: { n: list[0][1], unit: UNITS[list[0][0]].name }, got: Object.fromEntries(list) };
  },

  // ── the wood of mission 3 (session 3a): the rules are in sim/treaty.js and sim/quests.js ──
  grove(h, o, choice) { return Treaty.visit(h, o, choice); },
  council(h, o, choice) { return Treaty.council(h, o, choice); },
  rootway(h, o, choice) { return Treaty.way(h, o, choice); },
  person(h, o, choice) { return Quests.visit(h, o, choice); },
  find(h, o) { return Quests.find(h, o); },
  captive(h, o) { return Quests.find(h, o); }
};
