'use strict';

// Starglass — the tasks people on the map give, as data of a mission (MISSIONS[id].quests, e.g. data/quests-m3.js). A task can be
// refused, left lying or missed without any punishment; what was found or done before it was asked for counts too.
//   Quest = { who: the person's name, title, aim, days?: the deadline, reward, text: { todo, ask, no, wait, done, late? } }   todo: what to do and where, for the list of tasks
//   aim    { k:'bring', res:{ glass: 4 } } | { k:'find', obj } | { k:'free', obj } | { k:'defeat', obj } or { k:'defeat', captains: n }
//          | { k:'hold', obj, days }                  hold: so many mornings in a row the working is yours
//   reward { gold, timber …, xp, artifact, army:[[unit, n]] }
//   things of the map: person (`quest`), find (`quest`), captive (`quest`, usually with a guard)
//   G.quests[id] = { s:'taken'|'done'|'late', day, due?, found?, held?, told? }      nothing there: not asked yet
//   Quests.list() → what a screen shows · visit (a person), find, free: called by Visits · morning(): by Turn, once a day

const Quests = {
  all() { return MISSIONS[G.mission].quests || {}; },
  // one place for what is known of a task, also before it was taken
  at(id) { return (G.quests[id] = G.quests[id] || { s: 'new' }); },
  person(id) { return Object.values(G.objects).find((o) => o.t === 'person' && o.quest === id) || null; },
  ready(id) {
    const Q = this.all()[id], q = this.at(id), a = Q.aim;
    if (a.k === 'bring') return !Economy.short('you', a.res);
    if (a.k === 'defeat') return a.captains ? this.beaten() - (q.from || 0) >= a.captains : !G.objects[a.obj];
    if (a.k === 'hold') return (q.held || 0) >= a.days;
    return !!q.found;
  },
  // how many times captains have been beaten in this mission
  beaten() { return Object.values(G.regent.memory).reduce((n, m) => n + m.n, 0); },
  // the tasks taken or done, for a screen: { id, who, title, state:'taken'|'ready'|'done'|'late', left: days or null, n, of, x, y }
  list() {
    const out = [];
    for (const id in this.all()) {
      const q = G.quests[id], Q = this.all()[id];
      if (!q || q.s === 'new') continue;
      const p = this.person(id), a = Q.aim, res = a.k === 'bring' && Object.keys(a.res)[0];
      out.push({ id, who: Q.who, title: Q.title, state: q.s === 'taken' && this.ready(id) ? 'ready' : q.s, left: q.due && q.s === 'taken' ? Math.max(0, q.due - G.day) : null,
        n: res ? Math.min(a.res[res], Economy.stock('you')[res]) : a.k === 'hold' ? Math.min(a.days, q.held || 0) : this.ready(id) ? 1 : 0, of: res ? a.res[res] : a.k === 'hold' ? a.days : 1, x: p ? p.x : null, y: p ? p.y : null });
    }
    return out;
  },

  // ── a hero at a person ──
  visit(h, o, choice) {
    const id = o.quest, Q = this.all()[id];
    if (h.side !== 'you' || !Q) return { ok: true, say: '', params: {} };
    const q = this.at(id), T = Q.text, name = { who: Q.who };
    if (q.s === 'done') return { ok: true, say: T.after || '{who} waves.', params: name };
    if (q.s === 'late') return { ok: true, say: T.late, params: name };
    const ready = this.ready(id);
    if (choice === 'no') return { ok: true, say: T.no, params: name };
    if (choice === 'yes' && q.s === 'new') {
      Object.assign(q, { s: 'taken', day: G.day }, Q.days ? { due: G.day + Q.days } : null, Q.aim.captains ? { from: this.beaten() } : null);
      GameEvents.emit('quest', { id, done: false });
      if (!this.ready(id)) return { ok: true, say: T.wait, params: { ...name, ...this.figures(id) } };
    }
    if (choice === 'give' && ready) return this.pay(h, id);
    if (q.s === 'taken' || (q.s === 'new' && ready && Q.aim.k !== 'bring')) {
      if (!ready) return { ok: true, say: T.wait, params: { ...name, ...this.figures(id) } };
      return { ok: true, ask: { text: T.done, params: name, options: [{ id: 'give', name: Q.aim.k === 'bring' ? 'Hand over: {n} {res}' : 'Take the thanks', params: Q.aim.k === 'bring' ? { n: Object.values(Q.aim.res)[0], res: RES[Object.keys(Q.aim.res)[0]].name } : {}, ok: true }] } };
    }
    return { ok: true, ask: { text: T.ask, params: { ...name, ...this.figures(id) }, options: [{ id: 'yes', name: 'I will see to it', params: {}, ok: true }, { id: 'no', name: 'Not me, sorry', params: {}, ok: true }] } };
  },
  // {n} of {of}, {left} days for the lines of a task
  figures(id) {
    const Q = this.all()[id], q = this.at(id), a = Q.aim, v = {};
    if (a.k === 'bring') { const r = Object.keys(a.res)[0]; v.of = a.res[r]; v.res = RES[r].name; v.n = Math.min(v.of, Economy.stock('you')[r]); }
    if (a.k === 'hold') { v.of = a.days; v.n = Math.min(a.days, q.held || 0); }
    if (Q.days) v.left = q.due ? Math.max(0, q.due - G.day) : Q.days;
    return v;
  },
  pay(h, id) {
    const Q = this.all()[id], q = this.at(id), R = Q.reward, army = deepCopy(h.army);
    if (R.army && !R.army.every(([u, n]) => Army.add(army, u, n))) return { ok: false, why: 'The army is full: {n} stacks.', params: { n: ARMY_SLOTS }, go: { screen: 'hero', hero: h.id } };
    if (Q.aim.k === 'bring') { const short = Economy.short('you', Q.aim.res); if (short) return Economy.refuse('you', short); Economy.pay('you', Q.aim.res); }
    h.army = army;
    q.s = 'done'; q.end = G.day; delete q.due;
    const got = Object.fromEntries(R.army || []), stores = {};
    for (const r of RESOURCES) if (R[r]) got[r] = stores[r] = R[r];
    Economy.give('you', stores);
    if (R.artifact) { Heroes.takeArtifact(h, R.artifact); got.artifact = R.artifact; }
    if (R.xp) got.xp = Heroes.gainXp(h, R.xp);
    GameEvents.emit('quest', { id, done: true });
    return { ok: true, say: Q.text.thanks, params: { who: Q.who }, got };
  },

  // ── things of a task on the map ──
  found(id, text) {
    const q = this.at(id), Q = this.all()[id];
    if (q.found) return;
    q.found = G.day;
    if (q.s === 'taken') Turn.news('{who} will be glad: {title}.', { who: Q.who, title: Q.title }, 'quest');
    GameEvents.emit('quest', { id, done: false });
  },
  find(h, o) {
    if (h.side !== 'you') return { ok: true, say: '', params: {} };
    this.found(o.quest);
    Fights.removeThing(o);
    return { ok: true, say: o.text, params: {}, got: { found: o.quest } };
  },

  morning() {
    for (const id in this.all()) {
      const Q = this.all()[id], q = G.quests[id], a = Q.aim;
      if (!q || q.s !== 'taken') continue;
      if (a.k === 'hold') { const o = G.objects[a.obj]; q.held = o && o.owner === 'you' ? (q.held || 0) + 1 : 0; }
      // ready but not told: a line of news once
      if (a.k !== 'find' && a.k !== 'free' && !q.told && this.ready(id)) { q.told = true; Turn.news('{who} will be glad: {title}.', { who: Q.who, title: Q.title }, 'quest'); }
      if (!q.due) continue;
      const left = q.due - G.day;
      if (left < 0 && !(a.k !== 'bring' && this.ready(id))) { q.s = 'late'; Turn.news(Q.text.missed, { who: Q.who }, 'quest'); }
      else if (left === 2 && !this.ready(id)) Turn.news('Two days are left for a promise: {title}.', { title: Q.title }, 'quest');
    }
  }
};
