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
//   - chapter 1 is unchanged: one pulse, its day and changes, no land rule, its capital does not count;
//   - session 12e, chapter 3 (spec/chapter3.md › 10): for each of the four kingdoms the two pulses — every tile as the
//     data says at each stage, the wait stops on pulse 1, the capital not lost at pulse 1 (`capitalSafeUntilEnd`) but its
//     wet stacks dead, a swamp settlement of wet creatures lost, the swamp guards that cannot live in 🐾 ☀ gone (`wilds`),
//     a water Leader in the swamp moved where it breathes, the Peat Bog a Coal Seam, the swamp's Algae Garden stopped
//     (`garden: { coalSwamp: 0 }`), a save between the pulses; the end — CO₂ 8, the dead shelf, the capital's fate both
//     ways, the stars (K, K + 1, the bed); the Joggins bed reached by a land army, the Master of the Era's cysteine.
//   - session 13e, chapter 4 (spec/chapter4.md › 10, decision 10): for each of the five kingdoms the Long Rain (its sign
//     🌊, its wet week, the salt flat a lake: a land settlement lost, a both-realm one living, the flat's guards gone, the
//     salt blueprint lost — `drowns` —, a Leader moved), the capital untouched at pulse 1 and lost under lava at the end
//     however full, a town counting, the dead rift and Tethys passable, CO₂ 10, the stars; the Ghost Ranch bed, vitamin D.
//   - session 14a, chapter 5 as a frame: for each of the five kingdoms its three steps on their days (the Lowland sea,
//     the Reef Shelf dead with its settlement, 🌑 on every lit biome), the capital counting with SETTLE_MIN creatures
//     of the dark and not without them, three biomes passing.
//   - session 14c, chapter 5's light and the dark (Medium, Easy, Hard): Light 100 until the asteroid and the difficulty's
//     value after it (a save keeps it, an old save gets it back), the wild links 1–2 starving on day +1 and 3–4 on day
//     +3 (none on +2), the deep's guards staying, the player's stacks never touched, the Master starving not a win, the
//     end in the dark.
//   - session 14e, chapter 5's catastrophe (spec/chapter5.md › 10, decisions 7, 8, 13): for each of the five kingdoms
//     the High Sea (a land settlement on the Lowland lost, a both-realm one living, the Lowland's guard gone, a Leader
//     moved, the land two areas for a land army: the far side reached before it and not after), the asteroid (the
//     Reef Shelf's guards gone, the crater placed — not on the map before), the end (the capital lives with SETTLE_MIN
//     🌑 creatures, dies without), ★★★ with the Jehol bed; the Master of the Era starving on the impact's day + 3
//     (`starveDayOf`), gone after it with no ★★★ row, its star saying "before the dark"; beaten before it: collagen.
//   - session 16a, chapter 6 as a frame (spec/chapter6.md › 10, 14): the data of `dies` (null in `changes`) and `dries`
//     (water to land); for each of the five old kingdoms the three steps on their days (Antarctica dead and a wall of
//     ice with a Leader moved off it, the Shallow Shelf land with its water settlement lost and the record's `dried`,
//     the Amber Forest dead at the end), the capital counting with SETTLE_MIN 🧊 creatures and not without, three
//     biomes passing on Medium.
//   - session 16b, the Mammals (spec/chapter6.md › 2 decisions 1–5): offered in chapter 6 only; their start (the
//     Leader's army of the line's two first base forms on land, nothing waiting in the garrison, the chapter's Leader
//     level, names from the kingdom's list, the second Leader another name); the three steps and the end of 16a for them
//     too (every Mammal stands 🧊, so the capital without 🧊 is tried with another kingdom's creature).
//   - session 16e, chapter 6's catastrophe (spec/chapter6.md › 10, decision 7): the pulse days by difficulty (Easy 37 /
//     58 / 65, Medium and Hard 30 / 44 / 51) and their signs, the chain of eight pictures; for each of the six kingdoms
//     the Great Cooling (a colony on Antarctica lost, its guards gone, a Leader pushed off the ice to where its army
//     lives, the Savanna and the Prairie ☀, the Master alive), the sea falling (`dried`, a water settlement on the Shelf
//     lost and a both-realm one living, its sea guards gone, a water Leader moved to the water, America reached on foot
//     after it and not before), the end (the capital with SETTLE_MIN 🧊 creatures counts and without them not, the Amber
//     Forest a wall of ice, no ★★★ by the living Master; ★★★ with the Messel bed and with the Master beaten).
//   - session 16i, the finale "Life on the whole Earth" (spec/chapter6.md › 15.1, decision 13; sim/save.js Progress): a
//     chapter 6 game of the Mammals passed with ★ (a real end: the capital with SETTLE_MIN 🧊 creatures and three
//     settlements) makes the finale due and the campaign complete (chapters 1–5 starred in the progress); once shown
//     (markFinale) a replay of chapter 6 passed again does not make it due; a lost chapter 6 and a passed chapter 5 never
//     do; a cheated pass shows it every time and does not mark it; the progress keeps the mark through a later record.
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
    // session 16a: `dies` is null in the pulse's `changes`; `dries` turns a water biome to land there
    for (const p of cat.pulses || []) {
      for (const b of p.dies || []) ok(p.changes[b] === null && cat.changes[b] === null, `chapter ${n}: pulse "${p.name}" says ${b} dies, but its changes or the final state keep it alive`);
      for (const b of p.dries || []) ok(D.BIOMES[b] && D.BIOMES[b].cond.includes('water') && p.changes[b] && p.changes[b].includes('land') && !p.changes[b].includes('water'), `chapter ${n}: pulse "${p.name}" dries ${b}, but it is not water before and land after`);
    }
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

// ── session 12e: chapter 3, the swamp dries, then the Great Dying (spec/chapter3.md › 10, 5.3) ──
// For each kingdom on Medium: the days and the HUD's next pulse; every tile at each stage as the data says; the wait stops
// on pulse 1; pulse 1 in play — the capital is not lost (`capitalSafeUntilEnd`) but its wet stacks die, a swamp settlement
// of wet creatures is lost, the swamp guards that cannot live in 🐾 ☀ die (the others and the boss stay), a water Leader
// in the swamp is moved where it breathes (a land one stays), the Peat Bog becomes a Coal Seam that gives C, the swamp's
// Algae Garden stops (the pulse's `garden` read: no NaN); a save after pulse 1 loads; the end — the CO₂ bar at 8, the dead
// shelf passable for a water army, the capital with only wet creatures dead and not counted (the loss's tip is the
// chapter's), with SETTLE_MIN dry creatures it counts for the Coal Swamp; the stars of 5.3 (K, K + 1, the Joggins bed or
// the boss); the Master of the Era beaten gives the cysteine blueprint.
const DRY = { arthropods: 'pulmonoscorpius', sea: 'hylonomus', micro: 'lichen', flora: 'walchia' };
for (const kingdom of ['arthropods', 'sea', 'micro', 'flora']) {
  const ctx = load(), run = ctx.run, dry = DRY[kingdom];
  run(`newGame({ kingdom: '${kingdom}', difficulty: 'medium', chapter: 3, seed: 11 }); for (let i = 0; i < G.map.seen.length; i++) G.map.seen[i] = 1;`);
  const tilesMatch = (k) => run(`(() => { const bad = []; for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) { const b = biomeAt(x, y); if (BIOMES[b].impassable) continue;
    let c = BIOMES[b].cond; const P = CHAPTERS[3].cat.pulses; for (let i = 0; i < ${k}; i++) if (b in P[i].changes) c = P[i].changes[b];
    if (JSON.stringify(condAt(x, y)) !== JSON.stringify(c)) bad.push(b + '@' + x + ',' + y); } return bad.slice(0, 3); })()`);
  const P1 = run('CHAPTERS[3].cat.pulses[0].days.medium'), PE = run('CHAPTERS[3].cat.days.medium');
  ok(run('pulseDay(0)') === P1 + 1 && run('G.catDay') === PE + 1, `ch3 ${kingdom}: the pulses on Medium come on days ${run('pulseDay(0)')} and ${run('G.catDay')}`);
  ok(J(run('nextPulse()')) === J({ i: 0, day: P1 + 1, left: P1, name: 'The forest breaks apart', last: false }) && run('pulseIcon(0)') === '🌳' && run('pulseIcon(1)') === '🌋',
    `ch3 ${kingdom}: the next pulse on day 1 is ${J(run('nextPulse()'))}`);
  ok(tilesMatch(0).length === 0, `ch3 ${kingdom}: before pulse 1 the tiles differ from the data: ${tilesMatch(0)}`);
  ok(run(`threatStep('coalSwamp', 1)`) === 'yellow' && run(`threatStep('shelf3', 1)`) === 'green' && run(`threatStep('coalSwamp', 2)`) === 'green' &&
    run(`threatStep('shelf3', 2)`) === 'red' && run(`threatStep('crinoids', 2)`) === 'red' && run(`threatStep('coldSea', 2)`) === 'yellow' && run(`threatStep('upland3', 2)`) === 'green',
    `ch3 ${kingdom}: the threat steps of pulse 1 and the end`);
  // the capital: 12 wet creatures and 9 dry ones, a Peat Bog and an Algae Garden; a swamp settlement of wet creatures; a
  // Leader with a water army in the swamp, another with a land army
  run(`var col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
    capital().garrison = [makeStack('proterogyrinus', 12), makeStack('${dry}', 9)]; capital().b.peatBog = 1; capital().b.garden = 1;
    col('sSwamp', 25, 16, [makeStack('proterogyrinus', 10)]);
    G.neutrals = G.neutrals.filter((n) => !n.hunter);
    var L1 = G.leaders[0]; L1.x = 20; L1.y = 3; L1.army = [makeStack('akmonistion', 10)];
    G.leaders.push(Object.assign(JSON.parse(JSON.stringify(L1)), { id: 'L9', x: 22, y: 14, army: [makeStack('${dry}', 5)] }));`);
  const swampWild = run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) === 'coalSwamp').map((n) => ({ id: n.id, dies: !n.army.some((s) => canLive(s, ['land', 'drought'])) }))`);
  const garden0 = run(`processCap(capital(), 'garden')`);
  const stop = run(`(() => { let r; while (!G.result) { r = endDay(); if (r.pulse) return { day: G.day, k: r.pulse.k, gone: r.pulse.gone.map((n) => n.id), moved: (r.pulse.moved || []).map((m) => m.id) }; } return null; })()`);
  ok(stop && stop.day === P1 + 1 && stop.k === 1, `ch3 ${kingdom}: the wait stops on pulse 1 on day ${P1 + 1}, not ${J(stop)}`);
  ok(!run('G.result') && run('G.pulse') === 1 && !run('G.after'), `ch3 ${kingdom}: after pulse 1 the game goes on`);
  ok(tilesMatch(1).length === 0, `ch3 ${kingdom}: after pulse 1 the tiles differ from the data: ${tilesMatch(1)}`);
  ok(!run('capital().dead') && run(`capital().garrison.map((s) => s.u + ':' + s.n).join(',')`) === dry + ':9', `ch3 ${kingdom}: the capital after pulse 1: dead ${run('capital().dead')}, ${run(`capital().garrison.map((s) => s.u + ':' + s.n).join(',')`)}`);
  ok(!run(`!!colonyById('sSwamp')`), `ch3 ${kingdom}: the swamp settlement of wet creatures lives on after pulse 1`);
  const rec = run('G.pulses[0]'), capE = rec.list.find((e) => e.capital);
  ok(capE && capE.safe && capE.survives && capE.die.length === 1, `ch3 ${kingdom}: pulse 1's record of the capital ${J(capE)}`);
  const dies = swampWild.filter((w) => w.dies).map((w) => w.id), stays = swampWild.filter((w) => !w.dies).map((w) => w.id);
  ok(dies.length >= 4 && dies.every((id) => stop.gone.includes(id)) && stays.every((id) => run(`G.neutrals.some((n) => n.id === '${id}')`)),
    `ch3 ${kingdom}: the swamp guards at pulse 1: should die ${J(dies)}, gone ${J(stop.gone)}, should stay ${J(stays)}`);
  ok(run(`G.neutrals.some((n) => n.boss)`), `ch3 ${kingdom}: the Master of the Era died at pulse 1`);
  ok(stop.moved.includes('L1') && !stop.moved.includes('L9') && !run(`notBreathing(G.leaders[0].army, G.leaders[0].x, G.leaders[0].y).length`) && run(`G.leaders[1].x === 22 && G.leaders[1].y === 14`),
    `ch3 ${kingdom}: the Leaders at pulse 1: moved ${J(stop.moved)}, L1 at ${run('G.leaders[0].x')},${run('G.leaders[0].y')}`);
  ok(!run('capital().b.peatBog') && run('capital().coalSeam') === 1 && run('coalSeamC(capital())') > 0 && rec.seams && rec.seams.length === 1, `ch3 ${kingdom}: the Peat Bog did not become a Coal Seam`);
  ok(garden0 > 0 && run(`processCap(capital(), 'garden')`) === 0 && run(`gardenMult('coalSwamp')`) === 0 && run(`gardenMult('shelf3')`) === 1 && run('gardenMult()') === 1,
    `ch3 ${kingdom}: the swamp's Algae Garden ${garden0} → ${run(`processCap(capital(), 'garden')`)}, gardenMult ${run(`gardenMult('coalSwamp')`)}`);
  ok(J(run('nextPulse()')) === J({ i: 1, day: PE + 1, left: PE - P1, name: 'The Great Dying', last: true }), `ch3 ${kingdom}: after pulse 1 the next pulse is ${J(run('nextPulse()'))}`);
  // a save after pulse 1 loads with its pulse
  run(`loadGame(JSON.parse(${J(run('JSON.stringify(G)'))}))`);
  ok(run('G.pulse') === 1 && J(run(`condAt(20, 3)`)) === J(['land', 'drought']) && run('capital().coalSeam') === 1, `ch3 ${kingdom}: a save after pulse 1 loads without it`);
  // the end: only the 9 dry creatures at home (SETTLE_MIN = ${SETTLE_MIN}) and settlements on the Upland and the Deep Ocean
  const deep = run(`(() => { for (const u of Object.keys(UNITS)) for (const v of [null, 'env']) if (UNITS[u].kingdom !== 'wild' && canLive(u, v, ['water', 'depth', 'stagnant']) && canLive(u, v, ['water', 'depth'])) return [u, v]; })()`);
  const before = run(`(() => { col('sUp', 37, 3, [makeStack('${dry}', 10)]); col('sDeep', 3, 3, [makeStack(${J(deep[0])}, 10, ${J(deep[1])})]); return JSON.stringify(G); })()`);
  const sc = run('survivalCount()');
  ok(sc.will === 3 && sc.needed === 3, `ch3 ${kingdom}: the counter before the end: ${sc.will} of ${sc.needed}`);
  run(`while (!G.result) endDay();`);
  const W = run('G.result');
  ok(W.day === PE + 1 && W.passed && W.biomes.includes('coalSwamp') && W.biomes.length === 3 && W.stars === 1 && !run('capital().dead'), `ch3 ${kingdom}: the end with a dry home: ${J({ day: W.day, passed: W.passed, biomes: W.biomes, stars: W.stars })}`);
  ok(run('G.co2') === 8, `ch3 ${kingdom}: the CO₂ bar after the Great Dying is ${run('G.co2')}, not 8`);
  ok(tilesMatch(2).length === 0, `ch3 ${kingdom}: after the end the tiles differ from the data: ${tilesMatch(2)}`);
  ok(run('passable(10, 3)') && run('condAt(10, 3)') === null && run('deadAt(10, 3)'), `ch3 ${kingdom}: the dead Warm Shelf is not passable or not dead`);
  ok(W.pulses.length === 1 && W.pulses[0].k === 1 && W.missing.every((m) => m.biome !== 'shelf3'), `ch3 ${kingdom}: the result's pulses or missing biomes`);
  // the loss: the capital with only wet creatures dies at the end and does not count; the tip is the chapter's
  run(`loadGame(JSON.parse(${J(before)})); capital().garrison = []; colonyById('sDeep') && loseSettlement(colonyById('sDeep'), 'test'); while (!G.result) endDay();`);
  const L = run('G.result');
  ok(!L.passed && L.stars === 0 && run('capital().dead') && !L.biomes.includes('coalSwamp') && L.list.some((e) => e.capital && !e.survives && !e.safe), `ch3 ${kingdom}: the end with an empty home: ${J({ passed: L.passed, biomes: L.biomes })}`);
  // K + 1 and the fossil bed: ★★★
  run(`loadGame(JSON.parse(${J(before)})); col('sCold', 4, 23, [makeStack('falcatus', 10, 'env')]); G.bed.dug = G.day; while (!G.result) endDay();`);
  const S = run('G.result');
  const coldOk = run(`canLive('falcatus', 'env', ['water', 'acid']) && canLive('falcatus', 'env', ['water', 'cold'])`);
  if (coldOk) ok(S.passed && S.biomes.length === 4 && S.stars === 3 && S.bed && run('starsOf(G.result).every((s) => s.ok)'), `ch3 ${kingdom}: K + 1 biomes and the bed: ${J({ biomes: S.biomes, stars: S.stars })}`);
  say(`ch3 ${kingdom}: pulse 1 on day ${stop.day} (the capital stands with ${dry}, ${dies.length} swamp guards die: ${dies.join(' ')}), the end on day ${W.day}: ★${W.stars} with ${W.biomes.join('+')}; an empty home ${L.passed ? 'passed' : 'lost'}; with the Cold Sea and the bed ★${S.stars}`);
}
// chapter 3: the Joggins bed, the boss's cysteine, the capital's tip
{
  const ctx = load(), run = ctx.run;
  run(`newGame({ kingdom: 'sea', difficulty: 'easy', chapter: 3, seed: 3 }); for (let i = 0; i < G.map.seen.length; i++) G.map.seen[i] = 1;`);
  const b = run('G.bed'), slots = run('MAPS.ch3.bedSlots');
  ok(b && b.card === 'joggins' && slots.some(([x, y]) => x === b.x && y === b.y) && !run(`objectAt(${b.x}, ${b.y})`), `chapter 3: the fossil bed is not Joggins on a slot (${J(b)})`);
  const reach = run(`(() => { G.neutrals = G.neutrals.filter((n) => n.boss); const l = G.leaders[0]; l.army = [makeStack('hylonomus', 5)]; l.x = capital().x; l.y = capital().y; const p = findPath(l, ${b.x}, ${b.y}); return p ? p.days : -1; })()`);
  ok(reach > 0, 'chapter 3: a land army cannot reach the fossil bed from the capital');
  ok(run(`bossMolecule()`) === 'cysteine' && !run(`G.bp.known.includes('cysteine')`), 'chapter 3: the Master of the Era\'s molecule is not cysteine, or known from the start');
  const won = run(`(() => { const n = G.neutrals.find((x) => x.boss), l = G.leaders[0]; l.army = [makeStack('dimetrodon', 400)]; l.x = n.x - 1; l.y = n.y;
    const r = startBattle(l, n); if (!r.ok) return 'refused: ' + r.why; Cheats.winBattle(); return { known: G.bp.known.includes('cysteine'), boss: !G.neutrals.some((x) => x.boss), mol: G.lastBattle.mol }; })()`);
  ok(won && won.known && won.boss && won.mol === 'cysteine', `chapter 3: the Master of the Era beaten does not give the cysteine blueprint (${J(won)})`);
  // (session 12f: the catastrophe and both pulses open their atlas cards, and the bed its own)
  ok(run(`chapterData().cat.capitalTip`).includes('{n}') && run(`chapterData().cat.card`) === 'greatDying' && run(`chapterData().cat.pulses.map((p) => p.card).join()`) === 'rainforestCollapse,greatDying' &&
    run(`!!ATLAS.greatDying && !!ATLAS.rainforestCollapse && !!ATLAS.joggins`), 'chapter 3: the atlas cards of the catastrophe, its pulses or the bed are missing, or no capital tip');
  say(`chapter 3: the Joggins bed at ${b.x},${b.y} reached by a land army in ${reach} day(s); the Master of the Era beaten gives the cysteine blueprint`);
}

// ── session 13e: chapter 4, the Long Rain, then the volcanoes of the rift (spec/chapter4.md › 10, 5.3, decision 10) ──
// For each of the five kingdoms on Medium: the days and the HUD's next pulse with its own sign (🌊, not the weather's 🌧);
// the week of pulse 1 wet on every difficulty (the monsoon's calendar); every tile at each stage as the data says (the
// wadis, which follow the week, aside); the wait stops on pulse 1; pulse 1 in play — the salt flat is a lake, a settlement
// of land creatures there is lost and one of creatures of both realms lives on, the two guards of the flat die (`wilds`)
// and the others stay, the salt blueprint is lost in the lake (`drowns`), a Leader with a land army on the flat is moved
// where it breathes (a water one stays), the capital in the rift is untouched (no `capitalSafeUntilEnd`: pulse 1 does not
// change the rift); a save after pulse 1 loads; the end — the capital is lost under lava however full its garrison (and
// does not count), a town and the settlements in biomes that stay count, the dead rift is passable, CO₂ 10; a loss with
// the capital only; K + 1 and the Ghost Ranch bed: ★★★; the bed on its slot reached by a land army; the boss's vitamin D.
for (const kingdom of ['arthropods', 'sea', 'micro', 'flora', 'reptiles']) {
  const ctx = load(), run = ctx.run;
  run(`newGame({ kingdom: '${kingdom}', difficulty: 'medium', chapter: 4, seed: 13 }); for (let i = 0; i < G.map.seen.length; i++) G.map.seen[i] = 1;`);
  const tilesMatch = (k) => run(`(() => { const bad = []; for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) { const b = biomeAt(x, y); if (BIOMES[b].impassable || BIOMES[b].byWeek) continue;
    let c = BIOMES[b].cond; const P = CHAPTERS[4].cat.pulses; for (let i = 0; i < ${k}; i++) if (b in P[i].changes) c = P[i].changes[b];
    if (JSON.stringify(condAt(x, y)) !== JSON.stringify(c)) bad.push(b + '@' + x + ',' + y); } return bad.slice(0, 3); })()`);
  const P1 = run('CHAPTERS[4].cat.pulses[0].days.medium'), PE = run('CHAPTERS[4].cat.days.medium');
  ok(run('pulseDay(0)') === P1 + 1 && run('G.catDay') === PE + 1, `ch4 ${kingdom}: the pulses on Medium come on days ${run('pulseDay(0)')} and ${run('G.catDay')}`);
  ok(J(run('nextPulse()')) === J({ i: 0, day: P1 + 1, left: P1, name: 'The Long Rain', last: false }) && run('pulseIcon(0)') === '🌊' && run('pulseIcon(1)') === '🔥',
    `ch4 ${kingdom}: the next pulse on day 1 is ${J(run('nextPulse()'))}, its sign ${run('pulseIcon(0)')}`);
  ok(!run('capitalSafe(1)') && !run('capitalCounts()'), `ch4 ${kingdom}: the capital is safe at pulse 1 or counts (decision 10)`);
  ok(tilesMatch(0).length === 0, `ch4 ${kingdom}: before pulse 1 the tiles differ from the data: ${tilesMatch(0)}`);
  ok(run(`threatStep('lakeBasin', 1)`) === 'yellow' && run(`threatStep('rift', 1)`) === 'green' && run(`threatStep('rift', 2)`) === 'red' && run(`threatStep('tethys', 2)`) === 'red' &&
    run(`threatStep('lakeBasin', 2)`) === 'yellow' && run(`threatStep('upland4', 2)`) === 'yellow' && run(`threatStep('panthalassa', 2)`) === 'yellow' &&
    ['desert', 'polar4', 'boreal'].every((b) => run(`threatStep('${b}', 1)`) === 'green' && run(`threatStep('${b}', 2)`) === 'green'), `ch4 ${kingdom}: the threat steps of pulse 1 and the end`);
  // creatures (of any kingdom: the sim does not mind) that live in these conditions now and at the end
  run(`var find = (now, end) => { for (const u of Object.keys(UNITS)) for (const v of [null, 'env']) if (UNITS[u].kingdom !== 'wild' && canLive(u, v, now) && canLive(u, v, end)) return [u, v]; return null; };
    var col = (id, x, y, gar, b) => G.colonies.push({ id, x, y, capital: false, b: b || {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });`);
  const landOnly = run(`find(['land', 'drought'], ['land', 'drought'])`), both = run(`(() => { for (const u of Object.keys(UNITS)) for (const v of [null, 'env']) if (UNITS[u].kingdom !== 'wild' && canLive(u, v, ['land', 'drought']) && canLive(u, v, ['water'])) return [u, v]; return null; })()`);
  const water = run(`find(['water', 'cold'], ['water', 'cold'])`);
  ok(landOnly && both && water && !run(`canLive(${J(landOnly[0])}, ${J(landOnly[1])}, ['water'])`), `ch4 ${kingdom}: no test creatures (${J({ landOnly, both, water })})`);
  // the capital full of creatures; a settlement of land creatures and one of both realms on the salt flat; a Leader with a
  // land army on the flat, another with a water army in the Boreal Sea
  run(`capital().garrison = [makeStack(${J(landOnly[0])}, 30, ${J(landOnly[1])})];
    col('sFlat', 12, 8, [makeStack(${J(landOnly[0])}, 10, ${J(landOnly[1])})]); col('sBoth', 15, 9, [makeStack(${J(both[0])}, 10, ${J(both[1])})]);
    G.neutrals = G.neutrals.filter((n) => !n.hunter);
    var L1 = G.leaders[0]; L1.x = 15; L1.y = 11; L1.army = [makeStack(${J(landOnly[0])}, 10, ${J(landOnly[1])})];
    G.leaders.push(Object.assign(JSON.parse(JSON.stringify(L1)), { id: 'L9', x: 10, y: 4, army: [makeStack(${J(water[0])}, 5, ${J(water[1])})] }));`);
  const flatWild = run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) === 'lakeBasin').map((n) => n.id)`);
  const otherWild = run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) !== 'lakeBasin').length`);
  ok(J(flatWild.sort()) === J(['gLake', 'gSalt']) && run(`!!objectById('bpSalt') && biomeAt(objectById('bpSalt').x, objectById('bpSalt').y) === 'lakeBasin'`),
    `ch4 ${kingdom}: the salt flat's guards ${J(flatWild)} or its salt blueprint`);
  const stop = run(`(() => { let r; while (!G.result) { r = endDay(); if (r.pulse) return { day: G.day, k: r.pulse.k, gone: r.pulse.gone.map((n) => n.id), moved: (r.pulse.moved || []).map((m) => m.id), drowned: r.pulse.drowned || [] }; } return null; })()`);
  ok(stop && stop.day === P1 + 1 && stop.k === 1, `ch4 ${kingdom}: the wait stops on pulse 1 on day ${P1 + 1}, not ${J(stop)}`);
  ok(!run('G.result') && run('G.pulse') === 1 && !run('G.after') && run('weatherNow()') === 'wet', `ch4 ${kingdom}: after pulse 1 the game goes on in a wet week (${run('weatherNow()')})`);
  ok(tilesMatch(1).length === 0 && J(run('condAt(13, 10)')) === J(['water']), `ch4 ${kingdom}: after pulse 1 the tiles differ from the data: ${tilesMatch(1)}`);
  ok(!run(`!!colonyById('sFlat')`) && run(`!!colonyById('sBoth')`), `ch4 ${kingdom}: pulse 1 on the salt flat: the land settlement ${run(`!!colonyById('sFlat')`) ? 'lives' : 'lost'}, the both-realm one ${run(`!!colonyById('sBoth')`) ? 'lives' : 'lost'}`);
  ok(!run('capital().dead') && run('capital().garrison.length') === 1 && !run('G.pulses[0]').list.some((e) => e.capital), `ch4 ${kingdom}: pulse 1 touched the capital in the rift`);
  ok(J(stop.gone.filter((id) => flatWild.includes(id)).sort()) === J(['gLake', 'gSalt']) && run(`G.neutrals.length`) === otherWild, `ch4 ${kingdom}: the guards at pulse 1: gone ${J(stop.gone)}`);
  ok(J(stop.drowned) === J(['salt']) && !run(`!!objectById('bpSalt')`), `ch4 ${kingdom}: the salt blueprint was not lost in the lake (${J(stop.drowned)})`);
  ok(stop.moved.includes('L1') && !stop.moved.includes('L9') && !run(`notBreathing(G.leaders[0].army, G.leaders[0].x, G.leaders[0].y).length`) && run(`G.leaders[1].x === 10 && G.leaders[1].y === 4`),
    `ch4 ${kingdom}: the Leaders at pulse 1: moved ${J(stop.moved)}`);
  ok(J(run('nextPulse()')) === J({ i: 1, day: PE + 1, left: PE - P1, name: 'The volcanoes of the rift', last: true }), `ch4 ${kingdom}: after pulse 1 the next pulse is ${J(run('nextPulse()'))}`);
  run(`loadGame(JSON.parse(${J(run('JSON.stringify(G)'))}))`);
  ok(run('G.pulse') === 1 && J(run(`condAt(13, 10)`)) === J(['water']) && !run(`!!objectById('bpSalt')`), `ch4 ${kingdom}: a save after pulse 1 loads without it`);
  // the end: a town in the Red Desert, settlements in the Polar Forest and the Boreal Sea (K = 3)
  const polar = run(`find(['land', 'cold'], ['land', 'cold'])`);
  const before = run(`(() => { col('sTown', 20, 10, [makeStack(${J(landOnly[0])}, 10, ${J(landOnly[1])})], { townHall: 1 }); col('sPol', 25, 3, [makeStack(${J(polar[0])}, 10, ${J(polar[1])})]);
    col('sBor', 10, 2, [makeStack(${J(water[0])}, 10, ${J(water[1])})]); return JSON.stringify(G); })()`);
  const sc = run('survivalCount()');
  ok(sc.will === 3 && sc.needed === 3 && !sc.list.some((e) => e.capital) && run(`isTown(colonyById('sTown'))`), `ch4 ${kingdom}: the counter before the end: ${sc.will} of ${sc.needed}`);
  run(`while (!G.result) endDay();`);
  const W = run('G.result');
  ok(W.day === PE + 1 && W.passed && W.stars === 1 && J(W.biomes.slice().sort()) === J(['boreal', 'desert', 'polar4']) && run('capital().dead'),
    `ch4 ${kingdom}: the end with a town: ${J({ day: W.day, passed: W.passed, biomes: W.biomes, stars: W.stars, capDead: run('capital().dead') })}`);
  ok(W.list.some((e) => e.capital && e.cond === null && !e.survives) && W.missing.every((m) => m.biome !== 'rift' && m.biome !== 'tethys'), `ch4 ${kingdom}: the capital's record at the end or the missing biomes`);
  ok(run('G.co2') === 10, `ch4 ${kingdom}: the CO₂ bar after the end is ${run('G.co2')}, not 10`);
  ok(tilesMatch(2).length === 0, `ch4 ${kingdom}: after the end the tiles differ from the data: ${tilesMatch(2)}`);
  ok(run('passable(14, 16)') && run('deadAt(14, 16)') && run('passable(35, 10)') && run('deadAt(35, 10)'), `ch4 ${kingdom}: the dead rift or Tethys is not passable or not dead`);
  // a loss: only the capital (full) — lava takes it
  run(`loadGame(JSON.parse(${J(before)})); for (const id of ['sTown', 'sPol', 'sBor', 'sBoth']) { const c = colonyById(id); if (c) loseSettlement(c, 'test'); } while (!G.result) endDay();`);
  const L = run('G.result');
  ok(!L.passed && L.stars === 0 && L.biomes.length === 0 && run('capital().dead') && L.missing.length === 6, `ch4 ${kingdom}: the end with the capital only: ${J({ passed: L.passed, biomes: L.biomes, missing: L.missing.length })}`);
  // K + 1 (the Upland with a dry creature) and the fossil bed: ★★★
  run(`loadGame(JSON.parse(${J(before)})); col('sUp', 25, 22, [makeStack(${J(landOnly[0])}, 10, ${J(landOnly[1])})]); G.bed.dug = G.day; while (!G.result) endDay();`);
  const S = run('G.result');
  ok(S.passed && S.biomes.length === 4 && S.stars === 3 && S.bed && run('starsOf(G.result).every((s) => s.ok)'), `ch4 ${kingdom}: K + 1 biomes and the bed: ${J({ biomes: S.biomes, stars: S.stars })}`);
  say(`ch4 ${kingdom}: pulse 1 on day ${stop.day} (the flat's settlement of ${landOnly[0]} lost, ${both[0]} lives, guards ${stop.gone.join(' ')} die, ${stop.drowned.join(' ')} lost, L1 moved), the end on day ${W.day}: ★${W.stars} with ${W.biomes.join('+')} (the capital lost under lava); the capital alone ${L.passed ? 'passed' : 'lost'}; with the Upland and the bed ★${S.stars}`);
}
// chapter 4: the Ghost Ranch bed, the boss's vitamin D, the data of the end
{
  const ctx = load(), run = ctx.run;
  run(`newGame({ kingdom: 'reptiles', difficulty: 'easy', chapter: 4, seed: 3 }); for (let i = 0; i < G.map.seen.length; i++) G.map.seen[i] = 1;`);
  const b = run('G.bed'), slots = run('MAPS.ch4.bedSlots');
  ok(b && b.card === 'ghostRanch' && slots.some(([x, y]) => x === b.x && y === b.y) && !run(`objectAt(${b.x}, ${b.y})`), `chapter 4: the fossil bed is not Ghost Ranch on a slot (${J(b)})`);
  const reach = run(`(() => { G.neutrals = G.neutrals.filter((n) => n.boss); const l = G.leaders[0]; l.army = [makeStack('megachirella', 5)]; l.x = capital().x; l.y = capital().y; const p = findPath(l, ${b.x}, ${b.y}); return p ? p.days : -1; })()`);
  ok(reach > 0, 'chapter 4: a land army cannot reach the fossil bed from the capital');
  ok(run(`bossMolecule()`) === 'vitaminD' && !run(`G.bp.known.includes('vitaminD')`), 'chapter 4: the Master of the Era\'s molecule is not vitamin D, or known from the start');
  const won = run(`(() => { const n = G.neutrals.find((x) => x.boss), l = G.leaders[0]; l.army = [makeStack('plateosaurus', 400)]; l.x = n.x - 1; l.y = n.y;
    const r = startBattle(l, n); if (!r.ok) return 'refused: ' + r.why; Cheats.winBattle(); return { known: G.bp.known.includes('vitaminD'), boss: !G.neutrals.some((x) => x.boss), mol: G.lastBattle.mol }; })()`);
  ok(won && won.known && won.boss && won.mol === 'vitaminD', `chapter 4: the Master of the Era beaten does not give the vitamin D blueprint (${J(won)})`);
  ok(run(`chapterData().cat.capitalTip`).includes('{n}') && !run('chapterData().cat.capitalSafeUntilEnd') && run(`deadWords('rift').short`) === 'lava' && run(`deadWords('desert')`) === null &&
    run(`CHAPTERS[4].cat.pulses[0].icon !== '🌧'`), 'chapter 4: the capital tip, the dead words or the flood\'s sign');
  for (const d of ['easy', 'medium', 'hard']) {
    const P1 = run(`CHAPTERS[4].cat.pulses[0].days.${d}`), w = run(`CHAPTERS[4].monsoon.${d}[Math.floor(${P1} / DAYS_PER_WEEK)]`);
    ok(w === 'wet', `chapter 4 ${d}: the week of the Long Rain (day ${P1 + 1}) is ${w} in the calendar`);
  }
  say(`chapter 4: the Ghost Ranch bed at ${b.x},${b.y} reached by a land army in ${reach} day(s); the Master of the Era beaten gives the vitamin D blueprint; the Long Rain's week is wet on every difficulty`);
}

// ── session 14a, chapter 5 as a frame (spec/chapter5.md › 10, 14): the three steps of the data on their days for each
// kingdom — the High Sea floods the Lowland (water), the asteroid kills the Reef Shelf and a settlement there, the dark
// winter puts 🌑 on every lit biome; the capital counts with SETTLE_MIN creatures that live in the dark and not without
// them; three biomes pass on Medium (K 3). Light, the starving, the rafts and the impact come in 14c–14e ──
for (const kingdom of ['arthropods', 'sea', 'micro', 'flora', 'reptiles']) {
  const ctx = load(), run = ctx.run;
  run(`newGame({ kingdom: '${kingdom}', difficulty: 'medium', chapter: 5, seed: 3 })`);
  const tilesMatch = (k) => run(`(() => { const bad = []; for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) { const b = biomeAt(x, y); if (BIOMES[b].impassable) continue;
    let c = BIOMES[b].cond; const P = CHAPTERS[5].cat.pulses; for (let i = 0; i < ${k}; i++) if (b in P[i].changes) c = P[i].changes[b];
    if (JSON.stringify(condAt(x, y)) !== JSON.stringify(c)) bad.push(b + '@' + x + ',' + y); } return bad.slice(0, 3); })()`);
  const P = run('CHAPTERS[5].cat.pulses.map((p) => p.days.medium)');
  ok(run('pulseDay(0)') === P[0] + 1 && run('pulseDay(1)') === P[1] + 1 && run('G.catDay') === P[2] + 1 && run('capitalCounts()'), `ch5 ${kingdom}: the pulses come on days ${run('pulseDay(0)')}, ${run('pulseDay(1)')}, ${run('G.catDay')}, or the capital does not count`);
  ok(tilesMatch(0).length === 0, `ch5 ${kingdom}: before pulse 1 the tiles differ from the data: ${tilesMatch(0)}`);
  run(`var find = (end) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom === '${kingdom}' && canLive(u, v, end)) return [u, v]; return null; };
    var col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });`);
  const dark = (run(`find(['dark'])`) || [])[0], light = run(`Object.keys(UNITS).find((u) => UNITS[u].kingdom === '${kingdom}' && !UNITS[u].tol.includes('dark'))`);
  const conif = run(`find(['land', 'dark'])`), chalk = run(`find(['water', 'dark'])`), polar = run(`find(['land', 'cold', 'dark'])`), polarSea = run(`find(['water', 'cold', 'dark'])`);
  ok(dark && light, `ch5 ${kingdom}: no test creatures (${J({ dark, light })})`);
  run(`capital().garrison = [makeStack(${J(dark)}, ${SETTLE_MIN})]; col('sShelf', 6, 22, [makeStack(${J((chalk || [dark])[0])}, 10, ${J((chalk || [])[1] || null)})]); G.neutrals = G.neutrals.filter((n) => !n.hunter);`);
  const pulse = () => run(`(() => { let r; while (!G.result) { r = endDay(); if (r.pulse) return { day: G.day, k: r.pulse.k }; } return null; })()`);
  const p1 = pulse();
  ok(p1 && p1.day === P[0] + 1 && p1.k === 1 && J(run('condAt(18, 14)')) === J(['water']) && tilesMatch(1).length === 0, `ch5 ${kingdom}: pulse 1 ${J(p1)}, the Lowland ${J(run('condAt(18, 14)'))}`);
  const p2 = pulse();
  ok(p2 && p2.day === P[1] + 1 && p2.k === 2 && !run(`!!colonyById('sShelf')`) && run('deadAt(6, 22)') && run('passable(6, 22)') && !run('G.result') && tilesMatch(2).length === 0,
    `ch5 ${kingdom}: pulse 2 ${J(p2)}: the Reef Shelf settlement ${run(`!!colonyById('sShelf')`) ? 'lives' : 'lost'}, the shelf dead ${run('deadAt(6, 22)')}`);
  const before = run('JSON.stringify(G)');
  run(`while (!G.result) endDay();`);
  const E = run('G.result');
  ok(E.day === P[2] + 1 && !E.passed && J(E.biomes) === J(['delta']) && !run('capital().dead') && J(run('condAt(18, 7)')) === J(['land', 'dark']), `ch5 ${kingdom}: the end with a dark capital only: ${J({ day: E.day, passed: E.passed, biomes: E.biomes })}`);
  run(`loadGame(JSON.parse(${J(before)})); capital().garrison = [makeStack(${J(light)}, 30)]; while (!G.result) endDay();`);
  ok(!run('G.result').biomes.includes('delta'), `ch5 ${kingdom}: a capital of ${light} (no 🌑) counted for the Delta`);
  let win = null;
  if (conif || chalk || polar || polarSea) {
    run(`loadGame(JSON.parse(${J(before)})); ${conif ? `col('sF', 18, 7, [makeStack(${J(conif[0])}, 10, ${J(conif[1])})]);` : ''} ${chalk ? `col('sS', 4, 12, [makeStack(${J(chalk[0])}, 10, ${J(chalk[1])})]);` : ''} ${polar ? `col('sP', 16, 2, [makeStack(${J(polar[0])}, 10, ${J(polar[1])})]);` : ''} ${polarSea ? `col('sQ', 4, 3, [makeStack(${J(polarSea[0])}, 10, ${J(polarSea[1])})]);` : ''} while (!G.result) endDay();`);
    win = run('G.result');
    ok(win.passed && win.stars >= 1 && win.biomes.length >= 3, `ch5 ${kingdom}: the end with ${J({ conif, chalk, polar, polarSea })}: ${J({ passed: win.passed, biomes: win.biomes, stars: win.stars })}`);
  }
  say(`ch5 ${kingdom}: the High Sea on day ${p1.day} (the Lowland is sea), the asteroid on day ${p2.day} (the Reef Shelf settlement lost), the dark winter on day ${E.day}: the capital with ${SETTLE_MIN} ${dark} counts for the Delta, with ${light} it does not` +
    (win ? `; ${win.biomes.join('+')} ★${win.stars}` : ''));
}

// ── session 16a, chapter 6 as a frame (spec/chapter6.md › 10, 14): the three steps of the data on their days for each
// of the five old kingdoms — the Great Cooling kills Antarctica (a wall of ice: a Leader there moves off), the sea falls
// (the Shallow Shelf is land, a water settlement there is lost, the record says `dried`), the Last Glacial Maximum puts
// 🧊 on the north and kills the Amber Forest; the capital counts with SETTLE_MIN creatures that stand 🧊 and not
// without them; three biomes pass on Medium (K 3). The Warm-blooded, warm blood's food and the shows come in 16b–16e ──
// (session 16b: and the Mammals, the sixth kingdom)
for (const kingdom of ['arthropods', 'sea', 'micro', 'flora', 'reptiles', 'warm']) {
  const ctx = load(), run = ctx.run;
  run(`newGame({ kingdom: '${kingdom}', difficulty: 'medium', chapter: 6, seed: 3 })`);
  const P = run('CHAPTERS[6].cat.pulses.map((p) => p.days.medium)');
  ok(run('pulseDay(0)') === P[0] + 1 && run('pulseDay(1)') === P[1] + 1 && run('G.catDay') === P[2] + 1 && run('capitalCounts()'), `ch6 ${kingdom}: the pulses come on days ${run('pulseDay(0)')}, ${run('pulseDay(1)')}, ${run('G.catDay')}, or the capital does not count`);
  run(`var find = (end) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom === '${kingdom}' && canLive(u, v, end)) return [u, v]; return null; };
    var col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });`);
  // (session 16b: every Mammal stands 🧊 — Warm blood —, so their capital without 🧊 is tried with a land creature of chapter 6
  // of another kingdom, as a dwelling of another kingdom would give)
  const ice = (run(`find(['land', 'severeCold'])`) || [])[0], warmOnly = run(`Object.keys(UNITS).find((u) => UNITS[u].kingdom === '${kingdom}' && !UNITS[u].tol.includes('severeCold'))`) ||
    run(`Object.keys(UNITS).find((u) => UNITS[u].chapter === 6 && UNITS[u].kingdom !== '${kingdom}' && UNITS[u].tol.includes('land') && !UNITS[u].tol.includes('severeCold'))`);
  const shelfW = run(`find(['water'])`), rain = run(`find(['land'])`), sav = run(`find(['land', 'drought'])`), coast = run(`find(['water', 'cold'])`), deep = run(`find(['water', 'depth'])`);
  ok(ice && warmOnly, `ch6 ${kingdom}: no test creatures (${J({ ice, warmOnly })})`);
  ok(J(run('condAt(15, 26)')) === J(['land', 'cold']) && J(run('condAt(30, 3)')) === J(['water']) && !run('deadAt(15, 26)'), `ch6 ${kingdom}: before pulse 1 Antarctica ${J(run('condAt(15, 26)'))}, the Shelf ${J(run('condAt(30, 3)'))}`);
  run(`capital().garrison = [makeStack(${J(ice)}, ${SETTLE_MIN})]; G.neutrals = G.neutrals.filter((n) => !n.hunter && Math.max(Math.abs(n.x - 30), Math.abs(n.y - 3)) > 1);
    ${shelfW ? `col('sShelf', 30, 3, [makeStack(${J(shelfW[0])}, 10, ${J(shelfW[1])})]);` : ''} G.leaders[0].x = 15; G.leaders[0].y = 26;`);
  const pulse = () => run(`(() => { let r; while (!G.result) { r = endDay(); if (r.pulse) return { day: G.day, k: r.pulse.k, dried: G.pulses[G.pulses.length - 1].dried || null }; } return null; })()`);
  const p1 = pulse(), L = run('({ x: G.leaders[0].x, y: G.leaders[0].y })');
  ok(p1 && p1.day === P[0] + 1 && p1.k === 1 && run('deadAt(15, 26)') && !run('passable(15, 26)') && run(`passable(${L.x}, ${L.y}) && !notBreathing(G.leaders[0].army, ${L.x}, ${L.y}).length`) && L.y < 25 && J(run('condAt(12, 16)')) === J(['land', 'drought']),
    `ch6 ${kingdom}: pulse 1 ${J(p1)}: Antarctica dead ${run('deadAt(15, 26)')}, passable ${run('passable(15, 26)')}, the Leader at ${J(L)}, the Savanna ${J(run('condAt(12, 16)'))}`);
  const p2 = pulse();
  const shelfColony = run(`!!colonyById('sShelf')`), shelfBoth = shelfW && run(`canLive(${J(shelfW[0])}, ${J(shelfW[1])}, ['land'])`);
  ok(p2 && p2.day === P[1] + 1 && p2.k === 2 && J(p2.dried) === J(['shelf6']) && J(run('condAt(30, 3)')) === J(['land']) && J(run('condAt(2, 11)')) === J(['water', 'cold']) && (!shelfW || shelfColony === !!shelfBoth) && !run('G.result'),
    `ch6 ${kingdom}: pulse 2 ${J(p2)}: the Shelf ${J(run('condAt(30, 3)'))}, its settlement of ${shelfW && shelfW[0]} ${shelfColony ? 'lives' : 'lost'}`);
  const before = run('JSON.stringify(G)');
  run(`while (!G.result) endDay();`);
  const E = run('G.result');
  ok(E.day === P[2] + 1 && !E.passed && E.biomes.includes('lakeForest') && !run('capital().dead') && J(run('condAt(6, 11)')) === J(['land', 'severeCold']) && run('deadAt(7, 4)') && !run('passable(7, 4)'),
    `ch6 ${kingdom}: the end with a 🧊 capital: ${J({ day: E.day, passed: E.passed, biomes: E.biomes })}, the Amber Forest dead ${run('deadAt(7, 4)')}`);
  run(`loadGame(JSON.parse(${J(before)})); capital().garrison = [makeStack(${J(warmOnly)}, 30)]; while (!G.result) endDay();`);
  ok(!run('G.result').biomes.includes('lakeForest'), `ch6 ${kingdom}: a capital of ${warmOnly} (no 🧊) counted for the Lake Forest`);
  run(`loadGame(JSON.parse(${J(before)})); ${rain ? `col('sJ', 13, 21, [makeStack(${J(rain[0])}, 10, ${J(rain[1])})]);` : ''} ${sav ? `col('sV', 12, 16, [makeStack(${J(sav[0])}, 10, ${J(sav[1])})]);` : ''}
    ${coast ? `col('sK', 2, 11, [makeStack(${J(coast[0])}, 10, ${J(coast[1])})]);` : ''} ${deep ? `col('sO', 25, 18, [makeStack(${J(deep[0])}, 10, ${J(deep[1])})]);` : ''} while (!G.result) endDay();`);
  const win = run('G.result');
  ok(win.passed && win.stars >= 1 && win.biomes.length >= 3, `ch6 ${kingdom}: the end with ${J({ rain, sav, coast, deep })}: ${J({ passed: win.passed, biomes: win.biomes, stars: win.stars })}`);
  say(`ch6 ${kingdom}: the Great Cooling on day ${p1.day} (Antarctica a wall of ice, the Leader moved to ${L.x},${L.y}), the sea falls on day ${p2.day} (the Shelf land, a settlement of ${shelfW && shelfW[0]} ${shelfColony ? 'lives' : 'lost'}), the Last Glacial Maximum on day ${E.day}: the capital with ${SETTLE_MIN} ${ice} counts for the Lake Forest, with ${warmOnly} it does not; ${win.biomes.join('+')} ★${win.stars}`);
}

// ── session 16b, the Mammals (spec/chapter6.md › 2 decisions 1–5): in chapter 6 only; the start of a Mammals game ──
{
  const ctx = load(), run = ctx.run;
  ok(J(run('[1, 2, 3, 4, 5, 6].map((n) => chapterKingdoms(n).includes("warm"))')) === J([false, false, false, false, false, true]) && run('chapterKingdoms(6).length') === 6,
    `the Mammals are offered in ${J(run('[1, 2, 3, 4, 5, 6].filter((n) => chapterKingdoms(n).includes("warm"))'))}, chapter 6 has ${run('chapterKingdoms(6).length')} kingdoms`);
  run(`newGame({ kingdom: 'warm', difficulty: 'medium', chapter: 5, seed: 3 })`);
  ok(run('G.kingdom') !== 'warm', 'chapter 5 can be played with the Mammals');
  for (const difficulty of ['easy', 'medium', 'hard']) {
    run(`newGame({ kingdom: 'warm', difficulty: '${difficulty}', chapter: 6, seed: 3 })`);
    const st = run(`(() => { const l = G.leaders[0], c = capital(); const l2 = newLeader(c.x, c.y, []); return { k: G.kingdom, army: l.army.map((s) => s.u + ':' + s.n), gar: c.garrison.length, level: l.level,
      name: KINGDOMS.warm.leaderNames.includes(l.name), name2: KINGDOMS.warm.leaderNames.includes(l2.name) && l2.name !== l.name, land: biomeAt(l.x, l.y) === 'lakeForest' && !notBreathing(l.army, l.x, l.y).length }; })()`);
    ok(st.k === 'warm' && J(st.army) === J(['purgatorius:20', 'icaronycteris:8']) && st.gar === 0 && st.level === run('CHAPTERS[6].start.leaderLevel') && st.name && st.name2 && st.land,
      `ch6 warm ${difficulty}: the start ${J(st)}`);
    say(`ch6 warm ${difficulty}: the Leader (level ${st.level}) with ${st.army.join(', ')} in the capital on the Lake Forest, nothing in the garrison`);
  }
}

// ── session 14c, chapter 5's light and the dark (spec/chapter5.md › 9.1–9.2, decisions 8–10; sim/light.js): Light 100
// until the asteroid, then the difficulty's value (Easy 10, Medium 5, Hard 0), kept by a save; the wild plant eaters
// (links 1–2) starve on day +1, the hunters (3–4) on day +3, only those that do not live in the dark on a tile that
// becomes 🌑; the deep's guards stay; the player's stacks never change before the end; the Master starving is not a
// win; the end comes in the dark (Light stays low, the capital 🌑) ──
for (const [kingdom, diff, want] of [['arthropods', 'medium', 5], ['flora', 'easy', 10], ['sea', 'hard', 0]]) {
  const ctx = load(), run = ctx.run;
  run(`newGame({ kingdom: '${kingdom}', difficulty: '${diff}', chapter: 5, seed: 3 })`);
  const tag = `ch5 light ${kingdom} ${diff}`;
  const LP = run('lightPulse()');
  ok(run('G.light') === 100 && run('lightMult()') === 1 && !run('lightLow()') && LP && LP.i === 1 && LP.light === want, `${tag}: before the impact Light ${run('G.light')}, the pulse ${J(LP)}`);
  const light = run(`Object.keys(UNITS).find((u) => UNITS[u].kingdom === '${kingdom}' && !UNITS[u].tol.includes('dark') && UNITS[u].tier === 1)`);
  run(`G.leaders[0].army.push(makeStack(${J(light)}, 7)); capital().garrison.push(makeStack(${J(light)}, 9));`);
  const mine = () => run('JSON.stringify([G.leaders.map((l) => l.army.map((s) => [s.u, s.n])), G.colonies.map((c) => c.garrison.map((s) => [s.u, s.n]))])');
  const would = (links) => run(`G.neutrals.filter((n) => n.army.some((s) => starves(s, ${J(links)}, n.x, n.y))).length`);
  const deep = run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) === 'deep5').map((n) => n.id)`);
  const boss = run(`(() => { const b = G.neutrals.find((n) => n.boss); return b ? { id: b.id, starves: b.army.every((s) => starves(s, [1, 2, 3, 4], b.x, b.y)) } : null; })()`);
  const w12 = would([1, 2]), w34 = would([3, 4]);
  ok(w12 > 0, `${tag}: no wild group of links 1–2 would starve (the check tests nothing)`);
  // to the impact, the Sugar kept high so no stack of the player leaves for hunger
  const imp = run(`(() => { let r; while (!G.result) { G.stock.sugar = 9999; r = endDay(); if (r.pulse && r.pulse.k === 2) return { day: G.day, light: G.light, starve: G.starve }; } return null; })()`);
  ok(imp && imp.day === LP.day && imp.light === want && run('lightLow()') && imp.starve && imp.starve.day === LP.day && J(imp.starve.steps.map((s) => [s.after, s.links])) === J([[1, [1, 2]], [3, [3, 4]]]),
    `${tag}: the impact ${J(imp)}`);
  const before = mine(), save = run('JSON.stringify(G)');
  const s1 = run(`(() => { G.stock.sugar = 9999; const r = endDay(); return r.starve || null; })()`);
  ok(s1 && s1.length === 1 && s1[0].k === 0 && s1[0].day === LP.day + 1 && J(s1[0].links) === J([1, 2]) && would([1, 2]) === 0 && would([3, 4]) === w34 && mine() === before,
    `${tag}: day +1 ${J(s1)}, links 1–2 left ${would([1, 2])}, the player's stacks ${mine() === before ? 'kept' : 'changed'}`);
  const day2 = run(`(() => { G.stock.sugar = 9999; const r = endDay(); return r.starve || null; })()`);
  ok(day2 === null, `${tag}: a starving step on day +2: ${J(day2)}`);
  const s3 = run(`(() => { G.stock.sugar = 9999; const r = endDay(); return r.starve || null; })()`);
  ok(s3 && s3.length === 1 && s3[0].k === 1 && s3[0].day === LP.day + 3 && J(s3[0].links) === J([3, 4]) && would([3, 4]) === 0 && mine() === before,
    `${tag}: day +3 ${J(s3)}, links 3–4 left ${would([3, 4])}, the player's stacks ${mine() === before ? 'kept' : 'changed'}`);
  ok(deep.every((id) => run(`G.neutrals.some((n) => n.id === ${J(id)})`)), `${tag}: a guard of the deep starved (${J(deep)})`);
  if (boss && boss.starves) ok(!run(`G.neutrals.some((n) => n.boss)`) && run('G.bossStarved') === true, `${tag}: the Master of the Era did not starve`);
  ok(run('G.light') === want, `${tag}: Light ${run('G.light')} after the dark week`);
  // a save in the dark week keeps the Light and the steps left
  run(`loadGame(JSON.parse(${J(save)}))`);
  ok(run('G.light') === want && run('nextStarve()') && run('nextStarve().k') === 0, `${tag}: a save in the dark week: Light ${run('G.light')}, next ${J(run('nextStarve()'))}`);
  run(`delete G.light; loadGame(JSON.parse(JSON.stringify(G)))`);
  ok(run('G.light') === want, `${tag}: an old save without G.light after the impact gets Light ${run('G.light')}`);
  run(`while (!G.result) { G.stock.sugar = 9999; endDay(); }`);
  const E = run('G.result');
  ok(run('G.light') === want && J(run('condAt(capital().x, capital().y)')).includes('dark') && (!boss || !boss.starves || !E.boss), `${tag}: the end in the dark: Light ${run('G.light')}, the capital ${J(run('condAt(capital().x, capital().y)'))}, the boss ${E.boss}`);
  say(`${tag}: Light 100 → ${want} on day ${LP.day}; ${w12} group(s) of links 1–2 starve on day ${LP.day + 1} (${s1[0].gone.length} gone), the hunters on day ${LP.day + 3} (${s3[0].gone.length} gone); ${deep.length} deep guard(s) stay; the player's stacks kept` +
    (boss && boss.starves ? '; the Master starved, not beaten' : ''));
}

// ── session 14e, chapter 5's catastrophe (spec/chapter5.md › 10, decisions 7, 8, 13; sim/chapter.js, sim/light.js):
// the High Sea floods the Lowland — a land settlement there is lost, a both-realm one lives, the Lowland's guard dies
// (`wilds`), a Leader with a land army moves, and the land is two areas (a land army reaches the far side before and
// not after); the asteroid kills the Reef Shelf's guards and leaves the crater (placed only then); the dark winter ends
// the chapter: the capital lives with SETTLE_MIN 🌑 creatures and not without; ★★★ with the Jehol bed; the Master of
// the Era starves on the impact's day + 3 and is gone with no ★★★ row; beaten before the dark it gives collagen ──
for (const kingdom of ['arthropods', 'sea', 'micro', 'flora', 'reptiles']) {
  const ctx = load(), run = ctx.run, tag = `ch5 cat ${kingdom}`;
  run(`newGame({ kingdom: '${kingdom}', difficulty: 'medium', chapter: 5, seed: 7 }); for (let i = 0; i < G.map.seen.length; i++) G.map.seen[i] = 1;`);
  const P = run('CHAPTERS[5].cat.pulses.map((p) => p.days.medium)');
  ok(J(run('nextPulse()')) === J({ i: 0, day: P[0] + 1, left: P[0], name: 'The High Sea', last: false }) && run('pulseIcon(0)') === '🌊' && run('pulseIcon(1)') === '💥',
    `${tag}: the next pulse on day 1 is ${J(run('nextPulse()'))}, its signs ${run('pulseIcon(0)')} ${run('pulseIcon(1)')}`);
  ok(!run(`!!objectById('crater')`), `${tag}: the crater is on the map before the impact`);
  ok(run(`starveDayOf(G.neutrals.find((n) => n.boss))`) === P[1] + 4 && run('bossStarveDay()') === P[1] + 4, `${tag}: the Master of the Era starves on day ${run('bossStarveDay()')}, not ${P[1] + 4}`);
  run(`var find = (now, end) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom !== 'wild' && !(UNITS[u].traits || []).includes('fly') && canLive(u, v, now) && canLive(u, v, end)) return [u, v]; return null; };
    var col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });`);
  const low = run('BIOMES.lowland.cond');
  const landOnly = run(`(() => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom !== 'wild' && !(UNITS[u].traits || []).includes('fly') && canLive(u, v, ${J(low)}) && !canLive(u, v, ['water'])) return [u, v]; return null; })()`);
  const both = run(`find(${J(low)}, ['water'])`);
  const dark = run(`Object.keys(UNITS).find((u) => UNITS[u].kingdom === '${kingdom}' && UNITS[u].tol.includes('dark') && canLive(u, null, ['land', 'dark']))`) ||
    run(`Object.keys(UNITS).find((u) => UNITS[u].kingdom !== 'wild' && UNITS[u].tol.includes('dark') && canLive(u, null, ['land', 'dark']))`);
  const light = run(`Object.keys(UNITS).find((u) => UNITS[u].kingdom === '${kingdom}' && !UNITS[u].tol.includes('dark'))`);
  ok(landOnly && both && dark && light, `${tag}: no test creatures (${J({ landOnly, both, dark, light })})`);
  // a land army reaches the far side (Gondwana) from the capital before the High Sea
  const reach = () => run(`(() => { const l = Object.assign(JSON.parse(JSON.stringify(G.leaders[0])), { id: 'Lt', x: capital().x, y: capital().y, army: [makeStack(${J(landOnly[0])}, 5, ${J(landOnly[1])})] }); const keep = G.neutrals; G.neutrals = []; const p = findPath(l, 13, 18); G.neutrals = keep; return p ? p.days : -1; })()`);
  const r0 = reach();
  ok(r0 > 0, `${tag}: a land army cannot reach the far side before the High Sea (${r0})`);
  run(`G.neutrals = G.neutrals.filter((n) => !n.hunter && n.id !== 'gG1');
    capital().garrison = [makeStack(${J(dark)}, ${SETTLE_MIN})];
    col('sLow', 16, 14, [makeStack(${J(landOnly[0])}, 10, ${J(landOnly[1])})]); col('sBoth', 20, 15, [makeStack(${J(both[0])}, 10, ${J(both[1])})]);
    var L1 = G.leaders[0]; L1.x = 17; L1.y = 15; L1.army = [makeStack(${J(landOnly[0])}, 10, ${J(landOnly[1])})];`);
  ok(run(`G.neutrals.some((n) => n.id === 'gLow')`) && run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) === 'shelf5').length`) > 0, `${tag}: no guard on the Lowland or the Reef Shelf to test`);
  const shelfWild = run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) === 'shelf5').map((n) => n.id)`);
  const pulse = () => run(`(() => { let r; while (!G.result) { G.stock.sugar = 9999; r = endDay(); if (r.pulse) return { day: G.day, k: r.pulse.k, gone: r.pulse.gone.map((n) => n.id), moved: (r.pulse.moved || []).map((m) => m.id), crater: r.pulse.crater || null }; } return null; })()`);
  const p1 = pulse();
  ok(p1 && p1.day === P[0] + 1 && p1.k === 1 && !run('G.result'), `${tag}: pulse 1 ${J(p1)}`);
  ok(!run(`!!colonyById('sLow')`) && run(`!!colonyById('sBoth')`), `${tag}: the High Sea on the Lowland: the land settlement ${run(`!!colonyById('sLow')`) ? 'lives' : 'lost'}, the both-realm one ${run(`!!colonyById('sBoth')`) ? 'lives' : 'lost'}`);
  ok(p1.gone.includes('gLow') && !run(`G.neutrals.some((n) => n.id === 'gLow')`), `${tag}: the Lowland's guard lives through the High Sea (gone ${J(p1.gone)})`);
  ok(p1.moved.includes('L1') && !run(`notBreathing(G.leaders[0].army, G.leaders[0].x, G.leaders[0].y).length`), `${tag}: the Leader on the Lowland was not moved (${J(p1.moved)})`);
  ok(!p1.crater && !run(`!!objectById('crater')`), `${tag}: the crater came with the High Sea`);
  const r1 = reach();
  ok(r1 === -1, `${tag}: a land army still reaches the far side after the High Sea (${r1} days): the land is not two areas`);
  ok(!run('capital().dead') && run('capital().garrison.length') === 1, `${tag}: the High Sea touched the capital`);
  const p2 = pulse();
  ok(p2 && p2.day === P[1] + 1 && p2.k === 2 && shelfWild.every((id) => p2.gone.includes(id)), `${tag}: the asteroid ${J(p2)}: the Reef Shelf's guards ${J(shelfWild)}`);
  ok(p2.crater && J(p2.crater) === J({ x: 6, y: 25 }) && run(`(() => { const c = objectById('crater'); return !!c && c.t === 'crater' && c.x === 6 && c.y === 25 && G.objects.filter((o) => o.t === 'crater').length === 1; })()`),
    `${tag}: the crater after the impact: ${J(p2.crater)}, ${J(run(`objectById('crater')`))}`);
  run(`loadGame(JSON.parse(JSON.stringify(G)))`);
  ok(run(`G.objects.filter((o) => o.t === 'crater').length`) === 1, `${tag}: a save after the impact loses or doubles the crater`);
  const before = run('JSON.stringify(G)');
  // the Master of the Era starves on the impact's day + 3: gone, not beaten, its ★★★ row says "before the dark"
  run(`while (G.day < ${P[1] + 4}) { G.stock.sugar = 9999; endDay(); }`);
  ok(run('G.bossStarved') === true && !run(`G.neutrals.some((n) => n.boss)`) && run('G.day') === P[1] + 4, `${tag}: the Master of the Era on day ${run('G.day')}: starved ${run('G.bossStarved')}`);
  // the end: the capital with SETTLE_MIN 🌑 creatures lives and counts; settlements of the dark in the north for K
  const conif = run(`find(['land', 'dark'], ['land', 'dark'])`), chalk = run(`find(['water', 'dark'], ['water', 'dark'])`), polar = run(`find(['land', 'cold', 'dark'], ['land', 'cold', 'dark'])`), polarSea = run(`find(['water', 'cold', 'dark'], ['water', 'cold', 'dark'])`);
  const setK = `${conif ? `col('sF', 18, 7, [makeStack(${J(conif[0])}, 10, ${J(conif[1])})]);` : ''} ${chalk ? `col('sS', 4, 12, [makeStack(${J(chalk[0])}, 10, ${J(chalk[1])})]);` : ''} ${polar ? `col('sP', 16, 2, [makeStack(${J(polar[0])}, 10, ${J(polar[1])})]);` : ''} ${polarSea ? `col('sQ', 4, 3, [makeStack(${J(polarSea[0])}, 10, ${J(polarSea[1])})]);` : ''} for (const id of ['sBoth']) { const c = colonyById(id); if (c) loseSettlement(c, 'test'); }`;
  const dayStarved = run('JSON.stringify(G)');
  run(`${setK} while (!G.result) { G.stock.sugar = 9999; endDay(); }`);
  const W = run('G.result'), rows = run('starsOf(G.result)');
  ok(W.passed && W.biomes.includes('delta') && !run('capital().dead') && W.list.some((e) => e.capital && e.survives), `${tag}: the end with ${SETTLE_MIN} ${dark} in the capital: ${J({ passed: W.passed, biomes: W.biomes, capDead: run('capital().dead') })}`);
  ok(!W.boss && !W.bed && W.stars < 3 && !rows[2].ok && rows[2].text === 'The fossil bed found or the Master of the Era beaten before the dark', `${tag}: the starved Master of the Era gave the ★★★ row: ${J({ boss: W.boss, stars: W.stars, row: rows[2] })}`);
  // without 🌑 creatures the capital dies (does not count)
  run(`loadGame(JSON.parse(${J(dayStarved)})); capital().garrison = [makeStack(${J(light)}, 30)]; ${setK} while (!G.result) { G.stock.sugar = 9999; endDay(); }`);
  ok(!run('G.result').biomes.includes('delta') && run('G.result').list.some((e) => e.capital && !e.survives), `${tag}: a capital of ${light} (no 🌑) lived through the dark winter`);
  // the Jehol bed: ★★★
  run(`loadGame(JSON.parse(${J(dayStarved)})); ${setK} G.bed.dug = G.day; while (!G.result) { G.stock.sugar = 9999; endDay(); }`);
  const S = run('G.result');
  ok(S.passed && S.bed && S.stars === 3 && run(`starsOf(G.result)[2].text`) === 'The fossil bed found', `${tag}: the end with the Jehol bed: ${J({ passed: S.passed, biomes: S.biomes, stars: S.stars })}`);
  say(`${tag}: the High Sea on day ${p1.day} (the Lowland's ${landOnly[0]} lost, ${both[0]} lives, gone ${p1.gone.join(' ')}, L1 moved, the far side ${r0} day(s) away before, cut off after); the asteroid on day ${p2.day} (gone ${p2.gone.join(' ')}, the crater at ${p2.crater.x},${p2.crater.y}); the Master starved on day ${P[1] + 4}; the end ★${W.stars} with ${W.biomes.join('+')}, the capital of ${light} lost, with the bed ★${S.stars}`);
}
// chapter 5: the Jehol bed reached, the Master of the Era beaten before the dark gives collagen
{
  const ctx = load(), run = ctx.run;
  run(`newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 5, seed: 3 }); for (let i = 0; i < G.map.seen.length; i++) G.map.seen[i] = 1;`);
  const b = run('G.bed'), slots = run('MAPS.ch5.bedSlots');
  ok(b && b.card === 'jehol' && slots.some(([x, y]) => x === b.x && y === b.y) && !run(`objectAt(${b.x}, ${b.y})`), `chapter 5: the fossil bed is not Jehol on a slot (${J(b)})`);
  const reach = run(`(() => { G.neutrals = G.neutrals.filter((n) => n.boss); const l = G.leaders[0]; l.army = [makeStack('megachirella', 5)]; l.x = capital().x; l.y = capital().y; const p = findPath(l, ${b.x}, ${b.y}); return p ? p.days : -1; })()`);
  ok(reach > 0, 'chapter 5: a land army cannot reach the fossil bed from the capital');
  ok(run(`bossMolecule()`) === 'collagen' && !run(`G.bp.known.includes('collagen')`), 'chapter 5: the Master of the Era\'s molecule is not collagen, or known from the start');
  ok(run(`starsOf({ passed: true, biomes: [], K: 3, chapter: 5 })[2].text`) === 'The fossil bed found or the Master of the Era beaten before the dark' &&
    run(`starsOf({ passed: true, biomes: [], K: 3, chapter: 4 })[2].text`) !== 'The fossil bed found or the Master of the Era beaten before the dark', 'chapter 5: the ★★★ row does not say "before the dark" (or chapter 4\'s does)');
  const won = run(`(() => { const n = G.neutrals.find((x) => x.boss), l = G.leaders[0]; l.army = [makeStack('plateosaurus', 400)]; l.x = n.x - 1; l.y = n.y;
    const r = startBattle(l, n); if (!r.ok) return 'refused: ' + r.why; Cheats.winBattle(); return { known: G.bp.known.includes('collagen'), boss: !G.neutrals.some((x) => x.boss), mol: G.lastBattle.mol }; })()`);
  ok(won && won.known && won.boss && won.mol === 'collagen', `chapter 5: the Master of the Era beaten does not give the collagen blueprint (${J(won)})`);
  ok(run('bossStarveDay()') === null, `chapter 5: a beaten Master of the Era still starves on day ${run('bossStarveDay()')}`);
  say(`chapter 5: the Jehol bed at ${b.x},${b.y} reached by a land army in ${reach} day(s); the Master of the Era beaten before the dark gives the collagen blueprint`);
}

// ── session 16e, chapter 6's catastrophe (spec/chapter6.md › 10, decision 7; sim/chapter.js): the pulse days by
// difficulty and their signs; for each of the six kingdoms — the Great Cooling: a colony on Antarctica lost, its guards
// gone, a Leader on it pushed off to a tile where its army lives, the Savanna ☀, the Master of the Era alive; the sea
// falls: the record's `dried`, a water settlement on the Shelf lost and a both-realm one living, the Shelf's guard gone,
// a Leader with a water army on the Shelf moved to the water, a land army that reaches America after it and not
// before (the map's `landAreas`); the end: the capital with SETTLE_MIN 🧊 creatures counts and without them not, the
// Amber Forest a wall of ice, the Master alive (no ★★★ row by it), ★★★ with the Messel bed and with the Master beaten ──
{
  const ctx = load(), run = ctx.run;
  for (const d of ['easy', 'medium', 'hard']) {
    run(`newGame({ kingdom: 'warm', difficulty: '${d}', chapter: 6, seed: 3 })`);
    const days = [run('pulseDay(0)'), run('pulseDay(1)'), run('G.catDay')], want = { easy: [37, 58, 65], medium: [30, 44, 51], hard: [30, 44, 51] }[d];
    ok(J(days) === J(want), `ch6 ${d}: the pulses come on days ${J(days)}, not ${J(want)}`);
    say(`ch6 ${d}: the Great Cooling on day ${days[0]}, the sea falls on day ${days[1]}, the Last Glacial Maximum on day ${days[2]}`);
  }
  ok(J(run('nextPulse()')) === J({ i: 0, day: 30, left: 29, name: 'The Great Cooling', last: false }) && run('pulseIcon(0)') === '❄' && run('pulseIcon(1)') === '🌊' && run('pulseIcon(2)') === '🧊',
    `ch6: the next pulse on day 1 is ${J(run('nextPulse()'))}, its signs ${run('pulseIcon(0)')} ${run('pulseIcon(1)')} ${run('pulseIcon(2)')}`);
  ok(run('CHAPTERS[6].cat.chain.length') === 8 && run('CHAPTERS[6].cat.deadLook') === 'ice' && run(`CHAPTERS[6].cat.chainNote`).includes('argue'), 'ch6: the chain is not eight pictures, the dead look not ice, or the giants\' note does not say scientists argue');
}
for (const kingdom of ['arthropods', 'sea', 'micro', 'flora', 'reptiles', 'warm']) {
  const ctx = load(), run = ctx.run, tag = `ch6 cat ${kingdom}`;
  run(`newGame({ kingdom: '${kingdom}', difficulty: 'medium', chapter: 6, seed: 7 }); for (let i = 0; i < G.map.seen.length; i++) G.map.seen[i] = 1;`);
  const P = run('CHAPTERS[6].cat.pulses.map((p) => p.days.medium)');
  run(`var find = (now, end) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom !== 'wild' && !(UNITS[u].traits || []).includes('fly') && canLive(u, v, now) && (!end || canLive(u, v, end))) return [u, v]; return null; };
    var only = (now, not) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom !== 'wild' && !(UNITS[u].traits || []).includes('fly') && canLive(u, v, now) && !canLive(u, v, not)) return [u, v]; return null; };
    var col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });`);
  const ant = run(`find(['land', 'cold'])`), water = run(`only(['water'], ['land'])`), both = run(`find(['water'], ['land'])`), land = run(`only(['land'], ['water'])`);
  const ice = run(`Object.keys(UNITS).find((u) => UNITS[u].kingdom === '${kingdom}' && canLive(u, null, ['land', 'severeCold']))`) || run(`Object.keys(UNITS).find((u) => UNITS[u].kingdom !== 'wild' && canLive(u, null, ['land', 'severeCold']))`);
  const warmOnly = run(`Object.keys(UNITS).find((u) => UNITS[u].chapter === 6 && UNITS[u].kingdom !== 'wild' && UNITS[u].tol.includes('land') && !UNITS[u].tol.includes('severeCold'))`);
  ok(ant && water && both && land && ice && warmOnly, `${tag}: no test creatures (${J({ ant, water, both, land, ice, warmOnly })})`);
  // (the Shelf's guards: the sea ones die when it dries, those that live on land too — the Sea Dwellers' walruses — stay)
  const antGuards = run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) === 'antarctica').map((n) => n.id)`), shelfGuards = run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) === 'shelf6' && !n.army.every((s) => canLive(s, ['land']))).map((n) => n.id)`);
  const shelfStay = run(`G.neutrals.filter((n) => biomeAt(n.x, n.y) === 'shelf6' && n.army.every((s) => canLive(s, ['land']))).map((n) => n.id)`);
  ok(antGuards.length >= 2 && shelfGuards.length + shelfStay.length >= 2, `${tag}: no guards on Antarctica or the Shelf to test (${J({ antGuards, shelfGuards, shelfStay })})`);
  // a land army reaches America (the Prairie) from the capital: not before the sea falls
  const reach = () => run(`(() => { const l = Object.assign(JSON.parse(JSON.stringify(G.leaders[0])), { id: 'Lt', x: capital().x, y: capital().y, army: [makeStack(${J(land[0])}, 5, ${J(land[1])})] }); const keep = G.neutrals; G.neutrals = []; const p = findPath(l, 35, 11); G.neutrals = keep; return p ? p.days : -1; })()`);
  const r0 = reach();
  ok(r0 === -1, `${tag}: a land army reaches America before the sea falls (${r0} days)`);
  run(`G.neutrals = G.neutrals.filter((n) => !n.hunter); capital().garrison = [makeStack(${J(ice)}, ${SETTLE_MIN})];
    col('sAnt', 14, 26, [makeStack(${J(ant[0])}, 10, ${J(ant[1])})]);
    var L1 = G.leaders[0]; L1.x = 15; L1.y = 26; L1.army = [makeStack(${J(ant[0])}, 10, ${J(ant[1])})];`);
  const pulse = () => run(`(() => { let r; while (!G.result) { G.stock.sugar = 9999; r = endDay(); if (r.pulse) { const p = G.pulses[G.pulses.length - 1]; return { day: G.day, k: r.pulse.k, gone: r.pulse.gone.map((n) => n.id), moved: (r.pulse.moved || []).map((m) => m.id), dried: p.dried || null }; } } return null; })()`);
  const p1 = pulse(), L = run('({ x: G.leaders[0].x, y: G.leaders[0].y })');
  ok(p1 && p1.day === P[0] + 1 && p1.k === 1 && !run('G.result'), `${tag}: pulse 1 ${J(p1)}`);
  ok(!run(`!!colonyById('sAnt')`) && antGuards.every((id) => p1.gone.includes(id)), `${tag}: the Great Cooling: the colony on Antarctica ${run(`!!colonyById('sAnt')`) ? 'lives' : 'lost'}, its guards gone ${J(p1.gone)}`);
  ok(p1.moved.includes('L1') && !run('deadAt(G.leaders[0].x, G.leaders[0].y)') && run(`passable(${L.x}, ${L.y}) && !notBreathing(G.leaders[0].army, ${L.x}, ${L.y}).length`), `${tag}: the Leader on Antarctica: moved ${J(p1.moved)} to ${J(L)}`);
  ok(J(run('condAt(12, 16)')) === J(['land', 'drought']) && J(run('condAt(36, 12)')) === J(['land', 'drought']) && run(`G.neutrals.some((n) => n.boss)`), `${tag}: after the Great Cooling the Savanna ${J(run('condAt(12, 16)'))}, the Prairie ${J(run('condAt(36, 12)'))}, the Master ${run(`G.neutrals.some((n) => n.boss)`)}`);
  // the sea falls: a water settlement on the Shelf lost, a both-realm one lives; a water army on it moves to the water
  run(`col('sShelfW', 30, 3, [makeStack(${J(water[0])}, 10, ${J(water[1])})]); col('sShelfB', 30, 6, [makeStack(${J(both[0])}, 10, ${J(both[1])})]);
    L1.x = 3; L1.y = 9; L1.army = [makeStack(${J(water[0])}, 10, ${J(water[1])})];`);
  const p2 = pulse(), L2 = run('({ x: G.leaders[0].x, y: G.leaders[0].y })');
  ok(p2 && p2.day === P[1] + 1 && p2.k === 2 && J(p2.dried) === J(['shelf6']) && J(run('condAt(3, 9)')) === J(['land']), `${tag}: pulse 2 ${J(p2)}, the Shelf ${J(run('condAt(3, 9)'))}`);
  ok(!run(`!!colonyById('sShelfW')`) && run(`!!colonyById('sShelfB')`), `${tag}: the sea falls: the water settlement on the Shelf ${run(`!!colonyById('sShelfW')`) ? 'lives' : 'lost'}, the both-realm one ${run(`!!colonyById('sShelfB')`) ? 'lives' : 'lost'}`);
  ok(shelfGuards.every((id) => p2.gone.includes(id)) && !shelfStay.some((id) => p2.gone.includes(id)), `${tag}: the Shelf's guards at the sea falling: gone ${J(p2.gone)}, the sea ones ${J(shelfGuards)}, those of land and water ${J(shelfStay)}`);
  ok(p2.moved.includes('L1') && (run(`condAt(${L2.x}, ${L2.y})`) || []).includes('water') && !run(`notBreathing(G.leaders[0].army, ${L2.x}, ${L2.y}).length`), `${tag}: the water Leader on the Shelf: moved ${J(p2.moved)} to ${J(L2)}`);
  const r1 = reach();
  ok(r1 > 0, `${tag}: a land army cannot reach America after the sea falls (${r1})`);
  ok(run(`G.neutrals.some((n) => n.boss)`), `${tag}: the Master of the Era died before the end`);
  const before = run('JSON.stringify(G)');
  // the end: the capital with SETTLE_MIN 🧊 creatures counts; settlements for K (the Rainforest, the Savanna, the sea)
  const rain = run(`find(['land'], ['land'])`), sav = run(`find(['land', 'drought'], ['land', 'drought'])`), deep = run(`find(['water', 'depth'], ['water', 'depth'])`);
  const setK = `col('sJ', 13, 21, [makeStack(${J(rain[0])}, 10, ${J(rain[1])})]); col('sV', 12, 16, [makeStack(${J(sav[0])}, 10, ${J(sav[1])})]); ${deep ? `col('sO', 25, 18, [makeStack(${J(deep[0])}, 10, ${J(deep[1])})]);` : ''}`;
  run(`${setK} while (!G.result) { G.stock.sugar = 9999; endDay(); }`);
  const W = run('G.result'), rows = run('starsOf(G.result)');
  ok(W.day === P[2] + 1 && W.passed && W.biomes.includes('lakeForest') && W.list.some((e) => e.capital && e.survives) && run('deadAt(7, 4)') && !run('passable(7, 4)'),
    `${tag}: the end with ${SETTLE_MIN} ${ice} in the capital: ${J({ day: W.day, passed: W.passed, biomes: W.biomes })}, the Amber Forest a wall ${run('deadAt(7, 4)') && !run('passable(7, 4)')}`);
  ok(!W.boss && !W.bed && W.stars < 3 && rows[2].text === 'The fossil bed found or the Master of the Era beaten' && run(`G.neutrals.some((n) => n.boss)`), `${tag}: the Master of the Era at the end: ${J({ boss: W.boss, stars: W.stars, row: rows[2].text })}`);
  run(`loadGame(JSON.parse(${J(before)})); capital().garrison = [makeStack(${J(warmOnly)}, 30)]; ${setK} while (!G.result) { G.stock.sugar = 9999; endDay(); }`);
  ok(!run('G.result').biomes.includes('lakeForest') && run('G.result').list.some((e) => e.capital && !e.survives), `${tag}: a capital of ${warmOnly} (no 🧊) counted for the Lake Forest`);
  // the Messel bed: ★★★
  run(`loadGame(JSON.parse(${J(before)})); ${setK} G.bed.dug = G.day; while (!G.result) { G.stock.sugar = 9999; endDay(); }`);
  const S = run('G.result');
  ok(S.passed && S.bed && S.stars === 3 && run(`starsOf(G.result)[2].text`) === 'The fossil bed found' && run('G.bed.card') === 'messel', `${tag}: the end with the Messel bed: ${J({ passed: S.passed, biomes: S.biomes, stars: S.stars })}`);
  // the Master beaten after the sea falls: ★★★
  const won = run(`(() => { loadGame(JSON.parse(${J(before)})); ${setK} const n = G.neutrals.find((x) => x.boss), l = G.leaders[0]; l.army = [makeStack('smilodon', 300)]; l.x = n.x - 1; l.y = n.y;
    const r = startBattle(l, n); if (!r.ok) return 'refused: ' + r.why; Cheats.winBattle(); while (!G.result) { G.stock.sugar = 9999; endDay(); } return { boss: G.result.boss, stars: G.result.stars }; })()`);
  ok(won && won.boss && won.stars === 3, `${tag}: the Master of the Era beaten: ${J(won)}`);
  say(`${tag}: the Great Cooling on day ${p1.day} (Antarctica's ${ant[0]} lost, gone ${p1.gone.join(' ')}, L1 pushed off to ${L.x},${L.y}); the sea falls on day ${p2.day} (the Shelf's ${water[0]} lost, ${both[0]} lives, gone ${p2.gone.join(' ')}, the water Leader to ${L2.x},${L2.y}, America ${r1} day(s) on foot, cut off before); ` +
    `the end ★${W.stars} with ${W.biomes.join('+')} (${SETTLE_MIN} ${ice} in the capital), without 🧊 the capital lost, with Messel ★${S.stars}, the Master beaten ★${won.stars}`);
}

// ── session 16i, the finale (spec/chapter6.md › 15.1, decision 13; sim/save.js Progress.finaleDue, markFinale, campaignDone) ──
{
  const ctx = load(), run = ctx.run;
  // chapters 1–5 starred in the progress (as a child who played them), chapter 6 not yet
  run(`Progress.put({ v: 1, chapters: Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea' }])), atlas: {} })`);
  // a chapter 6 game of the Mammals to its end: the capital with SETTLE_MIN + 2 Purgatorius (🧊) and three settlements
  const end = (opts) => run(`(() => { newGame({ kingdom: 'warm', difficulty: 'medium', chapter: 6, seed: 5 });
    var find = (c) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom === 'warm' && canLive(u, v, c)) return [u, v]; return null; };
    var col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
    capital().garrison = [makeStack('purgatorius', ${opts.lose ? 0 : 'SETTLE_MIN + 2'})]; if (!capital().garrison[0].n) capital().garrison = [];
    ${opts.lose ? '' : `const rain = find(['land']), sav = find(['land', 'drought']), deep = find(['water', 'depth']);
    if (rain) col('sJ', 13, 21, [makeStack(rain[0], 10, rain[1])]); if (sav) col('sV', 12, 16, [makeStack(sav[0], 10, sav[1])]); if (deep) col('sO', 25, 18, [makeStack(deep[0], 10, deep[1])]);`}
    ${opts.cheat ? 'G.cheated = true;' : ''} G.neutrals = G.neutrals.filter((n) => !n.hunter);
    while (!G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); G.hunterAttack = null; endDay(); }
    return { passed: G.result.passed, stars: G.result.stars, chapter: G.result.chapter, cheated: !!G.result.cheated, due: Progress.finaleDue(G.result), done: Progress.campaignDone() }; })()`);
  ok(!run('Progress.campaignDone()') && !run('Progress.get().finale'), `finale: the campaign complete before chapter 6 (${J(run('Progress.get()'))})`);
  const lost = end({ lose: true });
  ok(lost.chapter === 6 && !lost.passed && !lost.due && !lost.done, `finale: a lost chapter 6 makes it due or the campaign complete: ${J(lost)}`);
  const won = end({});
  ok(won.chapter === 6 && won.passed && won.stars >= 1 && won.due && won.done, `finale: chapter 6 passed with ★ does not make the finale due and the campaign complete: ${J(won)}`);
  ok(run('Progress.markFinale(G.result)') && run('Progress.get().finale') === true && !run('Progress.finaleDue(G.result)'), 'finale: shown once, it is still due');
  const again = end({});
  ok(again.passed && !again.due && again.done && run('Progress.get().finale') === true, `finale: a replay of chapter 6 passed again makes it due (or the record dropped the mark): ${J(again)}`);
  const cheat = end({ cheat: true });
  ok(cheat.passed && cheat.cheated && cheat.due && !run('Progress.markFinale(G.result)'), `finale: a cheated pass does not show it, or marks it: ${J(cheat)}`);
  run(`newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 5, seed: 5 })`);
  ok(!run(`Progress.finaleDue({ passed: true, stars: 3, chapter: 5 })`), 'finale: a passed chapter 5 makes it due');
  // a fresh progress: due again only for a first pass
  run(`Progress.put({ v: 1, chapters: {}, atlas: {} })`);
  ok(run(`Progress.finaleDue({ passed: true, stars: 1, chapter: 6 })`) && !run('Progress.campaignDone()'), 'finale: a fresh progress does not make a chapter 6 pass due, or calls the campaign complete');
  say(`finale: chapter 6 lost — not due; passed ★${won.stars} — due, the campaign complete; marked, a replay passed ★${again.stars} — not due; a cheated pass — due every time, never marked; chapter 5 — never`);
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
