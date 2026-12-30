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
    return tr(OBJECT_RULES[o.t] ? OBJECT_RULES[o.t].name : 'Place');
  },
  cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); },
  what(o, h) {
    const used = h && o.by && (o.by.includes ? o.by.includes(h.id) || o.by.includes('you') : o.by[h.id] === G.day);
    if (o.garrison) return o.side === 'you' ? tr('Your castle: {n} gold a day.', { n: fmtNum(Castles.gold(o)) }) : tr('A castle of the Regent. Take it to win.');
    if (o.who) return o.side === 'you' ? tr('Your hero, level {n}.', { n: o.level }) : tr('A captain of the Regent, level {n}.', { n: o.level });
    if (o.guard && !Army.isEmpty(o.guard) && o.owner !== 'you' && o.t !== 'guards') return tr('Guarded by {word}: {name}.', { word: tr(Fights.look(h, o).word), name: UiParts.many(UNITS[o.guard.find(Boolean).u].name) });
    if (o.t === 'mine') return o.owner === 'you' ? tr('Yours: {n} {res} a day.', { n: Economy.mineGives(o), res: tr(RES[o.res].name) }) : tr('Light it: {n} {res} a day.', { n: RES[o.res].mine, res: tr(RES[o.res].name) });
    if (o.t === 'pile') return tr('{n} to pick up.', { n: fmtNum(o.n) });
    if (o.t === 'dwelling') return o.pool ? tr('{n} are ready to join for gold.', { n: o.pool }) : tr('Nobody is free this week.');
    if (o.t === 'shrine') { const S = typeof SPELLS === 'undefined' ? null : SPELLS[o.spell]; return S ? tr(h && h.spells.includes(o.spell) ? 'Teaches {name}: already known.' : 'Teaches the spell {name}.', { name: tr(S.name) }) : tr('Teaches a spell.'); }
    if (used) return tr('Already visited.');
    return tr({ guards: 'They bar the way.', chest: 'Gold or experience: you choose.', artifact: 'A piece of gear for a hero.', tower: 'Shows the land far round.', workshop: 'A lesson: +1 to an ability, once for each hero.', well: 'Fills the glow and adds {n} oil, once a day.', sign: 'Something is written here.',
      camp: 'Somebody left things behind.', mill: '{gold} gold once a week.', keeper: 'Somebody lives here.' }[o.t] || 'A place on the way.', { n: WELL_OIL, gold: MILL_GOLD });
  },
  // who stands at the end of a way that ends in a fight
  foe(h, w) {
    const g = World.guardNear(w.at.x, w.at.y, h.l), t = World.objectAt(w.at.x, w.at.y, h.l), o = World.heroAt(w.at.x, w.at.y, h.l);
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
  title: (a) => { const o = a.id && (World.castle(a.id) || World.hero(a.id) || G.objects[a.id]); return o ? UiThing.name(o) : Fog.seen('you', a.x, a.y) ? tr('Open land') : tr('Unknown land'); },
  cls: 'small',
  html(a) {
    const o = a.id && (World.castle(a.id) || World.hero(a.id) || G.objects[a.id]), h = Play.hero(), army = o && (o.t === 'guards' || (o.guard && !Army.isEmpty(o.guard) && o.owner !== 'you') ? o.guard : o.who && o.side === 'regent' ? o.army : null);
    let html = '';
    if (!o) {
      const c = World.cost(a.x, a.y);
      html = '<p>' + esc(!Fog.seen('you', a.x, a.y) ? tr('Clouds cover it. Walk nearer to see.') : c ? tr('A step here takes {n} oil.', { n: fmtDec(h ? Heroes.ground(h)(c) : c) }) : tr('Nobody can walk here.')) + '</p>';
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
    if (!Q.hire) return text + '<div class="choices">' + Q.options.map((o) => UiParts.btn('<b>' + esc(tr(o.name, UiParts.trParams(o.params))) + '</b>', 'pick', { id: o.id, cls: 'main' })).join('') + '</div><div class="foot">' + leave + '</div>';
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
  title: (a) => { const g = a.visit.got || {}; return g.artifact ? tr(ARTIFACTS[g.artifact].name) : g.spell ? tr(SPELLS[g.spell].name) : tr((OBJECT_RULES[a.kind] || { name: 'News' }).name); }, cls: 'small',
  html(a) {
    const g = a.visit.got || {}, unit = Object.keys(g).find((k) => UNITS[k]), spell = g.spell && SPELLS[g.spell];
    return (unit ? '<div class="faces"><span>' + UiParts.unit(unit, 96, 96) + '<small>' + esc(tr(UNITS[unit].name)) + ' ×' + g[unit] + '</small></span></div>' : '') + '<p class="tale">' + esc(UiParts.say(a.visit)) + '</p>' +
      (g.artifact ? '<p>' + esc(HeroText.bonus(g.artifact)) + '</p><p class="muted">' + esc(tr(ARTIFACTS[g.artifact].text)) + '</p>' : '') + (spell ? '<p>' + esc(HeroText.spell(g.spell, Play.hero())) + '</p>' : '') +
      '<div class="foot">' + UiParts.btn(esc(tr('Continue')), 'close', { safe: true, cls: 'main' }) + '</div>';
  }
});

// ---- where the income comes from ----
UI.def('income', {
  title: () => tr('Income of a day'), cls: 'small',
  html() {
    const I = Economy.income('you'), name = (f) => f.kind === 'castle' ? tr(World.castle(f.id).name) : f.kind === 'hero' ? UiParts.name(World.hero(f.id)) : tr(RES[f.res].working);
    const none = RESOURCES.filter((r) => !I.total[r]);
    return '<table class="sheet">' + RESOURCES.filter((r) => I.total[r]).map((r) => '<tr><td>' + UiParts.res(r) + '</td><td>' + esc(tr(RES[r].name)) + '<small>' + esc(I.from.filter((f) => f.res === r).map((f) => name(f) + ' ' + fmtNum(f.n)).join(' · ')) + '</small></td><td class="num">+' + fmtNum(I.total[r]) + '</td></tr>').join('') + '</table>' +
      (none.length ? '<p class="muted">' + esc(tr('Nothing yet of: {list}. Light a working on the map.', { list: none.map((r) => tr(RES[r].name)).join(', ') })) + '</p>' : '') + '<div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
  }
});
UI.def('sky', {
  title: () => tr('The sky of the next days'), cls: 'small',
  html() {
    return '<table class="sheet">' + Sky.strip(WEEK).map((d, i) => '<tr class="' + (i ? '' : 'now') + '"><td class="phase ' + d.phase + '">' + UiParts.icon(d.phase) + '</td><td>' + esc(i ? tr('Day {n}', { n: d.day }) : tr('Today')) + '</td><td>' + esc(tr(PHASES[d.phase].name)) + '<small>' + esc(tr(PHASES[d.phase].text)) + '</small></td></tr>').join('') + '</table>' +
      '<div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
  }
});
UI.def('plans', {
  title: () => tr('What the Regent plans'), cls: 'small',
  html() {
    return '<ul class="list">' + Regent.plans().map((p) => '<li>' + UiParts.hero(World.hero(p.hero).who, 48, 48) + '<p>' + esc(tr(p.text, UiParts.trParams(p.params))) + '</p>' + UiParts.btn(esc(tr('Show')), 'show', { id: p.id }) + '</li>').join('') + '</ul>' +
      '<p class="muted">' + esc(tr('He keeps to a plan unless the ground for it is gone. Towers and the tavern tell more.')) + '</p><div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
  },
  on: { show(d) { const p = G.plans.find((k) => k.id === +d.id); UI.clear(); if (p) { MapView.centre(p.target.x, p.target.y, true); MapView.ring({ x: p.target.x, y: p.target.y }); } return false; } }
});

// ---- the evening: what is left to do ----
UI.def('evening', {
  title: () => tr('The day is not over yet'), cls: 'small',
  html(a) {
    return '<ul class="list">' + a.list.map((t, i) => '<li>' + (t.hero ? UiParts.hero(World.hero(t.hero).who, 44, 44) : UiParts.icon('build')) + '<p>' + esc(t.text) + '</p>' + UiParts.btn(esc(tr('Show')), 'close', { data: { result: i } }) + '</li>').join('') + '</ul>' +
      '<div class="foot">' + UiParts.btn(esc(tr('End the day')), 'close', { data: { result: 'end' } }) + UiParts.btn(esc(tr('Not yet')), 'close', { safe: true, cls: 'main' }) + '</div>';
  }
});
// ---- the morning: what happened in the night (ui/play.js › dawn) ----
const newsList = (list) => '<ul class="list">' + list.map((n) => '<li>' + UiParts.icon(n.kind === 'loss' ? 'warn' : 'plan') + '<p>' + esc(UiParts.news(n)) + '</p></li>').join('') + '</ul>';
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
    const at = CAMPAIGN.indexOf(G.mission), building = won && at + 1 < CAMPAIGN.length && !RELEASED.includes(CAMPAIGN[at + 1]);
    return (won ? '<div class="prize">' + UiParts.lamps(R.lamps) + '</div>' : '') + '<p class="tale">' + esc(tr(won ? 'The Regent\'s flag comes down, and for the first time in three winters somebody opens the shutters.' : 'The Regent keeps the dusk for now. The lamp can be lit again.')) + '</p>' +
      '<table class="sheet">' + row('Days', fmtNum(R.day)) + row('Fights', fmtNum(R.fights)) + row('Creatures lost, in gold', fmtNum(R.lost)) + '</table>' +
      (more ? '<p class="muted">' + esc(tr('{n} lamps: win by day {day}.', { count: R.lamps + 1, n: R.lamps + 1, day: more })) + '</p>' : '') + (R.cheated ? '<p class="muted">' + esc(tr('Help from outside: no record is kept.')) + '</p>' : '') +
      (building ? '<p>' + esc(tr('The next mission is still being built. Come back for it.')) + '</p>' : '') +
      '<div class="foot">' + UiParts.btn(esc(tr('Play again')), 'close', { data: { result: 'again' } }) + (won ? '' : UiParts.btn(esc(tr('Back to the start of the week')), 'close', { data: { result: 'week' }, cls: 'main' })) +
      UiParts.btn(esc(tr('To the title')), 'close', { data: { result: 'title' }, safe: true, cls: won ? 'main' : '' }) + '</div>';
  }
});
