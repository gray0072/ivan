'use strict';

// Starglass — the siege of mission 5 (sim/siege.js, MISSIONS.m5.siege): the calendar of the attacks is kept to the day, the works give what they say,
// one job a day for the whole city, a sally on a captain and on a camp, a hero by a lamp, a gate that falls, the last morning with and without lamps, the turn of the tide,
// saves on every day of all this; on Easy nobody loses the castle, on Medium somebody who takes care holds the city. SHOW=1 prints the players.
module.exports = { name: 'siege', run() {
  const ctx = require('../testworld')(), play = require('../siege-player');
  const need = (ok, text) => { if (!ok) throw new Error(text); }, js = (code) => JSON.parse(ctx.run(`JSON.stringify((() => { ${code} })())`));
  const same = (a, b, what) => need(JSON.stringify(a) === JSON.stringify(b), what + ': ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));
  // the ground of the map is the same in every game here: built once, or half a minute goes into it
  ctx.run(`Save.auto = false; { const build = MapBuild.build, kept = {}; MapBuild.build = function (id) { return kept[id] || (kept[id] = build.apply(MapBuild, arguments)); }; }
    var fresh = (difficulty = 'medium', seed = 1) => { Turn.newGame({ mission: 'm5', difficulty, seed }); return G; };
    var you = (i = 0) => G.heroes.filter((h) => h.side === 'you')[i];
    var put = (h, x, y) => { h.x = x; h.y = y; Heroes.place(h, x, y); World.touch(); };
    var strong = (h) => { h.army = Army.from([['lanternWarden', 300], ['stormKite', 100]]); };
    var days = (n) => { for (let i = 0; i < n && !G.over; i++) Turn.endDay(); };`);

  // ── the calendar: told and stormed on the days of the mission, on every level ──
  let storms = 0;
  for (const level of ['easy', 'medium', 'hard']) {
    const r = js(`fresh('${level}'); const row = {}, A = Siege.data().attacks.filter((a) => !a.levels || a.levels.includes('${level}'));
      G.castles.find((c) => c.side === 'you').garrison = Army.from([['lanternWarden', 400]]);      // so that the days run on
      const see = () => { for (const a in G.orders) { row[a] = row[a] || {}; row[a].told = row[a].told || G.day; } };
      see();
      while (G.siege.on) { const it = Turn.endDaySteps(); let v = it.next(); while (!v.done) { if (v.value.t === 'fight' && v.value.fight.kind === 'gate') { const p = Regent.plan(World.hero(v.value.fight.hero)); row[p.order].came = G.day; row[p.order].gate = p.target.gate; } v = it.next(); } see(); }
      return { row, all: A.map((a) => ({ id: a.id, tell: a.tell, day: a.day, gate: Siege.data().camps[a.camp].gate })), left: G.plans.filter((p) => p.kind === 'storm' || p.kind === 'inside').length, over: G.over };`);
    for (const a of r.all) {
      const x = r.row[a.id]; storms++;
      need(x && x.came === a.day && x.gate === a.gate, level + ': ' + a.id + ' storms on day ' + (x && x.came) + ' at ' + (x && x.gate) + ', announced for day ' + a.day + ' at ' + a.gate);
      need(x.told === a.tell || x.told === a.tell - 1, level + ': ' + a.id + ' was told on day ' + x.told);
      need(a.day - x.told >= 2, level + ': ' + a.id + ' gives only ' + (a.day - x.told) + ' days to get ready');
    }
    need(Object.keys(r.row).length === r.all.length && !r.left && !r.over, level + ': something is left of the calendar');
  }
  // every captain is known a day sooner while the Kite Mast is lit
  same(js(`const told = (lit) => { fresh(); if (!lit) delete G.objects.mast.owner; while (!G.orders.a2) Turn.endDay(); return G.day; }; return [told(true), told(false)];`), [3, 4], 'the day of news with and without the mast');

  // ── the works ──
  const w = js(`const row = (off) => { fresh(); for (const id of off) delete G.objects[id].owner; const h = you(); h.glow = 0; h.oil = 0; const before = { ...Economy.stock('you') }, n = Object.values(G.siege.gates).reduce((k, g) => k + Army.count(g.watch), 0); Turn.endDay(); const s = Economy.stock('you'); return { gold: s.gold - before.gold, timber: s.timber - before.timber, stone: s.stone - before.stone, glow: h.glow === Heroes.glowMax(h), watch: Object.values(G.siege.gates).reduce((k, g) => k + Army.count(g.watch), 0) - n, names: Economy.income('you').from.filter((f) => f.kind === 'work').length }; };
    return [row([]), row(['yard', 'mill', 'well', 'lane'])];`);
  same([w[0].gold - w[1].gold, w[0].timber - w[1].timber, w[0].stone - w[1].stone, w[0].watch - w[1].watch], [450, 2, 2, 4], 'what the works give in a morning');
  need(w[0].glow && !w[1].glow && w[0].names === 3 && !w[1].names, 'the well or the income window');

  // ── one job a day, and what each of them does ──
  const j = js(`fresh(); const S = G.siege, out = {}, due = () => Siege.storm('noon').due; Economy.give('you', { gold: 9000, stone: 60, timber: 60 });
    out.nothing = Siege.job('noon', 'mend').ok; const lv = S.gates.noon.level; out.raise = Siege.job('noon', 'raise').ok && S.gates.noon.level - lv; out.second = Siege.job('four', 'raise').ok; out.most = Siege.price('noon', 'raise');
    G.day++; const d = due(); out.snow = Siege.job('noon', 'snow').ok && due() - d; G.day++; out.snowAgain = Siege.job('noon', 'snow').ok;
    const n = Army.count(S.gates.four.watch); out.call = Siege.job('four', 'call').ok && Army.count(S.gates.four.watch) - n;
    G.day++; S.gates.eight.worn = 1; S.gates.eight.open = true; out.mend = Siege.job('eight', 'mend').ok && !S.gates.eight.worn && !S.gates.eight.open;
    G.day++; Economy.stock('you').gold = 0; out.poor = Siege.job('four', 'raise').ok; out.look = G.objects.noon.state;
    Siege.storm('noon').due = 13; S.gates.noon.snow = false; out.late = Siege.job('noon', 'snow').ok; return out;`);
  same(j, { nothing: false, raise: 1, second: false, most: null, snow: 1, snowAgain: false, call: 15, mend: true, poor: false, look: '3---snow', late: false }, 'the jobs at a gate');
  // through the door, as the screens do it: what is offered, and that every offer can be taken
  const door = js(`const out = []; for (const id of ['raise', 'call', 'snow', 'take', 'leave']) { fresh(); Economy.give('you', { gold: 9000, stone: 60 }); const o = G.objects.four, a = Visits.citygate(you(1), o); out.push([a.ask.options.some((q) => q.id === id), Visits.citygate(you(1), o, id).ok, Visits.citygate(you(1), o).ask.options.some((q) => q.id === 'raise')]); } return out;`);
  same(door, [[true, true, false], [true, true, false], [true, true, false], [true, true, true], [true, true, true]], 'the door of the gate');

  // ── a work pulled down, a lamp lit again ──
  const p = js(`fresh(); while (!Siege.storm('four')) Turn.endDay(); const o = G.objects.mill, due = Siege.storm('four').due, r = Visits.work(you(), o, 'pull'), out = [r.ok, Siege.storm('four').due - due, o.state, Siege.lit('mill'), !!Visits.work(you(), o, 'light').ask];
    G.objects.lane.owner = 'regent'; const t = Economy.stock('you').timber; out.push(Visits.work(you(), G.objects.lane, 'light').ok, t - Economy.stock('you').timber, Siege.lit('lane')); return out;`);
  same(p, [true, 2, 'down', false, false, true, ctx.run('SIEGE.relight.timber'), true], 'pulling down and lighting');

  // ── sallies ──
  const met = js(`fresh(); const h = you(), foe = World.hero(Siege.storm('noon').hero); strong(h); put(h, foe.x, foe.y + 1); const done = Fights.run(Fights.setup(h, foe)); days(3); return [done.won, G.orders.a1.out, G.siege.gates.noon.worn, G.siege.held];`);
  same(met, [true, 'met', 0, 0], 'a captain beaten in his camp');
  const burnt = js(`const first = (burn) => { fresh(); const h = you(); let r = null; if (burn) { strong(h); const o = G.objects.camp3; put(h, o.x, o.y + 1); r = Fights.run(Fights.setup(h, o)).won && Visits.siegecamp(h, o).ok; h.army = Army.from([['lamplighter', 1]]); } while (!G.orders.a3) Turn.endDay(); const q = Siege.storm('eight'), f = World.hero(q.hero); return { r, due: q.due, n: Army.count(f.army), cold: G.objects.camp3.state }; }; return [first(false), first(true)];`);
  need(burnt[1].r && burnt[1].due === burnt[0].due + 1 && burnt[1].n < burnt[0].n * 0.75 && burnt[1].cold === 'cold', 'a burnt camp: ' + JSON.stringify(burnt));

  // ── somebody stands by the lamp: it is fought out there, and the gate has a day more ──
  const lamp = js(`const row = (n) => { fresh(); while (G.day < 3) Turn.endDay(); const h = you(), o = G.objects.yard; h.army = Army.from([['lanternWarden', n]]); put(h, o.x, o.y); Turn.endDay(); return [G.orders.a1.out, Siege.lit('yard'), G.siege.gates.noon.worn]; }; return [row(200), row(1)];`);
  same(lamp, [['met', true, 0], ['told', false, 0]], 'a hero by the lamp');

  // ── a gate: worn by a storm; when it falls, a fee on Easy, the streets on Medium, and the castle only on the evening after ──
  const fall = js(`const row = (level) => { fresh(level); for (const id in G.siege.gates) { G.siege.gates[id].watch = Army.empty(); } delete G.objects.lane.owner; G.castles[0].garrison = Army.empty(); while (G.day < 3) Turn.endDay(); const side = () => (G.castles.find((c) => c.id === 'vesper') || {}).side; Turn.endDay(); const a = [G.orders.a1.out, side(), G.siege.gates.noon.open]; Turn.endDay(); return [...a, G.orders.a1.out, side(), G.over]; }; for (const h of [0]) { fresh(); }
    return [row('easy'), row('medium')];`);
  same(fall[0], ['fee', 'you', true, 'fee', 'you', null], 'an open gate on Easy');
  need(fall[1][0] === 'inside' && fall[1][1] === 'you' && fall[1][2], 'an open gate on Medium: ' + JSON.stringify(fall[1]));
  const worn = js(`fresh(); G.siege.gates.noon.watch = Army.from([['lanternWarden', 200]]); const gold = 0; while (G.day < 4) Turn.endDay(); return [G.orders.a1.out, G.siege.gates.noon.worn, Siege.wall('noon'), G.objects.noon.state];`);
  same(worn, ['held', 1, 1, '2-worn--'], 'a storm wears the wall down');

  // ── the last morning ──
  const last = js(`const row = (lit) => { fresh(); G.plans = []; G.heroes = G.heroes.filter((h) => h.side === 'you'); for (const a of Siege.data().attacks) G.orders[a.id] = { day: 1, out: 'met' }; for (const id in Siege.data().works) if (!lit.includes(id)) G.objects[id].owner = 'regent'; days(13);
      const h = you(); put(h, 30, 43); h.army = Army.from([['lanternWarden', 100]]); h.oil = 999; Fog.reveal('you', 40, 40, 0, 99);
      return { on: G.siege.on, day: G.day, guests: Object.keys(G.objects).filter((id) => id.startsWith('guest-')).length, camps: Object.keys(Siege.data().camps).filter((id) => G.objects[id]), bars: ['bar1', 'bar2', 'bar3'].filter((id) => G.objects[id]), captains: G.heroes.filter((o) => o.side === 'regent').length, news: G.news.some((n) => n.text === Siege.data()[lit.length ? 'news' : 'dark']) }; };
    return [row(['yard', 'mill', 'well', 'lane', 'mast']), row([]), row(['mill'])];`);
  same(last[0], { on: false, day: 14, guests: 5, camps: [], bars: [], captains: 2, news: true }, 'the last morning with all lamps');
  same([last[1].guests, last[1].camps.length, last[1].bars.length, last[1].news], [0, 3, 3, true], 'the last morning in the dark');
  same([last[2].guests, last[2].camps, last[2].bars], [1, ['camp1', 'camp3'], ['bar1', 'bar3']], 'the last morning with the mill alone');
  same(js(`const o = G.objects.camp1, h = you(); strong(h); put(h, o.x, o.y + 1); const f = Fights.run(Fights.setup(h, o)).won; return [f, Visits.siegecamp(h, o).ok, !!G.objects.camp1, !!G.objects.bar1, !Path.find(h, 30, 14) || !Path.find(h, 30, 14).steps.length];`), [true, true, false, false, false], 'a camp that has stayed is beaten');

  // ── the turn of the tide: a lamp has opened a road and won a day without building and hiring; beaten captains and burnt camps thin his castles ──
  const tide = js(`const row = (lit, met, burnt) => { fresh('medium', 3); G.plans = []; G.heroes = G.heroes.filter((h) => h.side === 'you'); for (const a of Siege.data().attacks) G.orders[a.id] = { day: 1, out: met.includes(a.id) ? 'met' : 'held' }; G.siege.burnt = burnt; for (const id in Siege.data().works) if (!lit.includes(id)) G.objects[id].owner = 'regent';
      const count = () => Object.fromEntries(G.castles.filter((c) => c.side === 'regent').map((c) => [c.id, Army.count(c.garrison)])), was = count(); days(13); const now = count(), W = Siege.data().works;
      const built = () => JSON.stringify(G.castles.filter((c) => c.side === 'regent').map((c) => c.built)), b0 = built(); if (lit.length > 1) { days(1); }
      return { weak: G.siege.weak, calm: G.siege.calm, less: Object.fromEntries(Object.keys(was).map((k) => [k, now[k] < was[k]])), quiet: b0 === built(), shut: Object.keys(W).filter((id) => W[id].opens && G.objects[W[id].opens]).sort() }; };
    return [row([], [], []), row(['yard', 'mill', 'well'], ['a1'], ['camp1'])];`);
  same([tide[0].weak, tide[0].calm, tide[0].shut.length], [{}, 14, 5], 'the tide without lamps and without a sally');
  need(Object.values(tide[1].weak).length && Object.values(tide[1].weak).every((n) => n >= js('return MISSIONS.m5.regent.tide.burnt;') && n <= js('return MISSIONS.m5.regent.tide.most;')), 'nobody left his castles: ' + JSON.stringify(tide[1].weak));
  need(Object.keys(tide[1].weak).every((k) => tide[1].less[k]), 'a castle that lost people has as many as before');
  same([tide[1].calm, tide[1].quiet, tide[1].shut], [14 + 3 * js('return MISSIONS.m5.regent.tide.calm;'), true, ['lane', 'mast']], 'the tide with three lamps');
  // his first castle falls: the other one loses a part for every lamp, once
  same(js(`fresh(); days(1); Object.assign(G.siege, { on: false, broke: 2, helped: ['mill', 'well'] }); const [a, b] = G.castles.filter((c) => c.side === 'regent'), n = () => b.garrison[0].n; b.garrison = Army.from([['duskPage', 1000]]); Castles.capture(a, 'you'); const one = n(); a.side = 'regent'; Castles.capture(a, 'you'); return [one, n(), G.siege.shaken];`), [1000 - 2 * 10 * js('return MISSIONS.m5.regent.tide.shaken;'), 1000 - 2 * 10 * js('return MISSIONS.m5.regent.tide.shaken;'), 2], 'the other castle when the first one falls');

  // friends by a lamp and a full army: whoever finds no place goes to the castle, and nobody gets lost
  same(js(`fresh(); days(1); Object.assign(G.siege, { on: false, broke: 2, helped: ['mill'] }); const h = you(), kinds = ['lamplighter', 'paperKite', 'clockworkRam', 'stargazer', 'stormKite', 'lanternWarden'], c = G.castles.find((k) => k.side === 'you'); h.army = Army.from(kinds.map((u) => [u, 5])); c.garrison = Army.empty();
    G.objects['guest-mill'] = { id: 'guest-mill', t: 'keeper', x: h.x + 1, y: h.y, l: 0, army: [['stormKite', 3], ['briarHedgehog', 9], ['antlerRunner', 4]], text: '' }; const r = Visits.keeper(h, G.objects['guest-mill']);
    return [r.ok, r.params.n, Army.count(h.army), Army.count(c.garrison), !G.objects['guest-mill']];`), [true, 13, 33, 13, true], 'friends and a full army');

  // ── what the screens ask: the forecast, the masons' best job, who wants to be asked ──
  same(js(`fresh(); const S = Siege.storms(), A = Siege.advice(), p = S[0], weak = Siege.odds(p); G.siege.gates[p.target.gate].watch = Army.from([['lanternWarden', 500], ['stormKite', 200]]); const strong = Siege.odds(p); G.siege.gates.noon.worn = 1; const M = Siege.advice(); const r = Siege.job(M.gate, M.job);
    return [S.length > 0, ['raise', 'call', 'snow', 'mend'].includes(A.job), weak !== 'easy', strong, M.job, r.ok, Siege.advice()];`), [true, true, true, 'easy', 'mend', true, null], 'the forecast and the advice');

  // ── a game saved and loaded on every day goes on in the same way, evenings, streets, last morning and all ──
  for (const level of ['hard']) {
    const run = (save) => { play(ctx, { style: 'sally', difficulty: level, seed: 3, days: 16, each: save ? () => ctx.run('Fog.pack(); Save.use(JSON.parse(JSON.stringify(G)))') : null }); return ctx.run('Fog.pack(); JSON.stringify([G.day, G.siege, G.orders, G.heroes, G.plans, G.sides, Object.keys(G.objects).length])'); };
    need(run(false) === run(true), level + ': a loaded siege goes on in another way');
  }

  // ── how it plays (more players and levels: tools/siege-table.js) ──
  const said = [];
  // castle: does it fall · gates: lost at most, the mean of the games (one unlucky sally may cost three of them)
  for (const [style, difficulty, castle, gates, seeds] of [['nothing', 'easy', 0, 4, 1], ['oneSlip', 'easy', 0, 1.5, 2], ['nothing', 'medium', 1, 6, 1], ['sally', 'medium', 0, 1.5, 4]]) { let sum = 0; for (let seed = 1; seed <= seeds; seed++) {
    const r = play(ctx, { style, difficulty, seed });
    if (process.env.SHOW) console.log(style, difficulty, seed, JSON.stringify(r));
    need(castle ? r.castle : !r.castle && r.over !== 'lost', style + ', ' + difficulty + ', seed ' + seed + ': the castle fell on day ' + r.castle);
    sum += r.gates.length;
    if (seed === seeds) { need(sum / seeds <= gates, style + ', ' + difficulty + ': gates lost ' + sum + ' in ' + seeds + ' games'); said.push(style + ' on ' + difficulty + (r.castle ? ' loses the castle on day ' + r.castle : ' stands ' + seeds + ' of ' + seeds + ', gates lost ' + sum)); }
  } }
  return storms + ' storms on the day announced; ' + said.join(', ');
} };
