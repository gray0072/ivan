'use strict';

// Starglass — the two forges of mission 7 (sim/forges.js, MISSIONS.m7.forges): the word and what it gives, with either of them; the company that shrinks
// by the week; the last day, when the Regent takes one himself; the enemy's road on the day it was told for, his Mondays, his forge shut by the player;
// an hour of one's own: noon in the troops' arms, the small hour past every watch and through the cold rings, gone in the morning; homes, prices, spirit,
// lessons; saves on all of these days; nothing of it on the other maps. Then both peoples side by side: what they give is worth about the same.
module.exports = { name: 'forges', run() {
  const ctx = require('../testworld')(), need = (ok, text) => { if (!ok) throw new Error(text); }, js = (code) => JSON.parse(ctx.run(`JSON.stringify((() => { ${code} })())`));
  const same = (a, b, what) => need(JSON.stringify(a) === JSON.stringify(b), what + ': ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));
  ctx.run(`Save.auto = false; { const build = MapBuild.build, kept = {}; MapBuild.build = function (id) { return kept[id] || (kept[id] = build.apply(MapBuild, arguments)); }; }
    var fresh = (difficulty = 'medium', seed = 7005) => { Turn.newGame({ mission: 'm7', difficulty, seed }); G.castles.find((c) => c.side === 'you').garrison = Army.from([['lanternWarden', 900]]); return G; };
    var you = () => G.heroes.find((h) => h.side === 'you'), D = (id) => MISSIONS.m7.forges.peoples[id], forge = (id) => G.objects[D(id).forge];
    var to = (o) => { const h = you(); h.l = o.l || 0; Heroes.place(h, o.x, o.y + 1); World.touch(); return h; };
    var enter = (h, o, choice) => (o.guard ? { ok: false } : Visits[o.t](h, o, choice));
    var give = (id) => enter(to(forge(id)), forge(id), 'word');
    var until = (d) => { const h = you(), army = h.army; h.army = Army.from([['lanternWarden', 900]]); while (G.day < d && !G.over) Turn.endDay(); h.army = army; };      // nobody dares to come near her meanwhile
    var way = (a, b, h) => { const r = Path.flood(h); return r(b.x, b.y, b.l || 0) < Infinity; };
    var troops = (h) => h.army.filter(Boolean).map((s) => [s.u, s.n]);`);

  // ── before the word: two letters, two offers one can compare, and nothing decided by looking ──
  const first = js(`fresh(); const o = Forges.offers(), h = to(forge('cinder')), a = enter(h, forge('cinder')), w = enter(h, forge('cinder'), 'wait'); return { o, ask: a.ask.options.map((x) => x.id), wait: w.ok, ally: G.forges.ally, foe: G.forges.foe, news: G.news ? 1 : 0, seen: [Fog.seen('you', D('cinder').post.x, 60, 0), true] };`);
  same(first.o.map((x) => [x.id, x.gives.length >= 2, x.against.length, x.company.length, x.side, x.days, x.notice]), [['cinder', true, 2, 3, null, 17, 6], ['echo', true, 2, 3, null, 17, 6]], 'the two offers'); same([first.ask, first.wait, first.ally, first.foe], [['word', 'wait'], true, null, null], 'a visit without a word');

  // ── the word, to each of them ──
  for (const [id, other] of [['cinder', 'echo'], ['echo', 'cinder']]) {
    const r = js(`fresh(); const h = you(); h.army = Army.from([['lamplighter', 30]]); const a = give('${id}'), own = D('${id}'), foe = D('${other}'), gold = Economy.stock('you').gold;
      const out = { ok: a.ok, state: Forges.state(), army: troops(h), half: [...h.bag || [], ...Object.values(h.gear || {})].includes(own.half) || JSON.stringify(h).includes(own.half), road: Links.done(own.road), his: Links.done(foe.road), watch: G.objects[own.post.id].owner, owner: [forge('${id}').owner, forge('${other}').owner], guard: !!forge('${other}').guard };
      const day = G.day, was = Army.count(World.castle(foe.castle).garrison); until(day + 5); out.early = Links.done(foe.road); until(day + 6); out.late = Links.done(foe.road); out.post = G.objects[foe.post.id].owner; out.hours = Forges.state().hours;
      until(Math.ceil(G.day / 7) * 7 + 1); out.monday = G.regent ? true : false; return out;`);
    need(r.ok && r.state.ally === id && r.state.foe === other && r.state.hours === 1, id + ': the word is not kept'); need(r.army.length === 4, id + ': the company does not march: ' + JSON.stringify(r.army)); need(r.half, id + ': no half of the spring');
    same([r.road, r.his, r.watch, r.owner, r.guard], [true, false, 'you', ['you', 'regent'], true], id + ': the day of the word'); same([r.early, r.late, r.post], [false, true, 'regent'], id + ': the road of the other one, six days later'); need(r.hours === 3, id + ': hours after six days: ' + r.hours);
  }
  // the friend's watch lets the player by, the enemy's does not
  const pass = js(`fresh(); give('cinder'); until(8); const h = to(World.castle('candlemarch')); const g = (id) => World.lets(G.objects[id], h); return [!!g('gDamper'), !!g('gNeck'), !!g('gWarm'), !!g('gCold'), !!World.lets(G.objects.gCold, G.heroes.find((x) => x.side === 'regent'))];`); same(pass, [true, false, true, false, true], 'who lets whom by');

  // ── waiting: the company by the week; the last day ──
  same(js(`fresh('easy'); return [1, 7, 8, 14, 15, 20, 21].map((d) => Forges.company('cinder', d).reduce((n, [, k]) => n + k, 0));`), js(`const all = D('cinder').company; return [1, 1, 0.7, 0.7, 0.4, 0.4, 0].map((k) => all.reduce((n, [, x]) => n + Math.round(x * k), 0));`), 'the company by the week');
  for (const [level, day] of [['easy', 21], ['medium', 18], ['hard', 15]]) {
    const r = js(`fresh('${level}'); G.forges.seen.echo = 2; until(${day} - 1); const a = Forges.state().foe; until(${day}); const s = Forges.state(), b = give(s.foe === 'cinder' ? 'echo' : 'cinder'); return [a, s.foe, s.ally, b.ok, Forges.state().ally, troops(you()).some(([u]) => UNITS[u].people === 'echofolk')];`);
    same(r, [null, 'cinder', null, true, 'echo', false], level + ': the last day');
  }

  // ── his Mondays, and an end to them ──
  const shut = js(`fresh(); give('echo'); until(8); const c = World.castle('carboncopy'), all = () => G.castles.filter((x) => x.side === 'regent').reduce((n, x) => n + x.garrison.filter((s) => s && UNITS[s.u].people === 'cinderwrights').reduce((k, s) => k + s.n, 0), 0) + G.heroes.filter((x) => x.side === 'regent').reduce((n, x) => n + x.army.filter((s) => s && UNITS[s.u].people === 'cinderwrights').reduce((k, s) => k + s.n, 0), 0);
    const a = all(); until(15); const b = all(); const o = forge('cinder'); o.guard = null; const h = to(o), r = enter(h, o), spring = JSON.stringify(h).includes('hothalf'); until(16); const c1 = all(); until(22); return { a, more: b > a, ok: r.ok, spring, state: o.state, shut: Forges.state().shut, still: all() <= c1, again: enter(to(o), o).ok };`);
  same([shut.a > 0, shut.more, shut.ok, shut.spring, shut.state, shut.shut, shut.still, shut.again], [true, true, true, true, 'cold', true, true, true], 'the Mondays of the enemy forge');

  // ── hours ──
  const hour = js(`fresh(); give('cinder'); until(7); const h = to(World.castle('candlemarch')); h.oil = 1; const F = (x) => Fights.setup(x, G.objects.gFender).att.mods || [], n0 = F(h).length, a = Forges.open(h), b = Forges.open(h), m = Fights.setup(h, G.objects.gFender), left = Forges.state().hours, oil = h.oil === h.oilMax; Turn.endDay(); return { ok: a.ok, twice: b.ok, phase: m.phase, hit: m.att.mods.find((x) => x.stat === 'hit'), n0, left, oil, gone: Forges.phase(h), after: F(h).length };`);
  same([hour.ok, hour.twice, hour.phase, hour.hit && hour.hit.add, hour.left, hour.oil, hour.gone], [true, false, 'noon', ctx.run('FORGES.noonHit'), 2, true, null], 'a noon of his own');
  const small = js(`fresh(); give('echo'); until(8); const h = to(G.objects.coldBank), day = Sky.phase(), shut = Gates.open(G.objects.coldBank, h).ok, by = World.lets(G.objects.gHole, h); const a = Forges.open(h), open = Gates.open(G.objects.coldBank, h).ok, by2 = World.lets(G.objects.gHole, h), ph = Fights.setup(h, G.objects.gFender).phase; for (const x of G.heroes) Regent.look(x); const hid = !G.regent.seen[h.id]; Turn.endDay(); return { day, a: a.ok, shut, open, by: !!by, by2: !!by2, ph, hid, gone: [h.hour === undefined, !h.passes, !!World.lets(G.objects.gHole, h)] };`);
  need(small.day !== 'eclipse', 'the day of this test is an eclipse'); same([small.a, small.shut, small.open, small.by, small.by2, small.ph, small.hid, small.gone], [true, false, true, false, true, 'eclipse', true, [true, true, false]], 'a small hour of his own');

  // ── homes, prices, spirit, lessons ──
  const home = js(`fresh(); const p0 = Visits.price(you(), G.objects.bellows).gold, big = enter(to(G.objects.oxen), G.objects.oxen).ok; give('cinder'); const h = you(); h.army = Army.from([['lamplighter', 30], ['paperKite', 6], ['newt', 20], ['bellowsman', 6]]);
    const m = (Fights.setup(h, G.objects.gFender).att.mods || []).filter((x) => x.stat === 'spirit').reduce((n, x) => n + x.add, 0), alone = Forges.spirit(h, Army.from([['newt', 5]])); Economy.give('you', { gold: 9000, copper: 9 }); const o = forge('cinder'); G.forges.company = []; const ask = enter(to(o), o).ask, t = enter(h, o, ask.options[0].id);
    return { p: Visits.price(h, G.objects.bellows).gold / p0, big, big2: enter(to(G.objects.oxen), G.objects.oxen).ok, moths: enter(to(G.objects.moths), G.objects.moths).ok, m, alone, taught: troops(h).some(([u]) => u === 'kilnNewt'), t: t.ok };`);
  need(Math.abs(home.p - ctx.run('FORGES.price')) < 0.01, 'the price for a friend: ' + home.p); same([home.big, home.big2, home.moths, home.alone, home.taught], [false, true, false, 0, true], 'homes and lessons');

  // ── saves: the state, the roads and the hours come back ──
  const save = js(`const out = []; for (const id of ['cinder', 'echo']) { fresh(); give(id); until(9); const h = you(); Forges.open(h); const a = JSON.stringify(G), r0 = Path.flood(h), p = D(id).post, n = r0(p.x, p.y + 2, 0) < Infinity; Save.use(JSON.parse(a)); const r1 = Path.flood(you()); out.push([JSON.stringify(G) === a, Forges.phase(you()) !== null, n === (r1(p.x, p.y + 2, 0) < Infinity), World.cost(p.x, p.y, 0) > 0]); } return out;`);
  for (const s of save) need(s.every(Boolean), 'a save on a day of an hour: ' + JSON.stringify(s));
  same(js(`return ['m1', 'm3', 'm4'].map((m) => { Turn.newGame({ mission: m, difficulty: 'medium', seed: 3 }); return [Forges.on(), !!G.forges, Forges.offers().length, Forges.phase(you()), Forges.open(you()).ok]; });`), [0, 0, 0].map(() => [false, false, 0, null, false]), 'the other maps');

  // ── the scales: what each of them brings, in gold ──
  const worth = js(`const g = (list) => list.reduce((n, [u, k]) => n + k * UNITS[u].cost.gold, 0); return ['cinder', 'echo'].map((id) => { const d = D(id); return { company: g(d.company), reserve: g(d.reserve), weekly: g(d.weekly), post: g(d.post.guard), guard: g(d.guard) }; });`);
  for (const k in worth[0]) { const [a, b] = [worth[0][k], worth[1][k]]; need(Math.max(a, b) <= 1.15 * Math.min(a, b), k + ' is not worth the same: ' + a + ' and ' + b + ' gold'); }
  return 'either word kept, roads on the day and six days later, three last days, Mondays, hours, homes, lessons, saves; worth ' + Object.keys(worth[0]).map((k) => k + ' ' + worth[0][k] + '/' + worth[1][k]).join(', ');
} };
