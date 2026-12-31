'use strict';

// Starglass — the treaty with the Rootfolk (numbers and lines: data/treaty.js). Groves stand, are cut or grow again; how many stand
// decides what the Rootfolk give. Nothing comes as a surprise: every change is told with the number before and after and with what
// opens or closes, and a grove falls only some days after the Regent's notice was hung on it.
//   A grove = { t:'grove', name, look, state:'stands'|'felled'|'young', falls?: the day of the axes, ripe?: the day it counts again,
//     owner?: 'you' (it looks out for you), guard?: your watch, by?: ['regent'] = he has no business here (his captains read it) }
//   Treaty.state() → what a screen shows · forecast(±1) → what a change would open or close · open(stepId)
//   Treaty.visit, council, way: called by Visits · morning(): once a day by Turn · start(): a new game
// The state lives in G.treaty { greeted, bands, cut, next: the day of his next paper } and in the groves; a mission without groves has no G.treaty.

const Treaty = {
  start() {
    const M = MISSIONS[G.mission], chart = (M.regent && M.regent.chart) || [];
    // what the Regent's surveyors have drawn already: he knows his own road
    for (const [x, y, r] of chart) Fog.reveal('regent', x, y, 0, r);
    if (!this.groves().length) return;
    G.treaty = { greeted: {}, bands: {}, cut: { you: 0, regent: 0 }, next: TREATY.first[G.difficulty] };
    for (const o of this.groves()) { o.state = o.state || 'stands'; if (o.state !== 'stands') o.by = ['regent']; }
  },
  on() { return !!(G && G.treaty); },
  groves() { return Object.values(G.objects).filter((o) => o.t === 'grove'); },
  count() { return this.groves().filter((o) => o.state === 'stands').length; },
  open(id) { const s = TREATY.steps.find((q) => q.id === id); return this.on() && !!s && this.count() >= s.at; },
  // ── the soldiers who stay ── every Monday new soldiers walk to the castles of the Regent; each standing grove beside a castle keeps
  // TREATY.keeps of them. So a grove matters most beside the castle the player means to take, and nothing any more when it is taken
  // the castle of the Regent beside a grove; null when it has none, or when it is not his any more
  castle(o) { const B = MISSIONS[G.mission].beside || {}, id = Object.keys(B).find((k) => B[k].groves.includes(o.id)), c = id && World.castle(id); return c && c.side === 'regent' ? c : null; },
  // the part of the new soldiers of a castle that does not come, 0 … 1
  kept(c) {
    const B = c.side === 'regent' && this.on() && (MISSIONS[G.mission].beside || {})[c.id];
    return B ? Math.min(1, TREATY.keeps * B.groves.filter((id) => G.objects[id] && G.objects[id].state === 'stands').length) : 0;
  },
  // what a grove does (or would do, planted again) to the castle beside it, and what its fall does, in words: { holds, frees } or null
  words(o) { const c = this.castle(o); return c && MISSIONS[G.mission].beside[c.id]; },
  // Monday: the player hears how many stayed
  monday() {
    for (const c of G.castles) {
      let n = 0;
      if (this.kept(c)) for (let t = 1; t <= 7; t++) if (c.built['home' + t]) n += Castles.growth(c, t, true) - Castles.growth(c, t);
      if (n) Turn.news('{n} new soldier of {castle} has stayed in the groves this week, and took off the cap.|{n} new soldiers of {castle} have stayed in the groves this week, and took off their caps.', { n, castle: c.name }, 'treaty');
    }
  },
  // what n more (or fewer) standing groves would change: { from, to, all, gives:[steps], loses:[steps], line: the first of them in words }
  forecast(n) {
    const from = this.count(), to = from + n, all = this.groves().length;
    const gives = TREATY.steps.filter((s) => s.at > from && s.at <= to), loses = TREATY.steps.filter((s) => s.at <= from && s.at > to);
    return { from, to, all, gives, loses, line: gives.length ? gives[0].gives : loses.length ? loses[loses.length - 1].loses : 'Nothing else changes yet.' };
  },
  // everything a screen needs: the groves with their dangers, the steps, the next one
  state() {
    const n = this.count(), plans = G.plans.filter((p) => p.known);
    return {
      standing: n, all: this.groves().length, cut: { ...G.treaty.cut },
      steps: TREATY.steps.map((s) => ({ id: s.id, at: s.at, name: s.name, open: n >= s.at, text: n >= s.at ? s.loses : s.gives, gives: s.gives, loses: s.loses })),
      next: TREATY.steps.find((s) => s.at > n) || null,
      bands: Object.keys(TREATY.bands).filter((b) => !G.treaty.bands[b] && this.open(b)),
      // only what the player may know: a grove he has never seen has no name yet
      groves: this.groves().map((o) => (Fog.knows('you', o) ? { id: o.id, x: o.x, y: o.y, name: o.name, look: o.look, castle: (this.castle(o) || {}).id || null, holds: (this.words(o) || {}).holds || '', state: o.state, known: true, yours: o.owner === 'you', watch: o.owner === 'you' && !!o.guard && !Army.isEmpty(o.guard),
        fallsIn: o.falls ? Math.max(0, o.falls - G.day) : null, ripeIn: o.ripe ? Math.max(0, o.ripe - G.day) : null, plan: (plans.find((p) => p.target.obj === o.id) || {}).id || null } : { id: o.id, known: false, state: o.state, fallsIn: o.falls ? Math.max(0, o.falls - G.day) : null }))
    };
  },

  // ── changes ──
  // sets the state of a grove and tells what it means: always the count before and after
  change(o, state, text, side) {
    const before = this.count();
    o.state = state;
    delete o.falls;
    if (state === 'felled') { o.by = ['regent']; o.guard = null; o.owner = null; G.treaty.cut[side]++; }
    const n = this.count();
    World.touch(); Fog.touch();
    Turn.news(text, { place: o.name, from: before, to: n, all: this.groves().length }, 'treaty');
    const W = this.words(o);
    if (W) Turn.news(state === 'stands' ? W.holds : W.frees, {}, 'treaty');
    const moved = TREATY.steps.filter((s) => (s.at <= before) !== (s.at <= n));
    for (const s of moved) Turn.news(n >= s.at ? s.gives : s.loses, {}, 'treaty');
    GameEvents.emit('treaty', { id: o.id, state, from: before, to: n, steps: moved.map((s) => s.id) });
  },
  // the Regent's paper on a grove: from now on the axes have a date. The Rootfolk show the place, seen or not: who is asked to help must
  // be able to find it. `tonight`: hung while the day ends, so in the morning, when it is read, one day less is left
  notice(o, tonight) {
    if (o.state !== 'stands' || o.falls) return;
    o.falls = G.day + TREATY.notice[G.difficulty];
    o.by = ['regent'];
    G.treaty.next = G.day + TREATY.pace[G.difficulty];
    Fog.touch(); Fog.reveal('you', o.x, o.y, o.l, TREATY.shown);
    Turn.news('The Regent wants to cut {place}. His paper hangs there for {n} more day. Go there and take it down.|The Regent wants to cut {place}. His paper hangs there for {n} more days. Go there and take it down.', { place: o.name, n: Math.max(1, TREATY.notice[G.difficulty] - (tonight ? 1 : 0)) }, 'treaty');
    GameEvents.emit('treaty', { id: o.id, state: 'notice' });
  },
  watched(o) { return o.owner === 'you' && !!o.guard && !Army.isEmpty(o.guard); },
  // a notice on a watched grove cannot be hung; near the player's castles the Regent waits for his first attack day
  // may his captains hang a paper here today: one grove at a time, with days between (asked by sim/regent.js)
  marked(o) { return this.on() && G.day >= G.treaty.next && !this.safe(o); },
  safe(o) { return o.state !== 'stands' || !!o.falls || this.watched(o) || (o.calm || 0) > G.day || Regent.tooEarly(o); },

  morning() {
    if (!this.on()) return;
    if ((G.day - 1) % WEEK === 0) this.monday();
    for (const o of this.groves()) {
      if (o.state === 'young' && G.day >= o.ripe) { delete o.ripe; delete o.by; this.change(o, 'stands', 'The saplings of {place} have grown. Groves: {from} → {to} of {all}.'); }
      if (o.falls && G.day >= o.falls) { this.change(o, 'felled', 'The Regent has cut {place}. Groves: {from} → {to} of {all}. You can plant it again.', 'regent'); Economy.give('regent', { timber: TREATY.timber.regent }); }
      if (o.calm && G.day >= o.calm) { delete o.calm; if (o.state === 'stands' && !o.falls) delete o.by; }
      if (o.falls && o.falls - G.day === 1) Turn.news('Tomorrow the axes come to {place}.', { place: o.name }, 'treaty');
      // a captain who has camped beside it has had the time to hang up a paper
      if (this.marked(o) && G.heroes.some((h) => h.side === 'regent' && h.l === o.l && Math.max(Math.abs(h.x - o.x), Math.abs(h.y - o.y)) <= TREATY.passing)) this.notice(o);
    }
    this.survey();
    // the wood hears where boots are going: a plan against a grove is told as soon as it is made
    for (const p of G.plans) if (!p.known && p.target.obj && G.objects[p.target.obj] && G.objects[p.target.obj].t === 'grove') {
      p.known = true;
      const h = World.hero(p.hero), days = Math.max(1, p.due - G.day);
      if (h) Turn.news('The wood hears boots: {name} is on the way to {place}, {n} days.', { name: Heroes.name(h), place: G.objects[p.target.obj].name, n: days }, 'treaty');
    }
  },

  // no captain has found the time: his surveyors go round the standing groves, one after the other in the order of the map, so that a wood
  // nobody looks after falls piece by piece. Where a watch stands they turn round, and that grove has had its turn
  survey() {
    const T = G.treaty, all = this.groves(), n = all.length;
    if (G.day < T.next + TREATY.late[G.difficulty] || all.some((o) => o.falls) || G.plans.some((p) => p.kind === 'fell')) return;
    for (let k = 0; k < n; k++) {
      const i = ((T.round || 0) + k) % n, o = all[i];
      if (o.state !== 'stands' || (!this.watched(o) && !this.marked(o))) continue;
      T.round = i + 1;
      if (!this.watched(o)) return this.notice(o);
      T.next = G.day + TREATY.pace[G.difficulty];
      Turn.news('The Regent\'s surveyors came to {place} with a paper. Your watch sent them home.', { place: o.name }, 'treaty');
      return;
    }
  },

  // ── a hero at a grove ──
  visit(h, o, choice) {
    if (h.side === 'regent') {
      if (this.marked(o)) this.notice(o, true);
      o.by = ['regent'];
      return { ok: true, say: '', params: {} };
    }
    if (o.state === 'felled') return this.replant(h, o, choice);
    if (o.state === 'young') return { ok: true, say: 'Saplings in rows, each with a scarf. In {n} day {place} is a grove again.|Saplings in rows, each with a scarf. In {n} days {place} is a grove again.', params: { place: o.name, n: Math.max(1, o.ripe - G.day) } };
    const C = String(choice === undefined ? '' : choice), loss = this.forecast(-1), W = this.words(o), line = W ? W.frees : loss.line;
    if (C === 'tear') { delete o.falls; o.calm = G.day + TREATY.calm; const xp = this.greet(h, o); return { ok: true, say: 'The paper burns well. {place} is saved, and for {n} days the Regent leaves it alone.', params: { place: o.name, n: TREATY.calm }, got: { grove: o.id, xp }, ...this.learnt(xp) }; }
    if (C === 'greet') { const xp = this.greet(h, o); return { ok: true, say: 'The trees lean a little nearer. Now you always see what happens round {place}.', params: { place: o.name }, got: { grove: o.id, xp }, ...this.learnt(xp) }; }
    if (C.startsWith('watch')) return this.watch(h, o, +C.slice(5));
    if (C === 'back') return this.unwatch(h, o);
    if (C === 'post') return { ok: true, ask: { text: 'Who stays in {place} as a watch? While they stand here, the Regent hangs no paper. You can take them back here later.', params: { place: o.name }, options: h.army.map((s, i) => ({ s, i, n: this.part(h, i) })).filter((q) => q.n).map((q) => ({ id: 'watch' + q.i, name: '{n} × {name}', params: { n: q.n, name: UNITS[q.s.u].name }, ok: true })) } };
    if (C === 'cut') return { ok: true, ask: { text: 'Cut {place}? Standing groves: {from} → {to} of {all}. {line} Your axes take it down today.', params: { place: o.name, from: loss.from, to: loss.to, all: loss.all, line }, options: [{ id: 'axe', name: 'Cut it: +{n} timber', params: { n: TREATY.timber.you }, ok: true }] } };
    if (C === 'axe') {
      if (this.watched(o)) return this.busy(h, o);
      this.change(o, 'felled', 'You have cut {place}. Groves: {from} → {to} of {all}.', 'you');
      Economy.give('you', { timber: TREATY.timber.you });
      return { ok: true, say: '+{n} timber. It is very quiet here now.', params: { n: TREATY.timber.you }, got: { timber: TREATY.timber.you } };
    }
    const options = [], put = (id, name, params = {}) => options.push({ id, name, params, ok: true });
    if (o.falls) put('tear', 'Take the notice down');
    else if (o.owner !== 'you') put('greet', 'Greet the grove');
    if (this.watched(o)) put('back', 'Call the watch back');
    else if (h.army.some((s, i) => this.part(h, i))) put('post', 'Leave a watch');
    if (!this.watched(o)) put('cut', 'Cut it for {n} timber', { n: TREATY.timber.you });
    // first what the grove gives; what its loss would cost is said only where it is in danger: under a paper and before the axe
    if (o.falls) return { ok: true, ask: { text: 'The Regent wants to cut {place}: the axes come in {n} day. Take his paper down! If the grove falls: {line}|The Regent wants to cut {place}: the axes come in {n} days. Take his paper down! If the grove falls: {line}', params: { place: o.name, n: Math.max(1, o.falls - G.day), line }, options } };
    if (this.watched(o)) return { ok: true, ask: { text: 'Your watch stands in {place}. The Regent cannot hang a paper here.', params: { place: o.name }, options } };
    if (W && o.owner === 'you') return { ok: true, ask: { text: '{place} is your friend. {holds} Leave a watch, and the Regent cannot hang a paper here.', params: { place: o.name, holds: W.holds }, options } };
    if (W) return { ok: true, ask: { text: '{place} is a grove of the Rootfolk. {holds} Greet it: you get experience, and from then on you always see what happens round it.', params: { place: o.name, holds: W.holds }, options } };
    if (o.owner === 'you') return { ok: true, ask: { text: '{place} is your friend: you always see what happens round it. Leave a watch, and the Regent cannot hang a paper here.', params: { place: o.name }, options } };
    return { ok: true, ask: { text: '{place} is a grove of the Rootfolk. Greet it: you get experience, and from then on you always see what happens round it.', params: { place: o.name }, options } };
  },
  busy(h, o) { return { ok: false, why: 'Your own watch stands in the way. Call it back first.', params: {}, go: { screen: 'map', x: o.x, y: o.y } }; },
  greet(h, o) {
    o.owner = 'you';
    Fog.touch();
    if (G.treaty.greeted[o.id]) return 0;
    G.treaty.greeted[o.id] = true;
    return Heroes.gainXp(h, TREATY.greeting);
  },
  learnt: (xp) => (xp ? { also: { say: '+{n} experience.', params: { n: xp } } } : {}),
  // how many of a stack can stay as a watch: a part of it, and never the whole army
  part(h, i) { const s = h.army[i]; return s ? Math.min(Math.ceil(s.n * TREATY.watchPart), Army.count(h.army) - 1) : 0; },
  watch(h, o, i) {
    const n = this.part(h, i), s = h.army[i];
    if (!n) return { ok: false, why: 'The last creature stays with its hero.', params: {}, go: { screen: 'hero', hero: h.id } };
    if (o.falls) { delete o.falls; o.calm = G.day + TREATY.calm; }
    this.greet(h, o);
    o.guard = [{ u: s.u, n }];
    s.n -= n; if (!s.n) h.army[i] = null;
    Fog.touch(); World.touch();
    return { ok: true, say: '{n} × {name} stay in {place} as your watch. The Regent cannot hang a paper there now.', params: { n, name: UNITS[s.u].name, place: o.name }, got: { grove: o.id } };
  },
  unwatch(h, o) {
    const s = (o.guard || []).find(Boolean);
    if (!s) return { ok: false, why: 'Nobody keeps watch here.', params: {}, go: { screen: 'map', x: o.x, y: o.y } };
    if (!Army.add(h.army, s.u, s.n)) return { ok: false, why: 'The army is full: {n} stacks.', params: { n: ARMY_SLOTS }, go: { screen: 'hero', hero: h.id } };
    o.guard = null;
    return { ok: true, say: 'Back with you: {n} × {name}.', params: { n: s.n, name: UNITS[s.u].name }, got: { [s.u]: s.n } };
  },
  replant(h, o, choice) {
    const F = this.forecast(1), price = { gold: TREATY.plant.gold };
    if (choice !== 'plant') return { ok: true, ask: { text: 'Only stumps are left of {place}. Plant new trees, and in {days} days it is a grove again. Groves: {from} → {to} of {all}. Then: {line}', params: { place: o.name, days: TREATY.grow, from: F.from, to: F.to, all: F.all, line: (this.words(o) || {}).holds || F.line }, options: [{ id: 'plant', name: 'Plant again for {n} gold', params: { n: price.gold }, ok: true }] } };
    const short = Economy.short('you', price);
    if (short) return Economy.refuse('you', short);
    Economy.pay('you', price);
    o.state = 'young'; o.ripe = G.day + TREATY.grow; o.owner = 'you'; o.by = ['regent'];
    Fog.touch();
    GameEvents.emit('treaty', { id: o.id, state: 'young' });
    return { ok: true, say: 'Planted! In {n} days {place} is a grove again. The Regent does not touch saplings.', params: { place: o.name, n: TREATY.grow }, got: { grove: o.id } };
  },

  // ── the Moot, the homes and the root ways ──
  // the council in the hollow stump: how the treaty stands, and the bands that wait here
  council(h, o, choice) {
    if (h.side !== 'you') return { ok: true, say: '', params: {} };
    const S = this.state(), band = S.bands.find((b) => choice === b);
    if (choice === 'go') return { ok: true, say: '', params: {} };
    if (band) {
      const army = deepCopy(h.army);
      if (!TREATY.bands[band].every(([u, n]) => Army.add(army, u, n))) return { ok: false, why: 'The band needs {n} free places in the army.', params: { n: TREATY.bands[band].length }, go: { screen: 'hero', hero: h.id } };
      h.army = army;
      G.treaty.bands[band] = G.day;
      GameEvents.emit('quest', { id: 'band-' + band, done: true });
      return { ok: true, say: 'The drum of the Moot is beaten once. The band marches with you.', params: {}, got: Object.fromEntries(TREATY.bands[band]) };
    }
    const last = TREATY.steps.filter((s) => s.at <= S.standing).pop(), options = S.bands.map((b) => { const B = TREATY.bands[b]; return B.length > 1 ? { id: b, name: 'Take the band along: {n} × {a}, {m} × {b}', params: { n: B[0][1], a: UNITS[B[0][0]].name, m: B[1][1], b: UNITS[B[1][0]].name }, ok: true } : { id: b, name: 'Take the band along: {n} × {a}', params: { n: B[0][1], a: UNITS[B[0][0]].name }, ok: true }; });
    if (!options.length) options.push({ id: 'go', name: 'Back to the road', params: {}, ok: true });
    return { ok: true, ask: { text: S.next ? 'The Rootfolk count their groves here. Now {n} of {all} stand. {now} When {at} stand: {next}' : 'The Rootfolk count their groves here. All {all} stand! {now}',
      params: { n: S.standing, all: S.all, now: last ? last.gives : 'The Rootfolk keep their doors shut.', at: S.next ? S.next.at : 0, next: S.next ? S.next.gives : '' }, options } };
  },
  // a home or a way that wants a step of the treaty: null, or the refusal
  refuse(o) {
    const s = o.pact && TREATY.steps.find((q) => q.id === o.pact);
    if (!s || this.open(s.id)) return null;
    return { ok: false, why: 'The Rootfolk open this when {at} groves stand. Now: {n}.', params: { at: s.at, n: this.count() }, go: { screen: 'map', x: o.x, y: o.y } };
  },
  price(o) { return o.pact && this.open('whole') ? TREATY.wholePrice : 1; },
  // in at one root way, out at its other end
  way(h, o, choice) {
    if (h.side !== 'you') return { ok: true, say: '', params: {} };
    const no = this.refuse(o), end = G.objects[o.to];
    if (no) return no;
    if (!end) return { ok: false, why: 'This way ends in a cellar full of acorns.', params: {}, go: { screen: 'map', x: o.x, y: o.y } };
    if (choice !== 'in') return { ok: true, ask: { text: 'A stair between the roots, and a warm draught. It comes out at: {place}. The walk takes {n} oil.', params: { place: end.name, n: TREATY.wayOil }, options: [{ id: 'in', name: 'Go down', params: {}, ok: true }] } };
    if (h.oil < TREATY.wayOil) return { ok: false, why: 'The walk takes {n} oil. A new day brings more.', params: { n: TREATY.wayOil }, go: { screen: 'hero', hero: h.id } };
    if (World.heroAt(end.x, end.y, end.l)) return { ok: false, why: 'Somebody stands on the lid at the other end.', params: {}, go: { screen: 'map', x: end.x, y: end.y } };
    h.oil -= TREATY.wayOil;
    h.path = null; h.l = end.l;
    Heroes.place(h, end.x, end.y);
    Fog.step(h); Fog.touch('you');
    GameEvents.emit('moved', { hero: h.id, x: h.x, y: h.y, l: h.l });
    return { ok: true, say: 'Out again, with earth in the collar: {place}.', params: { place: end.name }, got: { way: end.id } };
  }
};
