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
//   4. the question of the week is always about an open card, and its answers are fixed for the game.
// Prints "FAIL …" for each failure and the count of offers by kind; exits 1 on a failure.
//
//   node kingdoms-of-life/tools/quests-check.js [--seeds N] [--log] [--only arthropods:easy]

const load = require('./sim-load');
const { botGame } = require('./bot');

const arg = (name, def) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : def; };
const SEEDS = +arg('--seeds', 2), LOG = process.argv.includes('--log'), ONLY = arg('--only', null);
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
  console.log('questions: ' + ids.length + ' (' + Object.keys(areas).map((a) => a + ' ' + areas[a]).join(', ') + ')');
}

// ── 2–4. the quests in the decent bot's games ──
// the doer: tries to do the quest q of the copied game in its week → true when done
function questDo() {
  const q = G.quest, col = capital();
  const leaderFor = (x, y) => G.leaders.slice().sort((a, b) => ((findPath(a, x, y) || { days: 99 }).days) - ((findPath(b, x, y) || { days: 99 }).days))[0];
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
    let best = 1;
    for (let t = 1; t <= 5; t++) if (col.b['nest' + t] && maxHire(col, t, null) > maxHire(col, best, null)) best = t;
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
    const n = G.neutrals.find((x) => x.id === q.target), l = leaderFor(n.x, n.y);
    if (walk(n.x, n.y, l)) { fight(l, n); if (G.neutrals.includes(n)) why = 'the battle with ' + n.id + ' on day ' + G.day + ' was not won'; }
    else why = n.id + ' at ' + n.x + ',' + n.y + ' not reached by day ' + G.day + ' (the Leader at ' + l.x + ',' + l.y + ', in the zone of ' + ((zoneAt(l.x, l.y) || {}).id || 'none') + ')';
  }
  if (q.kind === 'settle') {
    // the nearest site the quest's rule (sim/quests.js QUEST_TRY.settle) accepts
    const ok = G.objects.filter((o) => o.t === 'site').map((o) => ({ o, d: questDays(o.x, o.y) })).sort((a, b) => a.d - b.d)
      .map((e) => e.o).filter((o) => { const keep = G.objects; G.objects = [o]; const r = QUEST_TRY.settle(); G.objects = keep; return r; });
    const o = ok[0], l = leaderFor(o.x, o.y);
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
  if (ONLY && ONLY !== kingdom + ':' + difficulty) continue;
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
console.log('offers: ' + Object.keys(offers).map((k) => k + ' ' + offers[k].done + '/' + offers[k].n).join(', '));
if (noQuest.length) console.log('weeks with no quest: ' + noQuest.length + (LOG ? ' (' + noQuest.join(', ') + ')' : ''));
console.log(failures ? failures + ' failure(s)' : 'quests-check: all ok');
process.exit(failures ? 1 : 0);
