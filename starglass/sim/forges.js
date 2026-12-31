'use strict';

// Starglass — the two forges (session 7a, MISSIONS[…].forges): two peoples want opposite things, one gives his word to one of them, and the other one
// stands with the Regent. On every map without `forges` all of this answers false or null and nothing changes. Numbers and things: data/forges.js.
//   the mission: forges: { until, notice: { easy, medium, hard }, peoples: { id: { people, name, master, place, forge: the thing, hour: a phase, half: an artifact,
//     road: a link (sim/links.js), post: the guard who stands on the road from then on, castle: whom they join as enemies, company, weekly: [[unit, n]…],
//     chart: [[x, y, r]…], offer, gives: […], against: […], word, wait, busy, leaves, falls, quits, cold } } }
//   the state: G.forges = { ally, foe, day, until, seen: { id: day }, hours, ready, company, due, shut }: ally, foe = ids of `peoples` | null · due = the
//     day the road of the enemy opens, 0 = it is open · hours = the hours in the player's pocket, ready = the day of the next one · shut = the forge of
//     the enemy has been taken: it works for nobody
//   a hero: hour = the day whose hour he has opened (his own sky until the next morning)
// The road of a friend opens on the day of the word, the road of an enemy `notice` days later: both hang on the same links whoever uses them. Whoever is of
// the people of a friend and only stood in the way lets the player by from then on, whoever is of the other people lets the captains by.
// For the screens: Forges.offers() · Forges.state() · Forges.can(h), Forges.open(h) (an hour) · Forges.phase(h) → his own sky | null

const Forges = (() => {
  const def = () => (G && MISSIONS[G.mission] ? MISSIONS[G.mission].forges || null : null), on = () => !!def(), S = () => G.forges || {};
  const level = (o) => (o && typeof o === 'object' ? o[G.difficulty] : o) || 0, other = (id) => Object.keys(def().peoples).find((k) => k !== id), data = (id) => def().peoples[id];
  const at = (o) => ({ screen: 'map', x: o.x, y: o.y, l: o.l || 0 }), no = (why, params, go) => ({ ok: false, why, params: params || {}, go });
  // whose people: the id of a side of the quarrel, for a people of data/units.js; for a guard when all of it are theirs
  const whose = (people) => (on() ? Object.keys(def().peoples).find((k) => data(k).people === people) || null : null);
  const theirs = (o, id) => (o.guard || []).filter(Boolean).length > 0 && o.guard.filter(Boolean).every((s) => UNITS[s.u].people === data(id).people);
  const phase = (h) => (on() && h && h.hour === G.day && S().ally ? data(S().ally).hour : null);
  const share = (day = G.day) => (day >= S().until ? 0 : FORGES.company[Math.min(FORGES.company.length - 1, Math.floor((day - 1) / WEEK))]);
  const company = (id, day) => data(id).company.map(([u, n]) => [u, Math.round(n * share(day))]).filter(([, n]) => n > 0);

  // the guard on a road that has just been opened
  function watch(id, side) {
    const d = data(id).post, k = DIFFICULTY[G.difficulty].guards;
    G.objects[d.id] = { id: d.id, t: 'guards', name: d.name, x: d.x, y: d.y, l: d.l || 0, owner: side, guard: d.guard.map(([u, n]) => { const f = Math.max(1, n * (side === 'you' ? 1 / k : FORGES.watch * k)); return { u, n: Math.round(f), f }; }) };
  }
  // those who only stood in the way: friends let the player by and leave what they sat on, the others let the captains by
  function sides(id, side) {
    for (const k in G.objects) {
      const o = G.objects[k];
      if (!o.guard || o.owner || !theirs(o, id)) continue;
      if (o.t === 'guards') o.owner = side; else if (side === 'you') o.guard = null;
    }
  }
  function road(id, side) {
    const D = data(id);
    const o = G.objects[D.forge], look = o.state;
    if (!Links.done(D.road)) Links.apply(D.road);
    if (look) o.state = look; else delete o.state;             // the forge goes on: only the deed is done
    watch(id, side);
    for (const [x, y, r] of D.chart || []) Fog.reveal(side, x, y, 0, r);
    World.touch(); Fog.touch();
  }
  // troops for the castle they have joined; no room there: another castle of his, else their price
  function join(id, list) {
    const all = G.castles.filter((c) => c.side === 'regent').sort((a, b) => (b.id === data(id).castle) - (a.id === data(id).castle)), k = DIFFICULTY[G.difficulty].guards;
    for (const [u, n0] of list) { const n = Math.max(1, Math.round(n0 * k)); if (!all.some((c) => Army.add(c.garrison, u, n))) Economy.give('regent', { gold: UNITS[u].cost.gold * n }); }
  }
  // the other forge goes over to the Regent
  function against(id) {
    const s = S(), D = data(id), o = G.objects[D.forge], k = DIFFICULTY[G.difficulty].guards;
    s.foe = id; s.due = G.day + level(def().notice);
    o.owner = 'regent'; o.by = ['regent']; o.guard = D.guard.map(([u, n]) => ({ u, n: Math.round(n * k), f: n * k }));
    sides(id, 'regent');
    World.touch(); Fog.touch();
    Turn.news(D.leaves, { n: level(def().notice), place: World.castle(D.castle).name }, 'forge');
  }
  // as many of the company as find room; the rest waits at the forge
  function take(h) {
    const got = {}, left = [];
    for (const [u, n] of S().company || []) if (Army.add(h.army, u, n)) got[u] = n; else left.push([u, n]);
    S().company = left;
    return got;
  }
  // may this forge still be of use: a bot and the Regent's list of things leave alone what has `by`
  function ready() { const s = S(); if (s.ally) { const o = G.objects[data(s.ally).forge]; o.by = (s.company || []).length ? ['regent'] : ['regent', 'you']; } }

  return {
    on, data, phase, whose, share, company,
    state() { return on() ? { ...S(), left: Math.max(0, S().until - G.day), next: S().ally && S().hours < FORGES.most ? Math.max(0, S().ready - G.day) : null } : null; },
    // what each of them says before one has chosen: the whole of the choice at one look (the letters of the first day, the window at a forge)
    offers() {
      if (!on()) return [];
      return Object.keys(def().peoples).map((id) => { const D = data(id), o = G.objects[D.forge]; return { id, people: D.people, name: D.name, master: D.master, place: o.name, at: { x: o.x, y: o.y, l: o.l }, offer: D.offer, gives: D.gives, against: D.against, company: company(id), half: D.half, hour: D.hour,
        side: S().ally === id ? 'you' : S().foe === id ? 'regent' : null, days: Math.max(0, S().until - G.day), notice: level(def().notice) }; });
    },

    start() {
      if (!on()) return;
      G.forges = { ally: null, foe: null, day: 0, until: level(def().until), seen: {}, hours: 0, ready: 0, company: [], due: 0, shut: false };
      for (const id in def().peoples) {
        const D = data(id), o = G.objects[D.forge];
        o.by = ['regent'];
        Fog.reveal('you', o.x, o.y, o.l, OBJECTS.forge.sight);
        Turn.news(D.letter, { n: G.forges.until }, 'forge');
      }
    },
    morning() {
      if (!on()) return;
      const s = S(), M = def(), monday = (G.day - 1) % WEEK === 0;
      for (const h of G.heroes) if (h.hour && h.hour < G.day) { delete h.hour; if (h.slips) { delete h.slips; delete h.passes; } }
      if (s.ally) {
        if (s.hours >= FORGES.most) s.ready = G.day + FORGES.days;
        else if (G.day >= s.ready) { s.hours++; s.ready = G.day + FORGES.days; GameEvents.emit('forge', { id: s.ally, what: 'hour', n: s.hours }); if (s.hours === 1) Turn.news(data(s.ally).made, {}, 'forge'); }
      }
      if (!s.foe && !s.ally) {
        if (G.day === s.until - FORGES.warn) Turn.news(M.warn, { n: FORGES.warn }, 'forge');
        // he goes to the one who has not been asked; both or nobody asked: to the one the dice of this game like less
        if (G.day >= s.until) { const [a, b] = Object.keys(M.peoples); Turn.news(M.late, {}, 'forge'); against(!s.seen[a] && s.seen[b] ? a : !s.seen[b] && s.seen[a] ? b : hash2(G.seed, 7, 77) < 0.5 ? a : b); }
      }
      if (s.foe && s.due && G.day >= s.due) { s.due = 0; const D = data(s.foe); road(s.foe, 'regent'); if (!s.shut) join(s.foe, D.reserve); Turn.news(D.falls, { place: World.castle(D.castle).name }, 'forge'); GameEvents.emit('forge', { id: s.foe, what: 'road' }); }
      else if (s.foe && !s.due && !s.shut && monday) join(s.foe, data(s.foe).weekly);
    },

    // the word is given at the forge
    choose(id, h) {
      const s = S(), D = data(id), o = G.objects[D.forge];
      if (!on() || s.ally || s.foe === id) return no('This word has been given already.', {}, at(o));
      s.ally = id; s.day = G.day; s.company = company(id);
      s.hours = 1; s.ready = G.day + FORGES.days;
      o.owner = 'you'; o.guard = null;
      sides(id, 'you');
      Heroes.takeArtifact(h, D.half);
      const got = take(h);
      ready();
      road(id, 'you');
      if (!s.foe) against(other(id));
      GameEvents.emit('forge', { id, what: 'word' });
      return { ok: true, say: D.word, params: {}, got: { artifact: D.half, ...got } };
    },

    visit(h, o, choice) {
      if (h.side !== 'you' || !on()) return { ok: true, say: '', params: {} };
      const s = S(), id = Object.keys(def().peoples).find((k) => data(k).forge === o.id), D = data(id);
      if (s.foe === id) {
        if (s.shut) return { ok: true, say: D.cold, params: {} };
        s.shut = true; o.owner = null; o.state = 'cold'; o.by = ['regent', 'you'];
        Heroes.takeArtifact(h, D.half); Fog.touch();
        GameEvents.emit('forge', { id, what: 'shut' });
        return { ok: true, say: D.quits, params: {}, got: { artifact: D.half } };
      }
      s.seen[id] = s.seen[id] || G.day;
      if (s.ally !== id) {
        if (choice === 'word') return this.choose(id, h);
        if (choice === 'wait') return { ok: true, say: D.wait, params: { n: Math.max(0, s.until - G.day) } };
        return { ok: true, ask: { text: D.offer, params: {}, options: [{ id: 'word', name: D.shake, params: {}, ok: true }, { id: 'wait', name: 'Not today', params: {}, ok: true }] } };
      }
      // a friend's forge: the rest of the company, a lesson for those of the people who may still learn
      if ((s.company || []).length) { const got = take(h); ready(); return Object.keys(got).length ? { ok: true, say: 'Those who waited for a place march with you.', params: {}, got } : no('The army is full: {n} stacks.', { n: ARMY_SLOTS }, { screen: 'hero', hero: h.id }); }
      const learn = h.army.map((q, i) => ({ q, i })).filter(({ q }) => q && UNITS[q.u].people === D.people && UNITS[q.u].up), pick = learn.find(({ i }) => choice === 'teach' + i);
      if (pick) {
        const cost = Castles.lesson(pick.q), short = Economy.short('you', cost), up = UNITS[pick.q.u].up;
        if (short) return Economy.refuse('you', short);
        Economy.pay('you', cost);
        h.army[pick.i] = null; Army.add(h.army, up, pick.q.n);
        return { ok: true, say: 'Back in the fire for a moment, and out again better: {n} × {name}.', params: { n: pick.q.n, name: UNITS[up].name }, got: { [up]: pick.q.n } };
      }
      if (learn.length && choice !== 'leave') return { ok: true, ask: { text: 'Whoever is of this forge may go back into it and come out better. The metal has to be paid for.', params: {},
        options: [...learn.map(({ q, i }) => ({ id: 'teach' + i, name: '{n} × {name} for {gold} gold', params: { n: q.n, name: UNITS[UNITS[q.u].up].name, gold: Castles.lesson(q).gold }, ok: !Economy.short('you', Castles.lesson(q)) })), { id: 'leave', name: 'Not today', params: {}, ok: true }] } };
      return { ok: true, say: s.hours >= FORGES.most ? 'Three hours are ready, and there is no room for a fourth. The smith makes nails.' : D.busy, params: { n: Math.max(1, s.ready - G.day) } };
    },

    // ── an hour in the pocket ──
    can(h) {
      const s = S(), go = { screen: 'hero', hero: h && h.id };
      if (!on() || !s.ally) return no('Only a forge makes hours, and only for a friend.', {}, go);
      if (h.hour === G.day) return no('{name} stands in an hour of his own already. One a day is enough for anybody.', { name: Heroes.name(h) }, go);
      if (!s.hours) return no('The next hour is still on the anvil: {n} day.|The next hour is still on the anvil: {n} days.', { n: Math.max(1, s.ready - G.day) }, go);
      return { ok: true };
    },
    open(h) {
      const c = this.can(h), s = S();
      if (!c.ok) return c;
      if (s.hours >= FORGES.most) s.ready = G.day + FORGES.days;
      s.hours--;
      h.hour = G.day;
      h.oil = Math.max(h.oil, h.oilMax);
      const night = data(s.ally).hour === 'eclipse';
      // in the small hours a watch is asleep: he walks past anybody who only stands in the way
      if (night) { h.slips = true; h.passes = Object.values(G.objects).filter((o) => o.t === 'guards').map((o) => o.id); }
      Fog.touch('you'); Fog.step(h);
      GameEvents.emit('forge', { id: s.ally, what: 'open', hero: h.id, phase: data(s.ally).hour });
      return { ok: true, say: night ? 'The lid opens without a sound, and it is a quarter to four. The lamp is full. Whoever stands guard is asleep until morning: be on the right side of him by then.' : 'The lid springs open, and it is noon, as loud as a brass band. The lamp is full, and the troops have never been so awake.', params: {}, got: { hour: data(s.ally).hour } };
    },

    // a home of one of the two peoples: the enemy's is shut, the great ones come only to friends
    refuse(o) {
      const id = whose(o.people), s = S();
      if (!id) return null;
      if (s.foe === id) return no('A notice on the door: We have found other work. It is the Regent\'s paper.', {}, at(o));
      if (UNITS[o.unit].tier >= 5 && s.ally !== id) return no('These march only for a friend of the forge.', {}, at(G.objects[data(id).forge]));
      return null;
    },
    price(o) { return on() && S().ally && whose(o.people) === S().ally ? FORGES.price : 1; },
    // what an army of several peoples loses in spirit, less for the ally: he is no stranger in this mission
    spirit(card, army) {
      const kinds = new Set(army.filter((s) => s && s.n > 0).map((s) => UNITS[s.u].people)), free = BATTLE.peoplesFree + (((card || {}).skills || {}).diplomacy || 0);
      return S().ally && kinds.has(data(S().ally).people) && kinds.size > free ? 1 : 0;
    }
  };
})();

// ── where the rules of the others meet these ──
(() => {
  const { setup } = Fights, { sight } = Heroes, { open } = Gates, { dwelling, price } = Visits, { look } = Regent;
  Fights.setup = function (h, target, step) {
    const F = setup.call(Fights, h, target, step);
    if (!Forges.on()) return F;
    for (const p of [F.att, F.def]) {
      if (p.side !== 'you') continue;
      const own = Forges.phase(p.hero && World.hero(p.hero.id)), n = Forges.spirit(p.hero, p.army);
      if (own) F.phase = own;
      p.mods = [...(n ? [{ stat: 'spirit', add: n }] : []), ...(own === 'noon' ? [{ stat: 'hit', add: FORGES.noonHit }] : [])];
    }
    return F;
  };
  Heroes.sight = function (h) { const p = Forges.phase(h); return sight.call(Heroes, h) + (p ? (p === 'noon' ? SIGHT.noon : p === 'eclipse' ? SIGHT.eclipse : 0) - Sky.sight() : 0); };
  // a cold ring opens for whoever brings the hour it waits for
  Gates.open = function (o, h) { return o.phase && Forges.phase(h) === o.phase ? open.call(Gates, { ...o, phase: undefined }, h) : open.call(Gates, o, h); };
  Visits.dwelling = function (h, o, choice) { return Forges.refuse(o) || dwelling.call(Visits, h, o, choice); };
  Visits.price = function (h, o) { const c = price.call(Visits, h, o), k = Forges.price(o); if (k !== 1) for (const r in c) c[r] = Math.ceil(c[r] * k); return c; };
  Visits.forge = function (h, o, choice) { return Forges.visit(h, o, choice); };
  // the anvil in the middle: read like a page of the day book (sim/links.js)
  Visits.anvil = function (h, o) { return Visits.page(h, o); };
  // nobody has seen the one who came at a quarter to four
  Regent.look = function (h) { look.call(Regent, h); for (const o of G.heroes) if (o.slips) delete G.regent.seen[o.id]; };
})();
