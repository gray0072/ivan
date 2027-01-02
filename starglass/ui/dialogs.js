'use strict';

// Starglass — the names and lines of the things on the map (UiThing) and the small windows: what is it, a place's question, what was
// found, the income, the sky, the Regent's plans, the evening's reminder, the new week, the end of the mission.
// Fights are in ui/fights.js, the pause and the saved games in ui/start.js.

const UiThing = {
  name(o) {
    if (o.garrison) return tr(o.name);
    if (o.who) return UiParts.name(o);
    if (o.t === 'mine') return tr(RES[o.res].working);
    if (o.t === 'pile') return tr(RES[o.res].name);
    if (o.t === 'guards') { const v = Fights.look(Play.hero(), o); return tr('{word}: {name}', { word: this.cap(tr(v.word)), name: UiParts.many(UNITS[v.units[0]].name) }); }
    if (o.t === 'dwelling') return tr('Home of the {name}', { name: UiParts.many(UNITS[o.unit].name) });
    if (o.t === 'artifact') return tr(ARTIFACTS[o.artifact].name);
    if (o.t === 'rootway') return tr('Root way: {name}', { name: tr(o.name) });
    if (o.name && OBJECT_RULES[o.t]) return tr(o.name);
    return tr(OBJECT_RULES[o.t] ? OBJECT_RULES[o.t].name : 'Place');
  },
  cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); },
  what(o, h) {
    const used = h && o.by && (o.by.includes ? o.by.includes(h.id) || o.by.includes('you') : o.by[h.id] === G.day);
    if (o.garrison) return o.side === 'you' ? tr('Your castle: {n} gold a day.', { n: fmtNum(Castles.gold(o)) }) : tr('A castle of the Regent. Take it to win.');
    if (o.who) return o.side === 'you' ? tr('Your hero, level {n}.', { n: o.level }) : tr('A captain of the Regent, level {n}.', { n: o.level });
    const city = UiSiege.what(o); if (city) return city;
    if (o.guard && !Army.isEmpty(o.guard) && o.owner !== 'you' && o.t !== 'guards') return tr('Guarded by {word}: {name}.', { word: tr(Fights.look(h, o).word), name: UiParts.many(UNITS[o.guard.find(Boolean).u].name) }) + (o.t === 'portal' ? ' ' + this.ring(o) : '');
    { const sea = UiSea.what(o, h); if (sea) return sea; }
    if (o.t === 'mine') return o.owner === 'you' ? tr('Yours: {n} {res} a day.', { n: Economy.mineGives(o), res: tr(RES[o.res].name) }) : tr('Light it: {n} {res} a day.', { n: RES[o.res].mine, res: tr(RES[o.res].name) });
    if (o.t === 'pile') return tr('{n} to pick up.', { n: fmtNum(o.n) });
    if (o.t === 'dwelling') return o.pool ? tr('{n} are ready to join for gold.', { n: o.pool }) : tr('Nobody is free this week.');
    if (o.t === 'shrine') { const S = typeof SPELLS === 'undefined' ? null : SPELLS[o.spell]; return S ? tr(h && h.spells.includes(o.spell) ? 'Teaches {name}: already known.' : 'Teaches the spell {name}.', { name: tr(S.name) }) : tr('Teaches a spell.'); }
    if (o.t === 'grove') return this.grove(o);
    if (o.t === 'person') { const q = UiTasks.list().find((k) => k.id === o.quest); return q ? q.title + '. ' + (q.todo || q.text) : tr('Somebody who wants to talk.'); }
    if (o.t === 'portal' || o.t === 'shaft') return this.ring(o, h);
    if (o.t === 'link') { const k = Links.def(o.link); if (k) return Links.done(k.id) ? tr(k.after) : tr(k.gives); }
    if (o.t === 'twin' && o.state === 'done') return tr('It burns: you see the land round it.');
    if (o.t === 'council') return tr('The Rootfolk count their groves here.') + (Treaty.state().bands.length ? ' ' + tr('A band waits for you.') : '');
    if (o.pact && Treaty.refuse(o)) return UiParts.say(Treaty.refuse(o));
    if (o.t === 'lodge') { const q = G.quests[o.id]; return q && !q.done ? tr('The river warden wants the ice posts read: {n} of {all}.', { n: q.n, all: q.need }) : tr('Nobody is at home.'); }
    if (o.t === 'village' && used) return tr('Has given its share this week.');
    if (o.t === 'toll' && used) return tr('The box is empty this week.');
    if (used) return tr('Already visited.');
    return tr({ guards: 'They bar the way.', chest: 'Gold or experience: you choose.', artifact: 'A piece of gear for a hero.', tower: 'Shows the land far round.', workshop: 'A lesson: +1 to an ability, once for each hero.', well: 'Fills the glow and adds {n} oil, once a day.', sign: 'Something is written here.',
      camp: 'Somebody left things behind.', mill: '{gold} gold once a week.', keeper: 'Somebody lives here.',
      post: 'Tells when the river freezes and when it thaws.', village: 'Spares {folk} willing hands or {pay} gold, once a week.', toll: '{toll} gold in the box, once a week, for whoever comes first.',
      link: 'Something here holds something on the other side of the ice.', twin: 'A lamp post. Its foot goes down through the ice.', page: 'A page is frozen into the ice. Somebody has written on it.',
      rootway: 'A way under the wood to another place.', captive: 'Somebody sits behind the lock.', find: 'Somebody is looking for this.' }[o.t] || 'A place on the way.', { n: WELL_OIL, gold: MILL_GOLD, folk: VILLAGE.folk, pay: VILLAGE.gold, toll: TOLL_GOLD });
  },
  // a ring or a well: where it leads, or why not today
  ring(o, h) {          // without a hero: only where it leads
    const a = h ? Gates.open(o, h) : { ok: true };
    return a.ok ? tr(o.l ? 'The way up, for {n} oil.' : 'The way down, under the ice, for {n} oil.', { n: GATE_OIL }) : UiParts.say(a);
  },
  grove(o) {
    if (o.state === 'felled') return tr('Only stumps are left. It can be planted again.');
    if (o.state === 'young') return tr('Saplings: a grove again in {n} day.|Saplings: a grove again in {n} days.', { n: Math.max(1, o.ripe - G.day) });
    if (o.falls) return tr('The Regent wants to cut it: {days}. Take his paper down.', { days: TreatyPanel.days(Math.max(0, o.falls - G.day)) });
    return tr(Treaty.watched(o) ? 'Your watch stands here.' : o.owner === 'you' ? 'Your friend: you see what happens round it.' : 'Greet it, and you see what happens round it.');
  },
  // who stands at the end of a way that ends in a fight
  foe(h, w) {
    const l = w.at.l === undefined ? h.l : w.at.l, g = World.guardNear(w.at.x, w.at.y, l), t = World.objectAt(w.at.x, w.at.y, l), o = World.heroAt(w.at.x, w.at.y, l);
    return w.stop ? G.objects[w.stop] : g || (t && Fights.guarded(h, t) ? t : null) || (o && o.side !== 'you' ? o : null);
  },
  ODDS: { easy: 'An easy fight', fair: 'A fair fight', hard: 'A hard fight', hopeless: 'A hopeless fight' },
  // the forecast in a word; nothing is given away about a castle that is out of sight
  odds(h, o) {
    if (o.garrison && !Fog.inSight('you', o.x, o.y, o.l)) return esc(tr('Nobody knows yet how many stand behind the wall.'));
    const F = Fights.setup(h, o), word = F.say ? F.say.word : 'fair';
    return '<span class="odds ' + word + '">' + esc(tr(this.ODDS[word])) + '</span>';
  }
};

UI.def('what', {
  title: (a) => { const o = a.id && (World.castle(a.id) || World.hero(a.id) || G.objects[a.id]); return o ? UiThing.name(o) : !Fog.seen('you', a.x, a.y, a.l) ? tr('Unknown land') : UiSea.tile(a, Play.hero()) ? tr('Open water') : a.l ? tr(TERRAIN_BELOW[TERRAIN_IDS[World.terrain(a.x, a.y, a.l)]] || 'Old ice') : tr('Open land'); },
  cls: 'small',
  html(a) {
    const o = a.id && (World.castle(a.id) || World.hero(a.id) || G.objects[a.id]), h = Play.hero(), army = o && (o.t === 'guards' || (o.guard && !Army.isEmpty(o.guard) && o.owner !== 'you') ? o.guard : o.who && o.side === 'regent' ? o.army : null);
    let html = '';
    if (!o) {
      const c = World.cost(a.x, a.y, a.l);
      html = '<p>' + esc(UiSea.tile(a, h) || (!Fog.seen('you', a.x, a.y, a.l) ? tr('Clouds cover it. Walk nearer to see.') : c ? tr('A step here takes {n} oil.', { n: fmtDec(h ? Heroes.ground(h)(c) : c) }) : tr('Nobody can walk here.'))) + '</p>';
    } else html = '<p>' + esc(UiThing.what(o, h)) + '</p>';
    if (army && h) {
      const v = o.who ? { units: army.filter(Boolean).map((s) => s.u) } : Fights.look(h, o);
      html += '<div class="faces">' + v.units.map((u) => '<span>' + UiParts.unit(u, 60, 60) + '<small>' + esc(tr(UNITS[u].name)) + '</small></span>').join('') + '</div><p>' + (v.word ? esc(v.exact ? tr('{n} of them.', { n: v.lo }) : v.hi ? tr('Between {lo} and {hi} of them.', { lo: v.lo, hi: v.hi }) : tr('More than {n} of them.', { n: v.lo - 1 })) + ' ' : '') + UiThing.odds(h, o) + '</p>';
    }
    return html + '<div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
  }
});

// ---- a place asks: gold or experience, a lesson, how many join ----
UI.def('visit', {
  title: (a) => UiThing.name(G.objects[a.thing]), cls: 'small',
  html(a) {
    const Q = a.ask, text = '<p>' + esc(tr(Q.text, UiParts.trParams(Q.params))) + '</p>', leave = UiParts.btn(esc(tr('Not now')), 'close', { safe: true });
    // somebody speaks, or the wood answers: a picture beside the words; cutting stands apart and never looks like an invitation
    // a deed at one end of a link: what it asks, what it changes on the other side, and why it cannot be done yet
    if (a.kind === 'link') return UiLinks.ask(a, text, leave);
    if (a.kind === 'work') return UiSiege.ask(a, text);
    if (UiSea.asks(a.kind)) return UiSea.ask(a, text, leave);
    const lone = ['person', 'grove', 'council', 'portal', 'shaft'].includes(a.kind), axe = (k) => k.id === 'cut' || k.id === 'axe';
    // nothing to choose: one button, and it is the way out
    if (lone && Q.options.length === 1 && Q.options[0].id === 'go') return '<div class="unitcard speak">' + UiParts.thing(a.thing, 124, 130) + '<div>' + text + '</div></div><div class="foot">' + UiParts.btn(esc(tr(Q.options[0].name)), 'close', { safe: true, cls: 'main' }) + '</div>';
    if (lone && !Q.hire) return '<div class="unitcard speak">' + UiParts.thing(a.thing, 124, 130) + '<div>' + text + '</div></div>' +
      '<div class="choices col">' + Q.options.filter((k) => !axe(k)).map((k, i) => UiParts.btn('<b>' + esc(tr(k.name, UiParts.trParams(k.params))) + '</b>', 'pick', { id: k.id, cls: i ? '' : 'main', spend: k.id === 'plant' || k.id === 'give' })).join('') + '</div>' +
      '<div class="foot">' + Q.options.filter(axe).map((k) => UiParts.btn(esc(tr(k.name, UiParts.trParams(k.params))), 'pick', { id: k.id, cls: 'axe', spend: true })).join('') + UiParts.btn(esc(tr(Q.options.some((k) => k.id === 'axe') ? 'Leave it standing' : 'Not now')), 'close', { safe: true, cls: Q.options.every(axe) ? 'main' : '' }) + '</div>';
    // a chest, a well, a teacher: the place itself beside the words; what experience is worth stands under it
    const h = World.hero(a.hero), left = h && Heroes.xpFor(h.level + 1) - h.xp, sub = (o) => o.id === 'xp' && h ? '<small>' + esc(Heroes.worthXp(h, o.params.n) >= left ? tr('enough for level {n}!', { n: h.level + 1 }) : tr('{n} experience to the next level', { n: fmtNum(left) })) + '</small>' : '';
    if (!Q.hire) return '<div class="unitcard speak">' + UiParts.thing(a.thing, 124, 130) + '<div>' + text + '</div></div><div class="choices">' + Q.options.map((o) => UiParts.btn('<b>' + esc(tr(o.name, UiParts.trParams(o.params))) + '</b>' + sub(o), 'pick', { id: o.id, cls: 'main pair' })).join('') + '</div><div class="foot">' + leave + '</div>';
    const H = Q.hire, n = a.n = clamp(a.n === undefined ? H.most : a.n, 0, Math.max(1, H.most)), room = Army.room(World.hero(a.hero).army, H.unit);
    return '<div class="unitcard">' + UiParts.unit(H.unit, 96, 100) + '<div>' + text + '<p>' + esc(tr('One of them:')) + ' ' + UiParts.cost(H.cost) + '</p>' +
      (!room ? '<p class="why">' + esc(tr('The army is full: {n} stacks.', { n: ARMY_SLOTS })) + '</p>' : H.most ? '<input type="range" min="1" max="' + H.most + '" value="' + n + '" data-input="n" aria-label="' + esc(tr('How many')) + '">' : UiParts.refusal(Economy.refuse('you', Economy.short('you', H.cost) || { gold: 0 }))) + '</div></div>' +
      '<div class="foot">' + leave + (H.most && room ? UiParts.btn(this.label(a), 'hire', { cls: 'main', spend: true }) : '') + '</div>';
  },
  label: (a) => esc(tr('Hire {n}', { n: a.n })) + ' ' + UiParts.cost(a.ask.hire.cost, a.n),
  on: {
    pick(d) { UI.close(d.id); return false; },
    n(d, a, el) { a.n = +el.value; const b = el.closest('.win').querySelector('[data-do="hire"]'); b.innerHTML = UI.defs.visit.label(a); return false; },
    hire(d, a) { UI.close({ n: a.n }); return false; }
  }
});
UI.def('found', {
  title: (a) => { const g = a.visit.got || {}; if (a.name && !g.artifact && !g.spell) return a.name; return g.artifact ? tr(ARTIFACTS[g.artifact].name) : g.spell ? tr(SPELLS[g.spell].name) : tr((OBJECT_RULES[a.kind] || { name: 'News' }).name); }, cls: 'small',
  html(a) {
    if (a.kind === 'page' || a.kind === 'link') return UiLinks.told(a);
    if (UiSea.tells(a)) return UiSea.told(a);
    if (a.visit.got && a.visit.got.artifact) return UiGear.found(a);
    const g = a.visit.got || {}, unit = Object.keys(g).find((k) => UNITS[k]), spell = g.spell && SPELLS[g.spell];
    // whatever is found is seen: the place that gave it, or, when it is gone from the map, its kind
    const face = !unit && (G.objects[a.thing] ? UiParts.thing(a.thing, 124, 130) : OBJECTS[a.kind] ? UiParts.kind(a.kind, 124, 130) : '');
    return (face ? '<div class="unitcard speak">' + face + '<div><p class="tale">' + esc(UiParts.say(a.visit)) + '</p></div></div>' : '') + (unit ? '<div class="faces"><span>' + UiParts.unit(unit, 96, 96) + '<small>' + esc(tr(UNITS[unit].name)) + ' ×' + g[unit] + '</small></span></div>' : '') + (face ? '' : '<p class="tale">' + esc(UiParts.say(a.visit)) + '</p>') + (g.gold && a.kind === 'person' ? '<p>' + UiParts.cost(Object.fromEntries(RESOURCES.filter((r) => g[r]).map((r) => [r, g[r]]))) + '</p>' : '') +
      (spell ? '<p>' + esc(HeroText.spell(g.spell, Play.hero())) + '</p>' : '') +
      '<div class="foot">' + UiParts.btn(esc(tr('Continue')), 'close', { safe: true, cls: 'main' }) + '</div>';
  },
  drawn: (win) => UiGear.shine(win), on: UiGear.foundOn
});

// ---- where the income comes from ----
UI.def('income', {
  title: () => tr('Income of a day'), cls: 'small',
  html() {
    const I = Economy.income('you'), name = (f) => f.kind === 'castle' ? tr(World.castle(f.id).name) : f.kind === 'hero' ? UiParts.name(World.hero(f.id)) : f.kind === 'work' ? tr(G.objects[f.id].name) : tr(RES[f.res].working);
    const none = RESOURCES.filter((r) => !I.total[r]);
    return '<table class="sheet">' + RESOURCES.filter((r) => I.total[r]).map((r) => '<tr><td>' + UiParts.res(r) + '</td><td>' + esc(tr(RES[r].name)) + '<small>' + esc(I.from.filter((f) => f.res === r).map((f) => name(f) + ' ' + fmtNum(f.n)).join(' · ')) + '</small></td><td class="num">+' + fmtNum(I.total[r]) + '</td></tr>').join('') + '</table>' +
      (none.length ? '<p class="muted">' + esc(tr('Nothing yet of: {list}. Light a working on the map.', { list: none.map((r) => tr(RES[r].name)).join(', ') })) + '</p>' : '') + '<div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
  }
});
UI.def('sky', {
  title: () => tr('The sky of the next days'), cls: 'small',
  html() {
    return '<table class="sheet">' + Sky.strip(WEEK).map((d, i) => '<tr class="' + (i ? '' : 'now') + '"><td class="phase ' + d.phase + '">' + UiParts.icon(d.phase) + '</td><td>' + esc(i ? tr('Day {n}', { n: d.day }) : tr('Today')) + '</td><td>' + esc(tr(PHASES[d.phase].name)) + '<small>' + esc(tr(PHASES[d.phase].text)) + '</small>' + (World.phased && (!i || Thaw.on(d.day) || Thaw.on(d.day - 1)) ? '<small class="ice">' + esc(tr(Thaw.on(d.day) ? 'The river is ice: one can walk on it.' : 'The river is open water.')) + '</small>' : '') + (World.depth > 1 && d.phase === 'eclipse' && UiLinks.cold() ? '<small class="ice">' + esc(tr('The cold rings are open: ways down under the ice.')) + '</small>' : '') + '</td></tr>').join('') + '</table>' +
      '<div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
  }
});
UI.def('plans', {
  title: () => tr('What the Regent plans'), cls: 'small',
  html() {
    return '<ul class="list">' + Regent.plans().map((p) => '<li>' + UiParts.hero(World.hero(p.hero).who, 48, 48) + '<p>' + esc(tr(p.text, UiParts.trParams(p.params))) + '</p>' + UiParts.btn(esc(tr('Show')), 'show', { id: p.id }) + '</li>').join('') + '</ul>' +
      '<p class="muted">' + esc(tr('He keeps to a plan unless the ground for it is gone. Towers and the tavern tell more.')) + '</p><div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
  },
  on: { show(d) { const p = G.plans.find((k) => k.id === +d.id); UI.clear(); if (p) { const l = p.target.l || 0; Play.look(p.target.x, p.target.y, l, true); MapView.ring({ x: p.target.x, y: p.target.y, l }); } return false; } }
});

// ---- the evening: what is left to do ----
UI.def('evening', {
  title: () => tr('The day is not over yet'), cls: 'small',
  html(a) {
    return '<ul class="list">' + a.list.map((t, i) => '<li>' + (t.hero || t.face ? UiParts.hero(t.face || World.hero(t.hero).who, 44, 44) : UiParts.icon(t.tab === 'tavern' ? 'heroes' : 'build')) + '<p' + (t.warn ? ' class="warned"' : '') + '>' + esc(t.text) + '</p>' + UiParts.btn(esc(tr('Show')), 'close', { data: { result: i } }) + '</li>').join('') + '</ul>' +
      '<div class="foot">' + UiParts.btn(esc(tr('End the day')), 'close', { data: { result: 'end' } }) + UiParts.btn(esc(tr('Not yet')), 'close', { safe: true, cls: 'main' }) + '</div>';
  }
});
// ---- the morning: what happened in the night (ui/play.js › dawn) ----
const newsList = (list) => '<ul class="list">' + list.map((n) => '<li>' + UiParts.icon({ loss: 'warn', treaty: 'warn', quest: 'task', sky: 'eclipse', link: 'link', siege: 'cover' }[n.kind] || 'plan') + '<p>' + esc(UiParts.news(n)) + '</p></li>').join('') + '</ul>';
UI.def('news', {
  title: () => tr('What happened'), cls: 'small',
  html: (a) => newsList(a.news) + '<div class="foot">' + UiParts.btn(esc(tr('Continue')), 'close', { safe: true, cls: 'main' }) + '</div>'
});
// a castle is lost: how long the game goes on without one, and what can be done
UI.def('lostCastle', {
  title: (a) => tr('{name} is taken', { name: tr(World.castle(a.castle).name) }), cls: 'small',
  html(a) {
    const left = LOST_DAYS - G.homeless, own = Play.home(), h = Play.mine();
    const todo = [own.length ? tr('You still hold {name}. Hire troops there and take the other one back.', { name: tr(own[0].name) }) : tr('Win a castle back in {n} day, or the mission is lost.|Win a castle back in {n} days, or the mission is lost.', { n: left }),
      h.length ? tr('Send a hero to its gate: before a storm you see how strong they are.') : tr('Hire a hero in the castle first.'),
      tr('The dwellings of the land still have creatures for gold.')];
    // the line about the days is said above in larger words
    const rest = a.news.filter((n) => !(n.kind === 'loss' && n.params.n !== undefined));
    return newsList(rest) + '<h3>' + esc(tr('What to do')) + '</h3><ul class="plain">' + todo.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>' +
      '<div class="foot">' + (h.length ? UiParts.btn(esc(tr('Show the castle')), 'close', { data: { result: 'show' } }) : '') + UiParts.btn(esc(tr('Continue')), 'close', { safe: true, cls: 'main' }) + '</div>';
  }
});
UI.def('week', {
  title: () => tr('Week {n} begins', { n: Math.ceil(G.day / WEEK) }), cls: 'small',
  html(a) {
    const c = Play.home(), grown = c.flatMap((k) => Castles.hirelings(k).map((r) => ({ u: r.unit, n: r.n, c: k })));
    return (grown.length ? '<p>' + esc(tr('New creatures wait in your castle:')) + '</p><div class="faces">' + grown.map((g) => '<span>' + UiParts.unit(g.u, 60, 60) + '<small>' + esc(tr(UNITS[g.u].name)) + ' ×' + g.n + '</small></span>').join('') + '</div>' : '') +
      '<p>' + esc(tr('Today:')) + ' ' + RESOURCES.filter((r) => a.income[r]).map((r) => '<span class="gain">' + UiParts.res(r) + '+' + fmtNum(a.income[r]) + '</span>').join(' ') + '</p><p class="muted">' + esc(tr('The guards of the land have grown a little too.')) + '</p>' +
      '<div class="foot">' + (grown.length ? UiParts.btn(esc(tr('Go and hire')), 'hire', { id: grown[0].c.id }) : '') + UiParts.btn(esc(tr('Continue')), 'close', { safe: true, cls: 'main' }) + '</div>';
  },
  on: { hire(d) { UI.close(); setTimeout(() => Play.openCastle(d.id, { tab: 'hire' }), 0); return false; } }
});

// ---- the end of the mission ----
UI.def('over', {
  title: (a) => tr(a.result.over === 'won' ? 'The lamp burns' : 'The lamp has gone out'), must: true, cls: 'small',
  html(a) {
    const R = a.result, won = R.over === 'won', par = MISSIONS[G.mission].par || [28, 40], more = won && R.lamps < 3 ? par[2 - R.lamps] : 0;
    const row = (n, v) => '<tr><td>' + esc(tr(n)) + '</td><td class="num">' + esc(v) + '</td></tr>';
    const after = Campaign.next(G.mission), next = won && after && Campaign.open(after) ? after : null, building = won && !after && G.mission !== CAMPAIGN[CAMPAIGN.length - 1];
    return (won ? '<div class="morning"><canvas></canvas><div class="prize">' + UiParts.lamps(R.lamps) + '</div></div>' : '') + '<div class="told"><p class="tale">' + esc(tr(won ? 'The Regent\'s flag comes down, and for the first time in three winters somebody opens the shutters.' : 'The Regent keeps the dusk for now. The lamp can be lit again.')) + '</p>' +
      '<table class="sheet">' + row('Days', fmtNum(R.day)) + row('Fights', fmtNum(R.fights)) + row('Creatures lost, in gold', fmtNum(R.lost)) + '</table></div>' +
      (more ? '<p class="muted">' + esc(tr('{n} lamps: win by day {day}.', { count: R.lamps + 1, n: R.lamps + 1, day: more })) + '</p>' : '') + (R.cheated ? '<p class="muted">' + esc(tr('Help from outside: no record is kept.')) + '</p>' : '') +
      (building ? '<p>' + esc(tr('The next mission is still being built. Come back for it.')) + '</p>' : '') +
      '<div class="foot">' + UiParts.btn(esc(tr('Play again')), 'close', { data: { result: 'again' } }) + (won ? '' : UiParts.btn(esc(tr('Back to the start of the week')), 'close', { data: { result: 'week' }, cls: 'main' })) +
      UiParts.btn(esc(tr('To the title')), 'close', { data: { result: 'title' }, safe: !next, cls: won && !next ? 'main' : '' }) + (next ? UiParts.btn(esc(tr('Next: {name}', { name: tr(MISSIONS[next].name) })), 'close', { data: { result: 'next' }, safe: true, cls: 'main' }) : '') + '</div>';
  },
  // the morning comes over the player's castle: the windows light up one after the other, from the hall outwards
  drawn(win) {
    const cv = win.querySelector('.morning canvas'); if (!cv) return;
    const box = cv.parentNode, w = box.clientWidth, h = box.clientHeight, k = Math.min(2, window.devicePixelRatio || 1), mine = Play.home()[0];
    if (!w || !h) return;
    cv.width = w * k; cv.height = h * k;
    const g = cv.getContext('2d'), S = CastleScene.SITES, built = mine ? mine.built : { hall1: true, home1: true }, sites = Object.keys(S).filter((s) => CastleScene.stepOf(s, built)).sort((a, b) => Math.abs(S[a].x - S.hall.x) - Math.abs(S[b].x - S.hall.x));
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now(), each = 260;
    const step = () => {
      if (!cv.isConnected) return;
      const t = still ? 1e9 : performance.now() - t0, n = Math.floor(t / each), now = {};
      for (const s of sites.slice(0, n + 1)) for (const id of S[s].ids) if (built[id]) now[id] = true;
      const s = sites[n], fresh = s && S[s].ids[CastleScene.stepOf(s, built) - 1];
      g.setTransform(k, 0, 0, k, 0, 0); CastleScene.draw(g, w, h, now, { phase: 'dawn', fresh: fresh ? { id: fresh, t: (t % each) / each } : null });
      if (s) requestAnimationFrame(step);
    };
    step();
  }
});
