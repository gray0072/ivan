'use strict';

// Starglass — two players for the measurements, through the same functions the screens use (Path, Heroes, Castles, Turn) and
// with the player's fog. careful: saves for buildings, trades, upgrades, uses dwellings, waits for a clear edge, brings
// troops, guards the home. careless: attacks at "fair", builds only the first homes, never upgrades or trades, spends his
// gold as it comes and goes home only when more waits there than he leads. Loaded into the context of testworld.js
// by bot.js and the checks: play(ctx, { mission, difficulty, seed, style, days, wood, satchel, sea }) → a row of the table.
// satchel = true: Ilva comes with what a player typically brings from the mission before (SATCHEL; the rules: sim/carry.js), its level
// choices still open so that each style makes its own. Most players have it; without it she begins fresh.
// wood = what the careful player makes of the treaty of mission 3: 'keep' (the default: greets, takes notices down, plants, leaves
// a watch when it pays, uses root ways, bands, homes and tasks), 'ignore' (walks past all of it; hires where a home is open),
// 'cut' (every grove he can reach falls for its timber; no root ways, no bands, no tasks). His groves are worth to him what the keeper's
// are: at half of that he cut nothing in 25 of 40 games on Hard, and the row told nothing about cutting. `cuts` of a row = groves felled by whom.
// At sea (mission 6) both buy ships and the careful one has a plan for the dam, `sea` (tools/bot-sea.js).
// Below the ice (mission 4) both go: every place has its layer, an open ring nobody has gone through is new ground, a known link is a deed
// worth the way when it opens a castle (the part "below the ice").
// In a city under siege (mission 5) both follow tools/bot-siege.js until the ring breaks.

const CODE = `const Bot = (() => {
  const STYLE = {
    careful: { edge: 1.6, siege: 1.45, hero: 1.35, second: true, home: 0.1, watch: 0.25, fear: 1.1,
      build: ['home3', 'hall2', 'market', 'hall3', 'home4', 'home1b', 'home3b', 'wall1', 'home2b', 'forge', 'tower1', 'home4b', 'home5', 'home6', 'home5b', 'tower2', 'hall4', 'home7'] },
    careless: { edge: 1.0, siege: 1.0, hero: 0.95, second: false, home: 0, watch: 0, fear: Infinity, build: ['home3', 'hall2', 'tower1', 'market', 'home4', 'hall3'] }
  };
  const LOOK = { days: 5, part: 0.7, least: 900 };   // a guess about a castle older than so many days is looked at again, with this part of the troops last seen there (never seen: with this power)
  const DREAD = { days: 8, edge: 1.05, tiles: 14 };
  const GUARD = 150;               // power the careful player leaves in a castle in war: a lone captain does not walk in
  const SEARCH = 45;               // from this day a careful player who knows no way to the castle he wants looks for one before all else
  // what a player typically brings along: seen in a real playthrough on Easy
  const SATCHEL = { m2: { level: 3, spells: [], piece: 'thimble' }, m3: { level: 5, spells: ['kindle', 'mend', 'icicle'], piece: 'sailcloak' }, m4: { level: 7, spells: ['kindle', 'mend', 'icicle', 'windUp', 'glacierShield'], piece: 'thimble' },
    m5: { level: 10, spells: ['kindle', 'mend', 'icicle', 'windUp', 'glacierShield', 'overwind'], piece: 'sailcloak' },
    m6: { level: 10, spells: ['kindle', 'mend', 'icicle', 'windUp', 'glacierShield', 'overwind'], piece: 'sailcloak' } };
  const WOOD = 0.5;   // × the worth of the wood's things: at 1 he walked after groves and tasks while the Regent took his castles, and won Hard 53 % instead of 73 %
  let S, errors, goal, gates, wood, ends, endsAt, dread, called;
  const you = () => G.heroes.filter((h) => h.side === 'you');
  const foes = () => G.heroes.filter((h) => h.side === 'regent' && Fog.inSight('you', h.x, h.y, h.l));
  const main = () => you().slice().sort((a, b) => Heroes.power(b) - Heroes.power(a))[0];
  const gold = () => Economy.stock('you').gold;
  // the strongest captain he has seen of late: while he is weaker, he does nothing in the wood that is far from a castle of his
  function watchful() { for (const f of foes()) { const p = Heroes.power(f); if (!f.passes && (p >= dread.power || G.day - dread.day > DREAD.days)) dread = { power: p, day: G.day }; } }
  const exposed = (h, o) => G.day - dread.day <= DREAD.days && Heroes.power(h) < dread.power * DREAD.edge && !G.castles.some((c) => c.side === 'you' && Math.max(Math.abs(o.x - c.x), Math.abs(o.y - c.y)) <= DREAD.tiles);
  // a castle of the Regent he can see, with a captain in it who could come out in the night stronger than he is
  const sally = (h) => G.castles.find((c) => c.side === 'regent' && c.guest && c.l === h.l && Math.max(Math.abs(c.x - h.x), Math.abs(c.y - h.y)) < 9 && Fog.inSight('you', c.x, c.y, c.l) && Heroes.power(World.hero(c.guest)) + Army.power(c.garrison) * 0.6 > Heroes.power(h) * S.fear);
  // how much stronger than a castle he wants to be; after two months of standing face to face he takes a smaller edge
  const siegeEdge = () => S.siege * (S.second && G.day > 60 ? 0.85 : 1);
  const war = () => G.day >= Regent.warDay() - 2;
  // the captain who may stand at the gate within three days: one in sight near it, or one whose plan is known
  const siege = (c) => foes().filter((f) => !f.passes && f.l === c.l && Math.abs(f.x - c.x) < 16 && Math.abs(f.y - c.y) < 16).concat(Regent.plans().filter((p) => p.kind === 'besiege' && p.target.castle === c.id && p.due - G.day <= 3).map((p) => World.hero(p.hero)).filter(Boolean))
    .sort((a, b) => Heroes.power(b) - Heroes.power(a))[0];
  // is his castle in danger: a stronger captain in sight near it, or a plan against it that is known. The announced raid is
  // no siege: raid() leaves troops for it, the main hero does not turn round
  const threat = (c) => foes().some((f) => !f.passes && f.l === c.l && Math.abs(f.x - c.x) < 16 && Math.abs(f.y - c.y) < 16 && Heroes.power(f) > Army.power(c.garrison)) || Regent.plans().some((p) => p.kind === 'besiege' && p.target.castle === c.id);
  // the careful player leaves troops for a captain who comes for a fee (sim/orders.js)
  const raid = (c) => S.second && Regent.plans().some((p) => p.kind === 'raid' && p.target.castle === c.id);
  const next = (c) => S.build.find((b) => !c.built[b] && (BUILDINGS[b].need || []).every((n) => c.built[n]));
  // what a task he has taken still wants of a thing
  const promised = (r) => Object.entries(MISSIONS[G.mission].quests ? Quests.all() : {}).reduce((n, [id, Q]) => n + (Q.aim.k === 'bring' && (G.quests[id] || {}).s === 'taken' ? Q.aim.res[r] || 0 : 0), 0) + (S.second ? deeds().reduce((n, k) => n + ((k.cost || {})[r] || 0), 0) : 0);
  // the careful player at the market: sells what no planned building needs, buys the thing the next building lacks
  function market(c) {
    if (!S.second || !Economy.markets('you')) return;
    const need = {}, st = Economy.stock('you');
    for (const b of S.build) if (!c.built[b]) for (const r in BUILDINGS[b].cost) need[r] = (need[r] || 0) + BUILDINGS[b].cost[r];
    for (const r of ['timber', 'stone', 'glass', 'copper', 'stardust', 'frostsalt']) { const spare = st[r] - Math.min(need[r] || 0, 14) - 2 - promised(r); if (spare > 0) Economy.trade('you', r, 'gold', spare); }
    const b = next(c), short = b && Economy.short('you', BUILDINGS[b].cost), rate = MARKET_RATE[Math.min(Economy.markets('you'), MARKET_RATE.length - 1)];
    for (const k of deeds()) { const { oil, ...res } = k.cost || {}, lack = Economy.short('you', res); if (lack && !lack.gold) for (const r in lack) { const n = Math.ceil(lack[r] * RES[r].worth / rate) + 1; if (n < st.gold * 0.5) Economy.trade('you', 'gold', r, n); } }
    if (!short || short.gold) return;
    let price = BUILDINGS[b].cost.gold;
    for (const r in short) price += Math.ceil(short[r] * RES[r].worth / rate) + 1;
    if (price <= st.gold) for (const r in short) Economy.trade('you', 'gold', r, Math.ceil(short[r] * RES[r].worth / rate) + 1);
  }
  // great creatures cost a rare thing too: with gold to spare he buys it, else they stand free for weeks beside a full chest.
  // → the gold it took
  function rare(c, spare) {
    const had = gold(), rate = MARKET_RATE[Math.min(Economy.markets('you'), MARKET_RATE.length - 1)];
    if (!rate) return 0;
    for (const r of Castles.hirelings(c).reverse()) {
      const cost = UNITS[r.unit].cost, left = spare - (had - gold()), more = {};
      if (!r.n || Object.keys(cost).length < 2) continue;
      let price = cost.gold;
      for (const q in cost) if (q !== 'gold') price += cost[q] * RES[q].worth / rate;
      const n = Math.min(r.n, Math.floor(left / price));
      for (const q in cost) if (q !== 'gold') { more[q] = cost[q] * n - Economy.stock('you')[q]; if (more[q] > 0) Economy.trade('you', 'gold', q, Math.ceil(more[q] * RES[q].worth / rate) + 1); }
    }
    return had - gold();
  }
  // what a building lacks is gold alone, and no more than a few days of it
  function lacksGold(c, b) {
    if (c.builtToday || (BUILDINGS[b].need || []).some((n) => !c.built[n])) return false;
    const s = Economy.short('you', BUILDINGS[b].cost);
    return !!s && Object.keys(s).every((r) => r === 'gold') && s.gold <= (Economy.income('you').total.gold || 0) * 5;
  }
  function castle(c) {
    if (c.lens && c.lens.length) Castles.bless(c, c.lens[0]);
    market(c);
    // dear buildings wait while many creatures are free to hire: walls of gold do not fight
    const free = Castles.hirelings(c).reduce((n, r) => n + r.n * UNITS[r.unit].cost.gold, 0);
    for (const b of S.build) { if (c.built[b]) continue; const r = Castles.canBuild(c, b), dear = BUILDINGS[b].cost.gold; if (S.second && dear > 2000 && !BUILDINGS[b].gold && gold() - dear < free * 0.6) continue; if (r.ok) { Castles.build(c, b); break; }
      // a hall that lacks only gold is saved for: cheaper buildings after it do not eat the savings
      if (S.second && BUILDINGS[b].gold && !threat(c) && lacksGold(c, b)) break;
      if (!r.why || !r.go) errors.push('refusal ' + b); }
    if (!c.guest && G.tavern.offer.length && (!you().length || (S.second && you().length < 2 && c.built.hall3 && gold() > 4500))) Castles.hireHero(c, G.tavern.offer[0]);
    // the careful player keeps the gold for the next building and hires the free ones when his army is there to take them
    const h = World.hero(c.guest), m = main(), b = S.second && next(c);
    let spare = gold() - (b && !threat(c) && !(h && h === m) ? BUILDINGS[b].cost.gold : 0);
    // … but for a castle of his own from two days before the Regent's war on: gold in a chest holds no wall
    if (S.second && !h && !threat(c) && G.day > 1) spare = raid(c) && Army.power(c.garrison) < 100 ? Math.min(gold(), 900) : war() || islander() ? Math.max(0, gold() - (b && lacksGold(c, b) ? BUILDINGS[b].cost.gold : 0)) : 0;
    if (S.second && spare > 0) spare -= rare(c, spare);
    for (const r of Castles.hirelings(c).reverse()) { const n = Math.min(Castles.most(c, r.unit), Math.floor(spare / UNITS[r.unit].cost.gold)); if (n > 0 && Castles.hire(c, r.unit, n, 'garrison').ok) spare -= n * UNITS[r.unit].cost.gold; }
    if (!h) return;
    // the strongest hero takes the troops; a part of the garrison stays with a careful player
    if (h === m || Heroes.power(h) < 60) {
      const keep = h === m ? raid(c) ? Math.min(100, Army.power(c.garrison)) : (war() && S.second ? Math.min(Army.power(c.garrison), Math.max(Army.power(c.garrison) * S.watch, GUARD, doorstep(c))) : Army.power(c.garrison) * S.home) * (G.day < 7 ? 0 : 1) : Army.power(c.garrison) * 0.8;
      if (S.second) for (let i = 0; i < ARMY_SLOTS; i++) { if (c.garrison[i]) Castles.upgrade(c, c.garrison, i); if (h.army[i]) Castles.upgrade(c, h.army, i); }
      // six places are full: the weakest stack changes places with a much stronger one of the garrison
      if (S.second && h === m) for (let k = 0; k < 3; k++) {
        const v = (q) => (q ? q.n * Army.unitPower(q.u) : 0), full = h.army.every(Boolean);
        const weak = h.army.reduce((b, q, i) => (v(q) < v(h.army[b]) ? i : b), 0), best = c.garrison.reduce((b, q, i) => (q && !h.army.some((x) => x && x.u === q.u) && v(q) > v(c.garrison[b]) ? i : b), 0);
        if (!full || !c.garrison[best] || h.army.some((x) => x.u === c.garrison[best].u) || v(c.garrison[best]) < v(h.army[weak]) * 1.5) break;
        Castles.swap(h.army, weak, c.garrison, best, undefined, h);
      }
      for (let i = ARMY_SLOTS - 1; i >= 0; i--) { const s = c.garrison[i]; if (!s) continue; const n = Math.min(s.n, Math.floor((Army.power(c.garrison) - keep) / Army.unitPower(s.u) + 1e-6)); if (n > 0 && Army.add(h.army, s.u, n)) { s.n -= n; if (!s.n) c.garrison[i] = null; } }
      if (h === m) room(h, c);
    }
  }
  // a band waits at the Moot and the army is full: the weakest stacks stay in the garrison, when the band is stronger than they are
  function room(h, c) {
    if (!S.second || wood !== 'keep' || !Treaty.on()) return;
    const v = (q) => q.n * Army.unitPower(q.u), band = Treaty.state().bands[0];
    if (!band || fits(h, band)) return;
    const gain = TREATY.bands[band].reduce((n, [u, k]) => n + k * Army.unitPower(u), 0), order = h.army.map((q, i) => i).filter((i) => h.army[i]).sort((a, b) => v(h.army[a]) - v(h.army[b])), out = [];
    let cost = 0;
    const left = { army: deepCopy(h.army) };
    for (const i of order) { if (fits(left, band)) break; cost += v(h.army[i]); out.push(i); left.army[i] = null; }
    if (cost < gain && fits(left, band)) for (const i of out) { const q = h.army[i]; if (Army.add(c.garrison, q.u, q.n)) h.army[i] = null; }
  }
  // the troops that would come along from this castle now: the garrison and what the gold can hire there. (The sum over all castles
  // sent him back to the nearer one again and again for troops that stood in the other.)
  function waiting(c) {
    let p = Math.max(0, Army.power(c.garrison) - (raid(c) ? 100 : war() && S.second ? Math.max(GUARD, doorstep(c)) : 0)), left = gold();
    for (const r of Castles.hirelings(c).reverse()) { const n = Math.min(r.n, Math.floor(left / UNITS[r.unit].cost.gold)); p += n * Army.unitPower(r.unit); left -= n * UNITS[r.unit].cost.gold; }
    return p;
  }
  // what he knows of a castle of the Regent is old and he may be strong enough: the careful player goes where he can see the walls,
  // and no nearer. → the tile to look from { x, y, oil, worth }, or null
  function lookout(h, c, reach) {
    const old = (G.regent.castles.you || {})[c.id], walls = BATTLE.wallStrength[Castles.walls(c)], power = Heroes.power(h);
    if (Fog.inSight('you', c.x, c.y, c.l) || (old && G.day - old.day < LOOK.days) || power < (old ? old.power * walls * LOOK.part : LOOK.least)) return null;
    let best = null;
    const R = Heroes.sight(h);
    for (let y = c.y - R; y <= c.y + R; y++) for (let x = c.x - R; x <= c.x + R; x++) {
      if (!World.inside(x, y, c.l) || Math.hypot(x - c.x, y - c.y) > R - 0.5) continue;
      const oil = reach(x, y, c.l);
      if (oil < (best ? best.oil : Infinity) && World.passable(x, y, c.l, h) && !World.guardNear(x, y, c.l)) best = { x, y, l: c.l, oil };
    }
    // whom he saw there last he would beat now: the look is the first step of the march
    return best && { ...best, worth: old && power >= siegeEdge() * old.power * walls ? 12000 : 5000 };
  }
  // what a thing is worth to a player: a gold working most, the first of its kind more than the second
  function worth(h, o) {
    if (o.t === 'keeper') return 4000;
    if (G.siege) { const v = BotSiege.worth(o); if (v !== null) return v; }      // the siege (tools/bot-siege.js)
    if (World.depth > 1) { const v = below(h, o); if (v !== null) return v; }
    if (Sea.on()) { const v = atSea(h, o); if (v !== null) return v; }
    if (S.second && Treaty.on()) { const v = woods(h, o); if (v !== null) return o.t === 'grove' && (wood === 'cut' || Treaty.castle(o)) ? v * (exposed(h, o) ? 0.3 : 1) : (exposed(h, o) ? v * 0.1 : called ? v * 0.3 : v) * WOOD; }
    if (o.t === 'guards') return 1500;
    if (o.t === 'mine') return o.res === 'gold' ? 4000 : Object.values(G.objects).some((q) => q.t === 'mine' && q.res === o.res && q.owner === 'you') ? 1200 : S.second && (o.res === 'timber' || o.res === 'stone') ? 3200 : 2000;
    // the lodge is worth the way when its posts are read: then a second hero joins for nothing
    if (o.t === 'lodge' && S.second) { const q = G.quests[o.id]; return !q || q.done ? 0 : q.n >= q.need ? 5000 : 300; }
    if (o.t === 'post' && S.second && Wayside.lodges().length) return 2200;
    if (o.t === 'mill') return o.week === Math.ceil(G.day / WEEK) ? 0 : MILL_GOLD;
    if (o.t === 'dwelling') return S.second && o.pool >= UNITS[o.unit].growth && Army.room(h.army, o.unit) && gold() > UNITS[o.unit].cost.gold * o.pool * 1.5 ? 900 : 0;
    if (o.t === 'tower' && o.keeper) return 3000;
    return World.rule(o).worth;
  }
  // ── below the ice (mission 4) ──
  // the links he knows of that are worth their price: what opens a castle he has not got, and the shut store
  function deeds() { return World.depth > 1 && G.links ? Links.list().filter((k) => !k.done).map((k) => Links.def(k.id)) : []; }
  const opens = { door: 'sealwax', bell: 'sealwax', dam: 'countersign' };
  // null = nothing of the ice
  function below(h, o) {
    if (o.t === 'link') {
      const k = Links.def(o.link), { oil = 0, ...res } = (k && k.cost) || {}, c = k && opens[k.id] && World.castle(opens[k.id]);
      if (!k || Links.done(k.id) || !Links.list().some((q) => q.id === k.id) || Economy.short('you', res) || oil > h.oilMax) return 0;
      return c ? (c.side === 'you' ? 0 : 6000) : (k.wake || []).length ? 1200 : 2000;
    }
    if (o.t === 'portal') { if (Fights.guarded(h, o)) return Gates.awake(o) ? 2500 : 0; const p = Gates.other(o); return p && Gates.open(o, h).ok && !Fog.seen('you', p.x, p.y, p.l) ? 2600 : 0; }
    if (o.t === 'page') return S.second ? 1000 : 0;
    return null;
  }
  // ── the sea (mission 6): tools/bot-sea.js ──${require('./bot-sea').CODE}
  // ── the wood of mission 3 ──
  // what its things are worth to the careful player; null = the wood has no word on it
  function woods(h, o) {
    if (o.t === 'grove') return wood === 'keep' ? grove(h, o) : wood === 'cut' && o.state === 'stands' ? 3000 : 0;
    if (o.t === 'dwelling' && o.pact) {
      const n = Treaty.refuse(o) || !Army.room(h.army, o.unit) ? 0 : Math.min(o.pool, Math.floor(purse() / Visits.price(h, o).gold)), p = n * Army.unitPower(o.unit);
      return p < Heroes.power(h) * 0.04 ? 0 : 900 + 10 * p;
    }
    if (wood !== 'keep') return ['council', 'rootway', 'person', 'find', 'captive'].includes(o.t) ? 0 : null;
    if (o.t === 'council') return Treaty.state().bands.some((b) => fits(h, b)) ? 6000 : 0;
    const task = o.quest && G.quests[o.quest], ask = task ? task.s : 'new';
    if (o.t === 'person') return ask === 'done' || ask === 'late' ? 0 : Quests.ready(o.quest) ? 3500 : ask === 'new' ? 700 : 0;
    if (o.t === 'find' || o.t === 'captive') return ask === 'taken' ? 2800 : 1400;
    if (o.t === 'guards') return Object.keys(Quests.all()).some((id) => Quests.all()[id].aim.obj === o.id && (G.quests[id] || {}).s === 'taken') ? 2800 : null;
    return null;
  }
  // the gold he can spend in the wood: what neither the creatures free in his castles nor their next buildings want (his own cost less
  // for the same strength: a player who spent it all in the wood won half as often on Hard)
  function purse() {
    let left = gold();
    for (const c of G.castles) if (c.side === 'you') { const b = next(c); left -= (b ? BUILDINGS[b].cost.gold : 0) + Castles.hirelings(c).reduce((n, r) => n + r.n * UNITS[r.unit].cost.gold, 0); }
    return Math.max(0, left);
  }
  const fits = (h, b) => { const army = deepCopy(h.army); return TREATY.bands[b].every(([u, n]) => Army.add(army, u, n)); };
  // the stack that can best be spared for a watch, when the grove holds up a step or keeps soldiers and the watch costs a small part of the army
  function sentry(h, o) {
    if (Treaty.watched(o) || !(Treaty.forecast(-1).loses.length || Treaty.castle(o))) return -1;
    let best = -1, least = Heroes.power(h) * 0.06;
    h.army.forEach((q, i) => { const p = Treaty.part(h, i) * (q ? Army.unitPower(q.u) : 0); if (p && p < least) { least = p; best = i; } });
    return best;
  }
  function grove(h, o) {
    if (o.state === 'felled') return gold() < TREATY.plant.gold * 1.4 ? 0 : Treaty.forecast(1).gives.length || Treaty.castle(o) ? 3500 : 1800;
    if (o.state !== 'stands') return 0;
    if (o.falls) return Treaty.forecast(-1).loses.length || Treaty.castle(o) ? 6000 : 2000;
    const guard = sentry(h, o) >= 0;
    return o.owner !== 'you' ? (guard && Treaty.castle(o) ? 3000 : 1400) : guard ? (Treaty.castle(o) ? 2500 : 900) : 0;
  }
  // the root ways he may use now: where each comes out and how far everything is from there (once a day for a hero)
  function roots(h, reach) {
    if (wood !== 'keep' || !S.second || !Treaty.on() || !Treaty.open('ways')) return [];
    if (endsAt !== G.day + h.id) { ends = {}; endsAt = G.day + h.id; }
    const out = [];
    for (const id in G.objects) {
      const o = G.objects[id], end = o.t === 'rootway' && G.objects[o.to], oil = end && Fog.knows('you', o) ? reach(o.x, o.y) : Infinity;
      if (oil === Infinity || World.heroAt(end.x, end.y, end.l)) continue;
      out.push({ o, end, oil: oil + TREATY.wayOil, from: ends[id] = ends[id] || Path.flood({ ...h, x: end.x, y: end.y, l: end.l }) });
    }
    return out;
  }
  // the careful player compares the ways to a castle: the days (with the wait for the ice) and what the guards on each would
  // cost him, from the way with nobody on it to the shortest. → { stop: the first guard on the best one, or nothing } or null
  function route(h, c, power) {
    const all = Object.values(G.objects).filter((o) => o.t === 'guards' && Fog.knows('you', o)), had = h.passes;
    let best = null;
    for (const cap of [Infinity, 5, 3, S.edge]) {
      h.passes = all.filter((g) => Fights.guess(h, g) * cap <= power).map((g) => g.id);
      const way = Path.find(h, c.x, c.y, c.l), met = [];
      h.passes = had;
      if (!way || way.stop) continue;
      for (const s of way.steps) { const g = World.guardNear(s.x, s.y, s.l === undefined ? h.l : s.l); if (g && g.t === 'guards' && !met.includes(g)) met.push(g); }
      const price = way.days + met.reduce((v, g) => v + 5 * Math.pow(Fights.guess(h, g) / power, 1.5), 0);
      if (!best || price < best.price) best = { price, stop: met[0] || null };
    }
    return best;
  }
  function target(h, skip) {
    const power = Heroes.power(h), head = main() === h;
    watchful();
    // half as many troops as he leads wait at home: they come before the wood
    called = Treaty.on() && head && G.castles.some((c) => c.side === 'you' && !c.guest && waiting(c) > power * 0.5);
    const reach = Path.flood(h), list = [];
    const beside = (from, o) => { let v = Infinity; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) v = Math.min(v, from(o.x + x, o.y + y, o.l || 0)); return v; };
    // the best root way to a thing: { way, oil }, or null when his own feet are as quick
    const down = roots(h, reach), under = (o, foot) => { let best = null; for (const w of down) { const oil = w.oil + beside(w.from, o); if (oil + 2 < (best ? best.oil : foot)) best = { way: w.o, oil }; } return best; };
    // they lead to the Regent's side: home and on the march he takes them always, for a pile or a working only when he is stronger than
    // the strongest captain he has met (a weak hero who went collecting through them was caught there)
    const bold = power >= dread.power * S.hero && dread.power > 0;
    const near = (o) => { const foot = beside(reach, o), w = down.length && (bold || o.garrison) && under(o, foot); return w ? w.oil : foot; };
    // a goal of yesterday is kept unless something much better has come up
    const put = (o, value, id, oil = near(o)) => { if (value && oil < Infinity && !skip.has(id)) list.push({ x: o.x, y: o.y, l: o.l === undefined ? h.l : o.l, id, score: value * (goal[h.id] === id ? 1.4 : 1) / (0.4 + oil / h.oilMax) }); };
    const bad = foes().find((f) => Heroes.power(f) > power * S.fear && f.l === h.l && Math.abs(f.x - h.x) < 9 && Math.abs(f.y - h.y) < 9) || (S.second && sally(h));
    let march = null, aim = null, blind = false;
    // the careful player keeps away from a castle of the Regent whose troops are stronger than his
    const dens = S.second ? G.castles.filter((c) => c.side === 'regent' && power < Fights.guess(h, c)) : [];
    // … and further away when he has seen those troops himself of late: in war a captain comes out with them and walks a day
    const fresh = (c) => { const k = (G.regent.castles.you || {})[c.id]; return war() && k && G.day - k.day <= LOOK.days && k.power > power * 0.9; };
    const deep = (o) => dens.some((c) => c.l === (o.l === undefined ? h.l : o.l) && Math.max(Math.abs(o.x - c.x), Math.abs(o.y - c.y)) <= (fresh(c) ? 14 : 9));
    for (const c of G.castles) {
      if (c.side === 'regent') {
        // a castle that was his is taken back at a smaller edge: without it there is no income
        const home = G.changes.some((q) => q.t === 'castle' && q.id === c.id), edge = home ? 1.1 : siegeEdge();
        if (!head) continue;
        if (power < edge * Fights.guess(h, c)) {
          const t = S.second && lookout(h, c, reach);
          if (t) put(t, t.worth, 'look:' + c.id, t.oil);
          else { if (S.second && G.day > SEARCH && !(G.regent.castles.you || {})[c.id]) { march = c; blind = true; } if (S.second || Sea.on()) aim = unseen(h, c, aim); }
          continue;
        }
        // … and before all else when it is the one he began with, or he has no other
        if (home && near(c) < Infinity && (!S.second || c.id === MISSIONS[G.mission].start.castle || !G.castles.some((k) => k.side === 'you'))) { put(c, 30000, c.id); continue; }
        march = Sea.on() ? course(h, c, march) : c;
        if (S.second) {
          const r = route(h, c, power), w = down.length && under(c, Infinity);
          if (w && (!r || w.oil / h.oilMax < r.price)) { put(c, 14000, c.id, w.oil); continue; }
          if (r && r.stop) put(r.stop, 9000, r.stop.id); else if (r) put(c, 14000, c.id);
          if (r) continue;
        }
        if (near(c) < Infinity) { put(c, 14000, c.id); continue; }
        // a guard in the only way: he comes first, when he can be beaten
        const w = Path.find(h, c.x, c.y, c.l), g = w && w.stop && G.objects[w.stop];
        if (g && power >= S.edge * Fights.guess(h, g)) put(g, 9000, g.id); else blind = true;
      } else if (!c.guest) {
        const wait = waiting(c);
        if (S.fear < Infinity) put(c, bad ? 1e6 : threat(c) && head && !abroad(h, c, near(c)) ? 20000 : head && wait > power * 0.3 ? 10000 * Math.min(2, wait / power) * (Sea.on() ? homeward(wait / power) : 1) : 0.1, c.id);
        else if (power < 40 || (head && wait > power)) put(c, 3000, c.id);
      }
    }
    if (head) heading = (march || aim || {}).id;
    if (!bad) {
      // SEARCH days have gone and he knows no way to the castle he wants: now he looks for one, and small captains and the workings they take
      // do not turn him round (in mission 4 he ran after them for thirty days with twenty times the Regent's troops)
      const sure = blind && S.second && G.day > SEARCH, small = (f) => Heroes.power(f) < power * 0.25;
      for (const f of foes()) if (power >= S.hero * Heroes.power(f)) put(f, sure && small(f) ? 1200 : 6000, f.id);
      for (const id in G.objects) {
        const o = G.objects[id], v = o.owner === 'you' || !Fog.knows('you', o) || (o.by && o.by.includes && (o.by.includes(h.id) || o.by.includes('you'))) ? 0 : worth(h, o);
        if (!v || deep(o) || (Fights.guarded(h, o) && power < S.edge * Fights.guess(h, o)) || (o.t === 'shrine' && h.spells.includes(o.spell))) continue;
        put(o, sure && (o.t === 'mine' || o.t === 'pile') ? v * 0.3 : sure && ['link', 'portal'].includes(o.t) ? v * 4 : v, id);
      }
      // new ground: the nearest edge; on the march the one nearest to the castle
      const to = (head && toDam(h)) || march || aim;      // what new ground is looked for
      let best = null;
      const rim = (x, y, l) => 'edge' + (l ? 'b' : '') + x + ':' + y;
      for (let l = 0; l < World.depth; l++) for (let y = 1; y < World.h - 1; y++) for (let x = 1; x < World.w - 1; x++) {
        const oil = reach(x, y, l);
        if (oil === Infinity || oil < 3 || !World.passable(x, y, l, h) || World.guardNear(x, y, l) || skip.has(rim(x, y, l)) || deep({ x, y, l })) continue;
        if (Fog.seen('you', x + 1, y, l) && Fog.seen('you', x - 1, y, l) && Fog.seen('you', x, y + 1, l) && Fog.seen('you', x, y - 1, l)) continue;
        const far = oil / h.oilMax + (to ? Math.hypot(x - to.x, y - to.y) / 8 : 0);
        if (!best || far < best.far) best = { x, y, l, far, oil };
      }
      // on the march a root way whose other end he has never seen is new ground too; without an aim he does not go down
      if (march) for (const w of down) if (!Fog.seen('you', w.end.x, w.end.y, w.end.l) && !skip.has(w.o.id)) {
        const far = w.oil / h.oilMax + Math.hypot(w.end.x - march.x, w.end.y - march.y) / 8;
        if (!best || far < best.far) best = { x: w.o.x, y: w.o.y, far, oil: w.oil, way: w.o };
      }
      // looking for a way, guards he beats easily are new ground as well: behind them is what he has not tried
      if (sure && march) for (const id in G.objects) {
        const o = G.objects[id];
        if (o.t !== 'guards' || !Fog.knows('you', o) || skip.has(id) || deep(o) || power < S.edge * Fights.guess(h, o)) continue;
        const oil = near(o), far = oil / h.oilMax + Math.hypot(o.x - march.x, o.y - march.y) / 8;
        if (oil < Infinity && (!best || far < best.far)) best = { x: o.x, y: o.y, l: o.l || 0, far, oil, guards: id };
      }
      // the last stretch to a castle he can take comes before chests and captains who run away
      const close = march && (S.second || Sea.on()) && best && Math.hypot((best.way ? best.way.x : best.x) - march.x, (best.way ? best.way.y : best.y) - march.y) < 16;
      if (best) { put(best, close ? 9000 : sure ? 6000 : to && Sea.on() && (march || to !== aim) ? 6000 : to ? 2500 : 500, best.way ? best.way.id : best.guards || rim(best.x, best.y, best.l), best.oil); if (best.way && list.length && list[list.length - 1].id === best.way.id) list[list.length - 1].way = best.way.id; }
    }
    const t = list.sort((a, b) => b.score - a.score)[0], w = t && !t.way && down.length && (bold || World.castle(t.id)) && under(t, beside(reach, t));
    return w ? { ...t, x: w.way.x, y: w.way.y, way: w.way.id } : t;
  }
  function answer(h, id, r) {
    if (!r || !r.ok || !r.ask) return;
    const o = G.objects[id];
    if (o && o.t === 'rootway') return;
    if (o && o.t === 'stopgap') { bolt(h, o); return; }
    if (o && o.t === 'grove' && S.second) {
      if (wood === 'cut') { if (o.state === 'stands') Heroes.visit(h, o, 'axe'); return; }
      if (wood !== 'keep') return;
      const i = o.state === 'stands' ? sentry(h, o) : -1;
      Heroes.visit(h, o, o.state === 'felled' ? 'plant' : i >= 0 ? 'watch' + i : o.falls ? 'tear' : 'greet');
      return;
    }
    if (o && o.t === 'council' && S.second) { const b = Treaty.state().bands.find((q) => fits(h, q)); if (b && wood === 'keep') Heroes.visit(h, o, b); return; }
    if (o && o.t === 'person') { const a = Heroes.visit(h, o, r.ask.options[0].id); if (a.ok && a.ask) Heroes.visit(h, o, a.ask.options[0].id); return; }
    if (o && r.ask.hire) { const n = o.pact && S.second ? Math.min(r.ask.hire.most, Math.floor(purse() / r.ask.hire.cost.gold)) : r.ask.hire.most; if (n > 0) Heroes.visit(h, o, { n }); }
    else if (o && r.ask.options.length) Heroes.visit(h, o, o.t === 'chest' ? (S.second && Economy.stock('you').gold > 2500 ? 'xp' : 'gold') : r.ask.options[0].id);
  }
  function level(h) { while (h.offers.length) { const o = h.offers[0]; const r = Heroes.pickLevel(h, { ability: o.abilities[0], skill: o.skills.find((s) => ['shieldwork', 'archery', 'tactics', 'supply'].includes(s)) || o.skills[0] }); if (!r.ok) { errors.push(r.why); break; } } }
  function hero(h) {
    const skip = new Set();
    let waited = null;
    for (let act = 0; act < 16 && World.hero(h.id) && !G.over; act++) {
      level(h);
      // the careful player comes home before a siege and stays: with his army behind the wall the captain turns round or loses
      const mine = S.second && main() === h && G.castles.find((c) => c.guest === h.id), foe = mine && siege(mine);
      if (foe && Heroes.power(h) < S.hero * Heroes.power(foe) && Heroes.power(h) + Army.power(mine.garrison) > Heroes.power(foe) * 0.8) return;
      const t = target(h, skip);
      if (!t) return;
      goal[h.id] = t.id;
      if (t.way && h.x === t.x && h.y === t.y) { if (!Heroes.visit(h, G.objects[t.way], 'in').ok) return; continue; }
      // he stands at it already: the deed that was too dear yesterday, the ring that was cold
      if (t.x === h.x && t.y === h.y && t.l === h.l && G.objects[t.id]) { answer(h, t.id, Heroes.visit(h, G.objects[t.id])); skip.add(t.id); continue; }
      const way = Path.find(h, t.x, t.y, t.l);
      if (!way) { skip.add(t.id); continue; }
      // the way waits for the ice: something else is done meanwhile, if there is anything
      if (S.second && way.waits && !waited && way.steps[0].wait) { waited = t; skip.add(t.id); continue; }
      const r = Heroes.move(h, way.steps);
      if (r.end === 'fight') {
        const F = r.fight, foe = F.kind === 'castle' ? World.castle(F.target) : F.kind === 'hero' ? World.hero(F.target) : G.objects[F.target];
        const edge = F.kind === 'castle' ? (G.changes.some((q) => q.t === 'castle' && q.id === F.target) ? 1.1 : siegeEdge()) : F.kind === 'hero' ? S.hero : S.edge;
        if (F.talk && S.second && Fights.accept(h, foe).ok) continue;
        if (Heroes.power(h) < edge * Fights.guess(h, foe)) { skip.add(t.id); if (!r.moved) skip.add(F.target); continue; }
        const done = Fights.run(F);
        if (!done.won) return;
        answer(h, F.target, done.visit);
      } else if (r.end === 'visit') { answer(h, r.thing, r.visit); if (World.castle(r.thing)) castle(World.castle(r.thing)); }
      else if (r.end === 'oil') return;
      if (t.way && h.x === t.x && h.y === t.y) { if (!Heroes.visit(h, G.objects[t.way], 'in').ok) return; continue; }
      if (r.end !== 'seen') skip.add(t.id);
    }
  }
  return {
    // what the player keeps in his head between days (not in the save): read, or set back after a load
    memory(m) { if (m) goal = { ...m }; return goal; },
    start(o) { S = STYLE[o.style]; if (o.mission === 'm6' && S.second) S = { ...S, build: SEA_BUILD }; wood = o.wood || 'keep'; ends = {}; endsAt = ''; dread = { power: 0, day: -99 }; errors = []; seaStart(o); goal = {}; gates = 0; Save.auto = false; const bag = o.satchel && SATCHEL[o.mission]; Turn.newGame(bag ? { ...o, carry: { ...bag, xp: Heroes.xpFor(bag.level), learned: [] } } : o); },
    // the first day a captain stands within 5 tiles of the player's own castle (not of one he has taken; not the announced raid)
    watch() { if (!gates && G.castles.some((c) => c.side === 'you' && !G.changes.some((q) => q.t === 'castle' && q.id === c.id) && G.heroes.some((h) => h.side === 'regent' && !h.passes && Math.max(Math.abs(h.x - c.x), Math.abs(h.y - c.y)) <= 5))) gates = G.day; },
    today() {
      if (Siege.on()) return BotSiege.today({ second: S.second, level, run: (h, F) => { const r = Fights.run(F); if (r.won && r.visit) answer(h, F.target, r.visit); return r; } });      // the siege
      if (Sea.on()) seaDay();
      for (const c of G.castles) if (c.side === 'you') castle(c); for (const h of you()) hero(h); },
    row(o) { const r = Turn.result(), m = you().sort((a, b) => b.level - a.level)[0]; return { style: o.style, difficulty: o.difficulty, seed: o.seed, over: G.over || 'time', day: G.day, fights: r.fights, lost: r.lost, level: m ? m.level : 0, gates, orders: Object.fromEntries(Object.entries(G.orders).map(([k, v]) => [k, v.out + ':' + v.day])), castles: G.castles.filter((c) => c.side === 'you').length, ...(G.siege ? BotSiege.row() : {}), ...(Treaty.on() ? { cuts: { ...G.treaty.cut } } : {}), ...(Sea.on() ? { sea: seaRow() } : {}), errors }; }
  };
})();`;

module.exports = function play(ctx, o) {
  if (ctx.run('typeof Bot') === 'undefined') { ctx.run(require('./bot-siege').CODE); ctx.run(CODE); }
  const arg = JSON.stringify(o), days = o.days || 90;
  ctx.run('Bot.start(' + arg + ')');
  for (let d = 0; d < days && !ctx.run('G.over'); d++) { ctx.run('Bot.today()'); if (!ctx.run('G.over')) ctx.run('Turn.endDay()'); ctx.run('Bot.watch()'); if (o.each) o.each(d); }
  return JSON.parse(ctx.run('JSON.stringify(Bot.row(' + arg + '))'));
};
