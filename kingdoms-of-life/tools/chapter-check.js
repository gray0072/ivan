#!/usr/bin/env node
'use strict';

// Kingdoms of Life — checks session 11e: the catastrophe in pulses and the end of a chapter (spec/chapter2.md › 10,
// › 5.3; spec/world.md › The catastrophe; sim/chapter.js, sim/habitat.js). In Node (tools/sim-load.js):
//   - the data: every chapter's pulses one after the other give its final state (`cat.changes`) for every biome of its
//     map; a pulse names only biomes of the data; the last pulse's day is the chapter's end (`cat.days`); the pulses
//     come in order;
//   - each pulse changes what the data says: on its day (sim/economy.js endDay) every tile of the map has the
//     conditions of the pulses so far (read from the data here, not through condStage), and the next day nothing more;
//     the HUD's next pulse (nextPulse) counts down to it; the wait (endDay in a loop) stops on it;
//   - pulse 1 in play (chapter 2): the Reef settlement is lost, the Shelf Sea settlement keeps only its ◌ creatures, the
//     game goes on (no result), the capital's Algae Garden makes half, the Reef's guards and a hunter put on the Reef
//     are gone, the Master of the Era lives on (its Shelf Sea is not dead yet) and dies in pulse 2; its day of death is
//     the Dead Water's day; the threat steps (threatStep) of pulse 1 and of the end;
//   - a dead biome is passable in chapter 2 (`deadPassable`): a water army crosses the dead Reef, a land army still
//     cannot (dead water is still water), no hunter swims into it; in chapter 1 a vanished biome is impassable;
//   - the land rule: K biomes all in the water do not pass (landShort, the land biomes first in `missing`); with one on
//     land they do; the HUD's counter counts those on land;
//   - the capital's fate: a capital on the coast with only water-breathers dies at the end and does not count; with
//     SETTLE_MIN air-breathers it lives and counts for the Tidal Coast;
//   - the fossil bed of chapter 2: on the Dry Upland, no object and no zone on it, a land army reaches it from the
//     capital; FOSSIL_MAP_SHOW fossils show it; digging gives the ★★★ row (as beating the Master of the Era does);
//   - a save after pulse 1 loads with its pulse; a save from before session 11e (no `pulse`) loads;
//   - chapter 1 is unchanged: one pulse, its day and changes, no land rule, its capital does not count.
// Usage: node kingdoms-of-life/tools/chapter-check.js [--quiet]   — exits 1 on any failure.

const load = require('./sim-load');
const QUIET = process.argv.includes('--quiet');
let failures = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { failures++; console.log('FAIL ' + msg); } };
const say = (s) => { if (!QUIET) console.log(s); };
const J = (x) => JSON.stringify(x);
const SETTLE_MIN = load().run('SETTLE_MIN');

// ── the data ──
{
  const ctx = load();
  const D = ctx.run('({ CHAPTERS, BIOMES, MAPS })');
  for (const n in D.CHAPTERS) {
    const ch = D.CHAPTERS[n], cat = ch.cat, P = cat.pulses || [{ name: cat.name, days: cat.days, changes: cat.changes }];
    const md = D.MAPS[ch.map], legend = md.legend || ctx.run('BIOME_BY_LETTER');
    const onMap = [...new Set(md.rows.join('').split('').map((l) => legend[l]).filter(Boolean))];
    for (const b of onMap) {
      if (D.BIOMES[b].impassable) continue;
      let c = D.BIOMES[b].cond;
      for (const p of P) if (b in p.changes) c = p.changes[b];
      const fin = b in cat.changes ? cat.changes[b] : D.BIOMES[b].cond;
      ok(J(c) === J(fin), `chapter ${n}: the pulses give ${b} ${J(c)}, the final state says ${J(fin)}`);
    }
    for (const p of P) for (const b in p.changes) ok(!!D.BIOMES[b], `chapter ${n}: pulse "${p.name}" names an unknown biome ${b}`);
    for (const d of ['easy', 'medium', 'hard']) {
      ok(P[P.length - 1].days[d] === cat.days[d], `chapter ${n} ${d}: the last pulse comes on day ${P[P.length - 1].days[d]}, the end on ${cat.days[d]}`);
      for (let i = 1; i < P.length; i++) ok(P[i].days[d] > P[i - 1].days[d], `chapter ${n} ${d}: pulse ${i + 1} does not come after pulse ${i}`);
    }
    if (cat.pulses) for (const p of cat.pulses) ok(!!p.banner && (!p.card || !!ctx.run(`!!ATLAS[${J(p.card)}]`)), `chapter ${n}: pulse "${p.name}" has no banner or an unknown atlas card`);
  }
  say('data: the pulses of every chapter give its final state');
}

// ── chapter 2: the pulses in play ──
for (const kingdom of ['arthropods', 'sea', 'micro']) {
  const ctx = load(), run = ctx.run;
  run(`newGame({ kingdom: '${kingdom}', difficulty: 'medium', chapter: 2, seed: 7 }); for (let i = 0; i < G.map.seen.length; i++) G.map.seen[i] = 1;`);
  // the data's conditions of a biome after k pulses, read here from the data itself
  const want = (b, k) => run(`(() => { const P = CHAPTERS[2].cat.pulses; let c = BIOMES[${J(b)}].cond; for (let i = 0; i < ${k}; i++) if (${J(b)} in P[i].changes) c = P[i].changes[${J(b)}]; return c; })()`);
  const tilesMatch = (k) => run(`(() => { const bad = []; for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) { const b = biomeAt(x, y); if (BIOMES[b].impassable) continue;
    let c = BIOMES[b].cond; const P = CHAPTERS[2].cat.pulses; for (let i = 0; i < ${k}; i++) if (b in P[i].changes) c = P[i].changes[b];
    if (JSON.stringify(condAt(x, y)) !== JSON.stringify(c)) bad.push(b + '@' + x + ',' + y); } return bad.slice(0, 3); })()`);
  // (session 11g2: the days read from the data — they were 28 and 49, now 24 and 42 on Medium)
  const d1 = run('pulseDay(0)'), dEnd = run('G.catDay'), P1 = run('CHAPTERS[2].cat.pulses[0].days.medium'), PE = run('CHAPTERS[2].cat.days.medium');
  ok(d1 === P1 + 1 && dEnd === PE + 1, `${kingdom}: the pulses on Medium come on days ${P1 + 1} and ${PE + 1}, not ${d1} and ${dEnd}`);
  ok(J(run('nextPulse()')) === J({ i: 0, day: P1 + 1, left: P1, name: 'The reef dies', last: false }), `${kingdom}: the next pulse on day 1 is ${J(run('nextPulse()'))}`);
  ok(tilesMatch(0).length === 0, `${kingdom}: before pulse 1 the tiles differ from the data: ${tilesMatch(0)}`);
  ok(run(`threatStep('greatReef', 1)`) === 'red' && run(`threatStep('shelf', 1)`) === 'yellow' && run(`threatStep('coast', 1)`) === 'green' &&
    run(`threatStep('shelf', 2, true)`) === 'red' && run(`threatStep('coast', 2, true)`) === 'yellow' && run(`threatStep('forest', 2, true)`) === 'yellow' && run(`threatStep('deepBasin', 2, true)`) === 'green',
    `${kingdom}: the threat steps of pulse 1 and the end`);
  // the colonies: a Reef settlement (any creatures: it dies), a Shelf Sea settlement with 8 ◌ creatures and 10 without
  run(`var col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
    col('sReef', 10, 22, [makeStack('stethacanthus', 12)]);
    col('sShelf', 6, 16, [makeStack('mixopterus', 8), makeStack('climatius', 10)]);
    capital().b.garden = 2;
    // a hunter put on the Reef, awake
    var h = G.neutrals.find((n) => n.hunter && canLive(n.army[0], ['water'])); if (h) { h.x = 12; h.y = 20; h.active = true; }`);
  const hunterOnReef = run(`G.neutrals.some((n) => n.hunter && n.x === 12 && n.y === 20)`);
  const garden0 = run(`processCap(capital(), 'garden')`);
  const reefGuards = run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) === 'greatReef').length`);
  // the wait: day after day until a pulse comes (game.js Play.awaitCat)
  const stop = run(`(() => { let r; while (!G.result) { r = endDay(); if (r.pulse) return { day: G.day, k: r.pulse.k }; } return null; })()`);
  ok(stop && stop.day === P1 + 1 && stop.k === 1, `${kingdom}: the wait stops on pulse 1 on day ${P1 + 1}, not ${J(stop)}`);
  ok(!run('G.result') && run('G.pulse') === 1 && !run('G.after'), `${kingdom}: after pulse 1 the game goes on (pulse ${run('G.pulse')}, after ${run('G.after')})`);
  ok(tilesMatch(1).length === 0, `${kingdom}: after pulse 1 the tiles differ from the data: ${tilesMatch(1)}`);
  ok(J(run('condAt(10, 22)')) === J(want('greatReef', 1)) && run('condAt(10, 22)') === null, `${kingdom}: the Reef is dead after pulse 1`);
  ok(!run(`!!colonyById('sReef')`), `${kingdom}: the Reef settlement lives on after pulse 1`);
  const shelf = run(`(() => { const c = colonyById('sShelf'); return c ? c.garrison.map((s) => s.u + ':' + s.n).join(',') : null; })()`);
  ok(shelf === 'mixopterus:8', `${kingdom}: the Shelf Sea settlement keeps only its ◌ creatures after pulse 1, not ${shelf}`);
  const garden1 = run(`processCap(capital(), 'garden')`);
  ok(garden1 === Math.round(garden0 / 2) && garden0 > 0, `${kingdom}: the capital's Algae Garden makes ${garden1} after pulse 1, ${garden0} before (half wanted)`);
  ok(run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) === 'greatReef').length`) === 0 && reefGuards > 0, `${kingdom}: the Reef's guards are not gone after pulse 1`);
  if (hunterOnReef) ok(!run(`G.neutrals.some((n) => n.hunter && biomeAt(n.x, n.y) === 'greatReef')`), `${kingdom}: a hunter on the Reef outlives it`);
  ok(run(`G.neutrals.some((n) => n.boss)`), `${kingdom}: the Master of the Era died in pulse 1 (its Shelf Sea lives on)`);
  ok(run(`(() => { const b = G.neutrals.find((n) => n.boss); return pulseDay(deathPulse(biomeAt(b.x, b.y))); })()`) === PE + 1, `${kingdom}: the Master of the Era's day of death is not the Dead Water's`);
  ok(run(`gardenMult()`) === 0.5 && J(run('nextPulse()')) === J({ i: 1, day: PE + 1, left: PE - P1, name: 'Dead Water', last: true }), `${kingdom}: after pulse 1 the next pulse is ${J(run('nextPulse()'))}`);
  ok(run(`G.pulses.length === 1 && G.pulses[0].list.some((e) => e.colony === 'sReef' && !e.survives) && !G.pulses[0].list.some((e) => e.capital)`), `${kingdom}: pulse 1's record`);
  // a dead biome is passable: a water army over the dead Reef, a land army not, no hunter swims into it
  ok(run('passable(10, 21)') && !run('vanished(10, 21)') && run('deadAt(10, 21)'), `${kingdom}: the dead Reef is not passable`);
  ok(J(run('tileRealm(10, 21)')) === J(['water']), `${kingdom}: the dead Reef lost its realm (${J(run('tileRealm(10, 21)'))})`);
  const swim = run(`(() => { const l = G.leaders[0]; const keep = [l.x, l.y, l.army]; l.x = 8; l.y = 17; l.army = [makeStack('eurypterus', 5)];
    G.neutrals = G.neutrals.filter((n) => Math.abs(n.x - 10) > 3 || Math.abs(n.y - 22) > 4);
    const p = findPath(l, 11, 25); const land = (l.army = [makeStack('trigonotarbid', 5)], walkable(l, 10, 21));
    l.x = keep[0]; l.y = keep[1]; l.army = keep[2]; return { p: !!p && p.steps.some((s) => biomeAt(s.x, s.y) === 'greatReef'), land }; })()`);
  ok(swim.p && !swim.land, `${kingdom}: a water army over the dead Reef ${swim.p}, a land army on it ${swim.land}`);
  ok(!run(`(() => { const n = G.neutrals.find((x) => x.hunter && canLive(x.army[0], ['water'])) || { army: [makeStack('stethacanthus', 5)] }; return hunterFree(n, 10, 21, null); })()`), `${kingdom}: a hunter may swim into the dead Reef`);
  // a save after pulse 1 loads with its pulse
  const saved = run(`JSON.stringify(G)`);
  run(`loadGame(JSON.parse(${J(saved)}))`);
  ok(run('G.pulse') === 1 && run('condAt(10, 22)') === null && J(run('condAt(9, 10)')) === J(['water', 'stagnant']), `${kingdom}: a save after pulse 1 loads without it`);
  // the end: the capital with only water-breathers dies; the land rule
  run(`capital().garrison = capital().garrison.filter((s) => !canLive(s, ['land'])); colonyById('sShelf') && loseSettlement(colonyById('sShelf'), 'test');
    var col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
    col('sDeep', 3, 5, [makeStack('bactrites', 10)]); col('sSwamp', 27, 16, [makeStack('tiktaalik', 10)]); col('sSwamp2', 32, 19, [makeStack('mixopterus', 10)]);`);
  const sc = run('survivalCount()');
  ok(sc.will === 2 && sc.land === 0 && sc.needLand === 1, `${kingdom}: the counter before the end: ${sc.will} biomes, ${sc.land} on land`);
  ok(!run(`goalMet(survivingBiomes())`), `${kingdom}: two water biomes meet the goal`);
  // a copy of the game for the passing end
  const before = run('JSON.stringify(G)');
  run(`while (!G.result) endDay();`);
  const R = run('G.result');
  ok(R && R.day === PE + 1 && !R.passed, `${kingdom}: K water biomes and no land pass the chapter (${R && J({ day: R.day, biomes: R.biomes, passed: R.passed })})`);
  ok(R && R.land === 0 && R.needLand === 1 && R.biomes.length === 2, `${kingdom}: the result's land count ${R && R.land}`);
  ok(R && R.missing.length && R.missing[0].land, `${kingdom}: a loss by the land rule does not lead with a land biome`);
  ok(run(`capital().dead`) && !R.biomes.includes('coast'), `${kingdom}: a capital with only water-breathers lives on`);
  ok(run(`!G.neutrals.some((n) => n.boss)`) && !R.boss, `${kingdom}: the Master of the Era outlives the Dead Water`);
  ok(run('passable(9, 10)') && run('condAt(9, 10)') === null, `${kingdom}: the dead Shelf Sea is not passable at the end`);
  ok(tilesMatch(2).length === 0, `${kingdom}: after the end the tiles differ from the data: ${tilesMatch(2)}`);
  ok(R.pulses.length === 1 && R.pulses[0].k === 1, `${kingdom}: the result does not keep pulse 1`);
  // with 8 air-breathers at home and the bed dug: passed, the coast counts, ★★★
  run(`loadGame(JSON.parse(${J(before)}))`);
  const air = run(`(() => { for (const u of Object.keys(UNITS)) if (UNITS[u].tol.includes('land') && !UNITS[u].tol.includes('drought') && UNITS[u].chapter === 2 && UNITS[u].kingdom !== 'wild') return u; })()`);
  run(`capital().garrison.push(makeStack(${J(air)}, SETTLE_MIN)); G.bed.dug = G.day;`);
  ok(run(`survivalCount().land`) === 1 && run(`goalMet(survivingBiomes())`), `${kingdom}: ${SETTLE_MIN} ${air} at home do not count the coast`);
  run(`while (!G.result) endDay();`);
  const W = run('G.result');
  // K biomes (★), not K + 1 (no ★★), the bed (★★★ row): two stars
  ok(W.passed && W.biomes.includes('coast') && W.land === 1 && W.stars === 2 && W.bed && run('starsOf(G.result)[2].ok') && !run('starsOf(G.result)[1].ok'), `${kingdom}: with air-breathers at home and the bed: ${J({ passed: W.passed, biomes: W.biomes, land: W.land, stars: W.stars })}`);
  ok(!run('capital().dead') && run(`capital().garrison.every((s) => canLive(s, ['land']))`), `${kingdom}: the capital's water-breathers outlive the Dead Water`);
  say(`${kingdom}: pulse 1 on day ${stop.day}, the end on day ${R.day}: water only ${R.passed ? 'passed' : 'lost'} (${R.biomes.join('+')}); with ${SETTLE_MIN} ${air} at home ${W.passed ? 'passed' : 'lost'} ★${W.stars} (${W.biomes.join('+')})`);
}

// ── chapter 2: the boss's star, the fossil bed ──
{
  const ctx = load(), run = ctx.run;
  run(`newGame({ kingdom: 'arthropods', difficulty: 'easy', chapter: 2, seed: 3 }); for (let i = 0; i < G.map.seen.length; i++) G.map.seen[i] = 1;`);
  const b = run('G.bed');
  ok(b && b.x === 36 && b.y === 8 && b.card === 'rhynie' && run(`biomeAt(36, 8)`) === 'upland', `chapter 2: the fossil bed is not the Rhynie hot spring on the Dry Upland (${J(b)})`);
  ok(!run('objectAt(36, 8)') && !run('zoneAt(36, 8)') && !run('neutralAt(36, 8)'), 'chapter 2: an object or a zone on the fossil bed');
  // a land army reaches it from the capital (the guards on the way can be beaten: they are taken off here)
  const reach = run(`(() => { G.neutrals = []; const l = G.leaders[0]; l.army = [makeStack('trigonotarbid', 5)]; l.x = capital().x; l.y = capital().y; const p = findPath(l, 36, 8); return p ? p.days : -1; })()`);
  ok(reach > 0, 'chapter 2: a land army cannot reach the fossil bed from the capital');
  const fos = run(`G.objects.filter((o) => o.t === 'fossil').map((o) => o.id)`);
  ok(fos.length >= run('FOSSIL_MAP_SHOW'), `chapter 2: ${fos.length} fossils, ${run('FOSSIL_MAP_SHOW')} needed`);
  run(`for (const id of ${J(fos)}.slice(0, FOSSIL_MAP_SHOW)) fossilStudied(objectById(id));`);
  ok(run(`!!bedObject() && G.bed.shown`), 'chapter 2: the fossils do not show the bed');
  const dug = run(`(() => { const l = G.leaders[0]; l.x = 36; l.y = 8; l.mp = 5; return dig(l); })()`);
  ok(dug.ok && run('G.bed.dug') > 0 && run(`!!G.atlas.rhynie`), `chapter 2: digging the bed ${J(dug)}`);
  // the boss beaten instead: ★★★ as well
  const ctx2 = load();
  ctx2.run(`newGame({ kingdom: 'sea', difficulty: 'easy', chapter: 2, seed: 4 }); G.neutrals = G.neutrals.filter((n) => !n.boss && !n.hunter);
    var col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
    col('sDeep', 3, 5, [makeStack('bactrites', 10)]); capital().garrison.push(makeStack('ichthyostega', 8)); while (!G.result) endDay();`);
  const B = ctx2.run('G.result');
  ok(B.passed && B.boss && B.stars === 2 && ctx2.run('starsOf(G.result)[2].ok') && !B.bed && B.biomes.length === 2, `chapter 2: the Master of the Era beaten does not give ★★★ (${J({ passed: B.passed, boss: B.boss, stars: B.stars, biomes: B.biomes })})`);
  ok(ctx2.run(`starsOf(G.result)[0].text`).includes('on land'), 'chapter 2: the first star does not name the land rule');
  say(`chapter 2: the fossil bed at 36,8 reached by a land army in ${reach} day(s), shown by ${run('FOSSIL_MAP_SHOW')} fossils, dug: the ★★★ row; the Master beaten: the ★★★ row too (★${B.stars} with K biomes)`);
  // a save from before session 11e (no pulse)
  const old = run(`(() => { const s = JSON.parse(JSON.stringify(G)); delete s.pulse; delete s.pulses; return JSON.stringify(s); })()`);
  run(`loadGame(JSON.parse(${J(old)}))`);
  ok(run('G.pulse') === 0 && J(run('G.pulses')) === '[]', 'chapter 2: an old save does not load its pulses');
}

// ── chapter 1 unchanged ──
{
  const ctx = load(), run = ctx.run;
  run(`newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 5 })`);
  ok(run('catPulses().length') === 1 && run('pulseDay(0)') === run('G.catDay') && run('G.catDay') === 43, 'chapter 1: not one pulse on its day');
  ok(!run('capitalCounts()') && run('survivalCount().needLand') === 0 && run('gardenMult()') === 1, 'chapter 1: the capital counts, a land rule or a garden share');
  ok(J(run(`condAt(capital().x, capital().y)`)) === J(run(`BIOMES[biomeAt(capital().x, capital().y)].cond`)), 'chapter 1: the conditions before the catastrophe');
  let r = null;
  r = run(`(() => { let p = null; while (!G.result) { const o = endDay(); if (o.pulse) p = o.pulse; } return p; })()`);
  ok(r === null && run('G.result.day') === 43, `chapter 1: a pulse came before the end (${J(r)})`);
  ok(run(`(() => { for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) { const b = biomeAt(x, y); if (BIOMES[b].impassable) continue; const want = b in CHAPTERS[1].cat.changes ? CHAPTERS[1].cat.changes[b] : BIOMES[b].cond; if (JSON.stringify(condAt(x, y)) !== JSON.stringify(want)) return false; if (want === null && passable(x, y)) return false; } return true; })()`),
    'chapter 1: after the catastrophe a tile differs from `changes`, or a vanished one is passable');
  ok(run(`capital().dead`) && !run('G.result').biomes.includes('shallows'), 'chapter 1: the capital lives on');
  ok(!run('G.result').needLand && starsOf(run) !== null, 'chapter 1: the result has a land rule');
  say('chapter 1: one pulse on day 43, the vanished biomes impassable, the capital dies with the Warm Shallows');
}
function starsOf(run) { return run(`starsOf(G.result)[0].text`) === 'Life in {k} biomes: the chapter passed' ? true : null; }

console.log(failures ? `chapter-check: ${failures} failure(s) of ${checks}` : `chapter-check: ok — ${checks} checks`);
process.exit(failures ? 1 : 0);
