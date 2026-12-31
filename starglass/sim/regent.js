'use strict';

// Starglass — the Regent: his castles, his captains with a plan each, what he remembers. He plays by the player's rules
// through the same functions (Path, Heroes.move, Castles), with the difficulty's income and growth, and knows only what his
// side has seen (Fog); castles are on everybody's chart. A plan is kept from day to day until it is done or the ground for
// it is gone; a plan the player has learned of (known) brings a line of news when it changes.
//   Plan = { id, hero, kind:'guard'|'help'|'collect'|'retake'|'fell'|'hunt'|'besiege'|'scout', target:{ castle|obj|hero, x, y }, day, due, known }
// help = to the other castle of his that is in danger; fell = to a grove with a felling notice (sim/treaty.js).
// A plan with `order` (kind 'raid' | 'home') was given by the mission: sim/orders.js leads that captain.
// Used by sim/turn.js; Regent.plans() by the tavern and the map; Regent.reveal() by towers and beaten captains.

const REGENT_BUILD = ['home1', 'home2', 'hall2', 'home3', 'tavern', 'wall1', 'market', 'home4', 'home1b', 'hall3', 'forge', 'home5', 'home3b', 'home2b', 'wall2', 'home6', 'tower1', 'home4b', 'home7', 'tower2', 'home5b', 'hall4', 'home6b', 'wall3', 'home7b', 'lamp'];
// what a captain takes along first after he was beaten by: shooters → flyers, a front line → the third home, flyers → shooters
const REGENT_ANSWER = { shooters: (u) => !!u.fly, front: (u) => u.tier === 3, flyers: (u) => !!u.shots };
const REGENT_LINES = {
  shooters: '{name} is back and has brought wings: "Shoot at this."', front: '{name} is back with sealed shields: "Run into these."',
  flyers: '{name} is back with keen eyes: "The sky is closed."'
};

const Regent = {
  // ── what he knows ──
  look(h) {
    const R = G.regent;
    for (const o of G.heroes) if (o.side === 'you' && Fog.inSight('regent', o.x, o.y, o.l)) R.seen[o.id] = { x: o.x, y: o.y, l: o.l, day: G.day, power: Heroes.power(o) };
    this.lookCastles('regent');
  },
  // both sides remember the garrisons they saw: G.regent.castles[side][castle]
  lookCastles(side) {
    const K = G.regent.castles[side] = G.regent.castles[side] || {};
    for (const c of G.castles) if (c.side !== side && Fog.inSight(side, c.x, c.y, c.l)) K[c.id] = { power: Army.power(Fights.castleArmy(c)), day: G.day };
  },
  // the strength behind the walls of a castle as a side may guess it: seen now = known; seen before = that and a little a
  // day; never seen = what the first homes give in the weeks so far
  guessCastle(side, c) {
    const walls = BATTLE.wallStrength[Castles.walls(c)];
    if (Fog.inSight(side, c.x, c.y, c.l)) return Army.power(Fights.castleArmy(c)) * walls * (c.guest && World.hero(c.guest) ? Heroes.power(World.hero(c.guest)) / Math.max(1, Army.power(World.hero(c.guest).army)) : 1);
    let week = 0;
    for (let t = 1; t <= Math.min(7, 2 + Math.floor(G.day / (WEEK * 2))); t++) { const u = Army.unitOf(c.side, t); if (u) week += UNITS[u].growth * Army.unitPower(u); }
    if (c.side === 'regent') week *= 1 - Treaty.kept(c);      // the groves are counted in public
    const old = (G.regent.castles[side] || {})[c.id];
    return (old ? old.power + week * 0.5 * (G.day - old.day) / WEEK : week * 0.55 * Math.ceil(G.day / WEEK)) * walls;
  },
  odds(h, o) { return Heroes.power(h) / Math.max(1, Fights.guess(h, o)); },

  // ── plans ──
  plan(h) { return G.plans.find((p) => p.hero === h.id) || null; },
  // the plans the player has learned of, with their text
  plans() { return G.plans.filter((p) => p.known).map((p) => ({ ...p, ...this.words(p) })); },
  words(p) {
    const h = World.hero(p.hero), days = Math.max(0, p.due - G.day), t = p.target, c = t.castle && World.castle(t.castle), o = t.obj && G.objects[t.obj], foe = t.hero && World.hero(t.hero);
    const place = c ? c.name : o ? (o.t === 'mine' ? RES[o.res].working : o.name || OBJECT_RULES[o.t].name) : foe ? Heroes.name(foe) : '';
    const soon = days < 1, text = { guard: '{name} stays at {place} and gathers troops.',
      collect: soon ? '{name} reaches the {place} today.' : '{name} is on the way to the {place}: {days} day.|{name} is on the way to the {place}: {days} days.',
      retake: soon ? '{name} marches on the {place} today.' : '{name} will march on the {place}: {days} day.|{name} will march on the {place}: {days} days.',
      besiege: soon ? '{name} marches on {place} today.' : '{name} will march on {place}: {days} day.|{name} will march on {place}: {days} days.',
      fell: soon ? '{name} hangs a felling notice in {place} today.' : '{name} is on the way to {place} with a felling notice: {days} day.|{name} is on the way to {place} with a felling notice: {days} days.',
      help: soon ? '{name} brings help to {place} today.' : '{name} is on the way to help {place}: {days} day.|{name} is on the way to help {place}: {days} days.',
      hunt: foe ? '{name} is looking for {place}.' : '{name} is looking round the country.', scout: '{name} is looking round the country.',
      raid: soon ? '{name} calls at {place} for a fee today. Troops in the castle and a wall send the captain away.' : '{name} will call at {place} for a fee: {days} day. Leave troops in the castle and build a wall.|{name} will call at {place} for a fee: {days} days. Leave troops in the castle and build a wall.',
      home: '{name} is on the way home.' }[p.kind];
    return { text, params: { name: h ? Heroes.name(h) : '', place, days }, days };
  },
  // the player learns the next plan he does not know (the most pressing first); quiet = as news, not as an answer
  reveal(quiet) {
    const weight = { besiege: 0, hunt: 1, fell: 2, retake: 2, help: 3, collect: 3, scout: 4, guard: 5 };
    const p = G.plans.filter((q) => !q.known).sort((a, b) => weight[a.kind] - weight[b.kind] || a.due - b.due || a.id - b.id)[0];
    if (!p) return null;
    p.known = true;
    const w = this.words(p);
    if (quiet) Turn.news(w.text, w.params);
    return { id: p.id, ...w };
  },
  setPlan(h, kind, target, oil = 0) {
    const old = this.plan(h), p = { id: G.regent.next++, hero: h.id, kind, target, day: G.day, due: G.day + Path.daysFor(h, oil), known: false };
    G.plans = G.plans.filter((q) => q !== old);
    G.plans.push(p);
    if (old && old.known && !old.done) {
      p.known = true;
      // the same again (he still stays, still looks round, still wants that place) is no news
      if (old.kind === kind && (kind === 'scout' || this.key(old.target) === this.key(target))) return p;
      Turn.news('{name} has other plans now.', { name: Heroes.name(h) });
      const w = this.words(p);
      Turn.news(w.text, w.params);
    }
    return p;
  },
  drop(h) { G.plans = G.plans.filter((p) => p.hero !== h.id); },

  // is the ground for a plan still there
  holds(h, p) {
    const t = p.target;
    if (p.done || p.failed || (p.kind !== 'guard' && this.fear(h))) return false;
    if (p.kind === 'guard') { const c = World.castle(t.castle); return !!c && c.side === 'regent' && G.day - p.day < 3 && !(c.guest === h.id && G.day > p.day); }
    if (p.kind === 'help') { const c = World.castle(t.castle); return !!c && c.side === 'regent' && !(c.guest && c.guest !== h.id) && this.danger(c); }
    if (p.kind === 'fell') return Treaty.marked(G.objects[t.obj]);
    if (p.kind === 'scout') return !Fog.inSight('regent', t.x, t.y, h.l) && G.day - p.day < 6;
    if (p.kind === 'besiege') { const c = World.castle(t.castle); return !!c && c.side === 'you' && March.odds(h, c) >= REGENT_EDGE.castle * 0.85; }
    if (p.kind === 'hunt') {
      const s = G.regent.seen[t.hero];
      if (!World.hero(t.hero) || !s || G.day - s.day > REGENT_FORGET || Heroes.power(h) < s.power * REGENT_EDGE.hero * 0.9) return false;
      t.x = s.x; t.y = s.y;
      return !(h.x === s.x && h.y === s.y);
    }
    const o = G.objects[t.obj];
    return !!o && o.owner !== 'regent' && !(o.by && o.by.includes && (o.by.includes('regent') || o.by.includes(h.id))) && (!Fights.guarded(h, o) || this.odds(h, o) >= REGENT_EDGE.guard * 0.9);
  },
  // a hero in sight he should not meet
  fear(h) {
    return G.heroes.some((o) => o.side === 'you' && Fog.inSight('regent', o.x, o.y, o.l) && o.l === h.l && Math.max(Math.abs(o.x - h.x), Math.abs(o.y - h.y)) <= 9 && Heroes.power(o) > Heroes.power(h) * REGENT_FEAR);
  },
  // before his first attack day the land round the player's castles is left alone
  // the first day he goes for the player's castles and heroes: the difficulty's, or the mission's own (regent.war), where nothing stands between them
  warDay() { return ((MISSIONS[G.mission].regent || {}).war || {})[G.difficulty] || DIFFICULTY[G.difficulty].firstAttackDay; },
  tooEarly(o) { return G.day < this.warDay() && G.castles.some((c) => c.side === 'you' && c.l === (o.l || 0) && Math.max(Math.abs(o.x - c.x), Math.abs(o.y - c.y)) <= REGENT_DISTANCE); },
  // the part of the troops that stays in a castle when a captain leaves: more before his war begins
  homePart() { return G.day >= this.warDay() ? REGENT_HOME.war : REGENT_HOME.peace; },
  // … a part of all his troops, not of what the last captain left: else each captain who comes by thins the garrison again
  keep(c) {
    let all = Army.power(c.garrison);
    for (const h of G.heroes) if (h.side === 'regent') all += Army.power(h.army);
    return all * this.homePart() / G.castles.filter((k) => k.side === 'regent').length;
  },
  // creatures wait for their pay in his castles: they come before one more captain
  unpaid() { return G.castles.filter((c) => c.side === 'regent').reduce((n, c) => n + Castles.hirelings(c).reduce((m, r) => m + r.n * UNITS[r.unit].cost.gold, 0), 0) > REGENT_UNPAID; },
  // the troops he could pick up at a castle
  waiting(c) {
    let p = Math.max(0, Army.power(c.garrison) - this.keep(c));
    for (const r of Castles.hirelings(c)) p += Castles.most(c, r.unit) * Army.unitPower(r.unit) * 0.5;
    return p;
  },
  choose(h) {
    const reach = Path.flood(h), skip = h.skip || {}, war = G.day >= this.warDay(), mine = Heroes.power(h), all = [];
    const near = (o) => { let v = reach(o.x, o.y); if (v === Infinity) for (let d = 0; d < 9; d++) v = Math.min(v, reach(o.x + d % 3 - 1, o.y + Math.floor(d / 3) - 1)); return v; };
    const put = (kind, target, value, oil) => { if (oil < Infinity && !(skip[this.key(target)] > G.day)) all.push({ kind, target, oil, score: value / (2 + Path.daysFor(h, oil)) }); };
    const fear = this.fear(h);
    for (const c of G.castles) {
      if (c.l !== h.l) continue;
      const oil = c.guest === h.id ? 0 : near(c), at = { castle: c.id, x: c.x, y: c.y };
      if (c.side === 'regent') {
        // another captain is inside: the camp by the walls
        if (c.guest && c.guest !== h.id) { const t = this.camp(h, c, reach); if (t) put('guard', { castle: c.id, x: t.x, y: t.y }, fear ? 1e6 : 40, t.oil); continue; }
        const wait = this.waiting(c), poor = mine < REGENT_REST * (mine + wait);
        const threat = this.danger(c);
        // the other castle is in danger: whoever is nearest goes there with his troops, one captain a castle
        if (threat && !fear && oil > 0 && !G.plans.some((p) => p.kind === 'help' && p.hero !== h.id && p.target.castle === c.id)) { put('help', at, 12000, oil); continue; }
        put('guard', at, fear ? 1e6 : threat ? 9000 : poor ? 5000 : 60, oil);
      } else if (war && !fear) {
        const go = !(skip[c.id] > G.day) && March.against(h, c);
        if (!go || !(oil < Infinity || March.way(h, c))) continue;
        if (go.mate) at.mate = go.mate;
        // a castle on the chart but not seen yet: he sets out for it all the same
        const t = oil === Infinity ? this.toward(h, c, reach) : null;
        put('besiege', at, 9000, t ? t.oil + 2 * Math.hypot(t.x - c.x, t.y - c.y) : oil === Infinity ? 2 * Math.hypot(h.x - c.x, h.y - c.y) : oil);
      }
    }
    if (!fear) {
      const taken = new Set(G.plans.filter((p) => p.hero !== h.id).map((p) => p.target.obj));
      for (const id in G.objects) {
        const o = G.objects[id], worth = World.rule(o).worth;
        if (o.t === 'grove' && !(Treaty.marked(o) && !G.plans.some((p) => p.kind === 'fell' && p.hero !== h.id))) continue;
        if (!worth || o.l !== h.l || o.owner === 'regent' || taken.has(id) || !Fog.knows('regent', o) || this.tooEarly(o)) continue;
        if (o.t === 'keeper' || o.t === 'dwelling' || o.t === 'mill' || (o.by && (o.by.includes('regent') || o.by.includes(h.id)))) continue;
        if (Fights.guarded(h, o) && this.odds(h, o) < REGENT_EDGE.guard) continue;
        put(o.t === 'grove' ? 'fell' : o.owner === 'you' ? 'retake' : 'collect', { obj: id, x: o.x, y: o.y }, o.owner === 'you' ? worth * 1.4 : worth, near(o));
      }
      if (war) for (const id in G.regent.seen) {
        const s = G.regent.seen[id], foe = World.hero(id);
        if (foe && s.l === h.l && G.day - s.day <= REGENT_FORGET && mine >= s.power * REGENT_EDGE.hero) put('hunt', { hero: id, x: s.x, y: s.y }, 5000, near(s));
      }
      const edge = this.edge(h, reach);
      if (edge && !this.tooEarly(edge)) put('scout', { x: edge.x, y: edge.y }, 450, edge.oil);
    }
    all.sort((a, b) => b.score - a.score || (a.target.y * 1000 + a.target.x) - (b.target.y * 1000 + b.target.x));
    const best = (World.phased && all.find((p) => p.kind === 'besiege' || p.kind === 'guard' || !this.idle(h, p.target))) || all[0];
    if (!best) return null;
    const { mate, ...target } = best.target, p = this.setPlan(h, best.kind, target, best.oil);
    if (mate) March.agree(h, mate);
    return p;
  },
  // would he stand on a bank for more than a day before the ice comes, only to fetch something
  idle(h, t) {
    const w = Path.find(h, t.x, t.y), i = w && w.waits ? w.steps.findIndex((s) => s.wait) : -1;
    return i >= 0 && w.steps[i].day - (i ? w.steps[i - 1].day : 0) > 1;
  },
  // the nearest free tile two or three steps from a castle
  camp(h, c, reach) {
    let best = null;
    for (let y = c.y - 3; y <= c.y + 3; y++) for (let x = c.x - 3; x <= c.x + 3; x++) {
      const oil = reach(x, y);
      if (Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) < 2 || oil >= (best ? best.oil : Infinity) || !World.passable(x, y, h.l, h) || World.guardNear(x, y, h.l)) continue;
      best = { x, y, oil };
    }
    return best;
  },
  // the nearest seen tile with something unseen next to it
  edge(h, reach) {
    let best = null;
    for (let y = 1; y < World.h - 1; y++) for (let x = 1; x < World.w - 1; x++) {
      const oil = reach(x, y);
      if (oil >= (best ? best.oil : Infinity) || oil < 3 || !World.passable(x, y, h.l, h) || World.guardNear(x, y, h.l)) continue;
      if (Fog.seen(h.side, x + 1, y, h.l) && Fog.seen(h.side, x - 1, y, h.l) && Fog.seen(h.side, x, y + 1, h.l) && Fog.seen(h.side, x, y - 1, h.l)) continue;
      best = { x, y, oil };
    }
    return best;
  },

  // ── a day ──
  day() { const it = this.daySteps(); while (!it.next().done); },
  *daySteps() {
    this.look();
    // of two castles the one that sends the captains out has the first word on the gold every other day (regent.front of a map)
    const front = (MISSIONS[G.mission].regent || {}).front, first = (c) => (c.id === front && G.day % 2 ? 0 : 1);
    for (const c of G.castles.filter((k) => k.side === 'regent').sort((a, b) => first(a) - first(b))) this.castle(c);
    this.hireCaptain();
    yield { t: 'castles' };
    for (const h of G.heroes.filter((o) => o.side === 'regent')) {
      yield* this.captain(h);
      if (G.over) return;
    }
  },
  castle(c) {
    const saved = Orders.saves();   // the pay of a captain an order needs soon
    if (!saved) this.tradeFor(c);
    this.sell(c);
    const id = REGENT_BUILD.find((b) => Castles.canBuild(c, b).ok && Economy.stock('regent').gold - saved >= (BUILDINGS[b].cost.gold || 0));
    if (id) Castles.build(c, id);
    if (c.lens && c.lens.length) Castles.bless(c, c.lens[0]);
    // the first two days of a week go to troops; later gold is kept back for the next building and a missing captain
    const next = REGENT_BUILD.find((b) => !c.built[b] && (BUILDINGS[b].need || []).every((n) => c.built[n])), early = (G.day - 1) % WEEK < 2;
    let spare = Economy.stock('regent').gold - (saved || (this.missing() ? HERO_PRICE : 0)) - (early || !next ? 0 : BUILDINGS[next].cost.gold);
    if (this.danger(c)) spare = Economy.stock('regent').gold;
    for (const r of Castles.hirelings(c).reverse()) {
      const price = UNITS[r.unit].cost.gold, n = Math.min(Castles.most(c, r.unit), Math.floor(spare / price));
      if (n > 0 && Castles.hire(c, r.unit, n, 'garrison').ok) spare -= n * price;
    }
  },
  // what no building of his needs soon goes to the market while creatures wait for their pay
  sell(c) {
    if (!Economy.markets('regent') || !Castles.hirelings(c).some((r) => r.n && UNITS[r.unit].cost.gold * r.n > Economy.stock('regent').gold)) return;
    const need = {};
    for (const k of G.castles) if (k.side === 'regent') for (const b of REGENT_BUILD) if (!k.built[b] && !(BUILDINGS[b].up && !Castles.canTeach(k, BUILDINGS[b].tier))) for (const r in BUILDINGS[b].cost) need[r] = (need[r] || 0) + BUILDINGS[b].cost[r];
    for (const r of RESOURCES) if (r !== 'gold') { const n = Economy.stock('regent')[r] - Math.min(need[r] || 0, REGENT_STORE); if (n > 0) Economy.trade('regent', r, 'gold', n); }
  },
  // an enemy hero in sight near a castle
  danger(c) { return G.heroes.some((o) => o.side === 'you' && Fog.inSight('regent', o.x, o.y, o.l) && Math.max(Math.abs(o.x - c.x), Math.abs(o.y - c.y)) < 12); },
  // is a captain short who could be hired within two days
  missing() {
    const n = G.heroes.filter((h) => h.side === 'regent').length, R = G.regent;
    if (n >= ((MISSIONS[G.mission].regent || {}).max || REGENT_CAPTAINS) || !G.castles.some((c) => c.side === 'regent' && c.built.tavern) || (n && this.unpaid())) return false;
    return R.out.some((o) => o.day <= G.day + 2) || Object.keys(CAPTAINS).some((w) => !World.hero(w) && !R.out.some((o) => o.who === w));
  },
  // the next building fails only for a rare thing: the market gives it for spare gold
  tradeFor(c) {
    if (!Economy.markets('regent')) return;
    const rate = MARKET_RATE[Math.min(Economy.markets('regent'), MARKET_RATE.length - 1)];
    for (const id of REGENT_BUILD) {
      if (c.built[id] || (BUILDINGS[id].need || []).some((n) => !c.built[n]) || (BUILDINGS[id].up && !Castles.canTeach(c, BUILDINGS[id].tier))) continue;
      const short = Economy.short('regent', BUILDINGS[id].cost);
      if (!short) return;
      let price = BUILDINGS[id].cost.gold;
      for (const r in short) if (r !== 'gold') price += Math.ceil(short[r] * RES[r].worth / rate) + 1;
      if (price > Economy.stock('regent').gold) continue;
      for (const r in short) Economy.trade('regent', 'gold', r, Math.ceil(short[r] * RES[r].worth / rate) + 1);
      return;
    }
  },
  hireCaptain() {
    if (G.heroes.some((h) => h.side === 'regent') && this.unpaid()) return;
    this.recruit();
  },
  // a captain from the tavern of a castle with a free gate, for the usual price; null when there is no room, gold or man
  recruit() {
    const M = MISSIONS[G.mission].regent || {}, R = G.regent, own = G.heroes.filter((h) => h.side === 'regent');
    if (own.length >= (M.max || REGENT_CAPTAINS)) return null;
    const free = G.castles.filter((k) => k.side === 'regent' && k.built.tavern && !World.heroAt(k.x, k.y, k.l));
    // of two castles the one in danger, then the one at the front, then the one with more troops to lead
    const c = free.sort((a, b) => this.danger(b) - this.danger(a) || (b.id === M.front) - (a.id === M.front) || Army.power(b.garrison) - Army.power(a.garrison))[0];
    if (!c || Economy.short('regent', { gold: HERO_PRICE })) return null;
    const back = R.out.find((o) => o.day <= G.day);
    const who = back ? back.who : Object.keys(CAPTAINS).find((w) => !own.some((h) => h.who === w) && !R.out.some((o) => o.who === w));
    if (!who) return null;
    Economy.pay('regent', { gold: HERO_PRICE });
    const h = Heroes.make(who, 'regent', c.x, c.y, c.l);
    if (back) {
      Object.assign(h, back.keep);
      R.out = R.out.filter((o) => o !== back);
      const m = R.memory[who];
      if (m) Turn.news(REGENT_LINES[m.style], { name: Heroes.name(h) });
    }
    G.heroes.push(h);
    Heroes.place(h, c.x, c.y);
    Heroes.morning(h, true);
    Fog.touch('regent');
    return h;
  },
  // troops of the castle → the captain, the ones that answer his last defeat first; a part stays at home
  arm(h, c) {
    const m = G.regent.memory[h.who], likes = m ? REGENT_ANSWER[m.style] : () => false, keep = this.keep(c);
    const order = c.garrison.map((s, i) => i).filter((i) => c.garrison[i])
      .sort((a, b) => likes(UNITS[c.garrison[b].u]) - likes(UNITS[c.garrison[a].u]) || UNITS[c.garrison[b].u].tier - UNITS[c.garrison[a].u].tier);
    for (const i of order) {
      const s = c.garrison[i], one = Army.unitPower(s.u), n = Math.min(s.n, Math.floor((Army.power(c.garrison) - keep) / one));
      if (n > 0 && Army.add(h.army, s.u, n)) { s.n -= n; if (!s.n) c.garrison[i] = null; }
    }
    for (let i = 0; i < ARMY_SLOTS; i++) if (h.army[i]) Castles.upgrade(c, h.army, i);
  },

  *captain(h) {
    const order = this.plan(h);
    if (order && order.order) return yield* Orders.captain(h, order);
    for (let act = 0; act < REGENT_ACTS; act++) {
      if (!World.hero(h.id) || G.over) return;
      const home = G.castles.find((c) => c.guest === h.id);
      if (home && act === 0) this.arm(h, home);
      let p = this.plan(h);
      if (!p || !this.holds(h, p)) p = this.choose(h);
      if (!p) return this.drop(h);
      if (p.kind === 'guard' && ((home && home.id === p.target.castle) || (h.x === p.target.x && h.y === p.target.y))) return;
      if (p.leave > G.day) return;                             // two go together: the day has been told (sim/regent-march.js)
      const way = this.way(h, p);
      if (!way) { this.skip(h, p); continue; }
      const r = Heroes.move(h, way.steps);
      yield { t: 'captain', hero: h.id, kind: p.kind, end: r.end, moved: r.moved, seen: Fog.inSight('you', h.x, h.y, h.l) };
      if (r.end === 'fight') {
        const F = r.fight, foe = F.kind === 'castle' ? World.castle(F.target) : F.kind === 'hero' ? World.hero(F.target) : G.objects[F.target];
        const war = G.day >= this.warDay() || F.kind === 'guards';
        const at = F.kind === 'castle' && p.with ? March.before(h, foe) : null;
        if (at === 'wait') return;
        if (!war || at === 'off' || (!at && this.odds(h, foe) < (F.kind === 'guards' ? REGENT_EDGE.guard : F.kind === 'castle' ? REGENT_EDGE.castle : REGENT_EDGE.hero) * 0.85)) { this.skip(h, p); continue; }
        const byHand = F.def.side === 'you' ? yield { t: 'fight', fight: F } : null;
        const done = byHand ? Fights.finish(F, byHand) : Fights.run(F);
        if (F.def.side === 'you') yield { t: 'fought', fight: F, result: done };
        if (!done.won) return;
        this.answer(h, done.visit, F.target);
      } else if (r.end === 'visit') this.answer(h, r.visit, r.thing);
      else if (r.end === 'oil') return;
      else if (r.end === 'meet' || r.end === 'blocked') { this.skip(h, p); continue; }
      const t = p.target;
      if (h.x === t.x && h.y === t.y) p.done = true;
    }
  },
  // the way of a plan; a place he has not seen yet: to where he sees more of the ground near it
  way(h, p) {
    const t = p.target, w = Path.find(h, t.x, t.y);
    // a free way that waits for the ice, and a guard he can beat on a quicker one: he does not stand on the bank for days
    if (w && w.waits) {
      const g = PhasePath.past(h, t.x, t.y);
      if (g && g.stop && g.days + 1 < w.days && this.odds(h, G.objects[g.stop]) >= REGENT_EDGE.guard) return g;
    }
    if (w && (!w.stop || this.odds(h, G.objects[w.stop]) >= REGENT_EDGE.guard)) return w;
    if (w || Fog.seen(h.side, t.x, t.y, h.l)) return null;
    const near = this.toward(h, t, Path.flood(h)), to = near && Path.find(h, near.x, near.y);
    if ((!to || to.waits) && World.phased) return this.gate(h, t) || to;
    // a castle behind guards: in war he goes up to the guard who stands no further from it than his own feet would bring him
    if (p.kind !== 'besiege' || G.day < this.warDay() + REGENT_BREAK[G.difficulty]) return to;
    const g = this.gate(h, t), o = g && G.objects[g.at], far = (q) => Math.hypot(q.x - t.x, q.y - t.y);
    return g && (!to || far(o) <= far(near) + 2) ? g : to;
  },
  // the way to a guard he can beat who stands nearer to the target; `at` = the guard
  gate(h, t) {
    let best = null, d0 = Math.hypot(h.x - t.x, h.y - t.y) + 12;
    for (const id in G.objects) {
      const o = G.objects[id];
      if (o.t !== 'guards' || o.l !== h.l || !Fog.knows('regent', o) || this.odds(h, o) < REGENT_EDGE.guard) continue;
      const d = Math.hypot(h.x - o.x, h.y - o.y) + Math.hypot(o.x - t.x, o.y - t.y);
      if (d >= d0) continue;
      const w = Path.find(h, o.x, o.y);
      if (w && !w.waits) { d0 = d; best = w; w.at = id; }
    }
    return best;
  },
  // a place not seen yet: the reachable tile near it from which something new can be seen, { x, y, oil }; null when he has seen all he can
  // reach. (The tile nearest as the crow flies led every captain to the same bank or shut pass, and home again, week after week.)
  toward(h, t, reach) {
    let best = null, far = Infinity;
    for (let y = 1; y < World.h - 1; y++) for (let x = 1; x < World.w - 1; x++) {
      const oil = reach(x, y);
      if (oil === Infinity || oil < 1 || Math.hypot(x - t.x, y - t.y) + oil * 0.25 >= far || !World.passable(x, y, h.l, h) || World.guardNear(x, y, h.l)) continue;
      if (Fog.seen(h.side, x + 1, y, h.l) && Fog.seen(h.side, x - 1, y, h.l) && Fog.seen(h.side, x, y + 1, h.l) && Fog.seen(h.side, x, y - 1, h.l)) continue;
      far = Math.hypot(x - t.x, y - t.y) + oil * 0.25; best = { x, y, oil };
    }
    return best;
  },
  // a target that did not work is left alone for some days; the plan falls (choose() makes the next one and tells of it)
  skip(h, p) { h.skip = h.skip || {}; h.skip[this.key(p.target)] = G.day + (p.kind === 'besiege' ? 7 : 4); p.failed = true; },
  key(t) { return t.obj || t.castle || t.hero || t.x + ':' + t.y; },
  answer(h, r, id) {
    if (!r || !r.ok || !r.ask || !G.objects[id]) return;
    const first = r.ask.options[0];
    if (first) Heroes.visit(h, G.objects[id], G.objects[id].t === 'chest' && Economy.stock('regent').gold > 5000 ? 'xp' : first.id);
  },

  // ── what he remembers ──
  remember(h, style) { G.regent.memory[h.who] = { style, day: G.day, n: ((G.regent.memory[h.who] || {}).n || 0) + 1 }; if (G.plans.some((p) => p.hero !== h.id && !p.known)) this.reveal(true); },
  lost(h) {
    Orders.lost(h);
    this.drop(h);
    const keep = {};
    for (const k of ['level', 'xp', 'drill', 'cover', 'focus', 'breath', 'skills', 'spells', 'offers']) keep[k] = h[k];
    G.regent.out.push({ who: h.who, day: G.day + REGENT_RETURN, keep });
  }
};
