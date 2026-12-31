'use strict';

// Starglass — the treaty, the tasks and the two castles of mission 3: every step opens and closes at its number and is told before; a
// notice hangs for the days it says and can be taken down, watched or answered with saplings; the groves beside a castle of the Regent keep
// its new soldiers; his surveyors go round and turn back at a watch; bands, root ways, prices; every refusal
// has why and go; tasks with and without a deadline; the Regent hangs his papers one at a time, never near the player's castle too
// early, and sends help from one castle to the other; all of it survives a save.
module.exports = { name: 'treaty', run() {
  const ctx = require('../testworld')(), play = require('../botplayer'), bad = [], run = (code) => JSON.parse(ctx.run('JSON.stringify((() => { ' + code + ' })())'));
  play(ctx, { mission: 'm3', difficulty: 'medium', seed: 1, style: 'careless', days: 0 });
  ctx.run(`var no = 0, fail = [];
    const is = (ok, text) => { if (!ok) fail.push(text); return ok; };
    const refused = (r, text) => { no++; return is(r && r.ok === false && r.why && r.params && r.go && r.go.screen, text + ': ' + JSON.stringify(r)); };
    const holes = (t, p, text) => { for (const m of String(t).matchAll(/\\{(\\w+)\\}/g)) is(p && p[m[1]] !== undefined && p[m[1]] !== '', text + ': no {' + m[1] + '} in "' + t + '"'); };
    // a visit whose words are whole
    const visit = (h, id, c) => { const r = Heroes.visit(h, G.objects[id], c); if (r.ask) { holes(r.ask.text, r.ask.params, id); for (const o of r.ask.options) holes(o.name, o.params, id); } if (r.say) holes(r.say, r.params, id); if (r.why) holes(r.why, r.params, id); return r; };
    const game = (difficulty = 'medium') => { Turn.newGame({ mission: 'm3', difficulty, seed: 3 }); Economy.give('you', { gold: 60000, timber: 40, stone: 40, frostsalt: 20 }); return G.heroes.find((h) => h.side === 'you'); };
    const only = (n) => { const l = Treaty.groves(); l.forEach((o, i) => { o.state = i < n ? 'stands' : 'felled'; delete o.falls; }); };
    const quiet = () => { G.heroes = G.heroes.filter((h) => h.side === 'you'); G.plans = []; Economy.pay('regent', { gold: Economy.stock('regent').gold }); G.treaty.next = 999; };`);

  // the steps
  run(`const h = game(), S = Treaty.state(); is(S.standing === 5 && S.all === 7, 'the mission starts with ' + S.standing + ' of ' + S.all);
    is(S.groves.filter((g) => !g.known).every((g) => !g.name), 'a grove in the fog has a name');
    for (let n = 0; n <= 7; n++) { only(n); const T = Treaty.state();
      for (const s of T.steps) is(s.open === (n >= s.at) && Treaty.open(s.id) === s.open, 'step ' + s.id + ' at ' + n);
      const f = Treaty.forecast(-1), g = Treaty.forecast(1); is(TREATY.steps.some((s) => s.at === n) === !!f.loses.length && TREATY.steps.some((s) => s.at === n + 1) === !!g.gives.length, 'the forecast at ' + n);
      is(f.line && g.line, 'a forecast without words');
      for (const [id, at] of [['hogs', 3], ['runners', 6], ['oaks', 6]]) { const r = visit(h, id); if (n < at) refused(r, id + ' at ' + n); else is(r.ok, id + ' is shut at ' + n + ': ' + r.why); }
      const w = visit(h, 'way1'); if (n < 4) refused(w, 'way1 at ' + n); else is(w.ok && w.ask, 'way1 is shut at ' + n);
      const m = visit(h, 'moot'); is(m.ok && m.ask && m.ask.options.length === (n >= 7 ? 2 : 1), 'the Moot at ' + n + ' offers ' + (m.ask && m.ask.options.length)); }
    only(7); is(Treaty.price(G.objects.oaks) === TREATY.wholePrice, 'no friends\\' price'); only(6); is(Treaty.price(G.objects.oaks) === 1, 'a friends\\' price at 6'); return 0;`);

  // a root way, there and back; too little oil
  run(`const h = game(); quiet(); only(5); h.oil = 1; refused(visit(h, 'way1', 'in'), 'no oil'); h.oil = 20; const r = visit(h, 'way1', 'in'), e = G.objects.way2; is(r.ok && h.x === e.x && h.y === e.y && h.oil === 20 - TREATY.wayOil, 'the root way'); is(Fog.seen('you', e.x, e.y + 2, 0), 'nothing to see at the other end');
    visit(h, 'way2', 'in'); is(h.x === G.objects.way1.x, 'the way back'); for (const o of Object.values(G.objects)) if (o.t === 'rootway') is(World.cost(o.x, o.y, 0) > 0, o.id + ' ends in a rock'); return 0;`);

  // a notice: told, dated, taken down; a watch; the axes; saplings
  run(`for (const d of ['easy', 'medium', 'hard']) { const h = game(d); quiet(); const o = G.objects.larches, n0 = Treaty.count();
      Treaty.notice(o); is(o.falls === G.day + TREATY.notice[d] && G.news.some((n) => n.kind === 'treaty'), 'a notice without a date or news');
      for (let i = 1; i < TREATY.notice[d]; i++) { Turn.endDay(); quiet(); is(o.state === 'stands', d + ': cut too early'); } is(G.news.filter((n) => n.day === G.day && n.kind === 'treaty').length > 0, d + ': no word the day before');
      Turn.endDay(); is(o.state === 'felled' && Treaty.count() === n0 - 1, d + ': the axes did not come'); is(G.news.some((n) => n.day === G.day && n.params.from === n0 && n.params.to === n0 - 1), d + ': the count is not told'); }
    const h = game(), o = G.objects.larches; quiet(); Treaty.notice(o); is(visit(h, 'larches').ask.options[0].id === 'tear', 'the first answer to a notice'); visit(h, 'larches', 'tear'); for (let i = 0; i < 6; i++) { Turn.endDay(); quiet(); } is(o.state === 'stands' && !o.falls, 'a torn notice still cuts');
    // watch
    const c0 = Army.count(h.army), i = h.army.findIndex(Boolean), p = visit(h, 'larches', 'post'), w = visit(h, 'larches', 'watch' + i); is(p.ask && p.ask.options.length === h.army.filter(Boolean).length, 'who keeps watch'); is(w.ok && Treaty.watched(o) && Army.count(h.army) < c0, 'a watch'); G.treaty.next = 0; is(!Treaty.marked(o), 'a watched grove is marked'); refused(visit(h, 'larches', 'axe'), 'cut under the watch'); is(visit(h, 'larches', 'back').ok && Army.count(h.army) === c0, 'the watch comes back');
    h.army = Army.from([[h.army.find(Boolean).u, 1]]); refused(visit(h, 'larches', 'watch0'), 'the last creature stays behind');
    // cut for timber, plant again
    const t0 = Economy.stock('you').timber, k = Treaty.count(), a = visit(h, 'larches', 'cut'); is(a.ask && a.ask.params.from === k && a.ask.params.to === k - 1 && o.state === 'stands', 'cutting is not asked twice'); visit(h, 'larches', 'axe'); is(o.state === 'felled' && Economy.stock('you').timber === t0 + TREATY.timber.you, 'timber'); 
    const g0 = Economy.stock('you').gold; Economy.pay('you', { gold: g0 }); refused(visit(h, 'larches', 'plant'), 'saplings without gold'); Economy.give('you', { gold: g0 }); visit(h, 'larches', 'plant'); is(o.state === 'young' && Treaty.count() === k - 1, 'planted'); quiet(); for (let i = 0; i < TREATY.grow; i++) { Turn.endDay(); quiet(); } is(o.state === 'stands' && Treaty.count() === k, 'the saplings do not grow'); return 0;`);

  // the soldiers who stay: a third for each standing grove beside a castle, nobody new with three; told on Monday and when it changes
  run(`const h = game(); quiet(); const c = World.castle('straightedge'), B = MISSIONS.m3.beside, all = Castles.growth(c, 1, true), at = () => Castles.growth(c, 1);
    for (const id in B) { is(World.castle(id).side === 'regent' && B[id].groves.length * TREATY.keeps === 1, id + ': three groves do not keep everybody'); is(B[id].groves.every((g) => G.objects[g].t === 'grove') && B[id].groves.filter((g) => G.objects[g].state === 'stands').length === 2, id + ' does not begin with two of three'); }
    is(!Treaty.castle(G.objects.rowan), 'Mother Rowan keeps soldiers'); is(at() === all - Math.round(all * 2 / 3), 'with two groves come ' + at() + ' of ' + all);
    G.objects.ring.state = 'stands'; is(at() === 0, 'with three come ' + at()); for (const g of B.straightedge.groves) G.objects[g].state = 'felled'; is(at() === all, 'with none come ' + at() + ' of ' + all);
    for (const g of B.straightedge.groves) G.objects[g].state = 'stands'; const p0 = c.pool[Army.unitOf('regent', 1)] || 0; c.garrison = Army.from([['duskPage', 5]]); do { Turn.endDay(); quiet(); } while ((G.day - 1) % WEEK);
    is(G.news.some((n) => n.day === G.day && n.params.castle === c.name && n.params.n > 0), 'Monday does not tell who stayed'); is((c.pool[Army.unitOf('regent', 1)] || 0) <= p0, 'new soldiers came past three groves');
    is(visit(h, 'choir').ask.params.holds === B.straightedge.holds && visit(h, 'choir', 'cut').ask.params.line === B.straightedge.frees, 'the grove does not say what it does'); visit(h, 'choir', 'axe'); is(G.news.some((n) => n.text === B.straightedge.frees), 'nobody tells what the fall means'); is(visit(h, 'choir').ask.params.line === B.straightedge.holds, 'the stumps do not say what saplings are for');
    Castles.capture(c, 'you'); is(!Treaty.castle(G.objects.birches) && Treaty.kept(c) === 0 && Castles.growth(c, 1) > 0, 'a castle of the player loses soldiers to the wood'); return 0;`);

  // his surveyors: no captain, and the papers come all the same, round the groves; a watch sends them home
  run(`for (const d of ['easy', 'medium', 'hard']) { const h = game(d); const lone = () => { quiet(); if (G.treaty.next === 999) G.treaty.next = G.day; }; lone(); const o = Treaty.groves()[0]; o.owner = 'you'; o.guard = [{ u: 'lamplighter', n: 3 }]; let papers = [];
      for (let i = 0; i < 60; i++) { const next = G.treaty.next; Turn.endDay(); quiet(); G.treaty.next = Math.max(next, Treaty.groves().some((q) => q.falls) ? G.day + TREATY.pace[d] : 0); for (const q of Treaty.groves()) if (q.falls && !papers.includes(q.id)) papers.push(q.id); }
      is(!papers.includes(o.id) && o.state === 'stands', d + ': a paper past the watch'); is(papers.length >= 3, d + ': the surveyors hung only ' + papers.length); }
    const h = game(); quiet(); const o = G.objects.birches; o.owner = 'you'; o.guard = [{ u: 'lamplighter', n: 3 }]; G.day = 20; G.treaty.next = 1; Treaty.survey(); is(G.news.some((n) => /sent them home/.test(n.text)) && !Treaty.groves().some((q) => q.falls) && G.treaty.next === G.day + TREATY.pace.medium, 'the watch is not told'); G.treaty.next = 1; Treaty.survey(); is(G.objects.larches.falls, 'the next grove has no turn'); return 0;`);

  // the bands, once each
  run(`const h = game(); quiet(); only(7); h.army = Army.from([['lamplighter', 5]]); const r = visit(h, 'moot', 'march'); is(r.ok && h.army.some((s) => s && s.u === 'antlerRunner'), 'the band'); is(visit(h, 'moot').ask.options.map((o) => o.id).join() === 'whole', 'the band waits twice'); h.army = Army.from(['lamplighter', 'paperKite', 'clockworkRam', 'stargazer', 'glassHeron', 'pendulumGuard'].slice(0, ARMY_SLOTS).map((u) => [u, 1])); refused(visit(h, 'moot', 'whole'), 'a full army'); return 0;`);

  // the tasks
  run(`const Q = MISSIONS.m3.quests; let h = game(); quiet();
    for (const id in Q) { const p = Quests.person(id), r = visit(h, p.id); is(r.ask && r.ask.options.length === 2, id + ' is not asked'); is(visit(h, p.id, 'no').ok && G.quests[id].s === 'new', id + ': a refusal is punished'); const y = visit(h, p.id, 'yes'); is(y.ok && G.quests[id].s !== 'new', id + ' is not taken'); }
    is(Quests.list().length === 5, 'the list has ' + Quests.list().length);
    // soup: hand over; saw: seven mornings, counted again after a loss; letters, bees: the things; rings: the guard
    const s0 = Economy.stock('you').frostsalt; visit(h, 'bolete', 'give'); is(G.quests.soup.s === 'done' && Economy.stock('you').frostsalt === s0 - 5, 'the soup');
    G.objects.hobsaw.owner = 'you'; for (let i = 0; i < 3; i++) { Turn.endDay(); quiet(); } G.objects.hobsaw.owner = 'regent'; Turn.endDay(); quiet(); is(G.quests.saw.held === 0, 'the count goes on'); G.objects.hobsaw.owner = 'you'; for (let i = 0; i < 7; i++) { Turn.endDay(); quiet(); } visit(h, 'hob', 'give'); is(G.quests.saw.s === 'done', 'the sawmill');
    Quests.find(h, G.objects.mailbag); visit(h, 'fennick', 'give'); is(G.quests.letters.s === 'done' && h.army.some((s) => s && s.u === 'antlerRunner'), 'the letters'); Quests.find(h, G.objects.osric); visit(h, 'linnea', 'give'); is(G.quests.bees.s === 'done', 'the bees');
    Fights.removeThing(G.objects.inspectors); visit(h, 'oldoak', 'give'); is(G.quests.rings.s === 'done', 'the rings'); for (const p of ['bolete', 'hob', 'fennick', 'linnea', 'oldoak']) is(visit(h, p).ok, p + ' afterwards');
    // done before it was asked for; too late without a loss
    h = game(); quiet(); Quests.find(h, G.objects.mailbag); is(visit(h, 'fennick').ask.options[0].id === 'give', 'found before it was asked for'); visit(h, 'bolete', 'yes'); Economy.pay('you', { frostsalt: Economy.stock('you').frostsalt }); const g = Economy.stock('you').gold; for (let i = 0; i < 16; i++) { Turn.endDay(); quiet(); } is(G.quests.soup.s === 'late' && G.news.some((n) => n.kind === 'quest'), 'the cold soup'); is(visit(h, 'bolete').ok, 'nobody at the cold soup'); return 0;`);

  // the Regent by himself: papers one at a time, none by the player's castle too early, plans in words
  const his = run(`const out = {}; for (const d of ['easy', 'medium', 'hard']) { out[d] = []; for (const seed of [1, 2, 3]) { Turn.newGame({ mission: 'm3', difficulty: d, seed }); G.castles[0].garrison = Army.from([[Army.unitOf('you', 1), 900]]); let papers = 0, last = -99, fell = 0;
      for (let i = 0; i < 30 && !G.over; i++) { const had = Treaty.groves().filter((o) => o.falls).map((o) => o.id); Turn.endDay(); for (const o of Treaty.groves()) if (o.falls && !had.includes(o.id)) { papers++; is(o.falls - G.day >= TREATY.notice[d] - 1, 'a short notice'); is(G.day - last >= TREATY.pace[d] - 1, d + ': two papers in ' + (G.day - last) + ' days'); last = G.day; is(G.day > DIFFICULTY[d].firstAttackDay || Math.hypot(o.x - 34, o.y - 12) > REGENT_DISTANCE, 'a paper by the castle on day ' + G.day); }
        fell += G.plans.filter((p) => p.kind === 'fell').length; for (const p of G.plans) { const w = Regent.words(p); holes(w.text, w.params, p.kind); } }
      out[d].push(papers + '/' + Treaty.count()); is(papers > 0, d + ' ' + seed + ': no papers in 30 days'); } } return out;`);

  // one castle in danger: a captain of the other comes, one only, and stays while the danger lasts
  const help = run(`Turn.newGame({ mission: 'm3', difficulty: 'medium', seed: 1 }); const h = G.heroes.find((q) => q.side === 'you'), c = World.castle('straightedge'), k = G.heroes.filter((q) => q.side === 'regent'); h.army = Army.from([['skyWhale', 2]]);
    k.forEach((q, i) => { q.army = Army.from([['duskPage', 40]]); Heroes.place(q, 56 - i * 2, 40); q.oil = q.oilMax; }); Heroes.place(h, 9, 44); World.touch(); Fog.touch('regent'); Fog.touch('you'); Fog.refresh('regent');
    is(Regent.danger(c), 'the danger is not seen'); G.plans = []; for (const q of k) Regent.choose(q); const plans = G.plans.filter((p) => p.kind === 'help'); is(plans.length === 1 && plans[0].target.castle === 'straightedge', 'help: ' + JSON.stringify(G.plans.map((p) => p.kind + ' ' + (p.target.castle || p.target.obj || ''))));
    const w = plans[0] && Regent.words(plans[0]); if (w) holes(w.text, w.params, 'help'); if (plans[0]) is(Regent.holds(World.hero(plans[0].hero), plans[0]), 'help does not hold'); Heroes.place(h, 35, 13); Fog.touch('regent'); Fog.refresh('regent'); if (plans[0]) is(!Regent.holds(World.hero(plans[0].hero), plans[0]), 'help stays when the danger is gone'); return plans.length;`);

  // a save in the middle of it
  run(`const h = game(); G.treaty.next = 0; Treaty.notice(G.objects.larches); visit(h, 'bolete', 'yes'); const text = JSON.stringify(G); for (let i = 0; i < 6; i++) Turn.endDay(); const a = JSON.stringify([G.treaty, G.quests, Treaty.groves(), G.day]); G = JSON.parse(text); World.load(G.mission); World.touch(); Fog.load(); for (let i = 0; i < 6; i++) Turn.endDay(); is(a === JSON.stringify([G.treaty, G.quests, Treaty.groves(), G.day]), 'another game after loading'); return 0;`);
  const out = run('return { no, fail: [...new Set(fail)] };'); bad.push(...out.fail);
  if (bad.length) throw new Error(bad.slice(0, 25).join('\n      '));
  return 'five steps, notices, watch, soldiers who stay, surveyors, saplings, bands, root ways, five tasks; ' + out.no + ' refusals with why and go; help between his castles; papers/groves left after 30 days alone: ' + Object.entries(his).map(([d, v]) => d + ' ' + v.join(' ')).join(', ');
} };
