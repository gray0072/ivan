'use strict';

// Starglass — the light of mission 8 (sim/light.js, MISSIONS.m8.light): a lamp costs what it says and is lit with the aim one chose; what the question says
// comes of a turn is what the ground then does, for every lamp, glass and aim; one turn a day, all of them together; the beam round two corners; a glass
// nobody has wiped keeps the light; the hood; whoever stood on the ice is carried ashore, and never lost; the battle, the sight and the fog at noon;
// what the Regent makes of it (a plan that is told at once, a lamp put out, a coat over a glass, his own guards let him by); the dial; saved games come
// back with the same ground; a hundred turns leave the ground as it was; nothing of it on the other maps.
module.exports = { name: 'lamps', run() {
  const ctx = require('../testworld')(), need = (ok, text) => { if (!ok) throw new Error(text); }, js = (code) => JSON.parse(ctx.run(`JSON.stringify((() => { ${code} })())`));
  const same = (a, b, what) => need(JSON.stringify(a) === JSON.stringify(b), what + ': ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));
  ctx.run(`Save.auto = false; var D = () => MISSIONS.m8.light, you = () => G.heroes.find((h) => h.side === 'you'), all = () => [...Object.keys(D().lamps), ...Object.keys(D().glasses)];
    var fresh = (difficulty = 'medium', seed = 8005) => { Turn.newGame({ mission: 'm8', difficulty, seed }); G.castles.find((c) => c.side === 'you').garrison = Army.from([['lanternWarden', 900]]); for (const id of all()) G.objects[id].guard = null; return G; };
    var at = (id) => { const h = you(), o = G.objects[id]; Heroes.place(h, o.x, o.y + 1); h.oil = 30; World.touch(); return h; };
    var light = (id, aim) => { Economy.give('you', { stardust: 9 }); return Visits.run(at(id), G.objects[id], 'aim:' + aim); };
    var gates = () => Object.fromEntries(D().gates.map((g) => [g.id, g.kind === 'river' ? World.terrain(g.x, g.y) === T_ICE : [-3, -2, -1, 0, 1, 2, 3].every((k) => World.cost(g.x + (g.id === 'yawn' ? k : 0), g.y + (g.id === 'yawn' ? 0 : k)) > 0)]));
    var mat = () => { let h = 0; const m = World.build.layers[0].fine.mat; for (let i = 0; i < m.length; i++) h = (Math.imul(h, 31) + m[i]) | 0; return h; };
    var tomorrow = () => { G.day++; };`);

  // ── the first day: a notice, three dark lamps ──
  const first = js(`fresh(); const s = Light.state(); return [G.news.some((n) => /Noon is suspended/.test(n.text)), s.lamps.length, s.glasses.length, s.lamps.concat(s.glasses).some((x) => x.yours), s.gates.filter((g) => g.kind === 'river').every((g) => g.open), s.gates.filter((g) => g.kind === 'pass').some((g) => g.open), s.left, Light.shapes().rounds.length, Sky.phase(1), Sky.phase(40)];`);
  same(first, [true, 3, 4, false, true, false, 1, 0, 'eclipse', 'eclipse'], 'the first day');

  // ── lighting: the question names every aim and what comes of it; the price; a hero without oil ──
  const ask = js(`fresh(); const o = G.objects.earlybird, h = at('earlybird'), q = Visits.run(h, o), dust = Economy.stock('you').stardust; h.oil = 2; const poor = Visits.run(h, o, 'aim:stitch'); h.oil = 20; const wrong = Visits.run(h, o, 'aim:curfew'), r = Visits.run(h, o, 'aim:stitch');
    return { n: q.ask.options.length, ok: q.ask.options.every((x) => x.ok), what: q.ask.options.map((x) => tr(x.name, x.params)), poor: poor.ok, wrong: wrong.ok, r: r.ok, oil: h.oil, dust: dust - Economy.stock('you').stardust, owner: o.owner, gates: gates(), t: World.terrain(18, 78) };`);
  same([ask.n, ask.ok, ask.poor, ask.wrong, ask.r, ask.oil, ask.dust, ask.owner], [4, true, false, false, true, 14, 2, 'you'], 'lighting Early Bird'); same([ask.gates.stitch, ask.gates.tear, ask.gates.yawn], [true, true, false], 'the gates with Early Bird on the Stitch'); need(ask.what[0].includes('Stitch') && /^Open /.test(ask.what[0]) && /^Shut /.test(ask.what[1]), 'the question does not say what comes of it: ' + ask.what);

  // ── the word is kept: for every lamp and glass, alone and in a beam, the preview is what the ground does ──
  const said = js(`fresh(); const bad = [], turns = []; Economy.give('you', { stardust: 99 });
    const go = (id, aim) => { const p = Light.preview(id, aim), was = gates(); if (G.objects[id].owner !== 'you') { const r = light(id, aim); if (!r.ok) bad.push(id + ': ' + r.why); } else { tomorrow(); const r = Light.turn(id, aim); if (!r.ok) bad.push(id + ' to ' + aim + ': ' + r.why); } const now = gates();
      for (const g of D().gates) { const o = !was[g.id] && now[g.id], s = was[g.id] && !now[g.id]; if (o !== p.opens.some((x) => x.id === g.id) || s !== p.shuts.some((x) => x.id === g.id)) bad.push(id + ' to ' + aim + ': ' + g.id + ' was said to be otherwise'); } turns.push(id); };
    for (const id of Object.keys(D().lamps)) { for (const a of D().lamps[id].aims) go(id, a); }
    for (const a of D().glasses.shaving.aims) go('shaving', a); tomorrow(); go('shaving', 'handmirror'); for (const a of D().glasses.handmirror.aims) go('handmirror', a);
    tomorrow(); go('broadday', 'monocle') ; for (const a of D().glasses.monocle.aims) go('monocle', a); tomorrow(); go('monocle', 'window'); for (const a of D().glasses.window.aims) go('window', a);
    return { bad, n: turns.length };`.replace("tomorrow(); go('shaving', 'handmirror')", "tomorrow(); if (G.light.aim.shaving !== 'handmirror') go('shaving', 'handmirror')").replace("go('broadday', 'monocle') ;", "if (G.light.aim.broadday !== 'monocle') go('broadday', 'monocle');").replace("tomorrow(); go('monocle', 'window')", "tomorrow(); if (G.light.aim.monocle !== 'window') go('monocle', 'window')"));
  need(!said.bad.length, 'the light does not keep its word: ' + said.bad.join('; '));

  // ── one turn a day; a glass keeps what it gets until it is wiped; round two corners into a castle ──
  const turn = js(`fresh(); light('earlybird', 'shaving'); const kept = Light.shapes().beams.length, s1 = Light.state().glasses.find((g) => g.id === 'shaving').gets, no = Light.turn('shaving', 'eyebrow'); light('shaving', 'handmirror'); light('handmirror', 'curfew'); const c = World.castle('curfew'), far = Light.shapes().beams.length, noon = Light.noon(c.x, c.y), seen = Fog.inSight('you', c.x, c.y, 0);
    const a = Light.turn('earlybird', 'tear'), b = Light.turn('earlybird', 'yawn'), dark = Light.noon(c.x, c.y); tomorrow(); const d = Light.turn('earlybird', 'tear'), e = Light.hood('earlybird'), f = Light.shapes().rounds.length, st = G.objects.earlybird.state; return [kept, s1, no.ok, far, noon, seen, a.ok, b.ok, dark, d.ok, e.ok, f, st];`);
  same(turn, [1, true, false, 3, true, true, true, false, false, false, true, 0, 'hood'], 'turns, glasses and the hood');

  // ── ashore: whoever stands on the ice when noon comes, and in a pass when it goes ──
  const wet = js(`fresh(); light('broadday', 'eyebrow'); tomorrow(); const h = you(), foe = G.heroes.find((x) => x.side === 'regent'); Light.hood('broadday'); Heroes.place(h, 42, 44); h.oil = 9; Heroes.place(foe, 54, 43); World.touch(); const told = Light.preview('broadday', 'eyebrow').wet.length; tomorrow(); Light.turn('broadday', 'eyebrow');
    const out = { told, oil: h.oil, dry: World.cost(h.x, h.y) > 0, near: Math.hypot(h.x - 42, h.y - 44) < 9, foe: World.cost(foe.x, foe.y) > 0, news: G.news.some((n) => /carried ashore/.test(n.text)) }; Heroes.place(h, 28, 34); h.oil = 9; World.touch(); out.in = World.cost(28, 34) > 0; tomorrow(); Light.turn('broadday', 'thoughts'); out.pass = World.cost(h.x, h.y) > 0 && h.oil === 0; return out;`);
  same(wet, { told: 1, oil: 0, dry: true, near: true, foe: true, news: true, in: true, pass: true }, 'ashore');

  // ── noon: the battle, the sight, and everybody sees ──
  const noon = js(`fresh(); light('lateriser', 'lightsout'); const h = you(), c = World.castle('lightsout'), F = Fights.setup(h, c), G1 = Fights.setup(h, World.castle('curfew')); Heroes.place(h, 54, 15); const s = Heroes.sight(h); Heroes.place(h, 30, 24); const d = Heroes.sight(h); Heroes.place(h, 56, 14); World.touch(); Fog.touch(); Fog.refresh('regent');
    return { p: F.phase, q: G1.phase, mod: (F.def.mods || []).concat(F.att.mods || []).filter((m) => m.people === 'regency' && m.add < 0).length, none: (G1.def.mods || []).length, more: s - d, he: Fog.inSight('regent', h.x, h.y, 0), won: !!Battle.auto(Battle.create({ att: F.att, def: F.def, terrain: F.terrain, phase: F.phase, seed: 5 })) };`);
  same(noon, { p: 'noon', q: 'eclipse', mod: 2, none: 0, more: 3, he: true, won: true }, 'noon');

  // ── the Regent ──
  const him = js(`fresh(); light('lateriser', 'blink'); light('window', 'lightsout'); const k = G.heroes.find((x) => x.side === 'regent'), n0 = G.news.length, p = Regent.setPlan(k, 'retake', { obj: 'lateriser', x: 54, y: 12 }, 30), known = p.known, told = G.news.slice(n0).some((n) => /puts? out/.test(n.text)), again = (() => { const n1 = G.news.length; Regent.setPlan(k, 'retake', { obj: 'lateriser', x: 54, y: 12 }, 20); return G.news.length - n1; })();
    const wants = World.rule(G.objects.lateriser).worth, was = gates().blink; Visits.run(k, G.objects.lateriser); Visits.run(k, G.objects.window); const o = G.objects.lateriser, out = [known, told, again, wants > 3000, was, gates().blink, o.owner, o.state, o.by.includes('regent'), G.objects.window.state, !!World.lets(G.objects.gBlink, k), !!World.lets(G.objects.gBlink, you()), !!World.lets(G.objects.gStitch, k)];
    const oil = (at('lateriser'), Visits.run(you(), o)); out.push(/again/.test(oil.ask.text)); return out;`);
  same(him, [true, true, 0, true, false, true, null, 'dark', true, 'covered', true, false, false, true], 'the Regent and the lamps');
  // he comes for a lamp by himself within three weeks once his war is on
  const hunt = js(`fresh('medium', 8011); light('broadday', 'thoughts'); light('lateriser', 'curfew'); for (const g of ['gBroad', 'gLate']) delete G.objects[g]; const h = you(), c = G.castles.find((x) => x.side === 'you'); Heroes.place(h, c.x, c.y); World.touch(); let day = 0; while (G.day < 34 && !G.over && !day) { Turn.endDay(); if (!G.objects.broadday.owner || !G.objects.lateriser.owner) day = G.day; } return day;`);
  need(hunt > 1, 'no captain has come for a lamp in 33 days');
  const dial = js(`fresh(); const c = G.castles.find((x) => x.side === 'you'); c.built.dial = true; const r = Castles.turnDial(c, 1); return [r.ok, r.go.x > 0, Sky.phase(2)];`); same(dial, [false, true, 'eclipse'], 'the Sky Dial');

  // ── saved games; a hundred turns and back ──
  const save = js(`fresh(); const dark = mat(); light('earlybird', 'shaving'); light('shaving', 'tear'); light('broadday', 'thoughts'); const now = mat(), g = JSON.stringify(gates()), text = JSON.stringify(G); Turn.newGame({ mission: 'm1', seed: 1 }); const other = [Light.on(), Light.state(), Light.noon(5, 5), Fights.setup(you(), G.castles.find((c) => c.side === 'regent')).def.mods || null]; Save.use(JSON.parse(text)); const back = mat(), g2 = JSON.stringify(gates()); World.load('m8'); const twice = mat();
    const A = D().lamps.broadday.aims; for (let i = 0; i < 100; i++) { tomorrow(); Light.turn('broadday', A[i % A.length]); } for (const id of ['earlybird', 'broadday']) { tomorrow(); Light.hood(id); } return { same: now === back && back === twice, gates: g === g2, moved: now !== dark, home: mat() === dark, other, log: World.build.log.length, shapes: Light.shapes().rounds.length };`);
  same([save.same, save.gates, save.moved, save.home, save.other, save.shapes], [true, true, true, true, [false, null, false, null], 0], 'saved games');
  // no lamp, no matter how it is turned, cuts the player off from every castle: that is checked on the ground in map-m8
  const ms = []; ctx.run("fresh(); light('earlybird', 'shaving'); light('shaving', 'eyebrow'); light('broadday', 'monocle'); light('monocle', 'dnd'); light('lateriser', 'lightsout')");
  for (let i = 0; i < 6; i++) { const t = process.hrtime.bigint(); ctx.run(`tomorrow(); Light.turn('broadday', '${i % 2 ? 'monocle' : 'eyebrow'}')`); ms.push(Number(process.hrtime.bigint() - t) / 1e6); } ms.sort((a, b) => a - b); need(ms[0] < 250, 'a turn takes ' + ms[0].toFixed(0) + ' ms');
  return said.n + ' turns do what was said of them; a captain came for a lamp on day ' + hunt + '; a turn takes ' + ms[0].toFixed(0) + ' ms';
} };
