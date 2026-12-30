'use strict';

// Starglass — places of the villages and the river (session 2a), added to Visits: the ice post, the lodge of a hero who joins after a
// small task, the village (once a week people or gold), the toll house (once a week its box, for whoever comes first). Numbers in
// constants.js › wayside. The task of a lodge is kept in G.quests[lodge id] = { n, need, done }.

const Wayside = {
  start() {
    for (const id in G.objects) {
      const o = G.objects[id];
      if (o.t === 'post' || o.t === 'lodge') o.by = ['regent'];        // his captains have no business there
      if (o.t === 'lodge') G.quests[id] = { n: 0, need: o.need || 2, done: false, told: false };
    }
  },
  week() { for (const id in G.objects) { const o = G.objects[id]; if (o.t === 'village' || o.t === 'toll') o.by = []; } },
  lodges() { return Object.values(G.objects).filter((o) => o.t === 'lodge' && G.quests[o.id] && !G.quests[o.id].done); },
  days() { return WEEK - (G.day - 1) % WEEK; }
};

Object.assign(Visits, {
  // the river measured: the land round it is seen, the task of the lodge is one post further
  post(h, o) {
    o.by = o.by || [];
    const again = o.by.includes(h.side);
    if (!again) o.by.push(h.side);
    const fresh = Fog.reveal(h.side, o.x, o.y, o.l, POST_SIGHT), ice = Thaw.on(G.day), d = Thaw.until(G.day) - G.day;
    const when = ice ? 'The ice carries. It breaks in {d} day.|The ice carries. It breaks in {d} days.' : 'Open water. It freezes in {d} day.|Open water. It freezes in {d} days.';
    if (again || h.side !== 'you') return { ok: true, say: when, params: { n: d, d } };
    for (const l of Wayside.lodges()) { const q = G.quests[l.id]; q.n = Math.min(q.need, q.n + 1); if (q.n >= q.need) l.by = l.by.filter((s) => s !== 'you'); }
    GameEvents.emit('quest', { id: o.id });
    return { ok: true, say: when, params: { n: d, d }, got: { seen: fresh, plan: 'post' } };
  },
  // `got.plan` opens the window that keeps a longer text on the screen (ui/play.js)
  lodge(h, o) {
    const q = G.quests[o.id], who = HEROES[o.hero] ? HEROES[o.hero].name : '';   // she has moved out once she has joined
    if (h.side !== 'you' || !q || q.done) return { ok: false, why: 'Nobody is at home.', params: {}, go: { screen: 'map', hero: h.id } };
    if (q.n < q.need) {
      q.told = true;
      if (!o.by.includes('you')) o.by.push('you');                     // nothing more to do here until the posts are read
      return { ok: true, say: o.text || '{name}: "Read {n} more ice post for me, then I come with you. They are striped and stand by the water."|{name}: "Read {n} more ice posts for me, then I come with you. They are striped and stand by the water."', params: { name: who, n: q.need - q.n }, got: { plan: 'lodge' } };
    }
    const at = this.beside(o);
    if (!at) return { ok: false, why: 'There is no room beside the house.', params: {}, go: { screen: 'map', x: o.x, y: o.y } };
    const n = Heroes.make(o.hero, 'you', at.x, at.y, o.l, { level: Math.max(1, h.level - 2) });
    for (const s of LODGE_SPELLS[o.hero] || []) if (SPELLS[s]) Heroes.learn(n, s);
    G.heroes.push(n);
    Heroes.place(n, at.x, at.y); Heroes.morning(n, true);
    q.done = true; o.by = ['regent', 'you'];
    delete o.hero;
    Fog.touch('you');
    GameEvents.emit('quest', { id: o.id, done: true });
    return { ok: true, say: '{name}: "The numbers agree with the sky. So do I. Wait, I need my skates." She is your hero now: her portrait stands below.', params: { name: who }, got: { plan: 'lodge', hero: n.id } };
  },
  beside(o) {
    let best = null;
    for (let y = o.y - 2; y <= o.y + 3; y++) for (let x = o.x - 3; x <= o.x + 3; x++) { const d = Math.hypot(x - o.x, y - o.y - 0.5); if ((!best || d < best.d) && World.passable(x, y, o.l) && !World.guardNear(x, y, o.l)) best = { x, y, d }; }
    return best;
  },
  village(h, o, choice) {
    o.by = o.by || [];
    if (o.by.length) return this.used('The village has given what it can spare; come again in {n} day.|The village has given what it can spare; come again in {n} days.', { n: Wayside.days() }, h);
    const unit = Army.unitOf(h.side, 1);
    if (h.side === 'regent') choice = 'gold';
    if (choice !== 'folk' && choice !== 'gold') {
      return { ok: true, ask: { text: 'The village can spare a few willing hands or a little gold, once a week.', params: {},
        options: [{ id: 'folk', name: '{unit} ×{n}', params: { n: VILLAGE.folk, unit: UNITS[unit].name }, ok: true }, { id: 'gold', name: '{n} gold', params: { n: VILLAGE.gold }, ok: true }] } };
    }
    if (choice === 'folk' && !Army.add(h.army, unit, VILLAGE.folk)) return { ok: false, why: 'The army is full: {n} stacks.', params: { n: ARMY_SLOTS }, go: { screen: 'hero', hero: h.id } };
    if (choice === 'gold') Economy.give(h.side, { gold: VILLAGE.gold });
    o.by = ['you', 'regent'];
    return choice === 'gold' ? { ok: true, say: '+{n} {res}', params: { n: VILLAGE.gold, res: RES.gold.name }, got: { gold: VILLAGE.gold } }
      : { ok: true, say: '{n} of the {name} join you.', params: { n: VILLAGE.folk, name: UNITS[unit].name }, got: { [unit]: VILLAGE.folk } };
  },
  toll(h, o) {
    o.by = o.by || [];
    if (o.by.length) return this.used('The box is empty; it fills again in {n} day.|The box is empty; it fills again in {n} days.', { n: Wayside.days() }, h);
    o.by = ['you', 'regent'];
    Economy.give(h.side, { gold: TOLL_GOLD });
    return { ok: true, say: 'The box of the toll house: +{n} gold. The receipt is in three copies.', params: { n: TOLL_GOLD }, got: { gold: TOLL_GOLD } };
  }
});
