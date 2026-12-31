'use strict';

// Starglass — a city besieged (session 5a): MISSIONS[…].siege = { until, gates, camps, works, attacks, after, news, dark } (data/maps/m5.js), the
// numbers are SIEGE in data/siege.js. A mission without `siege` never comes past the first line of anything here.
//   Attacks: a captain comes into his camp on the morning he is told of, waits there (he can be met), and on his evening walks past the works on his
//     way to his gate and storms it. He is a real captain with a real plan, so the plans window and the map show him like any other.
//   Works: each gives something every morning while its lamp is lit. A captain puts out the lamps on his way, unless a hero stands there and beats
//     him in the open. A work can be pulled down to hold up the captain of its road.
//   Gates: walls of level 0…3, a watch, whoever stands in the guardhouse. A storm wears a gate down by one level until it is mended. One job a day for
//     the whole city: mend, raise, call neighbours, build snowmen. A gate that falls lets the captain into the streets; the next evening he goes for the
//     castle. On Easy he takes a fee and goes home.
//   Sallies: the captain in his camp (beaten = that attack is off) or the camp (burnt = he comes a day later, those after him bring a third less).
//   The last morning: who saw a lamp comes to it; a camp on a road with a lamp packs up, another stays and has to be beaten; the land opens.
//   The turn of the tide (tide): each lamp has also seen off a guard on the roads outside and given his castles a day without building and hiring; each
//     captain beaten and each camp burnt has cost the castle he came from a part of its garrison.
// G.siege = { on, gates: { id: { level, worn, open, watch, snow } }, wait: { gate: days }, burnt: [camp], pulled: [work], calls, job, held, fallen, broke?, helped, weak?: { castle: % }, calm?: day, shaken?: day }
// G.orders[attack] = { day, out: 'told' | 'held' | 'met' | 'inside' | 'fee' | 'taken' | 'off' }. It wraps Orders, Regent, Fights and Economy; Turn calls start() and morning().

const Siege = {
  data() { return MISSIONS[G.mission].siege || null; },
  on() { return !!(G.siege && G.siege.on); },
  gate(id) { return G.siege && G.siege.gates[id]; },
  // the last evening he can storm on
  last() { return this.data().until - 1; },
  wall(id) { const g = this.gate(id); return Math.max(0, g.level - g.worn); },
  lit(id) { const o = G.objects[id]; return !!o && o.t === 'work' && o.owner === 'you'; },
  // who stands in the guardhouse or in the gate itself
  stand(id) { const o = G.objects[id], [x, y] = this.data().gates[id].road, h = World.heroAt(o.x, o.y, o.l) || World.heroAt(x, y, o.l); return h && h.side === 'you' ? h : null; },
  storm(gate) { return G.plans.find((p) => p.kind === 'storm' && p.target.gate === gate) || null; },
  news(text, params, kind = 'siege') { Turn.news(text, params, kind); },

  start() {
    const Z = this.data();
    if (!Z) return;
    G.siege = { on: true, gates: {}, wait: {}, burnt: [], pulled: [], calls: 0, job: 0, held: 0, fallen: 0, helped: [] };
    for (const id in Z.gates) G.siege.gates[id] = { level: Z.gates[id].level, worn: 0, open: false, watch: Army.from(Z.gates[id].watch), snow: false };
    const c = G.castles.find((k) => k.side === 'you');
    Fog.reveal('you', c.x, c.y, c.l, 15); Fog.reveal('regent', c.x, c.y, c.l, 32);
    // from the towers one sees his camps, and the barriers on the roads
    for (const K of Object.values(Z.camps)) { const b = G.objects[K.barrier]; Fog.reveal('you', K.spot[0], K.spot[1], 0, 6); Fog.reveal('you', b.x, b.y, 0, 4); }
    this.look();
    this.tell();
  },
  // what the drawings show of a gate and a camp: things.js keeps a picture for each `state`
  look() {
    const S = G.siege, Z = this.data();
    for (const id in S.gates) { const g = S.gates[id]; G.objects[id].state = [g.level, g.worn ? 'worn' : '', g.open ? 'open' : '', g.snow ? 'snow' : ''].join('-'); }
    for (const id in Z.camps) if (G.objects[id]) G.objects[id].state = S.burnt.includes(id) ? 'cold' : '';
  },

  // ── the calendar ──
  tell() {
    const Z = this.data(), soon = this.lit('mast') || Object.keys(Z.works).some((id) => Z.works[id].letters && this.lit(id)) ? 1 : 0;
    for (const a of Z.attacks) if (!G.orders[a.id] && G.day >= a.tell - soon && (!a.levels || a.levels.includes(G.difficulty))) this.enter(a);
  },
  enter(a) {
    const S = G.siege, K = this.data().camps[a.camp], R = this.levers(), easier = G.fresh && R.fresh, k = ((R.storms || {})[G.difficulty] || 1) * (S.burnt.includes(a.camp) ? SIEGE.burnt : 1) * ((easier && easier[G.difficulty]) || 1);
    const who = !World.hero(a.who) ? a.who : Object.keys(CAPTAINS).find((w) => !World.hero(w)), at = this.room(K.spot);
    if (!who || !at) { G.orders[a.id] = { day: G.day, out: 'off' }; return; }
    G.regent.out = G.regent.out.filter((o) => o.who !== who);
    const h = Heroes.make(who, 'regent', at[0], at[1], 0, { level: a.level, army: a.army.map(([u, n]) => [u, Math.max(1, Math.round(n * k))]) });
    G.heroes.push(h); Heroes.place(h, h.x, h.y); Heroes.morning(h, true);
    const p = Regent.setPlan(h, 'storm', { gate: K.gate, x: G.objects[K.gate].x, y: G.objects[K.gate].y }), early = a.early || 0;
    Object.assign(p, { order: a.id, way: a.way.slice(), due: a.day, leave: a.day - early, known: true });
    G.orders[a.id] = { day: G.day, out: 'told' };
    const w = S.wait[K.gate] || 0; S.wait[K.gate] = 0; this.shift(p, w);
    Fog.touch();
    const t = Regent.words(p); this.news(t.text, t.params);
  },
  // a free tile at a place or beside it
  room([x, y], l = 0) { for (let r = 0; r < 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && World.passable(x + dx, y + dy, l)) return [x + dx, y + dy]; return null; },
  // he comes later, but never after the last evening: → the days won
  shift(p, days) { const n = Math.max(0, Math.min(days, this.last() - p.due)); p.due += n; p.leave += n; return n; },
  later(gate, days) { const p = this.storm(gate); if (p) return this.shift(p, days); G.siege.wait[gate] = (G.siege.wait[gate] || 0) + days; return days; },

  morning() {
    const Z = this.data();
    if (!Z || !G.siege) return;
    for (const id in Z.works) {
      if (!this.lit(id)) continue;
      const w = Z.works[id];
      if (w.oil) for (const h of G.heroes) if (h.side === 'you') { h.glow = Heroes.glowMax(h); h.oil += SIEGE.wellOil; }
      // four neighbours go to the gate with the smallest watch
      if (w.watch && this.on()) { const id0 = Object.keys(G.siege.gates).sort((a, b) => Army.power(this.gate(a).watch) - Army.power(this.gate(b).watch))[0]; for (const [u, n] of w.watch) Army.add(this.gate(id0).watch, u, n); }
    }
    if (!this.on()) return;
    if (G.day >= Z.until) return this.breaks();
    this.tell();
    for (const p of G.plans) if (p.kind === 'storm' && p.due === G.day && !p.again) { p.again = true; const t = Regent.words(p); this.news(t.text, t.params); }
  },

  // ── the evening of a captain ──
  *evening(h, p) {
    if (p.kind === 'inside') return yield* this.castle(h, p);
    if (G.day < p.leave) return;
    while (p.way.length) {
      const o = G.objects[p.way[0]];
      if (!o || o.owner !== 'you') { p.way.shift(); continue; }
      const r = yield* Orders.walk(h, o, true);
      if (r === 'on') { p.due = Math.max(p.due, G.day + 1); return; }
      if (r === 'gone') return;
      if (r === 'stop') { p.way.shift(); continue; }
      const foe = World.heroAt(o.x, o.y, o.l);
      if (foe && foe.side === 'you') {
        // somebody stands by the lamp: it is fought out in the open, and that is enough for one evening
        const F = Fights.setup(h, foe), byHand = yield { t: 'fight', fight: F }, done = byHand ? Fights.finish(F, byHand) : Fights.run(F);
        yield { t: 'fought', fight: F, result: done };
        if (!done.won) return;
        this.dark(o, h); p.way.shift(); p.due = Math.max(p.due, G.day + 1);
        return;
      }
      this.dark(o, h); p.way.shift();
    }
    if (G.day < p.due) return;                                       // he keeps to the day he has announced: that is what he is like
    const gate = p.target.gate, D = this.data().gates[gate], r = yield* Orders.walk(h, { x: D.front[0], y: D.front[1] }, false);
    if (r === 'on' || r === 'stop') { p.due = G.day + 1; return; }
    if (r !== 'there') return;
    p.near = true;
    const F = this.fight(h, p), byHand = yield { t: 'fight', fight: F }, done = byHand ? Fights.finish(F, byHand) : Fights.run(F);
    yield { t: 'fought', fight: F, result: done };
  },
  // a lamp outside the walls goes out
  dark(o, h) { o.owner = 'regent'; Fog.touch(); this.news('{name} has put out the lamp of {place}.', { name: Heroes.name(h), place: o.name }, 'loss'); GameEvents.emit('captured', { id: o.id, t: o.t, side: 'regent', from: 'you' }); },

  // the storm of a gate as a fight of sim/fights.js: kind 'gate'; the watch steps under the command of whoever stands there
  fight(h, p) {
    const id = p.target.gate, g = this.gate(id), foe = this.stand(id), army = foe ? deepCopy(foe.army) : Army.empty(), from = deepCopy(g.watch), [x, y] = this.data().gates[id].road;
    Army.merge(from, army);
    const F = { hero: h.id, kind: 'gate', target: id, step: null, rest: from.filter(Boolean), watch: g.watch.map((s, i) => (s && !(from[i] && from[i].n) ? { u: s.u, n: s.n } : null)),
      att: { hero: Fights.card(h), army: deepCopy(h.army), side: 'regent', siege: this.data().attacks.find((a) => a.id === p.order).engines ? { rammer: 1, cannon: 1 } : null },
      def: { hero: Fights.card(foe), army, side: 'you', castle: this.wall(id) ? { id, walls: this.wall(id) } : null },
      terrain: World.terrain(x, y, 0), phase: Sky.phase(), seed: hashString([G.seed, G.day, h.id, id].join(':')) };
    F.say = Battle.estimate(F.att.army, F.def.army, { attHero: F.att.hero, defHero: F.def.hero, castle: F.def.castle, phase: F.phase, terrain: F.terrain });
    F.talk = null;
    return F;
  },
  finish(F, R) {
    const id = F.target, g = this.gate(id), h = World.hero(F.hero), foe = F.def.hero ? World.hero(F.def.hero.id) : null, won = R.winner === 'att', out = { won, xp: 0, kind: 'gate', target: id }, clean = (a) => Army.from((a || []).filter((s) => s && s.n > 0));
    const side = (s) => (G.stats[s] = G.stats[s] || { lost: 0, fights: 0 });
    side('regent').fights++; side('regent').lost += Army.gold(R.lost.att); side('you').fights++; side('you').lost += Army.gold(R.lost.def);
    for (const [who, n] of [[h, R.glow && R.glow.att], [foe, R.glow && R.glow.def]]) if (who && n !== undefined) who.glow = clamp(n, 0, Heroes.glowMax(who));
    if (g.level > g.worn && !(F.def.army.every((s) => !s))) g.worn = Math.min(SIEGE.wornMost, g.worn + 1);
    const p = Regent.plan(h), place = G.objects[id].name;
    if (won) {
      h.army = clean(R.left.att);
      out.xp = Heroes.gainXp(h, Army.hp(R.lost.def) * XP_PER_HP); Heroes.autoLevel(h);
      if (foe) Heroes.leave(foe, { fled: !!R.fled, winner: h });
      g.watch = Army.empty(); g.open = true; G.siege.fallen++;
      if (G.difficulty === 'easy') {
        const n = Math.min(SIEGE.fee, Economy.stock('you').gold);
        Economy.give('you', { gold: -n }); G.orders[p.order].out = 'fee'; this.home(h);
        this.news('{name} has broken the {place}, taken {n} gold as a fee and gone home. A broken gate is not a lost city: mend it.', { name: Heroes.name(h), place, n }, 'loss');
      } else {
        const at = this.room(this.data().gates[id].inside); if (at) Heroes.place(h, at[0], at[1]);
        const c = G.castles.find((k) => k.side === 'you');
        if (c) { Object.assign(p, { kind: 'inside', target: { castle: c.id, x: c.x, y: c.y }, due: G.day + 1, again: true }); G.orders[p.order].out = 'inside'; } else Regent.drop(h);
        this.news('The {place} has fallen. {name} is in the streets and goes for the castle tomorrow evening. Whoever stops him saves the city.', { name: Heroes.name(h), place }, 'loss');
      }
    } else {
      const left = clean(R.left.def), stay = Army.empty();
      // the survivors part again: the watch gets its share of each kind
      if (foe) {
        const mine = Army.empty();
        for (const s of left) if (s) { const w = F.watch.reduce((n, q) => n + (q && q.u === s.u ? q.n : 0), 0), all = F.def.army.reduce((n, q) => n + (q && q.u === s.u ? q.n : 0), 0), n = Math.round(s.n * w / Math.max(1, all)); Army.add(stay, s.u, n); Army.add(mine, s.u, s.n - n); }
        if (Army.isEmpty(mine)) { foe.army = left; g.watch = Army.empty(); } else { foe.army = mine; g.watch = stay; }
        for (const s of F.rest) Army.add(g.watch, s.u, s.n);           // those for whom there was no room under his command
        out.xp = Heroes.gainXp(foe, Army.hp(R.lost.att) * XP_PER_HP);
      } else g.watch = left;
      G.siege.held++;
      Regent.remember(h, F.style.def);
      Heroes.leave(h, { fled: !!R.fled, winner: foe });
      Economy.give('you', { gold: SIEGE.cheer });
      this.news('The {place} has held. The town passes a hat round: {n} gold.', { place, n: SIEGE.cheer }, 'quest');
    }
    this.look(); World.touch(); Fog.touch();
    GameEvents.emit('fightDone', { hero: F.hero, won, kind: 'gate', target: id, xp: out.xp });
    Turn.check();
    return out;
  },
  home(h) { Regent.drop(h); G.heroes = G.heroes.filter((o) => o !== h); G.regent.out.push({ who: h.who, day: G.day + REGENT_RETURN, keep: { level: h.level, xp: h.xp, drill: h.drill, cover: h.cover, focus: h.focus, breath: h.breath, skills: h.skills, spells: h.spells, offers: h.offers } }); World.touch(); Fog.touch(); },
  // from the streets to the castle
  *castle(h, p) {
    const c = World.castle(p.target.castle);
    if (!c || c.side !== 'you') return Regent.drop(h);
    const r = yield* Orders.walk(h, c, true);
    if (r === 'on' || r === 'stop') p.due = G.day + 1;
    if (r !== 'there') return;
    const m = Heroes.move(h, [{ x: c.x, y: c.y }]);
    if (m.end === 'fight') {
      const byHand = yield { t: 'fight', fight: m.fight }, done = byHand ? Fights.finish(m.fight, byHand) : Fights.run(m.fight);
      yield { t: 'fought', fight: m.fight, result: done };
    }
    if (World.hero(h.id) && c.side === 'regent') { G.orders[p.order].out = 'taken'; Regent.drop(h); }
  },

  // what turns the balance of the siege stands in `regent` of the mission: storms, fresh, homePart, tide
  levers() { return MISSIONS[G.mission].regent || {}; },

  // ── the last morning ──
  breaks() {
    const Z = this.data(), S = G.siege, A = Z.after, lit = Object.keys(Z.works).filter((id) => this.lit(id));
    S.on = false; S.broke = G.day; S.helped = lit;
    for (const p of G.plans.slice()) if (p.kind === 'storm' || p.kind === 'inside') { const h = World.hero(p.hero); G.orders[p.order].out = 'off'; if (h) this.home(h); }
    this.news(lit.length ? Z.news : Z.dark, {}, 'quest');
    // the town empties its cellars: so much for every gate that is shut this morning
    const shut = Object.keys(S.gates).filter((id) => !S.gates[id].open).length;
    if (shut) { const T = Object.fromEntries(Object.entries(SIEGE.thanks).map(([r, n]) => [r, n * shut])); Economy.give('you', T); this.news('Gates still shut: {shut}. The town empties its cellars for you: {gold} gold, {timber} timber, {stone} stone.', { shut, ...T }, 'quest'); }
    for (const id of lit) {
      const w = Z.works[id], at = this.room(w.guest), army = w.army.map(([u, n]) => [u, Math.max(1, Math.round(n * SIEGE.help[G.difficulty]))]);
      if (!at) continue;
      G.objects['guest-' + id] = { id: 'guest-' + id, t: 'keeper', look: 'u:' + army[army.length - 1][0], name: 'Friends by the lamp', x: at[0], y: at[1], l: 0, army, text: w.text };
      World.touch(); Fog.reveal('you', at[0], at[1], 0, 2);
      this.news('Somebody has seen the lamp of {place} and waits there for you.', { place: G.objects[id].name }, 'quest');
      if (w.opens && G.objects[w.opens]) { delete G.objects[w.opens]; this.news(w.way, {}, 'quest'); }
    }
    this.tide(lit.length);
    for (const id in Z.camps) if (G.objects[id]) {
      // a lamp on the road, or nobody left by the fire: the camp packs up and the road is free
      if (S.burnt.includes(id) || lit.some((w) => Z.works[w].gate === Z.camps[id].gate)) { const o = G.objects[id]; this.leave(id); G.objects[id + '-left'] = { id: id + '-left', t: 'camp', x: o.x, y: o.y, l: 0 }; }
      else this.news('{place} has not packed up. It bars its road until somebody beats it.', { place: G.objects[id].name });
    }
    // what he has left in the country begins to move
    G.sides.regent.stock = { ...G.sides.regent.stock, ...Object.fromEntries(Object.entries(A.stock).map(([r, n]) => [r, Math.round(n * Economy.share())])) };
    for (const [x, y, r] of A.chart) Fog.reveal('regent', x, y, 0, r);
    for (const d of A.captains) {
      if (World.hero(d.who) || G.heroes.filter((h) => h.side === 'regent').length >= (MISSIONS[G.mission].regent.max || REGENT_CAPTAINS)) continue;
      const at = this.room([d.x, d.y]); if (!at) continue;
      G.regent.out = G.regent.out.filter((o) => o.who !== d.who);
      const h = Heroes.make(d.who, 'regent', at[0], at[1], 0, { level: d.level, army: d.army.map(([u, n]) => [u, Math.max(1, Math.round(n * DIFFICULTY[G.difficulty].guards))]) });
      G.heroes.push(h); Heroes.place(h, h.x, h.y); Heroes.morning(h, true);
    }
    this.look(); World.touch(); Fog.touch();
    GameEvents.emit('siegeBroken', { lit: lit.length });
  },
  // the turn of the tide: what the captains who were beaten and the camps that burnt cost his castles, and the days his clerks look for a form
  tide(lamps) {
    const S = G.siege, D = this.leaving();
    S.weak = {};
    for (const c of G.castles) if (c.side === 'regent' && D[c.id]) {
      S.weak[c.id] = D[c.id];
      for (const s of c.garrison) if (s) s.n = Math.max(1, Math.round(s.n * (1 - D[c.id] / 100)));
      this.news('Whoever was beaten before the gates has gone home, and friends with him: {place} has lost {n} of a hundred.', { place: c.name, n: D[c.id] }, 'quest');
    }
    S.calm = G.day + this.levers().tide.calm * lamps;
    if (lamps) this.news('He has no form for this. Until day {n} his castles neither build nor hire.', { n: S.calm }, 'quest');
  },
  // the first of his castles has fallen: the friends who came to the lamps carry the news to the other one, and some there do not wait for the end
  shaken(c) {
    const part = this.levers().tide.shaken * G.siege.helped.length;
    if (part) for (const k of G.castles) if (k.side === 'regent' && k !== c) {
      for (const s of k.garrison) if (s) s.n = Math.max(1, Math.round(s.n * (1 - part / 100)));
      this.news('{castle} is yours, and your friends are faster than his post coach with the news: {n} of a hundred have left {place}.', { castle: c.name, n: part, place: k.name }, 'quest');
    }
  },
  // { castle: % of its garrison that goes home when the ring breaks }, as things stand now
  leaving() {
    const Z = this.data(), T = this.levers().tide, out = {};
    for (const id in Z.camps) {
      const beaten = Z.attacks.filter((a) => a.camp === id && G.orders[a.id] && G.orders[a.id].out === 'met').length;
      for (const c of Z.camps[id].from || []) out[c] = Math.min(T.most, (out[c] || 0) + beaten * T.met + (G.siege.burnt.includes(id) ? T.burnt : 0));
    }
    return out;
  },
  // a camp goes, with its tents and its barrier
  leave(id) {
    const o = G.objects[id], b = this.data().camps[id].barrier;
    delete G.objects[id]; delete G.objects[b];
    for (const k in G.objects) { const t = G.objects[k]; if (t.t === 'tents' && Math.max(Math.abs(t.x - o.x), Math.abs(t.y - o.y)) <= 10) delete G.objects[k]; }
    World.touch(); Fog.touch();
  },

  // ── a gate and what can be done with it: one job a day ──
  // the price of a job, or null when there is nothing of the kind to do
  price(id, job) {
    const g = this.gate(id);
    if (job === 'mend') return g.worn || g.open ? SIEGE.mend : null;
    if (job === 'raise') return g.level < SIEGE.levelMost ? SIEGE.raise[g.level + 1] : null;
    if (job === 'call') return this.on() && G.siege.calls < SIEGE.calls ? SIEGE.call : null;
    if (job === 'snow') return this.on() && !g.snow ? {} : null;
    return null;
  },
  job(id, job) {
    const g = this.gate(id), cost = this.price(id, job), here = { screen: 'map', x: G.objects[id].x, y: G.objects[id].y };
    if (!cost) return { ok: false, why: 'There is nothing of that kind to do here.', params: {}, go: here };
    if (G.siege.job === G.day) return { ok: false, why: 'The masons do one job a day, and today they have done it.', params: {}, go: { screen: 'endDay' } };
    const short = Economy.short('you', cost); if (short) return Economy.refuse('you', short);
    if (job === 'call' && !SIEGE.callArmy.every(([u]) => Army.room(g.watch, u))) return { ok: false, why: 'The army is full: {n} stacks.', params: { n: ARMY_SLOTS }, go: here };
    let won = 0;
    if (job === 'snow') { won = this.later(id, SIEGE.snowDays); if (!won) return { ok: false, why: 'No captain waits beyond day {n}, not even for snowmen.', params: { n: this.last() }, go: here }; }
    Economy.pay('you', cost); G.siege.job = G.day;
    let say = '', params = { place: G.objects[id].name };
    if (job === 'mend') { g.worn = 0; g.open = false; say = 'The {place} is mended. It squeaks, but it squeaks shut.'; }
    if (job === 'raise') { g.level++; say = 'The wall by the {place} is a head higher: level {n}.'; params.n = g.level; }
    if (job === 'call') { G.siege.calls++; for (const [u, n] of SIEGE.callArmy) Army.add(g.watch, u, n); say = 'Neighbours with lamps and three rams from the brewery join the watch of the {place}.'; }
    if (job === 'snow') { g.snow = true; say = 'A row of snowmen looks down from the {place}. He will count them twice, and come a day later.'; }
    this.look();
    GameEvents.emit('built', { castle: null, id: job, side: 'you' });
    return { ok: true, say, params, got: { job } };
  },
  // ── what the screens and the players of the measurements ask ──
  // what he has announced, the nearest first; whoever is in the streets before all others
  storms() { return G.plans.filter((p) => (p.kind === 'storm' || p.kind === 'inside') && World.hero(p.hero)).sort((a, b) => (a.kind === 'inside' ? 0 : 1) - (b.kind === 'inside' ? 0 : 1) || a.due - b.due || a.id - b.id); },
  // how his storm would end if he came now, seen from the wall: 'easy' | 'fair' | 'hard' | 'hopeless'
  odds(p) {
    const h = World.hero(p.hero), c = p.kind === 'inside' && World.castle(p.target.castle), F = p.kind === 'inside' ? c && c.side === 'you' && Fights.setup(h, c) : this.fight(h, p);
    if (!F || !F.def || Army.isEmpty(F.def.army)) return 'hopeless';
    return { easy: 'hopeless', fair: 'hard', hard: 'fair', hopeless: 'easy' }[(F.say || { word: 'fair' }).word];
  },
  // the best thing for the masons today: { gate, job }, or null. First the gates he has announced a storm of, then whatever is broken, then the lowest wall
  advice() {
    if (!this.on() || G.siege.job === G.day) return null;
    const can = (gate, job) => { const k = this.price(gate, job); return k && !Economy.short('you', k) && (job !== 'call' || SIEGE.callArmy.every(([u]) => Army.room(this.gate(gate).watch, u))) && (job !== 'snow' || (this.storm(gate) && this.storm(gate).due < this.last())); };
    for (const p of this.storms()) {
      const gate = p.target.gate; if (!gate) continue;
      if (can(gate, 'mend')) return { gate, job: 'mend' };
      if (['hard', 'hopeless'].includes(this.odds(p))) for (const job of p.due <= G.day ? ['call', 'raise', 'snow'] : ['raise', 'call', 'snow']) if (can(gate, job)) return { gate, job };
    }
    const all = Object.keys(G.siege.gates).sort((a, b) => this.wall(a) - this.wall(b));
    for (const job of ['mend', 'raise']) for (const gate of all) if (can(gate, job)) return { gate, job };
    // no stone, no timber: neighbours when there is gold to spare, and snow is free
    for (const p of this.storms()) for (const job of ['call', 'snow']) if (p.target.gate && can(p.target.gate, job) && (job !== 'call' || Economy.stock('you').gold > SIEGE.call.gold * 3)) return { gate: p.target.gate, job };
    return null;
  },
  // troops between a hero and the watch
  move(h, id, how) {
    const g = this.gate(id), here = { screen: 'hero', hero: h.id };
    if (how === 'take') { const n = Army.count(g.watch); Army.merge(g.watch, h.army); const m = n - Army.count(g.watch); return m ? { ok: true, say: '{n} of the watch come along.', params: { n: m } } : { ok: false, why: 'The army is full: {n} stacks.', params: { n: ARMY_SLOTS }, go: here }; }
    let n = 0;
    for (const s of h.army) if (s) { const k = Math.floor(s.n / 2); if (k && Army.add(g.watch, s.u, k)) { s.n -= k; n += k; } }
    return n ? { ok: true, say: '{n} stay with the watch of the {place}.', params: { n, place: G.objects[id].name } } : { ok: false, why: 'Nobody can be spared here.', params: {}, go: here };
  }
};

// ── what a hero finds ──
Object.assign(Visits, {
  citygate(h, o, choice) {
    if (h.side !== 'you' || !Siege.gate(o.id)) return { ok: true, say: '', params: {} };
    if (choice === 'take' || choice === 'leave') return Siege.move(h, o.id, choice);
    if (choice) return Siege.job(o.id, choice);
    const g = Siege.gate(o.id), n = Army.count(g.watch), free = G.siege.job !== G.day, options = [], C = (k) => Siege.price(o.id, k) || {};
    const put = (id, name, params = {}) => options.push({ id, name, params, ok: true, cost: C(id) });
    if (free) {
      if (Siege.price(o.id, 'mend')) put('mend', 'Mend the gate: {timber} timber, {stone} stone', C('mend'));
      if (Siege.price(o.id, 'raise')) put('raise', 'Raise the wall to level {n}: {gold} gold, {stone} stone', { n: g.level + 1, gold: C('raise').gold, stone: C('raise').stone });
      if (Siege.price(o.id, 'call')) put('call', 'Call neighbours to the watch: {gold} gold', C('call'));
      if (Siege.price(o.id, 'snow')) put('snow', 'Put up snowmen: he comes a day later');
    }
    if (n) put('take', 'Take the watch along');
    if (h.army.some((s) => s && s.n > 1)) put('leave', 'Leave half of my troops here');
    const text = g.open ? 'The gate hangs open. The watch: {n}. The masons do one job a day in the whole city.' : g.worn ? 'The wall here is battered: level {wall} instead of {level}. The watch: {n}. The masons do one job a day in the whole city.' :
      free ? 'The wall here has level {level}. The watch: {n}. The masons do one job a day in the whole city.' : 'The wall here has level {level}. The watch: {n}. The masons have done their job for today.';
    return { ok: true, ask: { text, params: { n, level: g.level, wall: Siege.wall(o.id) }, options } };
  },
  work(h, o, choice) {
    const W = (Siege.data() || { works: {} }).works[o.id];
    if (!W) return { ok: true, say: '', params: {} };
    if (h.side !== 'you') { if (o.owner === 'you') Siege.dark(o, h); o.owner = 'regent'; return { ok: true, say: '', params: {} }; }
    if (o.state === 'down') return { ok: true, say: 'It is a barricade now, and a good one. Nobody will grind, saw or pump here before spring.', params: {} };
    if (o.owner === 'you') {
      if (!Siege.on()) return { ok: true, say: W.says, params: {} };
      if (choice === 'pull') {
        const n = Siege.later(W.gate, SIEGE.pullDays); if (!n) return { ok: false, why: 'It would win no time: he will not wait beyond day {n}.', params: { n: Siege.last() }, go: { screen: 'map', x: o.x, y: o.y } };
        delete o.owner; o.state = 'down'; G.siege.pulled.push(o.id); Fog.touch(); World.touch();
        return { ok: true, say: '{place} lies across the road now. The captain of the {gate} comes {n} day later.|{place} lies across the road now. The captain of the {gate} comes {n} days later.', params: { place: o.name, gate: G.objects[W.gate].name, n } };
      }
      return { ok: true, ask: { text: W.says, params: {}, options: [{ id: 'pull', name: 'Pull it down across the road: he comes {n} days later', params: { n: SIEGE.pullDays }, ok: true }] } };
    }
    if (choice === 'light') {
      const short = Economy.short('you', SIEGE.relight); if (short) return Economy.refuse('you', short);
      Economy.pay('you', SIEGE.relight); o.owner = 'you'; Fog.touch(); GameEvents.emit('captured', { id: o.id, t: o.t, side: 'you', from: 'regent' });
      return { ok: true, say: 'The lamp of {place} burns again.', params: { place: o.name } };
    }
    return { ok: true, ask: { text: 'He has put out the lamp and gone through the drawers. With {timber} timber it can work again.', params: { ...SIEGE.relight }, options: [{ id: 'light', name: 'Light it again: {timber} timber', params: { ...SIEGE.relight }, ok: true }] } };
  },
  // the reserve is beaten (or was never there): the camp is the hero's
  siegecamp(h, o) {
    if (h.side !== 'you' || !G.siege) return { ok: true, say: '', params: {} };
    if (G.siege.burnt.includes(o.id)) return { ok: true, say: 'Cold ashes, and a list of things that are missing.', params: {} };
    G.siege.burnt.push(o.id); Economy.give('you', SIEGE.loot);
    const K = Siege.data().camps[o.id], params = { gold: SIEGE.loot.gold, timber: SIEGE.loot.timber, gate: G.objects[K.gate].name };
    if (!Siege.on()) { Siege.leave(o.id); return { ok: true, say: 'The camp is yours: {gold} gold and {timber} timber. The road it barred is open.', params, got: SIEGE.loot }; }
    Siege.later(K.gate, SIEGE.burnDays); Siege.look();
    return { ok: true, say: 'His stores burn, and it is warm for the first time: {gold} gold and {timber} timber. The next captain at the {gate} comes a day later, and those after him bring a third less.', params, got: SIEGE.loot };
  },
  snowmen(h, o) {
    o.by = o.by || [];
    if (h.side !== 'you' || o.by.includes('you')) return { ok: true, say: 'They stand at attention. One of them has your hat.', params: {} };
    o.by.push('you');
    const n = Heroes.gainXp(h, 900);
    return { ok: true, say: 'You inspect the regiment. Its general wants a coal button; his men want nothing at all. It is the best run army of this winter: +{n} experience.', params: { n }, got: { xp: n } };
  }
});

// ── the hooks ──
(() => {
  // friends by a lamp never turn round because the army is full: whoever finds no place in it goes to the castle and waits there
  const { keeper } = Visits;
  Visits.keeper = function (h, o) {
    const r = keeper.call(this, h, o); if (r.ok || h.side !== 'you' || !String(o.id).startsWith('guest-')) return r;
    const army = deepCopy(h.army), rest = o.army.filter(([u, n]) => !Army.add(army, u, n)), home = (k) => { const g = deepCopy(k.garrison); return rest.every(([u, n]) => Army.add(g, u, n)) ? g : null; }, c = G.castles.find((k) => k.side === 'you' && home(k));
    if (!c) return r;
    h.army = army; c.garrison = home(c); Fights.removeThing(o); GameEvents.emit('quest', { id: o.id, done: true });
    return { ok: true, say: 'Your army is full, so {n} of them go to {place} and wait there for you.', params: { n: rest.reduce((m, [, n]) => m + n, 0), place: c.name }, got: Object.fromEntries(o.army) };
  };
  const { captain, lost } = Orders, { words, daySteps, homePart, castle } = Regent, { finish } = Fights, { income } = Economy, { capture } = Castles, mine = (p) => p && (p.kind === 'storm' || p.kind === 'inside');

  Orders.captain = function* (h, p) { if (mine(p)) return yield* Siege.evening(h, p); return yield* captain.call(Orders, h, p); };
  Orders.lost = function (h) { const p = Regent.plan(h); if (mine(p)) { G.orders[p.order].out = p.near && p.kind === 'storm' ? 'held' : 'met'; return; } return lost.call(Orders, h); };
  Regent.words = function (p) {
    if (!mine(p)) return words.call(Regent, p);
    const h = World.hero(p.hero), days = Math.max(0, p.due - G.day), n = h ? Army.count(h.army) : 0, word = GUARD_WORDS.find(([to]) => n <= to)[1], c = p.target.castle && World.castle(p.target.castle);
    return { text: p.kind === 'inside' ? '{name} is in the streets and goes for {place} this evening.' : days < 1 ? '{name} storms the {place} this evening with {word}.' : '{name} will storm the {place} in {days} day with {word}.|{name} will storm the {place} in {days} days with {word}.',
      params: { name: h ? Heroes.name(h) : '', place: c ? c.name : G.objects[p.target.gate].name, word, days }, days };
  };
  // after the ring is broken he sits behind his walls: most of his people stay in his castles
  Regent.homePart = function () { return G.siege && Siege.data() ? Siege.levers().homePart[G.difficulty] : homePart.call(this); };
  // while the ring stands nobody else of his moves: everything he has is here
  Regent.daySteps = function* () {
    if (!Siege.on()) return yield* daySteps.call(Regent);
    this.look();
    yield { t: 'castles' };
    for (const h of G.heroes.filter((o) => o.side === 'regent' && mine(this.plan(o))).sort((a, b) => this.plan(a).due - this.plan(b).due || this.plan(a).id - this.plan(b).id)) { if (World.hero(h.id)) yield* this.captain(h); if (G.over) return; }
  };
  Castles.capture = function (c, side, ...rest) { const first = side === 'you' && G.siege && G.siege.broke && !G.siege.shaken, r = capture.call(this, c, side, ...rest); if (first) { G.siege.shaken = G.day; Siege.shaken(c); } return r; };
  // for some days after it his clerks look for the right form, and his castles do nothing
  Regent.castle = function (c) { if (!(G.siege && G.day < G.siege.calm)) castle.call(this, c); };
  Fights.finish = function (F, R) { return F.kind === 'gate' ? Siege.finish(F, R) : finish.call(Fights, F, R); };
  Economy.income = function (side) {
    const r = income.call(Economy, side), Z = side === 'you' && G.siege && Siege.data();
    if (Z) for (const id in Z.works) if (Z.works[id].day && Siege.lit(id)) for (const res in Z.works[id].day) { const n = Z.works[id].day[res]; r.from.push({ kind: 'work', id, res, n }); r.total[res] = (r.total[res] || 0) + n; }
    return r;
  };
})();
