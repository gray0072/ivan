'use strict';

// Starglass — a city under siege on the screens (session 5b): the panel over the map (who comes next, to which gate, how it would go, the lamps, the
// masons), the window of the city (`city`: the three gates, the lamps outside the walls), the window of a gate (`gate`: the four jobs of the masons
// and the troops of a hero who stands there), the question at an outer work, the evening of a storm, the last morning (`relief`), the marks on the
// map and on the small map. The rules are sim/siege.js. A mission without a siege never comes past the first line of anything here.
//   SiegePanel.html(), fold() → like TreatyPanel (ui/treaty.js), in the same place of ui/hud.js
//   UiSiege.what(o) → a line about a thing of the siege · ask(a, text) → HTML for the window visit · evening(list) → the warnings before the night
//   dawn(news) → opens the window of the last morning, → the news that are left · title(F, defend), at(F), after(F, R) → the words of a storm (ui/fights.js)
//   SiegeMarks.draw(ctx, l, v, t), mini(c, ox, oy, k, sees) → for render/mapview.js

const UiSiege = {
  ICON: { mend: 'build', raise: 'above', call: 'hire', snow: 'frost' },
  // the four jobs: the name, and what comes of it
  JOB: {
    mend: ['Mend the gate', 'The gate shuts again, and the wall is as high as before.'],
    raise: ['Raise the wall', 'Level {n}. He has to break it before he comes in.'],
    call: ['Call neighbours', '{a} lamplighters and {b} clockwork rams for the watch.'],
    snow: ['Put up snowmen', 'He counts them twice and comes a day later.']
  },
  now: () => typeof G !== 'undefined' && !!G && Siege.on(),
  odds: (word) => '<span class="odds ' + word + '">' + esc(tr(UiThing.ODDS[word])) + '</span>',
  when: (n) => (n < 1 ? tr('this evening') : n === 1 ? tr('tomorrow evening') : tr('in {n} days', { n })),
  gateName: (id) => tr(G.objects[id].name),
  // a wall as four stones: how high it is, and what is broken of it
  wall(id) { const g = Siege.gate(id); return '<span class="stones" role="img" aria-label="' + esc(tr('Wall: {n} of {all}', { n: Siege.wall(id), all: g.level })) + '">' + Array.from({ length: SIEGE.levelMost }, (_, i) => '<i class="' + (i < Siege.wall(id) ? 'up' : i < g.level ? 'worn' : '') + '"></i>').join('') + '</span>'; },
  // the storm that is announced for a gate, in a line
  coming(p) { const h = World.hero(p.hero); return tr(p.kind === 'inside' ? '{name} is in the streets and goes for the castle {when}.' : '{name} comes {when}.', { name: UiParts.name(h), when: this.when(p.due - G.day) }); },
  jobText(gate, job) { const g = Siege.gate(gate), n = (u) => SIEGE.callArmy.find((k) => k[0] === u)[1]; return tr(this.JOB[job][1], { n: g.level + 1, a: n('lamplighter'), b: n('clockworkRam') }); },
  work(gate, job) {
    const r = Siege.job(gate, job);
    this.tell(r); return r;
  },
  // what has come of it stands in the foot of the window, where nothing is covered; only a refusal is a message
  note: '',
  tell(r) { if (r.ok) { this.note = UiParts.say(r); Play.sync(); } else UI.toast(UiParts.say(r), 'no'); },
  foot(html) { const n = this.note; return '<div class="foot">' + (n ? '<p class="note" role="status">' + UiParts.icon('tick') + '<span>' + esc(n) + '</span></p>' : '') + html + '</div>'; },
  // the masons' day in one strip: what they would do, one button, and the way to all else
  masons() {
    if (G.siege.job === G.day) return '<div class="best done">' + UiParts.icon('tick') + '<p><b>' + esc(tr('The masons have done their job for today.')) + '</b></p></div>';
    const A = SiegePanel.advice();
    if (!A) return '<div class="best"><p><b>' + esc(tr('The masons are free today.')) + '</b><small>' + esc(this.lacks()) + '</small></p></div>';
    return '<div class="best"><p><b>' + esc(tr('The masons: {job}, {place}', { job: tr(this.JOB[A.job][0]), place: this.gateName(A.gate) })) + '</b><small>' + esc(this.jobText(A.gate, A.job)) + '</small></p>' + UiParts.btn(esc(tr('Do it')) + ' ' + this.price(A.gate, A.job), 'job', { data: { gate: A.gate, job: A.job }, cls: 'main', spend: true }) + '</div>';
  },
  // nothing can be paid: what is missing for the job that costs least at the gate of the next storm
  lacks() {
    const p = Siege.storms().find((q) => q.target.gate), gate = p ? p.target.gate : Object.keys(G.siege.gates).sort((a, b) => Siege.wall(a) - Siege.wall(b))[0];
    const job = ['mend', 'call', 'raise'].find((j) => { const k = Siege.price(gate, j); return k && Economy.short('you', k); });
    return job ? tr(this.JOB[job][0]) + ', ' + this.gateName(gate) + '. ' + UiParts.say(Economy.refuse('you', Economy.short('you', Siege.price(gate, job)))) : tr('There is nothing they can do with what is in your stores.');
  },
  // what the masons' job of today costs, while it is still to be done: the castle does not advise to spend it (ui/castle.js)
  reserve() { const A = this.now() ? SiegePanel.advice() : null; return (A && Siege.price(A.gate, A.job)) || {}; },
  price(gate, job) { const k = Siege.price(gate, job); return k && Object.keys(k).length ? UiParts.cost(k) : ''; },

  // ── a line about a thing ──
  what(o) {
    if (o.t === 'keeper' && String(o.id).startsWith('guest-')) return tr('They have seen your lamp and want to come along.');
    if (o.t === 'citygate') {
      if (!G.siege) return null;
      if (!this.now()) return tr('The gate is open to friends again.');
      const p = Siege.storm(o.id), g = Siege.gate(o.id), n = Army.count(g.watch);
      return (g.open ? tr('The gate hangs open.') : tr('Wall {wall}, watch {n}.', { wall: Siege.wall(o.id), n })) + (p ? ' ' + this.coming(p) : ' ' + tr('Nobody has announced a storm here.'));
    }
    if (o.t === 'work') {
      const W = Siege.data() && Siege.data().works[o.id]; if (!W) return null;
      return o.state === 'down' ? tr('A barricade now. It stays one.') : o.owner === 'you' ? tr(W.short) : tr('Its lamp is out. Light it again.');
    }
    if (o.t === 'siegecamp') return G.siege && G.siege.burnt.includes(o.id) ? tr('Cold ashes.') : null;
    const L = { barrier: 'He has closed the road. It opens when the ring breaks.', barrierV: 'He has closed the road. It opens when the ring breaks.', snowmen: 'A regiment made of snow. It wants to be inspected.', house: 'People of the town live here.', rampart: 'The wall of the city.', tents: 'Tents of the Regent, all in line.' };
    return L[o.t] ? tr(L[o.t]) : null;
  },
  // an outer work: while its lamp burns nothing has to be done, and pulling it down never looks like the thing to do
  ask(a, text) {
    const o = G.objects[a.thing], k = a.ask.options[0], pull = k.id === 'pull', p = Siege.storm(Siege.data().works[o.id].gate);
    const label = esc(tr(k.name, UiParts.trParams(k.params)));
    return '<div class="unitcard speak">' + UiParts.thing(a.thing, 124, 118) + '<div>' + text + (pull && p ? '<p class="muted">' + esc(tr('On this road: {what}', { what: this.coming(p) })) + '</p>' : '') + '</div></div>' +
      '<div class="foot">' + (pull ? UiParts.btn(label, 'pick', { id: 'pull', cls: 'axe', spend: true }) + UiParts.btn(esc(tr('Leave the lamp burning')), 'close', { safe: true, cls: 'main' })
        : UiParts.btn(esc(tr('Not now')), 'close', { safe: true }) + UiParts.btn(label, 'pick', { id: 'light', cls: 'main', spend: true })) + '</div>';
  },

  // ── the evening ──
  evening() {
    if (!this.now()) return [];
    const list = [];
    for (const p of Siege.storms()) {
      const word = Siege.odds(p), h = World.hero(p.hero), bad = word === 'hard' || word === 'hopeless'; if (p.due > G.day || !bad) continue;
      list.push(p.kind === 'inside' ? { face: h.who, warn: true, open: 'city', text: tr('{name} goes for the castle this evening, and it would not hold. Bring a hero home.', { name: UiParts.name(h) }) }
        : { face: h.who, warn: true, open: 'gate', gate: p.target.gate, x: G.objects[p.target.gate].x, y: G.objects[p.target.gate].y, text: tr(Siege.stand(p.target.gate) ? '{name} storms the {place} this evening, and it looks bad for you. Can the masons help?' : '{name} storms the {place} this evening, and the watch is too weak alone. Send a hero into the gate.', { name: UiParts.name(h), place: this.gateName(p.target.gate) }) });
    }
    const A = SiegePanel.advice(); if (A) list.push({ icon: 'build', open: 'city', text: tr('The masons are free today: {job}, {place}.', { job: tr(this.JOB[A.job][0]), place: this.gateName(A.gate) }) });
    return list;
  },
  // the window of a storm (ui/fights.js): F.kind 'gate'
  title: (F, defend) => (defend ? tr('{name} storms the {place}', { name: UiParts.name(World.hero(F.hero)), place: UiSiege.gateName(F.target) }) : UiSiege.gateName(F.target)),
  at(F) {
    const h = F.def.hero && World.hero(F.def.hero.id), n = Army.count(Siege.gate(F.target).watch);
    return '<p class="gives">' + UiParts.icon('cover') + '<span>' + esc(Army.isEmpty(F.def.army) ? tr('Nobody stands in the gate.') : h ? n ? tr('{name} stands in the gate, and the watch beside: {n}.', { name: UiParts.name(h), n }) : tr('{name} stands in the gate alone. There is no watch left.', { name: UiParts.name(h) }) : tr('No hero is here. The watch stands alone: {n}.', { n })) + '</span></p>';
  },
  after(F, R, side) {
    const won = R.winner === side, name = UiParts.name(World.hero(F.hero));
    return { title: tr(won ? 'The gate has held' : 'The gate has fallen'), text: won ? tr('The wall is battered: let the masons mend it. The town passes a hat round for you.') : G.difficulty === 'easy' ? tr('{name} takes a fee and goes home. A broken gate is not a lost city: mend it.', { name }) : tr('{name} is in the streets. Tomorrow evening the castle is next. Whoever stops the captain saves the city.', { name }) };
  },

  // ── the last morning ──
  dawn(news) {
    if (!G.siege || G.siege.broke !== G.day || this.told === G.seed) return news;
    this.told = G.seed; UI.queue('relief', {}).then((a) => { if (a && G.objects[a]) Play.show(G.objects[a]); });
    return news.filter((n) => n.kind !== 'quest');
  },
  // friends who still wait by a lamp
  waiting: () => (G && G.siege && G.siege.broke ? Object.values(G.objects).filter((o) => o.t === 'keeper' && String(o.id).startsWith('guest-')) : [])
};

GameEvents.on('window', () => { UiSiege.note = ''; });      // another window: that is over

const SiegePanel = {
  get folded() { const f = Settings.get('siegeFolded'); return f === undefined ? innerHeight < 480 : f; },
  fold() { Settings.set('siegeFolded', !this.folded); },
  on: () => UiSiege.now(),
  key: '', memo: {},
  // the forecast asks for a whole battle: once for each state of things
  odds(p) {
    this.fresh(); return (this.memo[p.id] = this.memo[p.id] || Siege.odds(p));
  },
  fresh() {
    const key = [G.seed, G.day, JSON.stringify(G.siege), JSON.stringify(Economy.stock('you')), G.heroes.map((h) => h.id + h.x + ':' + h.y + ':' + Heroes.power(h)).join()].join('|');
    if (key !== this.key) { this.key = key; this.memo = {}; }
  },
  advice() { this.fresh(); if (!('advice' in this.memo)) this.memo.advice = Siege.advice(); return this.memo.advice; },
  lamp: (id) => { const o = G.objects[id]; return '<i class="' + (Siege.lit(id) ? 'lit' : o.state === 'down' ? 'down' : '') + '" title="' + esc(tr(o.name)) + '"></i>'; },
  html() {
    const S = Siege.storms(), p = S[0], n = p ? p.due - G.day : null, works = Object.keys(Siege.data().works), lit = works.filter((id) => Siege.lit(id)).length, left = Siege.data().until - G.day, free = G.siege.job !== G.day && !!SiegePanel.advice(), word = p && this.odds(p), bad = p && n < 1 && word !== 'easy';
    if (this.folded) return '<button type="button" class="chip' + (p && n < 2 ? ' alarm' : '') + '" data-hud="city" aria-label="' + esc(tr('The city under siege')) + '">' + UiParts.icon('cover') + '<b>' + esc(p ? p.kind === 'inside' ? tr('In the streets!') : UiSiege.gateName(p.target.gate) : tr('{n} day to hold|{n} days to hold', { n: left })) + '</b>' + (p && p.kind !== 'inside' ? '<span>' + esc(UiSiege.when(n)) + '</span>' : '') + (free ? '<em class="dot" title="' + esc(tr('The masons are free today.')) + '"></em>' : '') + '</button>';
    return '<div class="head"><button type="button" class="row" data-hud="city"><span>' + esc(tr('Hold the city')) + '</span><b>' + esc(tr('{n} day|{n} days', { n: left })) + '</b></button><button type="button" class="round" data-hud="treatyFold" aria-label="' + esc(tr('Fold')) + '">' + UiParts.icon('fold') + '</button></div>' +
      S.slice(0, 3).map((q, i) => { const at = q.kind === 'inside' ? null : q.target.gate, w = this.odds(q); return '<button type="button" class="threat storm' + (q.due - G.day < 1 && w !== 'easy' ? ' alarm' : '') + (i ? ' more' : '') + '" data-hud="' + (at ? 'gate' : 'city') + '" data-id="' + (at || '') + '">' + UiParts.hero(World.hero(q.hero).who, 40, 40) + '<span><b>' + esc(at ? UiSiege.gateName(at) : tr('In the streets!')) + '</b> ' + esc(UiSiege.when(q.due - G.day)) + '<small class="odds ' + w + '">' + esc(tr(UiThing.ODDS[w])) + '</small></span></button>'; }).join('') +
      (p ? '' : '<p>' + esc(tr('Nobody has announced a storm. Use the day.')) + '</p>') +
      '<div class="oilrow"><span class="lampions">' + works.map((id) => this.lamp(id)).join('') + '</span><small>' + esc(tr('Lamps outside: {n} of {all}', { n: lit, all: works.length })) + '</small></div>' +
      '<button type="button" class="link" data-hud="city">' + esc(free ? tr('The masons are free today.') : G.siege.job === G.day ? tr('The masons have done their job for today.') : tr('The city under siege')) + '</button>';
  }
};

// ---- the city: what the masons do today, the gates, the lamps ----
UI.def('city', {
  title: () => tr('The city, day {n} of {all}', { n: G.day, all: Siege.last() }), cls: 'city',
  html() {
    if (!UiSiege.now()) return '<p>' + esc(tr('The ring is broken.')) + '</p><div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true, cls: 'main' }) + '</div>';
    const Z = Siege.data(), works = Object.keys(Z.works), lit = works.filter((id) => Siege.lit(id)).length, S = Siege.storms(), inside = S.find((p) => p.kind === 'inside');
    const gate = (id) => {
      const g = Siege.gate(id), p = S.find((q) => q.target.gate === id), h = Siege.stand(id), n = Army.count(g.watch);
      return '<li>' + UiParts.thing(id, 74, 54) + '<p><b>' + esc(UiSiege.gateName(id)) + '</b> ' + UiSiege.wall(id) + '<small>' + esc((g.open ? tr('The gate hangs open.') + ' ' : '') + tr('Watch: {n}', { n }) + (h ? ' · ' + tr('{name} stands here', { name: UiParts.name(h) }) : '') + (p ? '' : ' · ' + tr('Nobody has announced a storm here.'))) + '</small>' +
        (p ? '<span class="soon">' + esc(UiSiege.coming(p)) + ' ' + UiSiege.odds(SiegePanel.odds(p)) + '</span>' : '') + '</p>' + UiParts.btn(esc(tr('Look')), 'gate', { id }) + '</li>';
    };
    const lamp = (id) => { const o = G.objects[id], on = Siege.lit(id); return '<li class="' + (on ? '' : 'out') + '"><span class="lampions">' + SiegePanel.lamp(id) + '</span><p><b>' + esc(tr(o.name)) + '</b><small>' + esc(on ? tr(Z.works[id].short) : o.state === 'down' ? tr('Pulled down across the road.') : tr('Out. A hero can light it again for {n} timber.', { n: SIEGE.relight.timber })) + '</small></p>' + (o.state === 'down' ? '' : UiParts.btn(esc(tr('Show')), 'show', { id })) + '</li>'; };
    return UiSiege.masons() + '<div class="scroll" data-scroll="city">' + (inside ? '<p class="why">' + esc(UiSiege.coming(inside)) + '</p>' : '') + '<ul class="list gates">' + Object.keys(Z.gates).map(gate).join('') + '</ul>' +
      '<h3>' + esc(tr('Lamps outside the walls: {n} of {all}', { n: lit, all: works.length })) + '</h3><p class="muted">' + esc(tr('Each lamp that burns on the morning of day {n} brings friends, and they clear a road for you.', { n: Z.until })) + '</p><ul class="list">' + works.map(lamp).join('') + '</ul></div>' +
      UiSiege.foot(UiParts.btn(esc(tr('Close')), 'close', { safe: true }));
  },
  on: {
    job(d) { UiSiege.work(d.gate, d.job); },
    gate(d) { UI.open('gate', { gate: d.id }); return false; },
    show(d) { const o = G.objects[d.id]; UI.clear(); if (o) Play.show(o); return false; }
  }
});

// ---- one gate: who comes, the masons, and the troops when a hero stands in it ----
UI.def('gate', {
  title: (a) => UiSiege.gateName(a.gate), cls: 'city',
  html(a) {
    const id = a.gate, g = Siege.gate(id), p = Siege.storm(id), h = Siege.stand(id), n = Army.count(g.watch), done = G.siege.job === G.day, A = SiegePanel.advice(), camp = (army) => '<div class="camp">' + army.filter(Boolean).map((s) => '<span>' + UiParts.unit(s.u, 44, 44) + '<small>' + fmtStack(s.n) + '</small></span>').join('') + '</div>';
    if (!UiSiege.now()) return '<p>' + esc(tr('The ring is broken.')) + '</p>' + (n && h ? '<div class="choices">' + UiParts.btn(esc(tr('Take the watch along')), 'take', { cls: 'main' }) + '</div>' : '') + '<div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
    const row = (job) => {
      const price = Siege.price(id, job); if (!price) return '';
      const late = job === 'snow' && !p, short = Economy.short('you', price), why = done ? tr('The masons do one job a day, and today they have done it.') : short ? UiParts.say(Economy.refuse('you', short)) : late ? tr('Nobody has announced a storm here.') : '', best = A && A.gate === id && A.job === job;
      return '<li>' + UiParts.icon(UiSiege.ICON[job]) + '<p><b>' + esc(tr(UiSiege.JOB[job][0])) + '</b><small>' + esc(UiSiege.jobText(id, job)) + '</small></p>' + UiParts.btn((UiSiege.price(id, job) || esc(tr('free'))), 'job', { data: { job }, cls: best ? 'main' : '', spend: true, why }) + '</li>';
    };
    return '<div class="scroll" data-scroll="gate"><div class="two gate"><div>' + (p ? '<p class="soon">' + UiParts.hero(World.hero(p.hero).who, 40, 40) + '<span>' + esc(UiSiege.coming(p)) + '<br>' + UiSiege.odds(SiegePanel.odds(p)) + '</span></p>' : '<p class="calm">' + esc(tr('Nobody has announced a storm here.')) + '</p>') + '<p>' + UiSiege.wall(id) + ' ' + esc(g.open ? tr('The gate hangs open.') : g.worn ? tr('The wall is battered: level {wall} instead of {level}.', { wall: Siege.wall(id), level: g.level }) : tr('Wall of level {n}.', { n: g.level })) + '</p>' +
      '<h3>' + esc(tr('The watch')) + '</h3>' + (n ? camp(g.watch) : '<p class="muted">' + esc(tr('Nobody')) + '</p>') + (h ? '<p class="gives">' + UiParts.hero(h.who, 40, 40) + '<span>' + esc(tr('{name} stands in the gate and leads the watch.', { name: UiParts.name(h) })) + '</span></p><div class="choices">' + (n ? UiParts.btn(esc(tr('Take the watch along')), 'take') : '') + (h.army.some((s) => s && s.n > 1) ? UiParts.btn(esc(tr('Leave half of my troops here')), 'leave') : '') + '</div>' : '<p class="muted">' + esc(tr('A hero who ends the day in the gate leads the watch.')) + '</p>') + '</div>' +
      '<div><h3>' + esc(done ? tr('The masons have done their job for today.') : tr('The masons: one job today, in the whole city')) + '</h3><ul class="list jobs' + (done ? ' off' : '') + '">' + ['mend', 'raise', 'call', 'snow'].map(row).join('') + '</ul></div></div></div>' +
      UiSiege.foot(UiParts.btn(esc(tr('Show on the map')), 'show') + UiParts.btn(esc(tr('All gates')), 'city') + UiParts.btn(esc(tr('Close')), 'close', { safe: true, cls: 'main' }));
  },
  on: {
    job(d, a) { UiSiege.work(a.gate, d.job); },
    take(d, a) { UiSiege.tell(Siege.move(Siege.stand(a.gate), a.gate, 'take')); },
    leave(d, a) { UiSiege.tell(Siege.move(Siege.stand(a.gate), a.gate, 'leave')); },
    show(d, a) { const o = G.objects[a.gate]; UI.clear(); Play.show(o); return false; },
    city() { UI.open('city'); return false; }
  }
});

// ---- the last morning: who has seen a lamp, which roads are open, what it has cost his castles ----
UI.def('relief', {
  title: () => tr('The ring is open'), cls: 'city relief',
  html() {
    const Z = Siege.data(), S = G.siege, lit = S.helped, dark = Object.keys(Z.works).filter((id) => !lit.includes(id)), camps = Object.keys(Z.camps), shut = camps.filter((id) => G.objects[id] && G.objects[id].t === 'siegecamp');
    const friend = (id) => { const g = G.objects['guest-' + id], u = Z.works[id].army[Z.works[id].army.length - 1][0]; return '<li>' + UiParts.unit(u, 58, 58) + '<p><b>' + esc(tr(G.objects[id].name)) + '</b>' + (g ? '<small>' + esc(g.army.map(([k, n]) => tr(UNITS[k].name) + ' ×' + n).join(' · ')) + '</small>' : '') + (Z.works[id].way ? '<span>' + esc(tr(Z.works[id].way)) + '</span>' : '') + '</p>' + (g ? UiParts.btn(esc(tr('Show')), 'close', { data: { result: 'guest-' + id } }) : '') + '</li>'; };
    return '<div class="scroll" data-scroll="relief"><p class="tale">' + esc(tr(lit.length ? Z.news : Z.dark)) + '</p>' +
      (lit.length ? '<h3>' + esc(tr('They have seen your lamps, and wait for you there')) + '</h3><ul class="list">' + lit.map(friend).join('') + '</ul>' : '') +
      (dark.length ? '<p class="muted">' + esc(tr('No lamp, no friends: {list}.', { list: dark.map((id) => tr(G.objects[id].name)).join(', ') })) + '</p>' : '') +
      '<h3>' + esc(tr('The roads')) + '</h3><ul class="list">' + camps.map((id) => '<li>' + UiParts.icon(shut.includes(id) ? 'warn' : 'tick') + '<p>' + esc(tr(Z.camps[id].road)) + '<small>' + esc(shut.includes(id) ? tr('{place} still bars it. Beat its guard, and the road is free.', { place: tr(G.objects[id].name) }) : tr('Open.')) + '</small></p></li>').join('') + '</ul>' +
      '<h3>' + esc(tr('The Regent')) + '</h3><ul class="plain">' + Object.entries(S.weak || {}).map(([c, n]) => '<li>' + esc(tr('{place} has lost {n} of a hundred: beaten captains go home and take their friends along.', { place: tr(World.castle(c).name), n })) + '</li>').join('') +
      (S.calm > G.day ? '<li>' + esc(tr('He has no form for this. Until day {n} his castles neither build nor hire. Be quick.', { n: S.calm })) + '</li>' : '') + '<li>' + esc(tr(Z.after.aim)) + '</li></ul></div>' +
      '<div class="foot">' + UiParts.btn(esc(tr('Now it is our turn')), 'close', { safe: true, cls: 'main' }) + '</div>';
  }
});

// ---- on the map: a paper over a gate says how many evenings are left; on the small map the gates, the lamps, the camps ----
const SiegeMarks = (() => {
  const on = () => UiSiege.now();
  function draw(c, l, v, t) {
    if (l || !on()) return;
    for (const p of Siege.storms()) {
      if (p.kind !== 'storm') continue;
      const o = G.objects[p.target.gate], n = Math.max(0, p.due - G.day), hot = n < 1, x = (o.x - 0.5) * TILE, y = (o.y - 3.1) * TILE + Math.sin(t / 700 + o.x) * 2; if (x < v.x0 - 40 || x > v.x1 + 40 || y < v.y0 - 40 || y > v.y1 + 40) continue;
      c.save(); c.translate(x, y); c.rotate(-0.05);
      if (hot) { const g = c.createRadialGradient(0, 0, 6, 0, 0, 40); g.addColorStop(0, 'rgba(255,120,90,' + (0.55 + 0.25 * Math.sin(t / 260)) + ')'); g.addColorStop(1, 'rgba(255,110,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); }
      c.beginPath(); c.moveTo(-13, -17); c.lineTo(12, -18); c.lineTo(14, 13); c.lineTo(3, 14); c.lineTo(0, 21); c.lineTo(-3, 14); c.lineTo(-14, 15); c.closePath(); c.fillStyle = hot ? '#e8604a' : '#f2e8d2'; c.strokeStyle = 'rgba(32,26,58,.85)'; c.lineWidth = 2; c.fill(); c.stroke();
      c.fillStyle = hot ? '#fff4e0' : '#3a3260'; c.font = '700 20px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(hot ? '!' : n, 0, -1); c.restore();
    }
  }
  function mini(c, ox, oy, k, sees) {
    if (!on()) return;
    const at = (o) => [ox + (o.x + 0.5) * k, oy + (o.y + 0.5) * k];
    for (const id in Siege.data().works) { const [x, y] = at(G.objects[id]), lit = Siege.lit(id); c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fillStyle = lit ? '#ffd88c' : 'rgba(22,20,50,.9)'; c.strokeStyle = lit ? 'rgba(20,18,50,.9)' : '#9aa4c8'; c.lineWidth = 1; c.fill(); c.stroke(); }
    for (const id in Siege.data().camps) { const o = G.objects[id]; if (!o || G.siege.burnt.includes(id) || !sees(o.x, o.y)) continue; const [x, y] = at(o); c.beginPath(); c.moveTo(x, y - 3.6); c.lineTo(x + 3.6, y + 2.6); c.lineTo(x - 3.6, y + 2.6); c.closePath(); c.fillStyle = '#8d7fc0'; c.strokeStyle = 'rgba(20,18,50,.9)'; c.lineWidth = 1; c.stroke(); c.fill(); }
    for (const id in Siege.data().gates) {
      const [x, y] = at(G.objects[id]), p = Siege.storm(id), hot = p && p.due - G.day < 1; c.fillStyle = 'rgba(20,18,50,.9)'; c.fillRect(x - 4, y - 3.4, 8, 6.8); c.fillStyle = Siege.gate(id).open ? '#6a5a78' : hot ? '#ff7a5e' : p ? '#ffb46e' : '#cfe0f4'; c.fillRect(x - 3, y - 2.4, 6, 4.8);
      if (p) { c.strokeStyle = hot ? '#ff7a5e' : '#ffb46e'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 7, 0, 7); c.stroke(); }
    }
  }
  return { draw, mini };
})();
