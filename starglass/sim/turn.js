'use strict';

// Starglass — a new game from a mission, the end of a day, win and lose. endDaySteps() is a generator: it yields after each
// piece of the Regent's day so the page stays alive. When it yields { t:'fight', fight } and the driver answers with a
// result of the battle (Battle.done), that result counts; answered with nothing, the battle is fought at once.
// The mission format: spec/code.md › The map format.

const Turn = {
  newGame({ mission = CAMPAIGN[0], difficulty = DEFAULT_DIFFICULTY, seed = 1, carry = null } = {}) {
    const M = MISSIONS[mission], D = DIFFICULTY[difficulty], stock = (o, k = 1) => Object.fromEntries(RESOURCES.map((r) => [r, Math.round(((o && o[r]) || 0) * k)]));
    G = { v: SAVE_VERSION, mission, difficulty, seed, rng: Rng.seed(seed), day: 1, map: { w: 0, h: 0, layers: 1 }, changes: [],
      sides: { you: { stock: stock(M.start.stock || START_STOCK.you, D.stock), seen: '' }, regent: { stock: stock((M.regent && M.regent.stock) || START_STOCK.regent, Economy.share(mission, difficulty, !carry)), seen: '' } },
      heroes: [], castles: [], objects: {}, quests: {}, plans: [], news: [], stats: {}, bless: {}, dial: {}, tavern: { offer: [], out: [] },
      regent: { memory: {}, seen: {}, castles: {}, out: [], next: 1 }, orders: {}, homeless: 0, cheated: false, fresh: !carry, over: null };
    World.load(mission);
    G.map = { w: World.w, h: World.h, layers: World.depth };
    this.things(M, D);
    Fog.load();
    Treaty.start();
    this.people(M, carry);
    Wayside.start(M);
    Links.start(); Gates.morning();
    Siege.start();
    Sea.start();
    Forges.start();
    Light.start();
    for (const c of G.castles) if (c.built.tavern) this.freshTavern(c);
    for (const h of G.heroes) Heroes.morning(h, true);
    Fog.touch();
    for (const side in G.sides) Fog.refresh(side);
    Fog.pack();
    return G;
  },
  freshTavern(c) { Castles.freshTavern(c.side); },

  // the things of a mission → castles and objects. at = [x, y] or x, y; amounts not given come from data/ by a stable roll
  things(M, D) {
    (M.things || []).forEach((d, i) => {
      const t = World.kindOf(d.t), x = d.at ? d.at[0] : d.x, y = d.at ? d.at[1] : d.y, l = d.l || 0, id = d.id || t + i, roll = hash2(x, y, G.seed);
      if (t === 'castle') {
        const side = d.side || d.owner || 'regent', start = CASTLE_START[side], built = Object.fromEntries((d.built || start.built).map((b) => [b, true]));
        const c = { id, name: d.name || id, side, x, y, l, built, builtToday: false, pool: {}, garrison: Army.empty(), guest: null, spells: [] };
        c.garrison = Army.from((d.garrison || start.garrison).map(([u, n]) => [typeof u === 'number' ? Army.unitOf(side, u) : u, Math.max(1, Math.round(n * (side === 'regent' ? D.guards * (((M.regent || {}).garrison || {})[G.difficulty] || 1) : 1)))]));
        G.castles.push(c);
        for (let tier = 1; tier <= 7; tier++) if (built['home' + tier]) c.pool[Army.unitOf(side, tier)] = Castles.growth(c, tier);
        for (let n = 1; n <= 4; n++) if (built['tower' + n]) Castles.addSpells(c, n);
        if (built.lens) Castles.freshLens(c);
        return;
      }
      const o = { id, t, x, y, l };
      for (const k of ['res', 'n', 'size', 'artifact', 'unit', 'spell', 'offers', 'text', 'army', 'owner', 'variant', 'give', 'keeper', 'people', 'name', 'look', 'state', 'pact', 'to', 'quest', 'hero', 'need', 'river', 'phase', 'truth', 'block']) if (d[k] !== undefined) o[k] = deepCopy(d[k]);
      if (d.guard) o.guard = d.guard.map((s) => { const [u, n] = Array.isArray(s) ? s : [s.u, s.n], f = Math.max(1, n * D.guards); return { u: this.creature(u), n: Math.round(f), f }; });
      if (t === 'pile' && !o.n) { const [a, b] = RES[o.res].pile; o.n = Math.round(lerp(a, b, roll) / (o.res === 'gold' ? 50 : 1)) * (o.res === 'gold' ? 50 : 1); }
      if (t === 'chest' && o.size === undefined) o.size = roll < 0.5 ? 0 : roll < 0.85 ? 1 : 2;
      if (t === 'dwelling') o.unit = this.creature(o.unit);
      if (t === 'dwelling') o.pool = UNITS[o.unit].growth;
      if (t === 'mine' && o.owner) o.lit = 1;
      G.objects[id] = o;
    });
    World.touch();
  },
  // a map may name creatures that are not written yet: the first creature of the Regency stands in, G.missing says for whom
  creature(u) {
    if (UNITS[u]) return u;
    const people = Object.keys(UNITS).find((id) => id.toLowerCase().includes(String(u).toLowerCase()));
    if (people) return people;
    (G.missing = G.missing || []).includes(u) || G.missing.push(u);
    return Army.unitOf('regent', 1);
  },
  people(M, carry) {
    const s = M.start, add = (who, side, d) => {
      const h = Heroes.make(who, side, d.at ? d.at[0] : d.x, d.at ? d.at[1] : d.y, d.l || 0, d);
      G.heroes.push(h);
      Heroes.place(h, h.x, h.y);
      return h;
    };
    for (const d of s.heroes || [{ ...s, hero: s.hero || 'ilva' }]) add(d.hero, 'you', d);
    if (carry) Carry.unpack(G.heroes[0], carry);          // what Ilva brings from the mission before (sim/carry.js)
    for (const d of (M.regent && M.regent.captains) || []) { const h = add(d.who || d.hero, 'regent', d); Heroes.autoLevel(h); }
  },

  // ── the end of a day ──
  *endDaySteps() {
    if (G.over) return;
    MapSpells.captains();
    yield* Regent.daySteps();
    if (G.over) return;
    this.morning();
    yield { t: 'morning', day: G.day };
  },
  endDay() { const it = this.endDaySteps(); while (!it.next().done); return G.over; },
  morning() {
    G.day++;
    World.turn();
    const monday = (G.day - 1) % WEEK === 0;
    if (monday) {
      G.bless = {};
      for (const c of G.castles) Castles.week(c);
      for (const id in G.objects) {
        const o = G.objects[id];
        if (o.owner !== 'you') for (const s of o.guard || []) if (s) { s.f = (s.f || s.n) * (1 + GUARD_GROWTH); s.n = Math.round(s.f); }
        if (o.t === 'dwelling') o.pool = Math.min(UNITS[o.unit].growth * DWELLING_WEEKS, o.pool + UNITS[o.unit].growth);
      }
      Castles.freshTavern('you');
      Wayside.week();
    }
    const got = Economy.daily('you');
    Economy.daily('regent');
    for (const c of G.castles) c.builtToday = false;
    for (const h of G.heroes) Heroes.morning(h);
    Thaw.morning();
    Gates.morning();
    Fog.touch();
    Treaty.morning();
    Quests.morning();
    Orders.morning();
    Siege.morning();
    Sea.morning();
    Forges.morning();
    if ((G.day - 1) % 3 === 0 && G.castles.some((c) => c.side === 'you' && c.built.tavern)) Regent.reveal(true);
    G.homeless = G.castles.some((c) => c.side === 'you') ? 0 : G.homeless + 1;
    this.check();
    if (G.homeless && !G.over) this.news('You have no castle: {n} day is left to win one back.|You have no castle: {n} days are left to win one back.', { n: LOST_DAYS - G.homeless }, 'loss');
    Fog.pack();
    GameEvents.emit('dayEnd', { day: G.day, income: got, news: G.news.filter((n) => n.day >= G.day - 1) });
    if (monday) GameEvents.emit('weekStart', { week: Math.ceil(G.day / WEEK) });
    if (!G.over && Save.auto) { Save.write('day'); if (monday) Save.write('week'); }
  },
  news(text, params = {}, kind = 'regent') {
    G.news.push({ day: G.day, text, params, kind });
    if (G.news.length > 40) G.news.shift();
    GameEvents.emit('planNews', G.news[G.news.length - 1]);
  },

  // ── win and lose ──
  check() {
    if (G.over) return G.over;
    if (!G.castles.some((c) => c.side === 'regent')) G.over = 'won';
    else if (!G.castles.some((c) => c.side === 'you') && (!G.heroes.some((h) => h.side === 'you') || G.homeless >= LOST_DAYS)) G.over = 'lost';
    if (G.over) GameEvents.emit(G.over, this.result());
    return G.over;
  },
  // lamps 1–3 by the mission's par days: [for 3 lamps, for 2]
  result() {
    const par = MISSIONS[G.mission].par || [28, 40];
    return { over: G.over, day: G.day, lost: (G.stats.you || { lost: 0 }).lost, fights: (G.stats.you || { fights: 0 }).fights, lamps: G.over !== 'won' ? 0 : G.day <= par[0] ? 3 : G.day <= par[1] ? 2 : 1, cheated: G.cheated };
  }
};
