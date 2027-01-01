'use strict';

// Starglass — the castle: the picture of the plateau (ui/castlescene.js), the best next act on top, and what one can do here:
// build, hire, move troops, the tavern, the market, the Sky Dial, the Lens Hall. CastleAdvice names the next sensible act.
// The rules are sim/castles.js and sim/economy.js. Used by ui/play.js, ui/hud.js.

const CastleAdvice = {
  // troops first, then gold, then the rest; the first of them that can be built today
  ORDER: ['home1', 'home2', 'home3', 'hall2', 'market', 'home1b', 'home4', 'tavern', 'hall3', 'home3b', 'wall1', 'home2b', 'tower1', 'forge', 'home5', 'home4b', 'lens', 'home6', 'tower2', 'home5b', 'dial', 'hall4', 'wall2', 'home6b', 'home7', 'tower3', 'home7b', 'wall3', 'tower4', 'lamp', 'well'],
  // not one that eats the goods a known link of mission 4 still wants (the list of buildings offers it all the same)
  build(c) {
    const have = Economy.stock('you'), want = {}; for (const k of UiLinks.open()) for (const [r, n] of Object.entries(Links.def(k.id).cost || {})) if (r in have) want[r] = Math.max(want[r] || 0, n);
    // in a city under siege the masons come first, and nobody needs a forge while the ring stands; on an island the first ship comes first
    const masons = { ...UiSiege.reserve(), ...UiSea.reserve() }; for (const r in masons) want[r] = Math.max(want[r] || 0, masons[r]);
    return this.ORDER.find((id) => (id !== 'forge' || !UiSiege.now()) && Castles.canBuild(c, id).ok && Object.keys(want).every((r) => !(BUILDINGS[id].cost[r] > 0) || have[r] - BUILDINGS[id].cost[r] >= want[r])) || null;
  },
  // everything the stock can pay, the strongest first: { list: [{ unit, n }], cost }
  hireAll(c) {
    const left = { ...Economy.stock('you') }, list = [], cost = {}, h = World.hero(c.guest), room = deepCopy(h ? h.army : c.garrison);
    const masons = { ...UiSiege.reserve(), ...UiSea.reserve() }; for (const r in masons) left[r] -= masons[r];
    for (const r of Castles.hirelings(c).reverse()) {
      const p = UNITS[r.unit].cost;
      let n = r.n;
      for (const k in p) if (p[k]) n = Math.min(n, Math.floor(left[k] / p[k]));
      if (n < 1 || !Army.add(room, r.unit, n)) continue;
      for (const k in p) { left[k] -= p[k] * n; cost[k] = (cost[k] || 0) + p[k] * n; }
      list.push({ unit: r.unit, n });
    }
    return { list, cost };
  },
  // the strongest stack of the visiting hero or of the garrison that can learn here and be paid: { army, i, unit, up, n, cost } or null. Taught ones join
  // the better ones hired since, and a place in the army is free again
  teach(c) {
    const h = World.hero(c.guest);
    for (const army of h ? [h.army, c.garrison] : [c.garrison]) {
      const i = army.map((s, k) => k).filter((k) => army[k] && UNITS[army[k].u].up && Castles.mayLearn(c, army[k])).sort((a, b) => UNITS[army[b].u].tier - UNITS[army[a].u].tier)[0];
      if (i !== undefined) return { army, i, unit: army[i].u, up: UNITS[army[i].u].up, n: army[i].n, cost: Castles.lesson(army[i]) };
    }
    return null;
  },
  // only goods are missing for a building, and the market sells them for gold that is there: { id, list: [{ res, n, gold }], gold } or null
  buy(c) {
    if (c.builtToday || !c.built.market || this.build(c)) return null;
    for (const id of this.ORDER) {
      const r = c.built[id] ? null : Castles.canBuild(c, id), short = r && r.params && r.params.all;
      if (!short || short.gold) continue;
      const list = Object.keys(short).map((res) => { let gold = RES[res].worth; while (Economy.quote('you', 'gold', res, gold) < short[res]) gold += 10; return { res, n: Economy.quote('you', 'gold', res, gold), gold }; }), gold = list.reduce((s, k) => s + k.gold, 0);
      if (gold + (BUILDINGS[id].cost.gold || 0) <= Economy.stock('you').gold) return { id, list, gold };
    }
    return null;
  },
  // no hero is left: the one of the tavern who can be hired now, the most experienced first; null when a hero is on the way or none can come
  lead(c) {
    if (Play.mine().length || !c.built.tavern) return null;
    const level = (w) => (G.tavern.out.find((o) => o.who === w) || { level: 1 }).level;
    return G.tavern.offer.filter((w) => Castles.canHireHero(c, w).ok).sort((a, b) => level(b) - level(a))[0] || null;
  },
  // the bar on top: { text, why, act, id, label, spend } or null
  next(c) {
    const who = this.lead(c);
    if (who) return { text: tr('You have no hero now. {name} waits in the tavern.', { name: tr(HEROES[who].name) }), act: 'hireHero', id: who, label: esc(tr('Hire')) + ' ' + UiParts.cost({ gold: HERO_PRICE }), spend: true };
    const b = !c.builtToday && this.build(c), h = World.hero(c.guest);
    if (b) return { text: tr('Build today: {name}', { name: tr(BUILDINGS[b].name) }), why: CastleText.offer(c, b), act: 'build', id: b, label: esc(tr('Build')) + ' ' + UiParts.cost(BUILDINGS[b].cost), spend: true };
    if (c.built.lens && c.lens && c.lens.length) return { text: tr('Choose the blessing of this week.'), act: 'tab', id: 'lens', label: esc(tr('Choose')) };
    const T = this.teach(c), all = this.hireAll(c);
    if (T) return { text: tr('Teach: {name} ×{n} → {to}', { name: tr(UNITS[T.unit].name), n: T.n, to: tr(UNITS[T.up].name) }), why: UiUnit.worth(T.unit), act: 'teachBest', label: esc(tr('Teach')) + ' ' + UiParts.cost(T.cost), spend: true };
    if (all.list.length) return { text: tr('Hire: {list}', { list: all.list.map((k) => tr(UNITS[k.unit].name) + ' ×' + fmtNum(k.n)).join(', ') }), act: 'hireAll', label: esc(tr('Hire all')) + ' ' + UiParts.cost(all.cost), spend: true };
    const m = this.buy(c);
    if (m) return { text: tr('Buy at the market: {list}', { list: m.list.map((k) => tr(RES[k.res].name) + ' ×' + fmtNum(k.n)).join(', ') }), why: tr('Then you can build: {name}.', { name: tr(BUILDINGS[m.id].name) }), act: 'buy', label: esc(tr('Buy')) + ' ' + UiParts.cost({ gold: m.gold }), spend: true };
    if (h && !Army.isEmpty(c.garrison)) return { text: tr('Troops wait in the castle. {name} can take them along.', { name: UiParts.name(h) }), act: 'takeAll', label: esc(tr('Take all')) };
    return null;
  }
};
const CastleText = {
  build(c, id) {
    const b = BUILDINGS[id], T = Castles.text(id);
    if (!b.tier) return tr(T.text, UiParts.trParams(T.params));
    const base = Army.unitOf('you', b.tier), u = b.up ? UNITS[base].up : base;
    return b.up ? tr('{name}: the better ones are hired here, the others may learn.', { name: tr(UNITS[u].name) }) : tr('{name}: {n} a week.', { name: tr(UNITS[u].name), n: Castles.growth(c, b.tier) });
  },
  // the creature a home gives, or null · what the building is worth, said before it is paid: of a school how much better its pupils fight
  unit(id) { const b = BUILDINGS[id], u = b.tier && Army.unitOf('you', b.tier); return u ? (b.up ? UNITS[u].up : u) : null; },
  offer(c, id) { return BUILDINGS[id].up ? UiUnit.worth(Army.unitOf('you', BUILDINGS[id].tier)) : this.build(c, id); },
  // its figures under the card; of a school only what changes
  figures(id) { const b = BUILDINGS[id]; return !b.tier ? '' : b.up ? UiUnit.gain(Army.unitOf('you', b.tier)) : UiUnit.line(this.unit(id)); }
};

UI.def('castle', {
  title: (a) => tr(World.castle(a.castle).name), cls: 'castle',
  head(a) {
    const S = Economy.stock('you');
    return '<span class="purse">' + RESOURCES.map((r) => '<span>' + UiParts.res(r) + fmtNum(S[r]) + '</span>').join('') + '</span><span class="muted rate">' + esc(tr('+{n} gold a day', { n: fmtNum(Castles.gold(World.castle(a.castle))) })) + '</span>';
  },
  // [tab, its short name, its sign]: seven of them share the row, whatever the language
  tabs(c) { return [['build', 'Build', 'build'], ['hire', 'Hire', 'hire'], ['troops', 'Troops', 'troops']].concat(c.built.tavern ? [['tavern', 'Heroes', 'heroes']] : [], c.built.market ? [['market', 'Market', 'market']] : [], c.built.dial ? [['dial', 'Sky', 'noon']] : [], c.built.lens ? [['lens', 'Lenses', 'lens']] : []); },
  html(a) {
    const c = World.castle(a.castle), tabs = UI.defs.castle.tabs(c), N = CastleAdvice.next(c);
    if (!a.tab || !tabs.some(([k]) => k === a.tab)) a.tab = c.builtToday ? (Castles.hirelings(c).some((r) => r.n) ? 'hire' : 'troops') : 'build';
    return '<div class="plateau"><canvas></canvas></div><div class="side"><div class="best">' + (N ? '<p><b>' + esc(N.text) + '</b>' + (N.why && !(N.act === 'build' && a.tab === 'build') ? '<small>' + esc(N.why) + '</small>' : '') + '</p>' + UiParts.btn(N.label, N.act, { id: N.id, cls: 'main', spend: N.spend }) : '<p>' + esc(tr('Everything is done here for today.')) + '</p>' + UiParts.btn(esc(tr('Back to the map')), 'close', { cls: 'main' })) + '</div>' +
      '<nav class="tabs signs">' + tabs.map(([k, n, s]) => '<button type="button" data-do="tab" data-id="' + k + '" aria-pressed="' + (a.tab === k) + '">' + UiParts.icon(s) + '<span>' + esc(trIn('tab', n)) + '</span></button>').join('') + '</nav><div class="scroll" data-scroll="' + a.tab + '">' + CastleTabs[a.tab](c, a) + '</div></div>';
  },
  drawn(win, a) {
    const cv = win.querySelector('.plateau canvas'), box = cv.parentNode, w = box.clientWidth, h = box.clientHeight, k = Math.min(2, window.devicePixelRatio || 1), c = World.castle(a.castle);
    if (!w || !h) return;
    cv.width = w * k; cv.height = h * k;
    const g = cv.getContext('2d'), free = Object.keys(BUILDINGS).filter((id) => Castles.canBuild(c, id).ok), t0 = performance.now(), id = a.fresh;
    a.fresh = null;
    const paint = (t) => { g.setTransform(k, 0, 0, k, 0, 0); CastleScene.draw(g, w, h, c.built, { phase: Sky.phase(), free, fresh: id ? { id, t } : null }); };
    const step = () => { if (!cv.isConnected) return; const t = Math.min(1, (performance.now() - t0) / 1300); paint(t); if (t < 1) requestAnimationFrame(step); };
    if (id) step(); else paint(1);
    // a tap on the picture: what stands there, or what could
    cv.onclick = (e) => {
      const r = cv.getBoundingClientRect(), s = CastleScene.at(e.clientX - r.left, e.clientY - r.top, w, h);
      if (!s) return;
      const n = CastleScene.stepOf(s, c.built), ids = CastleScene.SITES[s].ids, tier = /^home(\d)/.exec(s);
      if (!n) { UI.open('castle', { castle: c.id, tab: 'build', show: ids[0] }); return; }
      UI.toast(tr(BUILDINGS[ids[n - 1]].name) + ': ' + CastleText.build(c, ids[n - 1]));
      UI.open('castle', { castle: c.id, tab: tier ? 'hire' : { tavern: 'tavern', market: 'market', dial: 'dial', lens: 'lens' }[s] || a.tab, show: tier ? Army.unitOf('you', +tier[1]) : null });
    };
  },
  on: { ...UiTroops.on,
    tab(d, a) { a.tab = d.id; a.show = null; UiTroops.pick = null; },
    build(d, a) { const r = Castles.build(World.castle(a.castle), d.id); if (!r.ok) { UI.toast(UiParts.say(r), 'no'); return; } a.fresh = d.id; a.show = null; a.tab = 'build'; UI.toast(tr('{name} stands. Its windows light up.', { name: tr(BUILDINGS[d.id].name) }), 'good'); },
    hire(d, a) { const r = Castles.hire(World.castle(a.castle), d.id, +d.n); if (!r.ok) UI.toast(UiParts.say(r), 'no'); },
    hireAll(d, a) { const c = World.castle(a.castle); for (const k of CastleAdvice.hireAll(c).list) { const r = Castles.hire(c, k.unit, k.n); if (!r.ok) { UI.toast(UiParts.say(r), 'no'); break; } } a.tab = 'hire'; },
    teachBest(d, a) { const c = World.castle(a.castle), T = CastleAdvice.teach(c), r = T && Castles.upgrade(c, T.army, T.i); if (r && !r.ok) UI.toast(UiParts.say(r), 'no'); a.tab = 'troops'; },
    buy(d, a) { const m = CastleAdvice.buy(World.castle(a.castle)); for (const k of m ? m.list : []) { const r = Economy.trade('you', 'gold', k.res, k.gold); if (!r.ok) { UI.toast(UiParts.say(r), 'no'); break; } } a.tab = 'build'; },
    takeAll(d, a) { const c = World.castle(a.castle); if (!Army.merge(c.garrison, World.hero(c.guest).army)) UI.toast(tr('The army is full: {n} stacks.', { n: ARMY_SLOTS }), 'no'); a.tab = 'troops'; },
    hero(d) { UI.open('hero', { hero: d.id }); return false; },
    find(d) { const c = World.castle(d.id); UI.clear(); Play.look(c.x, c.y, c.l, true); return false; },
    hireHero(d, a) { const r = Castles.hireHero(World.castle(a.castle), d.id); UI.toast(r.ok ? tr('{name} joins you.', { name: tr(HEROES[d.id].name) }) : UiParts.say(r), r.ok ? 'good' : 'no'); },
    from(d, a) { a.from = d.id; if (a.want === d.id) a.want = null; a.n = null; }, want(d, a) { a.want = d.id; if (a.from === d.id) a.from = null; a.n = null; },
    amount(d, a, el) { a.n = +el.value; el.closest('.trade').querySelector('.deal').innerHTML = CastleTabs.deal(a); return false; },
    trade(d, a) { const r = Economy.trade('you', a.from, a.want, a.n); UI.toast(r.ok ? '+' + fmtNum(r.got) + ' ' + tr(RES[a.want].name) : UiParts.say(r), r.ok ? 'good' : 'no'); a.n = null; },
    dial(d, a) { const r = Castles.turnDial(World.castle(a.castle), +d.n); UI.toast(r.ok ? tr('Tomorrow: {name}.', { name: tr(PHASES[r.phase].name) }) : UiParts.say(r), r.ok ? 'good' : 'no'); },
    bless(d, a) { const r = Castles.bless(World.castle(a.castle), d.id); UI.toast(r.ok ? tr(BLESSINGS[d.id].name) : UiParts.say(r), r.ok ? 'good' : 'no'); }
  },
  closed() { UiTroops.pick = null; }
});

const CastleTabs = {
  // what can be built now, then what is short of something, then one grey line for each thing one step away
  build(c, a) {
    const best = !c.builtToday && CastleAdvice.build(c), now = [], soon = [], later = [];
    for (const id of CastleAdvice.ORDER) {
      const b = BUILDINGS[id], r = Castles.canBuild(c, id);
      if (c.built[id] || (b.up && !Castles.canTeach(c, b.tier)) || (b.mission && CAMPAIGN.indexOf(G.mission) + 1 < b.mission)) continue;
      const miss = (b.need || []).filter((n) => !c.built[n]);
      if (r.ok) now.push(id); else if (!miss.length) soon.push([id, r]); else if (miss.length === 1 || a.show === id) later.push([id, miss]);
    }
    if (best) now.sort((x, y) => (y === best) - (x === best));
    const see = (u) => (u ? '<button type="button" class="see" data-do="about" data-id="' + u + '" aria-label="' + esc(tr('About') + ': ' + tr(UNITS[u].name)) + '">' + UiParts.unit(u, 50, 50) + '</button>' : '');
    const card = (id, r) => '<li class="' + (a.show === id ? 'flash' : '') + '">' + see(CastleText.unit(id)) + '<p><b>' + esc(tr(BUILDINGS[id].name)) + '</b><small>' + esc(CastleText.offer(c, id)) + '</small>' + CastleText.figures(id) + '</p>' + (r ? UiParts.cost(BUILDINGS[id].cost) + (c.builtToday ? '' : UiParts.refusal(r)) : UiParts.btn(esc(tr('Build')) + ' ' + UiParts.cost(BUILDINGS[id].cost), 'build', { id, spend: true })) + '</li>';
    if (!now.length && !soon.length && !later.length) return this.finished(c);
    return (c.builtToday ? '<p class="muted">' + esc(tr('One building a day: the next one tomorrow.')) + '</p>' : '') + '<ul class="list cards">' + now.map((id) => card(id)).join('') + soon.map(([id, r]) => card(id, r)).join('') + '</ul>' +
      (later.length ? '<ul class="later">' + later.map(([id, miss]) => '<li class="' + (a.show === id ? 'flash' : '') + '">' + esc(tr('{name}: after {need}', { name: tr(BUILDINGS[id].name), need: miss.map((n) => tr(BUILDINGS[n].name)).join(', ') })) + '</li>').join('') + '</ul>' : '');
  },
  // nothing is left to build: what is worth doing here instead, and then his castle
  finished(c) {
    const h = World.hero(c.guest), his = G.castles.find((k) => k.side === 'regent'), rows = [];
    const row = (text, button) => rows.push('<li><p>' + esc(text) + '</p>' + button + '</li>'), tab = (id, label) => UiParts.btn(esc(tr(label)), 'tab', { id });
    if (CastleAdvice.hireAll(c).list.length) row(tr('Creatures are free and there is gold for them.'), tab('hire', 'Hire'));
    if (c.built.lens && c.lens && c.lens.length) row(tr('Choose the blessing of this week.'), tab('lens', 'Choose'));
    if (h && !Army.isEmpty(c.garrison)) row(tr('Troops wait in the castle. {name} can take them along.', { name: UiParts.name(h) }), tab('troops', 'Look'));
    if (c.built.dial && !c.dialUsed) row(tr('The sky of tomorrow can still be moved.'), tab('dial', 'Turn'));
    if (his) row(tr('An army grown here may now try {name}.', { name: tr(his.name) }), UiParts.btn(esc(tr('Show on the map')), 'find', { id: his.id }));
    return '<p class="tale">' + esc(tr('Everything is built. The lamps of {name} are seen from far away.', { name: tr(c.name) })) + '</p><h3>' + esc(tr('Worth doing now')) + '</h3><ul class="list">' + rows.join('') + '</ul>';
  },
  // the biggest step the stock allows is the button: all, ten, one
  hire(c, a) {
    const list = Castles.hirelings(c), h = World.hero(c.guest), days = WEEK - (G.day - 1) % WEEK;
    if (!list.length) return UiParts.refusal({ why: 'First build: {name}.', params: { name: BUILDINGS.home1.name }, go: { screen: 'castle', castle: c.id, build: 'home1' } });
    return '<p class="muted">' + esc(h ? tr('They join the army of {name}.', { name: UiParts.name(h) }) : tr('They wait in the castle until a hero comes.')) + '</p><ul class="list">' + list.slice().reverse().map((r) => {
      const most = Castles.most(c, r.unit), step = r.n && most >= r.n ? r.n : most >= 10 ? 10 : most >= 1 ? 1 : 0, can = Castles.canHire(c, r.unit, Math.max(1, step)), U = UNITS[r.unit];
      return '<li class="' + (a.show === r.base ? 'flash' : '') + '"><button type="button" class="see" data-do="about" data-id="' + r.unit + '" aria-label="' + esc(tr('About') + ': ' + tr(U.name)) + '">' + UiParts.unit(r.unit, 50, 50) + '</button><p><b>' + esc(tr(U.name)) + '</b>' + UiUnit.line(r.unit) + '<small class="near">' + esc(r.n ? tr('{n} free, +{more} a week', { n: r.n, more: Castles.growth(c, r.tier) }) : tr('+{more} in {days} day|+{more} in {days} days', { count: days, more: Castles.growth(c, r.tier), days })) + '</small>' + UiParts.cost(U.cost) + '</p>' +
        (can.ok ? (step > 1 ? UiParts.btn('+1', 'hire', { id: r.unit, data: { n: 1 }, spend: true }) : '') + UiParts.btn(esc(step === r.n ? tr('All {n}', { n: step }) : '+' + step), 'hire', { id: r.unit, data: { n: step }, cls: 'main', spend: true }) : r.n ? UiParts.refusal(can) : '') + '</li>';
    }).join('') + '</ul>';
  },
  troops(c) {
    const h = World.hero(c.guest);
    return '<h3>' + esc(tr('In the castle')) + '</h3>' + UiTroops.row('castle:' + c.id) + (h ? '<h3>' + esc(UiParts.name(h)) + ' ' + UiParts.btn(esc(tr('Open the hero')), 'hero', { id: h.id }) + '</h3>' + UiTroops.row('hero:' + h.id) : '<p class="muted">' + esc(tr('No hero is here. Troops in the castle defend it.')) + '</p>') + UiTroops.line(c);
  },
  tavern(c) {
    const plans = Regent.plans().length;
    return '<ul class="list">' + G.tavern.offer.map((w) => {
      const H = HEROES[w], r = Castles.canHireHero(c, w), old = G.tavern.out.find((o) => o.who === w);
      return '<li>' + UiParts.hero(w, 60, 60) + '<p><b>' + esc(tr(H.name)) + '</b> <small>' + esc(tr(CLASSES[H.cls].name) + ', ' + tr('level {n}', { n: old ? old.level : 1 })) + '</small><small>' + esc(tr(H.says, H.trait)) + '</small></p>' + (r.ok ? UiParts.btn(esc(tr('Hire')) + ' ' + UiParts.cost({ gold: HERO_PRICE }), 'hireHero', { id: w, cls: 'main', spend: true }) : UiParts.cost({ gold: HERO_PRICE }) + UiParts.refusal(r)) + '</li>';
    }).join('') + '</ul>' + (G.tavern.offer.length ? '' : '<p>' + esc(tr('Nobody new sits here. Others come each week.')) + '</p>') + '<p class="muted">' + esc(plans ? tr('Plans of the Regent known here: {n}. The map shows them.', { n: plans }) : tr('Every third day somebody here knows what the Regent plans.')) + '</p>';
  },
  deal(a) { const got = Economy.quote('you', a.from, a.want, a.n); return '<b>' + UiParts.res(a.from) + '−' + fmtNum(a.n) + '</b> ' + UiParts.icon('go') + ' <b>' + UiParts.res(a.want) + '+' + fmtNum(got) + '</b>'; },
  market(c, a) {
    const S = Economy.stock('you'), rate = MARKET_RATE[Math.min(Economy.markets('you'), MARKET_RATE.length - 1)];
    const pick = (what, r, on) => '<button type="button" class="ware" data-do="' + what + '" data-id="' + r + '" aria-pressed="' + on + '" aria-label="' + esc(tr(RES[r].name)) + '">' + UiParts.res(r) + '<small>' + fmtNum(S[r]) + '</small></button>';
    if (a.want && !a.from && a.want !== 'gold') a.from = 'gold';
    const ready = a.from && a.want, least = ready ? Math.max(1, Math.ceil(RES[a.want].worth / RES[a.from].worth / rate - 1e-9)) : 0, short = ready && S[a.from] < least;
    if (ready && !a.n) a.n = Math.min(S[a.from], least);
    return '<h3>' + esc(tr('I want')) + '</h3><div class="wares">' + RESOURCES.map((r) => pick('want', r, a.want === r)).join('') + '</div><h3>' + esc(tr('I give')) + '</h3><div class="wares">' + RESOURCES.map((r) => pick('from', r, a.from === r)).join('') + '</div>' +
      (short ? '<p class="why">' + esc(tr('For one {to} the market wants {n} {from}.', { to: tr(RES[a.want].name), n: fmtNum(least), from: tr(RES[a.from].name) })) + '</p>' : ready ? '<div class="trade"><input type="range" min="' + least + '" max="' + S[a.from] + '" step="' + (RES[a.from].worth < RES[a.want].worth ? least : 1) + '" value="' + a.n + '" data-input="amount" aria-label="' + esc(tr('How many')) + '"><p class="deal">' + this.deal(a) + '</p>' + UiParts.btn(esc(tr('Trade')), 'trade', { cls: 'main', spend: true }) + '</div>' : '<p class="muted">' + esc(tr('Every castle you hold makes the prices better.')) + '</p>');
  },
  dial(c) {
    const now = Sky.phase(G.day + 1), at = PHASE_RING.indexOf(now), side = (d) => PHASE_RING[(at + d + 3) % 3];
    const choice = (d) => '<li>' + UiParts.icon(side(d)) + '<p><b>' + esc(tr(PHASES[side(d)].name)) + '</b><small>' + esc(tr(PHASES[side(d)].text)) + '</small></p>' + UiParts.btn(esc(tr('Turn')), 'dial', { data: { n: d }, spend: true }) + '</li>';
    return '<p>' + esc(tr('Tomorrow: {name}.', { name: tr(PHASES[now].name) })) + '</p>' + (c.dialUsed ? '<p class="why">' + esc(tr('The dial turns once a week: again in {n} day.|The dial turns once a week: again in {n} days.', { n: WEEK - (G.day - 1) % WEEK })) + '</p>' : '<ul class="list">' + choice(1) + choice(-1) + '</ul>');
  },
  lens(c) {
    return c.lens && c.lens.length ? '<ul class="list">' + c.lens.map((id) => '<li><p><b>' + esc(tr(BLESSINGS[id].name)) + '</b><small>' + esc(tr(BLESSINGS[id].text, { n: fmtNum(BLESSINGS[id].n) })) + '</small></p>' + UiParts.btn(esc(tr('Take')), 'bless', { id, cls: 'main', spend: true }) + '</li>').join('') + '</ul>'
      : '<p class="why">' + esc(tr('This week\'s blessing is taken; the next choice comes in {n} day.|This week\'s blessing is taken; the next choice comes in {n} days.', { n: WEEK - (G.day - 1) % WEEK })) + '</p>';
  }
};
