'use strict';

// Starglass — the sea on the screens (mission 6, session 6b): the harbour and its ship, the Stopgap with both sides of the choice, bottles, wrecks and the
// Cat, what the card of a way says of ship and lamps, the chip that counts the days until the sea falls. The rules are sim/sea.js, the picture of the
// water is render/seaview.js. On a map without a sea every answer here is empty.
//   UiSea.asks(kind), ask(a, text, leave) → the question of a place (window visit) · tells(a), told(a) → what it answers (window found)
//   UiSea.what(o, h) → a line for a thing · tile(a, h) → a line for a tile of water · way(w) → a line for the card of a way
//   UiSea.chip() → the chip under the sky once he knows of the dam (ui/hud.js) · dam() → { o, held, days } or null · change() → HTML: what the fall changes
//   UiSea.gone(id) → a bottle that has just been opened · mood() → 'sea' while the chosen hero is afloat · noWay(h, x, y) → why no way leads there
//   UiSea.reserve() → { res: n } what the castle does not spend while no hero of the player has a ship (CastleAdvice)
//   UiSea.look() → the ground that will fall dry shows through the water for a while

const UiSea = {
  // the dam, as soon as the player has heard of it, until it is open: held = the Regent's guards stand there still
  dam() {
    if (!Sea.on()) return null;
    const t = (MISSIONS[G.mission].sea || {}).tide, now = Sea.tide();
    if (!t || Links.done(t.link) || !(now || Links.list().some((k) => k.id === t.link))) return null;
    return { o: G.objects[Links.def(t.link).from], held: !!G.objects[t.keeper], days: now && G.objects[t.keeper] ? now.days : null };
  },
  // the chosen hero stands at the dam, and it is his to open: he covers it, so the window asks for the deed
  there(d) { const h = Play.hero(); return !!h && !d.held && h.x === d.o.x && h.y === d.o.y && !h.l; },
  days: (n) => (n < 1 ? tr('The sea falls tonight') : tr('The sea falls in {n} day|The sea falls in {n} days', { n })),
  chip() {
    const d = this.dam(); if (!d) return '';
    const word = d.days !== null ? this.days(d.days) : tr(d.held ? 'The Stopgap' : 'The dam is yours');
    return '<button type="button" class="chip' + (d.days !== null ? ' alarm' : '') + '" data-hud="tide">' + UiParts.icon('wave') + '<span>' + esc(word) + '</span></button>';
  },
  reserve: () => (Sea.on() && !Play.mine().some((h) => h.ship) ? SEA.price : {}),
  mood: () => { const h = Sea.on() && Play.hero(); return h && Sea.afloat(h) ? 'sea' : null; },
  gone(id) { return Sea.on() ? MISSIONS[G.mission].things.find((o) => o.id === id && o.t === 'bottle') : undefined; },

  // ---- lines ----
  what(o, h) {
    if (!Sea.on()) return '';
    const d = Links.def(o.link), after = d && Links.done(d.id);
    if (o.t === 'harbour') return h && h.ship ? tr('A quay: here a ship opens and folds without oil.') : tr('Folds a ship for a hero: {gold} gold and {n} timber.', { gold: SEA.price.gold, n: SEA.price.timber });
    if (o.t === 'sealamp') return o.owner === 'you' ? tr('It burns. Round it the sea costs half the oil.') : tr('Dark. Light it for {n} oil: round it the sea costs your ships half.', { n: SEA.light });
    if (o.t === 'crate') return tr(RES[o.res].name) + ': ' + fmtNum(o.n);
    if (o.t === 'attic') return tr((o.by || []).includes('you') ? 'Has given its share this week.' : 'Spares {folk} willing hands or {pay} gold, once a week.', { folk: VILLAGE.folk, pay: VILLAGE.gold });
    if (o.t === 'stopgap') return after ? tr(d.after) : tr(G.objects[MISSIONS[G.mission].sea.tide.keeper] ? 'It holds the whole sea in, and the guards hold it for the Regent.' : 'It holds the whole sea in. You decide whether it stays shut.');
    if (o.t === 'wreck' && o.state === 'done') return tr('Empty. Somebody has been here with a wheelbarrow.');
    return tr({ bottle: 'There is a paper in it.', mast: 'The top of a ship. The rest of it stands on the bottom.', wreck: 'It lies dry now. Look what is in it.', sleeper: 'Something large breathes here, very slowly.', roof: 'A roof. The house stands under it.', chimney: 'It smokes: somebody is at home.' }[o.t] || '');
  },
  // a tile of water: what a step there takes, or what he lacks
  tile(a, h) {
    if (!Sea.on() || !Sea.at(a.x, a.y, a.l || 0) || !Fog.seen('you', a.x, a.y, a.l || 0)) return '';
    const lit = Sea.light()[a.y * World.w + a.x];
    if (!h || !h.ship) return tr('Water. The folding harbour makes a ship for a hero.');
    return tr(lit ? 'A step at sea takes {n} oil here: a sea lamp of yours burns near by.' : 'A step at sea takes {n} oil here. By a lit sea lamp it takes half.', { n: lit ? SEA.lit : SEA.dark });
  },
  noWay(h, x, y) {
    if (!Sea.on() || h.l) return '';
    return h.ship || !Fog.seen('you', x, y, 0) ? '' : tr('Water lies between. {name} needs a ship: the folding harbour makes one.', { name: UiParts.name(h) });
  },
  // the part of a way that goes by sea, how much of it by lamplight, the oil that goes for the ship itself
  way(w) {
    if (!Sea.on()) return '';
    const sea = w.steps.filter((s) => s.sea), fold = w.steps.filter((s) => s.fold).length * SEA.fold;
    if (!sea.length && !fold) return '';
    const L = Sea.light(), lit = sea.filter((s) => L[s.y * World.w + s.x]).length;
    return '<p class="ice">' + UiParts.icon('ship') + esc([sea.length ? tr('{n} of {all} steps by sea', { n: sea.length, all: w.steps.length }) : '', lit ? tr('{n} of them by lamplight', { n: lit }) : '', fold ? tr('{n} oil to open or fold the ship', { n: fold }) : ''].filter(Boolean).join(' · ')) + '</p>';
  },

  // ---- questions ----
  asks: (kind) => ['harbour', 'stopgap', 'attic'].includes(kind) && Sea.on(),
  ask(a, text, leave) {
    const Q = a.ask, o = G.objects[a.thing], h = World.hero(a.hero), can = Q.options[0], no = can.ok === false ? Heroes.visit(h, o, can.id) : null;
    const pic = UiParts.thing(a.thing, 132, 118), foot = (b) => '<div class="foot">' + leave + b + '</div>';
    if (a.kind === 'harbour') return '<div class="unitcard speak">' + pic + '<div>' + text + '<p class="gives">' + UiParts.icon('ship') + '<span>' + esc(tr('{name} can sail then: wherever there is water, the ship opens by itself.', { name: UiParts.name(h) })) + '</span></p></div></div>' + (no ? UiParts.refusal(no) : '') +
      foot(UiParts.btn(esc(tr('Fold a ship')) + ' ' + UiParts.cost(SEA.price), 'pick', { id: 'fold', cls: 'main', spend: true, why: no ? UiParts.say(no) : '' }));
    if (a.kind === 'stopgap') return '<div class="scroll" data-scroll="dam"><div class="unitcard speak">' + UiParts.thing(a.thing, 128, 58) + '<div>' + text + '</div></div>' + this.change() + '</div>' + (no ? UiParts.refusal(no) : '') +
      '<div class="foot">' + UiParts.btn(esc(tr('Leave it shut')), 'close', { safe: true }) + UiParts.btn(esc(tr(Links.def(o.link).deed)) + ' ' + UiLinks.price(Links.def(o.link)), 'pick', { id: 'do', cls: 'main', spend: true, why: no ? UiParts.say(no) : '' }) + '</div>';
    return '<div class="unitcard speak">' + pic + '<div>' + text + '</div></div><div class="choices">' + Q.options.map((k) => UiParts.btn('<b>' + esc(tr(k.name, UiParts.trParams(k.params))) + '</b>', 'pick', { id: k.id, cls: 'main' })).join('') + '</div>' + foot('');
  },
  // both sides of the choice, from the rules: what joins, what is lost, what stays as it is
  change() {
    const p = Sea.preview(); if (!p) return '';
    const names = (L) => [...new Set(L)].map((s) => tr(s)).join(', '), li = (k, s) => '<li>' + UiParts.icon(k) + '<span>' + esc(s) + '</span></li>';
    const left = G.castles.filter((c) => c.side === 'regent' && !p.joins.includes(c.name)).map((c) => tr(c.name));
    return '<div class="either"><section><h3>' + esc(tr('If the sea falls')) + '</h3><ul>' + li('tick', tr('One can walk between: {list}.', { list: names(p.joins) })) + (p.lost.length ? li('close', tr('Lost with the water: {list}.', { list: names(p.lost) })) : '') +
      li('warn', tr('His captains walk there too, and faster than they sail.')) + (p.wrecks ? li('tick', tr('Sunken ships lie open: {n}.', { n: p.wrecks })) : '') + '</ul></section><section><h3>' + esc(tr('If it stays')) + '</h3><ul>' + li('tick', tr('He has no lamps: at sea his captains are slower than you.')) + li('warn', tr('You too need a ship for every island.')) +
      (left.length ? li('ship', tr('Either way only a ship goes to: {list}.', { list: left.join(', ') })) : '') + '</ul></section></div>';
  },

  // ---- answers ----
  tells: (a) => Sea.on() && (['bottle', 'mast', 'sleeper', 'wreck', 'stopgap'].includes(a.kind) || (a.kind === 'harbour' && !!(a.visit.got || {}).ship)),
  // these stand in a window until they are read (ui/play.js)
  talks: (kind, v) => Sea.on() && (['bottle', 'mast', 'sleeper', 'wreck'].includes(kind) && !!v.say),
  told(a) {
    const g = a.visit.got || {}, def = this.gone(a.thing), to = def && def.to, tale = '<p class="tale">' + esc(UiParts.say(a.visit)) + '</p>', go = (label, act = 'close', o = { safe: true, cls: 'main' }) => UiParts.btn(esc(label), act, o);
    if (a.kind === 'harbour') return '<div class="unitcard speak">' + UiParts.ship((World.hero(a.hero || Play.sel) || Play.hero()).who, 140, 128) + '<div>' + tale + '<ul class="rules"><li>' + UiParts.icon('ship') + '<span>' + esc(tr(StartScreen.touch() ? 'Tap the water or another island: the way goes by sea by itself.' : 'Click the water or another island: the way goes by sea by itself.')) + '</span></li><li>' + UiParts.icon('oil') + '<span>' +
      esc(tr('A step at sea takes {n} oil, near a lit sea lamp {lit}.', { n: SEA.dark, lit: SEA.lit })) + '</span></li></ul></div></div><div class="foot">' + go(tr('To sea')) + '</div>';
    if (a.kind === 'stopgap') return '<div class="unitcard speak">' + UiParts.thing(a.thing, 170, 100) + '<div>' + tale + '</div></div><div class="foot">' + go(tr('See what has changed')) + '</div>';
    // a bottle is a leaf of paper; everything else is a picture with words
    const face = def ? '<div class="scrap">' + tale + '</div>' : '<div class="unitcard speak">' + UiParts.thing(a.thing, 140, 118) + '<div>' + tale + '</div></div>';
    return face + (g.gold && a.kind === 'wreck' ? '<p>' + UiParts.cost(Object.fromEntries(RESOURCES.filter((r) => g[r]).map((r) => [r, g[r]]))).replace(/ class="short"/g, '') + '</p>' : '') + '<div class="foot">' + (to ? go(tr('Continue'), 'close', { safe: true }) + go(tr('Show on the map'), 'seaShow', { cls: 'main', data: { x: to.x, y: to.y } }) : go(tr('Continue'))) + '</div>';
  },

  // the ground that will fall dry shows through the water, until the next look at this window or for a while
  look() {
    const t = MISSIONS[G.mission].sea.tide, h = Play.hero() || G.castles.find((c) => c.side === 'you'), T = World.build.layers[0].t, near = [];
    // where the player has been already, close to his hero: elsewhere there is only fog to look at
    for (let i = 0; i < T.length; i++) { const x = i % World.w, y = (i - x) / World.w; if (T[i] === T_SHALLOW && Fog.seen('you', x, y, 0)) near.push({ x, y, d: Math.hypot(x - h.x, y - h.y) }); }
    near.sort((a, b) => a.d - b.d);
    const at = near[Math.min(near.length - 1, 30)] || Links.def(t.link).at;
    UI.clear(); SeaView.show(true); clearTimeout(this.till); this.till = setTimeout(() => SeaView.show(false), 20000);
    Play.look(at.x, at.y, 0, true);
    UI.toast(tr('The light strips under the water are the ground that will fall dry.'), 'good');
  }
};

UI.def('tide', {
  title: () => { const d = UiSea.dam(); return !d ? tr('The Stopgap') : d.days !== null ? UiSea.days(d.days) : tr(d.held ? 'The Stopgap' : 'The dam is yours'); },
  html() {
    const d = UiSea.dam(); if (!d) return '<p>' + esc(tr('The Stopgap is open. The sea has gone where it always wanted to go.')) + '</p><div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true, cls: 'main' }) + '</div>';
    const say = d.days !== null ? tr('Then the Regent draws the bolt himself. Whoever beats the guards of the dam before that decides it.') : d.held ? tr('A dam in the north holds the whole sea in. Sooner or later the Regent will open it. Beat its guards, and it is yours to decide.') : tr('It opens when a hero of yours draws the bolt, or never.');
    return '<div class="scroll" data-scroll="tide"><p>' + esc(say) + '</p>' + UiSea.change() + '</div><div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + UiParts.btn(esc(tr('Show the ground')), 'ground') + UiParts.btn(esc(tr(UiSea.there(d) ? 'Draw the bolt' : 'To the dam')), 'dam', { cls: 'main' }) + '</div>';
  },
  on: { ground() { UiSea.look(); return false; }, dam() { const d = UiSea.dam(), h = Play.hero(); UI.clear(); if (d && UiSea.there(d)) Play.visited(h, d.o.id, Heroes.visit(h, d.o)); else if (d) Play.show(d.o); return false; } }
});
// a bottle speaks of a place: there
UI.defs.found.on = Object.assign(UI.defs.found.on || {}, { seaShow(d) { UI.close(); setTimeout(() => { Play.look(+d.x, +d.y, 0, true); MapView.ring({ x: +d.x, y: +d.y, l: 0 }); }, 0); return false; } });
// a new game or another mission: nothing shows through any more
addEventListener('layer', () => { if (!G || !Sea.on()) SeaView.show(false); });
