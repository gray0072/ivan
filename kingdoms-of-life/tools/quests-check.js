#!/usr/bin/env node
'use strict';

// Kingdoms of Life — the mentor's quest of the week and the question of the week (session 9d, sim/quests.js,
// data/quests.js), headless. It checks:
//   1. the questions: at least 15; each one's Atlas card exists; three different answers; every text (the question, the
//      answers, the quest kinds' texts) has its Russian and Swedish; the cards cover the four school areas (chemistry:
//      atoms and molecules, biology: creatures and life's laws, evolution, Earth history: the catastrophe and fossils);
//   2. never a quest that cannot be done: the decent bot (tools/bot.js) plays each kingdom on Easy, Medium and Hard on a
//      few seeds; at each quest offered the game is copied and a doer tries to do just that quest within its week (it
//      builds, hires, assembles, evolves on the spot; walks to the source, Marine Snow, guard or site and fights the
//      guard with the quick battle; founds the settlement with the default settlers) — a quest the doer cannot finish
//      in 7 days fails;
//   3. a quest is offered on most weeks (a week with none is printed);
//   4. the question of the week is always about an open card, and its answers are fixed for the game;
//   5. (session 11f, --ch2 or the whole run) chapter 2: its quest kinds (cross a ford, found a colony on land,
//      air-breathers in the capital's garrison, Humus) and those of chapter 1 — a simple player of chapter 2 (the
//      bot of chapter 2 comes in session 11g: it builds, evolves, hires, hatches the second Leader, walks each Leader
//      to the nearest find or sure win of its realm and founds colonies) plays 6 weeks of each kingdom and difficulty;
//      at each quest offered (and each of the four new kinds it could be offered that week) the doer must finish it
//      within its week, as in 2; the land colony and the air-breathers at home also in a set scene for each kingdom;
//      at least 15 questions about the cards of chapter 2.
//   6. (session 12f, --ch3 or the whole run) chapter 3: its quest kinds (bury carbon in a Peat Bog, fly over the river,
//      grow forest, creatures of dry land in the capital's garrison) and the older ones — the simple player of 5 plays 6
//      weeks of each of the four kingdoms and difficulty; at each quest offered (and each of the four new kinds it could be
//      offered that week) the doer finishes it within its week (the forest: by the next week's start, when it grows);
//      the creatures of dry land, the Peat Bog and the flight also in a set scene; at least 15 questions about the cards
//      of chapter 3.
//   7. (session 13f, --ch4 or the whole run) chapter 4: its quest kinds (drink at a waterhole, raise a town far from the
//      rift, the Cycad Garden) and the older ones — the simple player of 5 plays 6 weeks of each of the five kingdoms and
//      difficulty; at each quest offered (and each of the three new kinds it could be offered that week) the doer
//      finishes it within its week; the drink, the town and the Cycad Garden also in a set scene; at least 15 questions
//      about the cards of chapter 4.
//   8. (session 14f, --ch5 or the whole run) chapter 5: its quest kinds (creatures that live in the dark in the capital's
//      garrison, cross to Gondwana before the sea rises, the fossil with feathers) and the older ones — the simple player
//      of 5 plays 6 weeks of each of the five kingdoms and difficulty; at each quest offered (and each of the three new
//      kinds it could be offered that week) the doer finishes it within its week; the three new kinds also in a set
//      scene; at least 15 questions about the cards of chapter 5.
//   9. (session 16f, --ch6 or the whole run) chapter 6: its quest kinds (creatures that stand 🧊 in the capital's garrison,
//      the warm creatures fed WARM_FED_NIGHTS nights in a row, the walk to America over the land bridge, the Messel
//      fossil bed) and the older ones — the simple player of 5 plays 6 weeks of each of the six kingdoms and difficulty;
//      at each quest offered (and each of the four new kinds it could be offered that week) the doer finishes it within
//      its week; the four new kinds also in a set scene; at least 15 questions about the cards of chapter 6.
// Prints "FAIL …" for each failure and the count of offers by kind; exits 1 on a failure.
//
//   node kingdoms-of-life/tools/quests-check.js [--seeds N] [--log] [--only arthropods:easy] [--ch1 | --ch2 | --ch3 | --ch4 | --ch5 | --ch6]

const load = require('./sim-load');
const { botGame } = require('./bot');

const arg = (name, def) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : def; };
const SEEDS = +arg('--seeds', 2), LOG = process.argv.includes('--log'), ONLY = arg('--only', null);
const only = ['--ch1', '--ch2', '--ch3', '--ch4', '--ch5', '--ch6'].find((a) => process.argv.includes(a));
const CH1 = !only || only === '--ch1', CH2 = !only || only === '--ch2', CH3 = !only || only === '--ch3', CH4 = !only || only === '--ch4', CH5 = !only || only === '--ch5', CH6 = !only || only === '--ch6';
let failures = 0;
const fail = (m) => { failures++; console.log('FAIL ' + m); };

// ── 1. the data ──
{
  const ctx = load();
  const RU = ctx.run('TEXT_RU'), SV = ctx.run('TEXT_SV'), QUIZ = ctx.run('QUIZ'), ATLAS = ctx.run('ATLAS'), KINDS = ctx.run('QUEST_KINDS');
  const ids = Object.keys(QUIZ);
  if (ids.length < 15) fail('only ' + ids.length + ' questions (at least 15)');
  const texts = Object.values(KINDS).map((k) => k.text);
  const areas = { chemistry: 0, biology: 0, evolution: 0, earth: 0 };
  for (const id of ids) {
    const Q = QUIZ[id];
    if (!ATLAS[Q.card]) fail('question ' + id + ': no Atlas card ' + Q.card);
    const all = [Q.right].concat(Q.wrong);
    if (Q.wrong.length !== 2 || new Set(all).size !== 3) fail('question ' + id + ': needs one right and two different wrong answers');
    texts.push(Q.q, ...all);
    const c = Q.card;
    if (/^[am]:/.test(c) || c === 'acidsBases') areas.chemistry++;
    else if (/^(mutations|adaptation)$/.test(c)) areas.evolution++;
    else if (/^(glaciation|fossil|tides)/.test(c)) areas.earth++;
    else areas.biology++;
  }
  for (const t of texts) {
    if (!(t in RU)) fail('no Russian for "' + t + '"');
    if (!(t in SV)) fail('no Swedish for "' + t + '"');
  }
  for (const a in areas) if (!areas[a]) fail('no question on ' + a);
  // session 11f: chapter 2's cards have questions of their own (at least 15), each about a card of chapter 2
  const ch2q = ids.filter((id) => ATLAS[QUIZ[id].card] && ATLAS[QUIZ[id].card].chapter === 2);
  if (ch2q.length < 15) fail('only ' + ch2q.length + ' questions about the cards of chapter 2 (at least 15)');
  for (const k in KINDS) if (KINDS[k].ch2 && !ctx.run('QUEST_ORDER_CH2').includes(k)) fail('the quest kind ' + k + ' is not in QUEST_ORDER_CH2');
  console.log('questions of chapter 2: ' + ch2q.length);
  // session 12f: and chapter 3's
  const ch3q = ids.filter((id) => ATLAS[QUIZ[id].card] && ATLAS[QUIZ[id].card].chapter === 3);
  if (ch3q.length < 15) fail('only ' + ch3q.length + ' questions about the cards of chapter 3 (at least 15)');
  for (const k in KINDS) if (KINDS[k].ch3 && !ctx.run('QUEST_ORDER_CH3').includes(k)) fail('the quest kind ' + k + ' is not in QUEST_ORDER_CH3');
  console.log('questions of chapter 3: ' + ch3q.length);
  // session 13f: and chapter 4's
  const ch4q = ids.filter((id) => ATLAS[QUIZ[id].card] && ATLAS[QUIZ[id].card].chapter === 4);
  if (ch4q.length < 15) fail('only ' + ch4q.length + ' questions about the cards of chapter 4 (at least 15)');
  for (const k in KINDS) if (KINDS[k].ch4 && !ctx.run('QUEST_ORDER_CH4').includes(k)) fail('the quest kind ' + k + ' is not in QUEST_ORDER_CH4');
  console.log('questions of chapter 4: ' + ch4q.length);
  // session 14f: chapter 5
  const ch5q = ids.filter((id) => ATLAS[QUIZ[id].card] && ATLAS[QUIZ[id].card].chapter === 5);
  if (ch5q.length < 15) fail('only ' + ch5q.length + ' questions about the cards of chapter 5 (at least 15)');
  for (const k in KINDS) if (KINDS[k].ch5 && !ctx.run('QUEST_ORDER_CH5').includes(k)) fail('the quest kind ' + k + ' is not in QUEST_ORDER_CH5');
  console.log('questions of chapter 5: ' + ch5q.length);
  // session 16f: chapter 6
  const ch6q = ids.filter((id) => ATLAS[QUIZ[id].card] && ATLAS[QUIZ[id].card].chapter === 6);
  if (ch6q.length < 15) fail('only ' + ch6q.length + ' questions about the cards of chapter 6 (at least 15)');
  for (const k in KINDS) if (KINDS[k].ch6 && !ctx.run('QUEST_ORDER_CH6').includes(k)) fail('the quest kind ' + k + ' is not in QUEST_ORDER_CH6');
  console.log('questions of chapter 6: ' + ch6q.length);
  console.log('questions: ' + ids.length + ' (' + Object.keys(areas).map((a) => a + ' ' + areas[a]).join(', ') + ')');
}

// ── 2–4. the quests in the decent bot's games ──
// the doer: tries to do the quest q of the copied game in its week → true when done
function questDo() {
  const q = G.quest, col = capital();
  // (session 13f: a Leader standing on the place is 0 days from it)
  const daysTo = (l, x, y) => (l.x === x && l.y === y ? 0 : (findPath(l, x, y) || { days: 99 }).days);
  const leaderFor = (x, y) => G.leaders.slice().sort((a, b) => daysTo(a, x, y) - daysTo(b, x, y))[0];
  const endWeek = G.day + 6;
  let why = '';
  // next to a neutral (or the guard of the object) at (x, y) counts as there: a battle starts from the next tile
  const near = (x, y, l) => { const n = neutralAt(x, y) || guardOf(objectAt(x, y)); return !!n && Math.max(Math.abs(l.x - n.x), Math.abs(l.y - n.y)) <= 1; };
  const walk = (x, y, l) => {
    while (G.day <= endWeek && !G.result) {
      if ((l.x === x && l.y === y) || near(x, y, l)) return true;
      if (!planPath(l, x, y)) return false;
      for (let i = 0; i < 60 && l.plan; i++) { const r = moveStep(l); if (!r.ok || near(x, y, l) || (l.x === x && l.y === y)) break; }
      if ((l.x === x && l.y === y) || near(x, y, l)) return true;
      if (!endDay()) break;
    }
    return false;
  };
  // a guard much weaker than the army swims away (the card's Let them go), else the quick battle
  const fight = (l, n) => { if (fleesFrom(n, l)) letFlee(n); else if (startBattle(l, n).ok) quickResolve(); };
  if (q.kind === 'build') { for (const k in BUILDINGS) if (canBuild(col, k).ok) { build(col, k); break; } }
  if (q.kind === 'hire') {
    let best = 0;
    for (let t = 1; t <= 5; t++) if (canHire(col, t, 1, null).ok && (!best || maxHire(col, t, null) > maxHire(col, best, null))) best = t;
    hire(col, best, q.n, null);
  }
  if (q.kind === 'assemble') { const id = G.bp.known.find((m) => canAssemble(m).ok); assemble(id, asmSolve(id), selLeader()); }
  if (q.kind === 'evolve') { outer: for (let t = 1; t <= 5; t++) for (const k of EVO_KINDS) if (canEvolve(t, k).ok) { evolve(t, k); break outer; } }
  if (q.kind === 'snow') {
    for (let i = 0; i < q.n && !q.done; i++) {
      const s = G.objects.filter((o) => o.t === 'snow').sort((a, b) => questDays(a.x, a.y) - questDays(b.x, b.y))[0];
      if (!s) break;
      if (!walk(s.x, s.y, leaderFor(s.x, s.y))) why = 'snow at ' + s.x + ',' + s.y + ' not reached by day ' + G.day + ' (' + questDays(s.x, s.y) + ' days)';
    }
  }
  if (q.kind === 'capture') { const o = G.objects.find((x) => x.id === q.target); walk(o.x, o.y, leaderFor(o.x, o.y)); }
  if (q.kind === 'guard') {
    const n = G.neutrals.find((x) => x.id === q.target);
    // (session 13f: the nearest Leader that is sure to win it, as the quest was offered for)
    const sure = G.leaders.filter((x) => { const e = battleEstimate(x, n); return e.wins === e.runs; }), l = sure.length ? sure.sort((a, b) => daysTo(a, n.x, n.y) - daysTo(b, n.x, n.y))[0] : leaderFor(n.x, n.y);
    if (walk(n.x, n.y, l)) { const e = battleEstimate(l, n); fight(l, n); if (G.neutrals.includes(n)) why = 'the battle with ' + n.id + ' on day ' + G.day + ' was not won (estimate ' + e.wins + '/' + e.runs + ', ' + G.weather + ' ' + (typeof weatherNow === 'function' ? weatherNow() : '') + ', drink ' + (typeof drinkLeft === 'function' ? drinkLeft(l) : '') + ')'; }
    else why = n.id + ' at ' + n.x + ',' + n.y + ' not reached by day ' + G.day + ' (the Leader at ' + l.x + ',' + l.y + ', in the zone of ' + ((zoneAt(l.x, l.y) || {}).id || 'none') + ')';
  }
  // session 11f: the kinds of chapter 2
  if (q.kind === 'humus') {
    for (let i = 0; i < q.n && !q.done; i++) {
      const s = G.objects.filter((o) => o.t === 'humus').sort((a, b) => questDays(a.x, a.y) - questDays(b.x, b.y))[0];
      if (!s) break;
      const hl = leaderFor(s.x, s.y);
      if (!walk(s.x, s.y, hl)) why = 'humus at ' + s.x + ',' + s.y + ' not reached by day ' + G.day + ' (' + hl.id + ' at ' + hl.x + ',' + hl.y + ', ' + (findPath(hl, s.x, s.y) ? 'a path' : 'no path') + ', zone ' + ((zoneAt(hl.x, hl.y) || {}).id || 'none') + '; ' + G.leaders.map((x) => x.id + '@' + x.x + ',' + x.y + ' ' + x.army.map((st) => st.n + st.u).join('+') + ' path ' + !!findPath(x, s.x, s.y)).join('; ') + ', biome ' + biomeAt(s.x, s.y) + ' ' + JSON.stringify(condAt(s.x, s.y)) + ')';
    }
  }
  if (q.kind === 'ford') {
    const f = fordList().sort((a, b) => questDays(a.x, a.y) - questDays(b.x, b.y))[0];
    if (!walk(f.x, f.y, leaderFor(f.x, f.y))) why = 'the ford at ' + f.x + ',' + f.y + ' not reached by day ' + G.day;
  }
  if (q.kind === 'airHome') {
    // the Leaders' air-breathers come home and stay; the Nests' air-breathers are hired into the garrison
    for (let t = 1; t <= 5; t++) if (col.b['nest' + t]) for (const x of nestUnits(t)) if (airBreathes({ u: x.u, v: x.v, n: 1 })) { const n = maxHire(col, t, x.v); if (n > 0) hire(col, t, n, x.v, 'garrison'); }
    for (const l of G.leaders) {
      if (q.done || !l.army.some(airBreathes)) continue;
      if (walk(col.x, col.y, l)) for (let i = l.army.length - 1; i >= 0; i--) if (airBreathes(l.army[i]) && (l.army.length > 1 || G.leaders.length > 1)) transfer(col, l, 'toGarrison', i);
    }
    if (!q.done) { endDay(); airHomeCheck(); }
    why = 'air-breathers at home ' + airHomeCount() + ' of ' + q.n;
  }
  // session 12f: the kinds of chapter 3
  if (q.kind === 'dryHome') {
    for (let t = 1; t <= 5; t++) if (col.b['nest' + t]) for (const x of nestUnits(t)) if (dryLives({ u: x.u, v: x.v, n: 1 })) { const n = maxHire(col, t, x.v); if (n > 0) hire(col, t, n, x.v, 'garrison'); }
    for (const l of G.leaders) {
      if (q.done || !l.army.some(dryLives)) continue;
      if (walk(col.x, col.y, l)) for (let i = l.army.length - 1; i >= 0; i--) if (dryLives(l.army[i]) && (l.army.length > 1 || G.leaders.length > 1)) transfer(col, l, 'toGarrison', i);
    }
    if (!q.done) { endDay(); dryHomeCheck(); }
    why = 'creatures of dry land at home ' + dryHomeCount() + ' of ' + q.n;
  }
  if (q.kind === 'peat') {
    if (!G.colonies.some((c) => bogWant(c) > 0)) build(col, 'peatBog');
    while (!q.done && G.day <= endWeek && !G.result) { G.stock.C = Math.max(G.stock.C, 0); if (!endDay()) break; }
    why = 'buried ' + Math.floor((G.buried || 0) - (q.base || 0)) + ' of ' + q.n + ' C by day ' + G.day;
  }
  if (q.kind === 'fly') {
    // the nearest tile whose way crosses a river tile, walked by the flying army
    const l = G.leaders.find((x) => armyFlies(x.army));
    let best = null;
    for (let y = Math.max(0, l.y - 8); y <= Math.min(G.map.h - 1, l.y + 8); y++) for (let x = Math.max(0, l.x - 8); x <= Math.min(G.map.w - 1, l.x + 8); x++) {
      const p = findPath(l, x, y);
      if (p && p.steps.some((st) => riverTile(st.x, st.y)) && (!best || p.days < best.d)) best = { x, y, d: p.days };
    }
    if (best) walk(best.x, best.y, l);
    why = best ? 'over the river to ' + best.x + ',' + best.y + ' by day ' + G.day : 'no way over a river';
  }
  if (q.kind === 'forest') {
    // one more colony, then the week turns: the forest grows round each
    const keep = G.quest;
    G.quest = Object.assign({}, q, { kind: 'settle' });
    const r = questDo();
    G.quest = keep;
    while (G.quest === q && !G.result) if (!endDay()) break;
    why = 'grown ' + q.have + ' of ' + q.n + ' (' + r.why + ')';
  }
  // session 13f: the kinds of chapter 4
  if (q.kind === 'drink') {
    // (the Leaders walk side by side, day by day; a Leader that drank steps off the waterhole: two Leaders never stand on
    // one tile)
    const drank = new Set(), plan = drinkPlan();
    GameEvents.on('drank', ({ leader }) => drank.add(leader));
    while (!q.done && G.day <= endWeek && !G.result) {
      for (const { l, o } of plan) {
        if (drank.has(l) || q.done || !planPath(l, o.x, o.y)) continue;
        for (let i = 0; i < 60 && l.plan; i++) { const r = moveStep(l); if (!r.ok) break; }
      }
      if (q.done || !endDay()) break;
    }
    why = 'drunk ' + q.have + ' of ' + q.n + ' by day ' + G.day + ' [' + G.leaders.map((x) => x.id + '@' + x.x + ',' + x.y + ' mp ' + x.mp + ' ' + x.army.map((st) => st.n + st.u).join('+') + (drank.has(x) ? ' drank' : '') + ' canDrink ' + canDrink(x)).join('; ') + ']';
  }
  // session 14f: the kinds of chapter 5
  if (q.kind === 'darkHome') {
    for (let t = 1; t <= 5; t++) if (col.b['nest' + t]) for (const x of nestUnits(t)) if (darkLives({ u: x.u, v: x.v, n: 1 })) { const n = maxHire(col, t, x.v); if (n > 0) hire(col, t, n, x.v, 'garrison'); }
    for (const l of G.leaders) {
      if (q.done || !l.army.some(darkLives)) continue;
      if (walk(col.x, col.y, l)) for (let i = l.army.length - 1; i >= 0; i--) if (darkLives(l.army[i]) && (l.army.length > 1 || G.leaders.length > 1)) transfer(col, l, 'toGarrison', i);
    }
    if (!q.done) { endDay(); darkHomeCheck(); }
    why = 'creatures of the dark at home ' + darkHomeCount() + ' of ' + q.n;
  }
  if (q.kind === 'cross') {
    const c = crossTarget();
    if (c) walk(c.x, c.y, c.l);
    why = c ? 'to the Gondwana Plain at ' + c.x + ',' + c.y + ' by day ' + G.day + ' (' + c.l.id + ' at ' + c.l.x + ',' + c.l.y + ')' : 'no tile of the plain in reach';
  }
  if (q.kind === 'feather') {
    const o = G.objects.find((x) => x.id === q.target);
    if (o) walk(o.x, o.y, leaderFor(o.x, o.y));
    why = o ? 'the fossil at ' + o.x + ',' + o.y + ' by day ' + G.day : 'no fossil';
  }
  // session 16f: the kinds of chapter 6
  if (q.kind === 'iceReady') {
    for (let t = 1; t <= 5; t++) if (col.b['nest' + t]) for (const x of nestUnits(t)) if (iceLives({ u: x.u, v: x.v, n: 1 })) { const n = maxHire(col, t, x.v); if (n > 0) hire(col, t, n, x.v, 'garrison'); }
    for (const l of G.leaders) {
      if (q.done || !l.army.some(iceLives)) continue;
      if (walk(col.x, col.y, l)) for (let i = l.army.length - 1; i >= 0; i--) if (iceLives(l.army[i]) && (l.army.length > 1 || G.leaders.length > 1)) transfer(col, l, 'toGarrison', i);
    }
    if (!q.done) { endDay(); iceReadyCheck(); }
    why = 'creatures that stand hard frost at home ' + iceHomeCount() + ' of ' + q.n;
  }
  if (q.kind === 'warmFed') {
    // the nights go by: the Sugar there when it was offered feeds them
    while (!q.done && G.day <= endWeek && !G.result) if (!endDay()) break;
    why = 'fed ' + q.have + ' of ' + q.n + ' nights by day ' + G.day + ' (Sugar ' + Math.floor(G.stock.sugar) + ', food ' + warmNow().food + ')';
  }
  if (q.kind === 'bridge') {
    const c = bridgeTarget();
    if (c) walk(c.x, c.y, c.l);
    why = c ? 'to the Prairie at ' + c.x + ',' + c.y + ' by day ' + G.day + ' (' + c.l.id + ' at ' + c.l.x + ',' + c.l.y + ')' : 'no tile of the Prairie in reach';
  }
  if (q.kind === 'messel') {
    const o = bedObject(), l = o && leaderFor(o.x, o.y);
    if (o && walk(o.x, o.y, l)) { if (l.mp < 1) endDay(); dig(l); }
    why = o ? 'the bed at ' + o.x + ',' + o.y + ' by day ' + G.day + (l ? ' (' + l.id + ' at ' + l.x + ',' + l.y + ')' : '') : 'no bed';
  }
  // (session 14g: the drift raft — the Leader the quest was offered for walks onto it and drifts)
  if (q.kind === 'raft') {
    const t = raftTarget(), o = G.objects.find((x) => x.id === q.target), l = t ? t.l : o && leaderFor(o.x, o.y);
    if (o) walk(o.x, o.y, l);
    why = o ? 'the raft ' + o.id + ' at ' + o.x + ',' + o.y + ' by day ' + G.day + ' (' + l.id + ' at ' + l.x + ',' + l.y + ')' : 'no raft';
  }
  if (q.kind === 'town' || q.kind === 'cycad') {
    const c = colonyById(q.col), key = q.kind === 'town' ? 'townHall' : 'meadow';
    const r = c ? build(c, key) : { ok: false, why: 'no colony' };
    why = key + ' in ' + q.col + ': ' + (r.ok ? 'built' : r.why);
  }
  if (q.kind === 'settle' || q.kind === 'landColony') {
    // the nearest site the quest's rule (sim/quests.js QUEST_TRY.settle) accepts
    const ok = G.objects.filter((o) => o.t === 'site').map((o) => ({ o, d: questDays(o.x, o.y) })).sort((a, b) => a.d - b.d)
      .map((e) => e.o).filter((o) => { const keep = G.objects; G.objects = [o]; const r = QUEST_TRY[q.kind](); G.objects = keep; return r; });
    // (session 13f: the nearest Leader with creatures that can live there)
    // (session 14f: a Leader with enough settlers first — in chapter 5 a second Leader with two creatures may stand nearer)
    const o = ok[0], liveN = (x) => x.army.filter((st) => st.n > 0 && canLive(st, condAt(o.x, o.y))).reduce((a, st) => a + st.n, 0);
    const fitL = G.leaders.filter((x) => liveN(x) > 0).sort((a, b) => (liveN(b) > SETTLE_MIN) - (liveN(a) > SETTLE_MIN) || daysTo(a, o.x, o.y) - daysTo(b, o.x, o.y));
    const l = fitL[0] || leaderFor(o.x, o.y);
    const g = guardOf(o);
    why = 'site ' + o.id + ' ' + questDays(o.x, o.y) + ' days' + (g ? ', guard ' + g.id : '') + ', day ' + G.day + '; ';
    if (g && walk(g.x, g.y, l)) { fight(l, g); why += 'fought: ' + (G.neutrals.includes(g) ? 'lost' : 'won') + '; '; }
    if (!walk(o.x, o.y, l)) why += 'no way to the site at ' + o.x + ',' + o.y + ' (' + (findPath(l, o.x, o.y) ? 'a path' : 'no path') + ', day ' + G.day + ')';
    else {
      // the default settlers, or (all could stay) every stack but one creature of the biggest, as the settlement window allows
      let r = settle(l);
      if (!r.ok) {
        const live = l.army.map((s, i) => i).filter((i) => canLive(l.army[i], condAt(l.x, l.y)));
        const big = live.slice().sort((a, b) => l.army[b].n - l.army[a].n)[0];
        if (live.length) r = settle(l, live.map((i) => (i === big ? { i, n: l.army[i].n - 1 } : i)));
      }
      why += 'settle on day ' + G.day + ': ' + (r.ok ? 'ok' : r.why) + ' ' + JSON.stringify(r.params);
    }
  }
  return { done: q.done, day: G.day, week: q.week, why, q };
}

const offers = {}, noQuest = [];
for (const kingdom of ['arthropods', 'sea', 'micro']) for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= SEEDS; seed++) {
  if (ONLY && ONLY !== kingdom + ':' + difficulty || !CH1) continue;
  const ctx = load();
  ctx.run(`newGame({ kingdom: '${kingdom}', difficulty: '${difficulty}', seed: ${seed} });
    globalThis.QSNAP = []; globalThis.QWEEKS = [];
    GameEvents.on('weekStart', (o) => { if (o.week >= 2 && !G.result) QWEEKS.push({ week: o.week, quest: !!G.quest, quiz: G.quiz ? G.quiz.id : null,
      quizOpen: G.quiz ? !!G.atlas[QUIZ[G.quiz.id].card] : true }); });
    GameEvents.on('questOffered', () => QSNAP.push(JSON.stringify(G)));`);
  ctx.run('(' + botGame.toString() + ')(' + JSON.stringify({ profile: 'decent' }) + ')');
  const weeks = ctx.run('QWEEKS'), snaps = ctx.run('QSNAP.length');
  for (const w of weeks) {
    if (!w.quest) noQuest.push(kingdom + ':' + difficulty + ':' + seed + ' week ' + w.week);
    if (!w.quizOpen) fail(kingdom + ':' + difficulty + ':' + seed + ' week ' + w.week + ': the question ' + w.quiz + ' is about a closed card');
  }
  for (let i = 0; i < snaps; i++) {
    const r = ctx.run(`(() => { loadGame(JSON.parse(QSNAP[${i}])); return (${questDo.toString()})(); })()`);
    const q = r.q, name = kingdom + ':' + difficulty + ':' + seed + ' week ' + r.week + ' "' + q.kind + (q.name ? ' ' + q.name : '') + ' ×' + q.n + '"';
    offers[q.kind] = offers[q.kind] || { n: 0, done: 0 };
    offers[q.kind].n++;
    if (r.done) offers[q.kind].done++; else fail(name + ': the doer could not finish it in its week (' + q.have + '/' + q.n + ') ' + r.why);
    if (LOG) console.log(name + (r.done ? ' done by day ' + r.day : ' NOT done'));
  }
}
// ── 5. chapter 2 (session 11f): a simple player of chapter 2 makes the weeks, the doer finishes each quest ──
function ch2Player(opt) {
  const cap = capital();
  const sure = (l, n) => { const e = battleEstimate(l, n); return e.wins === e.runs; };
  for (let day = 1; day <= opt.days && !G.result; day++) {
    for (const k of ['incubator', 'genes', 'nest3', 'centre', 'meadow', 'nest4', 'garden', 'protein']) if (canBuild(cap, k).ok) { build(cap, k); break; }
    for (let t = 1; t <= 5; t++) for (const k of EVO_KINDS) if (canEvolve(t, k).ok) evolve(t, k);
    if (G.leaders.length < 2 && canHireLeader(cap).ok) hireLeader(cap);
    for (let t = 1; t <= 5; t++) if (cap.b['nest' + t]) { const n = maxHire(cap, t); if (n > 1) hire(cap, t, Math.ceil(n / 2)); }
    for (const l of G.leaders) {
      // at home the Leader takes the garrison's creatures of its own realm (a Leader with no army takes the land ones)
      // (the first Leader is the sea's, the second the land's: one army of each realm)
      if (l.x === cap.x && l.y === cap.y) for (let i = cap.garrison.length - 1; i >= 0; i--) {
        const s = cap.garrison[i], land = canLive(s, ['land']);
        if ((G.leaders.indexOf(l) === 1) === land && armyRealms(l.army.concat([s])).length) transfer(cap, l, 'toArmy', i);
      }
      // a free site under the Leader: found a colony when enough of the army can live there
      const site = siteAt(l.x, l.y);
      if (site && !colonyAt(l.x, l.y)) {
        const live = l.army.map((s, i) => i).filter((i) => canLive(l.army[i], condAt(l.x, l.y)) && canLive(l.army[i], condAfter(biomeAt(l.x, l.y))));
        const big = live.slice().sort((a, b) => l.army[b].n - l.army[a].n)[0];
        if (live.reduce((a, i) => a + l.army[i].n, 0) > SETTLE_MIN) settle(l, live.map((i) => (i === big ? { i, n: l.army[i].n - 1 } : i)));
      }
      // the nearest find (a source, a blueprint, Marine Snow, Humus, a fossil, a free site) or a sure win, by days
      let best = null;
      for (const o of G.objects) {
        const want = (o.t === 'source' && o.owner !== 'player') || ['blueprint', 'snow', 'humus', 'fossil'].includes(o.t) || (o.t === 'site' && !colonyAt(o.x, o.y));
        if (!want || (o.x === l.x && o.y === l.y)) continue;
        const g = guardOf(o);
        if (g && !sure(l, g)) continue;
        const to = g || o, p = findPath(l, to.x, to.y);
        if (p && (!best || p.days < best.d)) best = { to, d: p.days, g };
      }
      if (!best || !planPath(l, best.to.x, best.to.y)) continue;
      for (let i = 0; i < 60 && l.plan; i++) {
        const r = moveStep(l);
        if (!r.ok) break;
        const n = fightZone(l);   // (notes 2 · map)
        if (n) { if (fleesFrom(n, l)) letFlee(n); else if (sure(l, n) && canFight(l, n).ok) { startBattle(l, n); quickResolve(); } break; }
      }
    }
    endDay();
  }
}
if (CH2) for (const kingdom of ['arthropods', 'sea', 'micro']) for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= SEEDS; seed++) {
  if (ONLY && ONLY !== kingdom + ':' + difficulty) continue;
  const ctx = load();
  ctx.run(`newGame({ kingdom: '${kingdom}', difficulty: '${difficulty}', seed: ${seed}, chapter: 2 });
    globalThis.QSNAP = []; globalThis.QWEEKS = [];
    GameEvents.on('weekStart', (o) => { if (o.week >= 2 && !G.result) QWEEKS.push({ week: o.week, quest: !!G.quest, quiz: G.quiz ? G.quiz.id : null,
      quizOpen: G.quiz ? !!G.atlas[QUIZ[G.quiz.id].card] : true }); });
    GameEvents.on('questOffered', () => QSNAP.push(JSON.stringify(G)));
    // every week also the four kinds of chapter 2 that could be offered now, each tried as if it were the quest
    GameEvents.on('weekStart', (o) => { if (o.week < 2 || G.result || daysLeft() < 2) return; const keep = G.quest;
      for (const kind of ['ford', 'landColony', 'airHome', 'humus']) { if (G.quest && G.quest.kind === kind) continue; const q = QUEST_TRY[kind]();
        if (q) { G.quest = Object.assign({ week: o.week, kind, target: null, name: null, have: 0, done: false, reward: questReward(kind) }, q); QSNAP.push(JSON.stringify(G)); } }
      G.quest = keep; });`);
  ctx.run('(' + ch2Player.toString() + ')({ days: 42 })');
  const weeks = ctx.run('QWEEKS'), snaps = ctx.run('QSNAP.length');
  for (const w of weeks) {
    if (!w.quest) noQuest.push('ch2 ' + kingdom + ':' + difficulty + ':' + seed + ' week ' + w.week);
    if (!w.quizOpen) fail('ch2 ' + kingdom + ':' + difficulty + ':' + seed + ' week ' + w.week + ': the question ' + w.quiz + ' is about a closed card');
  }
  for (let i = 0; i < snaps; i++) {
    const r = ctx.run(`(() => { loadGame(JSON.parse(QSNAP[${i}])); return (${questDo.toString()})(); })()`);
    const q = r.q, name = 'ch2 ' + kingdom + ':' + difficulty + ':' + seed + ' week ' + r.week + ' "' + q.kind + (q.name ? ' ' + q.name : '') + ' ×' + q.n + '"';
    const key = 'ch2 ' + q.kind;
    offers[key] = offers[key] || { n: 0, done: 0 };
    offers[key].n++;
    if (r.done) offers[key].done++; else fail(name + ': the doer could not finish it in its week (' + q.have + '/' + q.n + ') ' + r.why);
    if (LOG) console.log(name + (r.done ? ' done by day ' + r.day : ' NOT done'));
  }
  console.log('  ch2 ' + kingdom + ':' + difficulty + ':' + seed + ': ' + snaps + ' quests tried, land colonies ' + ctx.run('G.colonies.filter((c) => (condAt(c.x, c.y) || []).includes("land")).length'));
}
// (chapter 2) the land kinds in a set scene, as the decent player above seldom has them: a Leader at home with 30
// millipedes (for the garrison: 20 millipedes and 12 trigonotarbids, as a Leader keeps one stack; for the colony: two tiles from the First Forest's site), no air-breathers in the garrison, the guards
// round the site gone → "Found a colony on land" and "Put 8
// air-breathers into the capital's garrison" must be offered and done in their week
if (CH2) for (const kingdom of ['arthropods', 'sea', 'micro']) {
  if (ONLY && !ONLY.startsWith(kingdom + ':')) continue;
  for (const kind of ['landColony', 'airHome']) {
    const ctx = load();
    const r = ctx.run(`(() => { newGame({ kingdom: '${kingdom}', difficulty: 'medium', seed: 1, chapter: 2 }); G.day = 8; G.stock.sugar += 40;
      const cap = capital(), l = G.leaders[0], s = objectById('siteForest1'); cap.garrison = cap.garrison.filter((x) => !airBreathes(x));
      l.x = cap.x; l.y = cap.y; l.army = '${kind}' === 'airHome' ? [makeStack('pneumodesmus', 20), makeStack('trigonotarbid', 12)] : [makeStack('pneumodesmus', 30)]; G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - s.x), Math.abs(n.y - s.y)) > 3); reveal(s.x, s.y, 4);
      // (the colony: the Leader starts on the land two tiles from the site)
      if ('${kind}' === 'landColony') { const t = [[0, 2], [2, 0], [-2, 0], [0, -2], [2, 2], [-2, 2]].map((d) => ({ x: s.x + d[0], y: s.y + d[1] })).find((t) => walkable(l, t.x, t.y) && !objectTile(t.x, t.y)); l.x = t.x; l.y = t.y; }
      const q = QUEST_TRY.${kind}(); if (!q) return { offered: false };
      G.quest = Object.assign({ week: weekOf(G.day), kind: '${kind}', target: null, name: null, have: 0, done: false, reward: questReward('${kind}') }, q);
      return Object.assign({ offered: true }, (${questDo.toString()})()); })()`);
    const key = 'ch2 ' + kind + ' (scene)';
    offers[key] = offers[key] || { n: 0, done: 0 };
    offers[key].n++;
    if (!r.offered) fail('ch2 ' + kingdom + ' scene: the quest ' + kind + ' was not offered');
    else if (r.done) offers[key].done++;
    else fail('ch2 ' + kingdom + ' scene: the quest ' + kind + ' was not done in its week (' + r.q.have + '/' + r.q.n + ') ' + r.why);
  }
}
// ── 6. chapter 3 (session 12f): the simple player of 5 makes the weeks, the doer finishes each quest ──
function ch3Try(kingdom, difficulty, seed, ch) {
  ch = ch || 3;
  const NEW = ch === 6 ? "['iceReady', 'warmFed', 'bridge', 'messel']" : ch === 5 ? "['darkHome', 'cross', 'feather', 'raft']" : ch === 4 ? "['drink', 'town', 'cycad']" : "['peat', 'fly', 'forest', 'dryHome']", tag = 'ch' + ch;
  const ctx = load();
  ctx.run(`newGame({ kingdom: '${kingdom}', difficulty: '${difficulty}', seed: ${seed}, chapter: ${ch} });
    globalThis.QSNAP = []; globalThis.QWEEKS = [];
    GameEvents.on('weekStart', (o) => { if (o.week >= 2 && !G.result) QWEEKS.push({ week: o.week, quest: !!G.quest, quiz: G.quiz ? G.quiz.id : null,
      quizOpen: G.quiz ? !!G.atlas[QUIZ[G.quiz.id].card] : true }); });
    GameEvents.on('questOffered', () => QSNAP.push(JSON.stringify(G)));
    GameEvents.on('weekStart', (o) => { if (o.week < 2 || G.result || daysLeft() < 2) return; const keep = G.quest;
      for (const kind of ${NEW}) { if (G.quest && G.quest.kind === kind) continue; const q = QUEST_TRY[kind]();
        if (q) { G.quest = Object.assign({ week: o.week, kind, target: null, name: null, have: 0, done: false, reward: questReward(kind) }, q); QSNAP.push(JSON.stringify(G)); } }
      G.quest = keep; });`);
  ctx.run('(' + ch2Player.toString() + ')({ days: 42 })');
  const weeks = ctx.run('QWEEKS'), snaps = ctx.run('QSNAP.length');
  for (const w of weeks) {
    if (!w.quest) noQuest.push(tag + ' ' + kingdom + ':' + difficulty + ':' + seed + ' week ' + w.week);
    if (!w.quizOpen) fail(tag + ' ' + kingdom + ':' + difficulty + ':' + seed + ' week ' + w.week + ': the question ' + w.quiz + ' is about a closed card');
  }
  for (let i = 0; i < snaps; i++) {
    const r = ctx.run(`(() => { loadGame(JSON.parse(QSNAP[${i}])); return (${questDo.toString()})(); })()`);
    const q = r.q, name = tag + ' ' + kingdom + ':' + difficulty + ':' + seed + ' week ' + r.week + ' "' + q.kind + (q.name ? ' ' + q.name : '') + ' ×' + q.n + '"';
    const key = tag + ' ' + q.kind;
    offers[key] = offers[key] || { n: 0, done: 0 };
    offers[key].n++;
    if (r.done) offers[key].done++; else fail(name + ': the doer could not finish it in its week (' + q.have + '/' + q.n + ') ' + r.why);
    if (LOG) console.log(name + (r.done ? ' done by day ' + r.day : ' NOT done'));
  }
  console.log('  ' + tag + ' ' + kingdom + ':' + difficulty + ':' + seed + ': ' + snaps + ' quests tried, quiz ' + ctx.run('(G.quizDone || []).length') + ', cards ' + ctx.run('Object.keys(G.atlas).filter((id) => ATLAS[id].chapter === ' + ch + ' && !ATLAS[id].unit && !ATLAS[id].biome).length'));
}
if (CH3) for (const kingdom of ['arthropods', 'sea', 'micro', 'flora']) for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= SEEDS; seed++) {
  if (ONLY && ONLY !== kingdom + ':' + difficulty) continue;
  ch3Try(kingdom, difficulty, seed);
}
// (chapter 3) the new kinds in a set scene: creatures of dry land with the Leader at home, a Peat Bog with carbon, an
// army of flyers next to the river → offered and done in their week
if (CH3) for (const [kingdom, kind, army] of [['sea', 'dryHome', "[makeStack('hylonomus', 20), makeStack('akmonistion', 5)]"], ['flora', 'dryHome', "[makeStack('medullosa', 20), makeStack('chara', 5)]"],
  ['arthropods', 'peat', "[makeStack('euproops', 20)]"], ['arthropods', 'fly', "[makeStack('stenodictya', 20)]"], ['flora', 'forest', "[makeStack('medullosa', 30)]"]]) {
  if (ONLY && !ONLY.startsWith(kingdom + ':')) continue;
  const ctx = load();
  const r = ctx.run(`(() => { newGame({ kingdom: '${kingdom}', difficulty: 'medium', seed: 1, chapter: 3 }); G.day = 8; G.stock.sugar += 40; G.stock.C += 200;
    const cap = capital(), l = G.leaders[0]; cap.garrison = cap.garrison.filter((x) => !dryLives(x)); l.army = ${army};
    if ('${kind}' === 'peat') { G.bp.known.push('coal'); G.bp.assembled.push('coal'); }
    // (the forest: the guards gone and the swamp seen, so a site is near; the quest asks for one more colony)
    if ('${kind}' === 'forest') { G.neutrals = G.neutrals.filter((n) => n.boss); for (let i = 0; i < G.map.seen.length; i++) G.map.seen[i] = 1; }
    if ('${kind}' === 'fly') { l.x = 20; l.y = 9; G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - l.x), Math.abs(n.y - l.y)) > 4); reveal(l.x, l.y, 4); } else { l.x = cap.x; l.y = cap.y; }
    const q = QUEST_TRY.${kind}(); if (!q) return { offered: false };
    G.quest = Object.assign({ week: weekOf(G.day), kind: '${kind}', target: null, name: null, have: 0, done: false, reward: questReward('${kind}') }, q);
    return Object.assign({ offered: true }, (${questDo.toString()})()); })()`);
  const key = 'ch3 ' + kind + ' (scene)';
  offers[key] = offers[key] || { n: 0, done: 0 };
  offers[key].n++;
  if (!r.offered) fail('ch3 ' + kingdom + ' scene: the quest ' + kind + ' was not offered');
  else if (r.done) offers[key].done++;
  else fail('ch3 ' + kingdom + ' scene: the quest ' + kind + ' was not done in its week (' + r.q.have + '/' + r.q.n + ') ' + r.why);
}
// ── 7. chapter 4 (session 13f): the simple player of 5 makes the weeks, the doer finishes each quest ──
if (CH4) for (const kingdom of ['reptiles', 'flora', 'arthropods', 'sea', 'micro']) for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= SEEDS; seed++) {
  if (ONLY && ONLY !== kingdom + ':' + difficulty) continue;
  ch3Try(kingdom, difficulty, seed, 4);
}
// (chapter 4) the new kinds in a set scene: the Reptiles' Leader next to a waterhole; a settlement in the desert with the
// Sugar and carbon of its Town Hall; a Meadow one level below the Cycad Garden with the wax assembled → offered and done
if (CH4) for (const kind of ['drink', 'town', 'cycad']) {
  if (ONLY && !ONLY.startsWith('reptiles:')) continue;
  const ctx = load();
  const r = ctx.run(`(() => { newGame({ kingdom: 'reptiles', difficulty: 'medium', seed: 1, chapter: 4 }); G.day = 8; G.stock.sugar += 120; G.stock.C += 400;
    const cap = capital(), l = G.leaders[0], wh = objectById('wh1');
    G.neutrals = G.neutrals.filter((n) => n.boss);
    if ('${kind}' === 'drink') { l.x = wh.x - 2; l.y = wh.y + 1; reveal(l.x, l.y, 4); }
    if ('${kind}' !== 'drink') {
      const site = objectById('siteDes1'); l.x = site.x; l.y = site.y; reveal(l.x, l.y, 3);
      const live = l.army.map((s, i) => i).filter((i) => canLive(l.army[i], condAt(l.x, l.y)));
      settle(l, live.map((i) => ({ i, n: l.army[i].n - 1 })));
      cap.b.centre = 2;
    }
    const col = G.colonies.find((c) => !c.capital);
    if ('${kind}' === 'cycad') { G.bp.known.push('wax'); G.bp.assembled.push('wax'); col.b.meadow = CYCAD_LEVEL - 1; }
    const q = QUEST_TRY.${kind}(); if (!q) return { offered: false, why: col ? JSON.stringify(canBuild(col, '${kind}' === 'town' ? 'townHall' : 'meadow')) : 'no colony' };
    G.quest = Object.assign({ week: weekOf(G.day), kind: '${kind}', target: null, name: null, have: 0, done: false, reward: questReward('${kind}') }, q);
    return Object.assign({ offered: true }, (${questDo.toString()})()); })()`);
  const key = 'ch4 ' + kind + ' (scene)';
  offers[key] = offers[key] || { n: 0, done: 0 };
  offers[key].n++;
  if (!r.offered) fail('ch4 scene: the quest ' + kind + ' was not offered ' + (r.why || ''));
  else if (r.done) offers[key].done++;
  else fail('ch4 scene: the quest ' + kind + ' was not done in its week (' + r.q.have + '/' + r.q.n + ') ' + r.why);
}
// ── 8. chapter 5 (session 14f): the simple player of 5 makes the weeks, the doer finishes each quest ──
if (CH5) for (const kingdom of ['reptiles', 'flora', 'arthropods', 'sea', 'micro']) for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= SEEDS; seed++) {
  if (ONLY && ONLY !== kingdom + ':' + difficulty) continue;
  ch3Try(kingdom, difficulty, seed, 5);
}
// (chapter 5) the new kinds in a set scene: the Reptiles' Leader at home with Oryctodromeus (the dark); the Leader on the
// Lowland two tiles from the Gondwana Plain (the crossing); the Leader beside the fossil with feathers; (session 14g) after
// the High Sea, the Leader in the Conifer Forest three tiles from the north raft
if (CH5) for (const kind of ['darkHome', 'cross', 'feather', 'raft']) {
  if (ONLY && !ONLY.startsWith('reptiles:')) continue;
  const ctx = load();
  const r = ctx.run(`(() => { newGame({ kingdom: 'reptiles', difficulty: 'medium', seed: 1, chapter: 5 }); G.day = 8; G.stock.sugar += 60;
    const cap = capital(), l = G.leaders[0];
    G.neutrals = G.neutrals.filter((n) => n.boss);
    cap.garrison = cap.garrison.filter((x) => !darkLives(x));
    if ('${kind}' === 'darkHome') { l.x = cap.x; l.y = cap.y; l.army = [makeStack('oryctodromeus', 12), makeStack('heterodontosaurus', 10)]; }
    if ('${kind}' === 'cross') { l.x = 18; l.y = 14; reveal(l.x, l.y, 5); }
    if ('${kind}' === 'feather') { const f = G.objects.find((o) => o.card === 'fossilFeather'); l.x = f.x - 2; l.y = f.y; reveal(f.x, f.y, 4); }
    if ('${kind}' === 'raft') { G.day = 31; G.pulse = 1; const r = objectById('raft1'); l.x = r.x - 3; l.y = r.y; reveal(r.x, r.y, 5); }
    const q = QUEST_TRY.${kind}(); if (!q) return { offered: false, why: JSON.stringify({ at: [l.x, l.y], biome: biomeAt(l.x, l.y) }) };
    G.quest = Object.assign({ week: weekOf(G.day), kind: '${kind}', target: null, name: null, have: 0, done: false, reward: questReward('${kind}') }, q);
    return Object.assign({ offered: true }, (${questDo.toString()})()); })()`);
  const key = 'ch5 ' + kind + ' (scene)';
  offers[key] = offers[key] || { n: 0, done: 0 };
  offers[key].n++;
  if (!r.offered) fail('ch5 scene: the quest ' + kind + ' was not offered ' + (r.why || ''));
  else if (r.done) offers[key].done++;
  else fail('ch5 scene: the quest ' + kind + ' was not done in its week (' + r.q.have + '/' + r.q.n + ') ' + r.why);
}
// ── 9. chapter 6 (session 16f): the simple player of 5 makes the weeks, the doer finishes each quest ──
if (CH6) for (const kingdom of ['warm', 'reptiles', 'flora', 'arthropods', 'sea', 'micro']) for (const difficulty of ['easy', 'medium', 'hard']) for (let seed = 1; seed <= SEEDS; seed++) {
  if (ONLY && ONLY !== kingdom + ':' + difficulty) continue;
  ch3Try(kingdom, difficulty, seed, 6);
}
// (chapter 6) the new kinds in a set scene: the Mammals' Leader at home with lemmings (🧊); the warm army with Sugar for
// the week; after the sea fell, the Leader on the dried Shelf by America; the bed marked and the Leader two tiles from it
if (CH6) for (const kind of ['iceReady', 'warmFed', 'bridge', 'messel']) {
  if (ONLY && !ONLY.startsWith('warm:')) continue;
  const ctx = load();
  const r = ctx.run(`(() => { newGame({ kingdom: 'warm', difficulty: 'medium', seed: 1, chapter: 6 }); G.day = 8; G.stock.sugar += 60;
    const cap = capital(), l = G.leaders[0];
    G.neutrals = G.neutrals.filter((n) => n.boss);
    cap.garrison = cap.garrison.filter((x) => !iceLives(x));
    if ('${kind}' === 'iceReady') { l.x = cap.x; l.y = cap.y; cap.garrison = []; l.army = [makeStack('lemming', 12), makeStack('purgatorius', 10)]; }
    if ('${kind}' === 'bridge') { G.day = 45; G.pulse = 2; const s = objectById('siteB2'); l.x = s.x; l.y = s.y; reveal(l.x, l.y, 6); }
    if ('${kind}' === 'messel') { showBed(); const b = bedObject(); l.x = b.x - 2; l.y = b.y; reveal(b.x, b.y, 3); }
    const q = QUEST_TRY.${kind}(); if (!q) return { offered: false, why: JSON.stringify({ at: [l.x, l.y], biome: biomeAt(l.x, l.y), day: G.day, pulse: G.pulse }) };
    G.quest = Object.assign({ week: weekOf(G.day), kind: '${kind}', target: null, name: null, have: 0, done: false, reward: questReward('${kind}') }, q);
    return Object.assign({ offered: true }, (${questDo.toString()})()); })()`);
  const key = 'ch6 ' + kind + ' (scene)';
  offers[key] = offers[key] || { n: 0, done: 0 };
  offers[key].n++;
  if (!r.offered) fail('ch6 scene: the quest ' + kind + ' was not offered ' + (r.why || ''));
  else if (r.done) offers[key].done++;
  else fail('ch6 scene: the quest ' + kind + ' was not done in its week (' + r.q.have + '/' + r.q.n + ') ' + r.why);
}
console.log('offers: ' + Object.keys(offers).map((k) => k + ' ' + offers[k].done + '/' + offers[k].n).join(', '));
if (noQuest.length) console.log('weeks with no quest: ' + noQuest.length + (LOG ? ' (' + noQuest.join(', ') + ')' : ''));
console.log(failures ? failures + ' failure(s)' : 'quests-check: all ok');
process.exit(failures ? 1 : 0);
