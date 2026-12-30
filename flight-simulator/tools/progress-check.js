#!/usr/bin/env node
'use strict';

// The pilot's log (sim/progress.js, Mission's finish): old and damaged saves, goals collected in several flights, the coins,
// the records, the points of a clean flight, a cheated flight, the paints that are earned. Prints FAIL lines and one last
// line; exits 1 on a FAIL. Under a second.
//   node flight-simulator/tools/progress-check.js
const { load } = require('./sim-load.js');
let n = 0, bad = 0;
// a new page with this save in the browser (a string: as it is); null: a new pilot
function page(save) {
  const text = save === null ? null : typeof save === 'string' ? save : JSON.stringify(save), store = {};
  if (text !== null) store['flightSimulator.save'] = text;
  const { run } = load({ localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem() {} } });
  run(`Progress.load(); var ev = null; GameEvents.on('missionDone', (e) => { ev = e; });
    // a flight of the mission i on a level, ended by hand: the goals met, the points in the air, the seconds
    function fly(i, level, met, score, time, more) {
      const m = MISSIONS[i], old = m.goals;
      Mission.start(m.id, level);
      Object.assign(G, more || {});
      m.goals = [{ type: 'max', key: 'damage', n: met[0] ? 99 : -1, text: 'a' }, { type: 'max', key: 'damage', n: met[1] ? 99 : -1, text: 'b' }];
      G.score = score || 0; G.time = time || 100;
      G.stats.damage = 9;                    // no points for a clean flight
      while (G.mode === 'play') { G.stepIndex = m.steps.length - 1; G.time = time || 100; Mission.endStep(); }
      m.goals = old;
      return ev;
    }`);
  return { get: (code) => JSON.parse(run(`JSON.stringify((() => { const r = ${code}; return r === undefined ? null : r; })())`)), run, store };
}
function is(what, got, want) {
  n++;
  if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log(`FAIL ${what}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`); }
}
const IDS = page(null).get('MISSIONS.map((m) => m.id)'), all = (v) => Object.fromEntries(IDS.map((id) => [id, v]));

// ---------- an old save: the stars open and count, no goal is claimed ----------
{
  const p = page({ stars: { 'first-mail': 3, balloons: 1 }, coins: 70, upgrades: { engine: 1 }, paint: 'sky', paints: ['yellow', 'sky'], feathers: [2], records: { endless: { easy: 900 } } });
  is('old save: open', p.get('[0, 1, 2, 3].map((i) => Progress.open(i))'), [true, true, true, false]);
  is('old save: the total', p.get('Progress.stars()'), 4);
  is('old save: no log', p.get("DIFFICULTIES.map((d) => Progress.logOf('first-mail', d))"), [null, null, null]);
  is('old save: the rest stays', p.get('[Progress.data.coins, Progress.level("engine"), Progress.data.paint, Progress.data.feathers, Progress.data.records.endless.easy]'), [70, 1, 'sky', [2], 900]);
  // its stars pay half on the first level they are collected on, and never go down
  is('old save: flown again', p.get('(({ stars, coins, was }) => [stars, coins, was])(fly(0, "easy", [true, false]))'), [2, 2 * 20 + 15, null]);
  is('old save: the best stays', p.get("Progress.data.stars['first-mail']"), 3);
}

// ---------- damaged saves: nothing breaks, what is whole stays ----------
const JUNK = [null, 5, -1, 'x', true, [], [1, 2], {}, { easy: 3 }, { easy: [] }, { easy: { stars: 9, met: 'yes', score: 'x', time: -4 } }, { medium: null, hard: { met: [1, 'true', {}] } }];
const saves = ['', '{', 'null', '5', '"x"', '[]', '[1]', '{"coins":1e999}', '{"coins":-50}', '{"stars":[3,3]}', '{"log":[1]}', '{"log":null,"stars":null,"records":7,"paints":{},"paint":5}'];
for (const j of JUNK) saves.push(JSON.stringify({ log: { 'first-mail': j, balloons: { easy: { stars: 2, met: [true, false], score: 500, time: 90 } } } }),
  JSON.stringify({ stars: { 'first-mail': j } }), JSON.stringify({ records: { endless: j }, paints: ['yellow', j], feathers: [j, 3], upgrades: { engine: j }, paint: 'nothing' }));
for (const s of saves) {
  try {
    const p = page(s), r = p.get(`(() => {
      const ok = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
      const bad = [], look = (at) => {
        if (!ok(Progress.stars(), 0, 36) || !ok(Progress.data.coins, 0, 1e9)) bad.push(at + ' stars or coins');
        for (const m of MISSIONS) for (const d of DIFFICULTIES) if (!ok(Progress.starsOn(m.id, d), 0, 3)) bad.push(at + ' log ' + m.id);
        for (const q of PAINTS) if (q.need && Progress.earned(q)) bad.push(at + ' paint ' + q.id);
        Progress.nextMission(); Progress.nextUpgrade(); Progress.nextPaint(); Progress.fitPlane();
        if (!isFinite(P.hpMax + P.engine)) bad.push(at + ' the plane');
      };
      look('load');
      const e = fly(0, 'easy', [true, true], 300, 80);
      if (e.stars !== 3 || Progress.starsOn('first-mail', 'easy') !== 3 || !(Progress.logOf('first-mail', 'easy').score >= 300)) bad.push('the flight');
      if (typeof Endless !== 'undefined') Endless.start('easy', 1);
      look('flight');
      return bad;
    })()`);
    is('damaged ' + s.slice(0, 90), r, []);
    if (/"balloons"/.test(s)) is('damaged, the whole part stays ' + s.slice(0, 70), p.get("[Progress.starsOn('balloons', 'easy'), Progress.data.stars.balloons, Progress.logOf('balloons', 'easy').score]"), [2, 2, 500]);
  } catch (e) { bad++; console.log('FAIL damaged ' + s.slice(0, 90) + ': ' + e.message); }
}
is('no false goals from junk', page({ log: { 'first-mail': { easy: { stars: 3, met: [1, 'true'] } } } }).get("Progress.logOf('first-mail', 'easy').met"), [false, false]);
is('a newer version keeps its fields', page({ stamps: { a: 1 }, log: { 'first-mail': { easy: { met: [true, false], score: 1, time: 1, ghost: 7 } } } }).get("[Progress.data.stamps, Progress.logOf('first-mail', 'easy').ghost]"), [{ a: 1 }, 7]);

// ---------- goals in different flights, the coins of a star, the records ----------
{
  const p = page(null), f = (a) => p.get(`(({ stars, coins, goals, newScore, newTime }) => [stars, coins, goals.map((g) => [g.met, g.had]), newScore, newTime])(fly(${a}))`);
  is('first flight', f('0, "easy", [true, false], 200, 100'), [2, 2 * 40 + 15, [[true, false], [false, false]], false, false]);
  is('the other goal', f('0, "easy", [false, true], 150, 90.2'), [3, 40 + 15, [[false, true], [true, false]], false, true]);
  is('collected', p.get("Progress.logOf('first-mail', 'easy')"), { stars: 3, met: [true, true], score: 200, time: 91 });
  is('nothing new', f('0, "easy", [true, true], 201, 90.5'), [3, 15, [[true, true], [true, true]], true, false]);
  is('Hard pays half a star', f('0, "hard", [true, false], 50, 70'), [2, Math.round((2 * 20 + 15) * 1.35), [[true, false], [false, false]], false, false]);
  is('Easy is as it was', p.get("[Progress.starsOn('first-mail', 'easy'), Progress.starsOn('first-mail', 'hard'), Progress.data.stars['first-mail']]"), [3, 2, 3]);
  // one star of three is new for the whole game, two only for this level
  is('first on Easy', f('1, "easy", [true, false]')[1], 95);
  is('then all on Medium', f('1, "medium", [true, true]')[1], Math.round((40 + 2 * 20 + 15) * 1.15));
  is('counts for the easiest level flown', p.get('(() => { const e = fly(2, "hard", [true, true], 0, 100, { paid: "easy" }); return [e.level, Progress.starsOn("parcels", "easy"), Progress.starsOn("parcels", "hard")]; })()'), ['easy', 3, 0]);
  const before = p.store['flightSimulator.save'], cheat = f('3, "hard", [true, true], 9999, 10, { cheated: true }');
  is('a cheated flight', [cheat[0], cheat[1], p.store['flightSimulator.save'] === before, p.get("Progress.logOf('race', 'hard')"), p.get("Progress.data.stars.race")], [3, 0, true, null, null]);
  is('saved and read again', page(before).get("Progress.logOf('first-mail', 'easy')"), { stars: 3, met: [true, true], score: 201, time: 91 });
  is('the next mission on a level', p.get(`(() => { MISSIONS.forEach((m, i) => fly(i, 'easy', [true, true])); return DIFFICULTIES.map((d) => { G.difficulty = d; return MISSIONS.indexOf(Progress.nextMission()); }); })()`), [11, 0, 0]);
}

// ---------- the points ----------
{
  const p = page(null), f = (id, level, stats, time) => p.get(`(() => { Mission.start('${id}', '${level}'); while (G.stepIndex < G.mission.steps.length - 1) Mission.endStep(); Object.assign(G.stats, ${JSON.stringify(stats)}); G.score = 100; G.time = ${time}; Mission.endStep(); return [ev.score, ev.bonus.map((b) => b.key + ' ' + b.n)]; })()`);
  is('Perfect, no hit', f('first-mail', 'easy', { landing: 'perfect' }, 70), [700, ['landing 300', 'hits 300']]);
  is('Good, one hit', f('first-mail', 'easy', { landing: 'good', damage: 1 }, 70), [450, ['landing 150', 'hits 200']]);
  is('Bumpy, many hits', f('first-mail', 'easy', { landing: 'bumpy', damage: 7 }, 70), [100, ['landing 0', 'hits 0']]);
  is('the seconds left', f('balloons', 'medium', { landing: 'good' }, 150), [100 + 150 + 300 + 250, ['landing 150', 'hits 300', 'time 250']]);
  is('too late', f('balloons', 'medium', { landing: 'good' }, 500)[1][2], 'time 0');
  is('ends in the air', f('slow-balloon', 'medium', { landing: 'perfect' }, 100)[1], ['hits 300']);
}

// ---------- the earned paints ----------
{
  const have = (save) => page(save).get("PAINTS.filter((p) => p.need && !['stamps', 'feathers'].includes(p.need.kind)).map((p) => [p.id, ...Progress.need(p), Progress.hasPaint(p.id)].join(' '))");
  const e = (stars) => ({ stars, met: [stars > 1, stars > 2], score: 1, time: 1 });
  is('paints: a new pilot', have(null), ['silver 0 12 false', 'comet 0 36 false', 'firebird 0 12 false', 'gold 0 36 false']);
  is('paints: Medium', have({ log: all({ medium: e(1) }) }), ['silver 12 12 true', 'comet 12 36 false', 'firebird 0 12 false', 'gold 0 36 false']);
  is('paints: Hard counts for Medium', have({ log: all({ hard: e(2) }) }), ['silver 12 12 true', 'comet 24 36 false', 'firebird 12 12 true', 'gold 24 36 false']);
  is('paints: old stars', have({ stars: all(3) }), ['silver 0 12 false', 'comet 36 36 true', 'firebird 0 12 false', 'gold 0 36 false']);
  is('paints: everything', have({ log: all({ hard: e(3) }) }), ['silver 12 12 true', 'comet 36 36 true', 'firebird 12 12 true', 'gold 36 36 true']);
  const log = all({ medium: e(1) });
  delete log[IDS[11]];
  const p = page({ log, coins: 1000 });
  is('paints: coins do not buy it', p.get('[Progress.usePaint(PAINTS.find((q) => q.id === "silver")), Progress.data.coins, Progress.data.paint]'), [false, 1000, 'yellow']);
  is('paints: the flight that earns it', p.get('fly(11, "medium", [false, false]).paints.map((q) => q.id)'), ['silver']);
  is('paints: told once', p.get('fly(11, "medium", [false, false]).paints.length'), 0);
  is('paints: put on', p.get('[Progress.usePaint(PAINTS.find((q) => q.id === "silver")), Progress.data.paint]'), [true, 'silver']);
  const days = (n) => ({ daily: { stamps: Array.from({ length: n }, (_, i) => '2027-01-' + String(i + 1).padStart(2, '0')), best: {} } }), kind = "PAINTS.filter((q) => ['stamps', 'feathers'].includes(q.need && q.need.kind) && Progress.earned(q)).map((q) => q.id)";
  is('paints: 9 stamps', page(days(9)).get(kind), ['postcard']);
  is('paints: 30 stamps', page(days(30)).get(kind), ['postcard', 'bee', 'lagoon']);
  is('paints: feathers', [page({ feathers: Array.from({ length: 14 }, (_, i) => i) }).get(kind), page({ feathers: Array.from({ length: 15 }, (_, i) => i) }).get(kind)], [[], ['gull']]);
  is('paints: the kinds', p.get('PAINTS.filter((q) => q.need && !Progress.NEEDS[q.need.kind]).length'), 0);
}
console.log(bad ? `FAIL: progress, ${bad} of ${n}` : `progress: ok (${n} checks)`);
process.exit(bad ? 1 : 0);
