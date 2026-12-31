'use strict';

// Vesper Drive — what build rating, skill and Driver.pace are worth on the road: a bot drives rounds alone, the times are fitted.
//   bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/pace.js            the figures of CAREER.pacePerPoint, CAREER.skillPoints, CAREER.time and MODEL.luck (career-check.js), about a minute
//   … --times       seconds of every race for data/races.js (`time`: skill 0.6 in a car of the middle rating, alone), about a minute
//   … --drift       points of every drift event by skill and rating, for `par`
//   … --chase       chases by track, level and skill: how often they are won, and the seconds behind the leader (RACE.chase, `lag` in data/races.js)
//   … --parts       writes data/laps.js: seconds a lap that each part saves on each car, for the garage; again after a change of data/parts.js, data/cars.js or sim/car.js (about 5 minutes)
//   … --field [kind] [--seeds 2] [--rows]   whole races against the field of Career.rivals: how often the three players of career-check.js win, and by how much
//                   the start from the last place, passing and luck move the result against rating + skill alone (MODEL.start, MODEL.luck)
// The model: ln(time) = race + rating × a + skill × b + ln(pace) × c. So 100 points of rating are −100·a of time, pacePerPoint = a / c, one skill = b / a points.
const L = require('./lib.js'), args = process.argv.slice(2), has = (a) => args.includes(a);
const G = L.load(), city = G.City.compile(G.CITY), { World, Build, PHYS, Race } = G;

const CARS_USED = ['pip', 'civet', 'regent', 'zest', 'ox', 'k2', 'gt'], all = [];
for (const id of CARS_USED) for (let l = 0; l < 4; l++) { const b = Build.level(id, l); all.push({ b, r: Build.stats(b).rating }); }
const near = (r, k = 0) => all.slice().sort((p, q) => Math.abs(p.r - r) - Math.abs(q.r - r))[k];
// one drive alone; returns seconds (and points of a drift)
function drive(def, build, skill, { pace = 1, seed = 3 } = {}) {
  const solo = Object.assign({}, def, { kind: def.kind === 'drift' ? 'drift' : 'trial', par: [1, 2, 3] });
  const w = World.create({ city, seed, difficulty: 'hard', save: { cars: [build], hour: def.night ? 22 : 12 } });
  w._plan = [{ from: 0, kind: 'clear' }]; w._planDay = w.clock.day; w.weather.wet = w.env.wet = 0;
  const race = World.startRace(w, solo, {}); w.dark = null; World.autopilot(w, skill); w.auto.driver.pace = pace;
  for (let i = 0; i < 120 * 420 && race.state !== 'done'; i++) World.step(w, null, PHYS.dt);
  const r = race.result; World.endRace(w); return { t: r ? r.time : 420, score: r ? r.score : 0, back: race.resets };
}
// least squares by the normal equations
function fit(X, y) {
  const n = X[0].length, A = Array.from({ length: n }, () => new Float64Array(n + 1));
  X.forEach((x, i) => { for (let a = 0; a < n; a++) { for (let b = 0; b < n; b++) A[a][b] += x[a] * x[b]; A[a][n] += x[a] * y[i]; } });
  for (let a = 0; a < n; a++) { let p = a; for (let b = a; b < n; b++) if (Math.abs(A[b][a]) > Math.abs(A[p][a])) p = b; [A[a], A[p]] = [A[p], A[a]]; for (let b = 0; b < n; b++) if (b !== a) { const f = A[b][a] / A[a][a]; for (let c = a; c <= n; c++) A[b][c] -= f * A[a][c]; } }
  return A.map((r, i) => r[n] / r[i]);
}

const beaten = (s) => { s.career.runs.before = { n: 1, wins: 1, lost: 0, tired: 0, day: 0 }; return s; };      // a player who has won before: the field gives no help for a beginner
if (has('--parts')) {
  // one step of a part, measured on the car whose other parts are one level lower: the steps of all parts add up to the way from the stock car to the full one
  const { CAR_IDS, PART_IDS } = G, rounds = ['old-lamplighter', 'coast-parasol'].map((id) => Object.assign({}, G.RACES.find((r) => r.id === id), { laps: 1 })), mean = (b) => { let s = 0; for (const d of rounds) for (const k of [0.45, 0.6, 0.75]) s += drive(d, b, k).t; return s / 6; }, rows = [];
  const cars = CAR_IDS.concat(CAR_IDS.includes('halcyon') ? [] : ['halcyon']);
  for (const car of cars) {
    const row = {}; for (const p of PART_IDS) if (p !== 'lamps') row[p] = [];
    for (let l = 1; l <= 3; l++) { const base = mean(Build.level(car, l - 1)); for (const p in row) { const b = Build.level(car, l - 1); b.parts[p] = l; row[p].push(Math.max(0, Math.round((base - mean(b)) * 10) / 10)); } }
    rows.push(`  ${car}: { ${Object.keys(row).map((p) => p + ': [' + row[p].join(', ') + ']').join(', ')} },`); console.log(rows[rows.length - 1]);
  }
  require('fs').writeFileSync(require('path').join(__dirname, '../data/laps.js'), `'use strict';

// Vesper Drive — seconds a lap that each level of a part saves on each car: [level 1, level 2, level 3]. Written by tools/pace.js --parts, not by hand:
// bots of three skills on two rounds of the city of about 95 s. Headlights are not in it: they are for seeing.
// Used by the garage: Words.lapGain. races-check.js drives one of them again.
const LAP_GAIN = {
${rows.join('\n')}
};
`);
} else if (has('--chase')) {
  const seeds = has('--seeds') ? +args[args.indexOf('--seeds') + 1] : 5, { Career } = G;
  for (const def of G.RACES.filter((r) => r.kind === 'chase')) for (const [difficulty, skill] of [['easy', 0.2], ['easy', 0.4], ['medium', 0.4], ['medium', 0.7], ['hard', 0.7], ['hard', 0.95]]) {
    let wins = 0, out = []; for (let k = 0; k < seeds; k++) {
      const e = near(def.rating[0] + (Math.min(def.rating[1], 800) - def.rating[0]) * (k + 0.5) / seeds, k % 2), save = { difficulty, routes: [], cars: [], owned: {}, credits: 0 }; Career.start(save, 'pip', 3 + k); save.cars = [e.b]; save.owned = {}; Career.ready(save); beaten(save).hour = 22;
      const w = World.create({ city, seed: 10 + k, difficulty, save }); w.save = save; w._plan = [{ from: 0, kind: 'clear' }]; w._planDay = w.clock.day; w.weather.wet = 0; const race = World.startRace(w, def, { rivals: Career.rivals(save, def, k + 1) }); World.autopilot(w, skill); let sum = 0, n = 0;
      for (let i = 0; i < 120 * 500 && race.state !== 'done'; i++) { World.step(w, null, PHYS.dt); if (race.state === 'run' && race.t > 5) { sum += race.lag; n++; } } if (race.result.won) wins++; out.push(sum / n); World.endRace(w);
    }
    console.log(`${def.id.padEnd(18)} limit ${(def.lag || G.RACE.chase.lag).toFixed(1)} s  ${difficulty.padEnd(6)} skill ${String(skill).padEnd(4)} wins ${wins} of ${seeds}  mean seconds behind ${out.map((x) => x.toFixed(1)).join(' ')}`);
  }
} else if (has('--field')) {
  const kinds = ['circuit', 'sprint', 'drag', 'chase', 'duel', 'trial', 'drift'].filter((k) => !args.includes(k) ? !args.some((a) => /^(circuit|sprint|drag|chase|duel|trial|drift)$/.test(a)) : true), seeds = has('--seeds') ? +args[args.indexOf('--seeds') + 1] : 2;
  const P = { child: ['easy', 0.42], average: ['medium', 0.6], strong: ['hard', 0.84] }, { Career, CAREER } = G;
  for (const kind of kinds) for (const who in P) {
    const [difficulty, skill] = P[who]; let n = 0, wins = 0, sum = 0, sq = 0, m = 0, time = 0, least = 1e9, places = 0; const list = G.RACES.filter((r) => r.kind === kind);
    for (const def of list) for (let k = 0; k < seeds; k++) {
      const want = def.rating[0] + (Math.min(def.rating[1], 800) - def.rating[0]) * (k + 0.5) / seeds, e = near(want, k % 2), save = { difficulty, routes: [], cars: [], owned: {}, credits: 0 };
      Career.start(save, 'pip', 3 + k); save.cars = [e.b]; save.owned = {}; Career.ready(save); beaten(save).hour = def.night === false ? 12 : 22;
      const rivals = Career.rivals(save, def, k + 1), w = World.create({ city, seed: 10 + k, difficulty, save }); w.save = save; w._plan = [{ from: 0, kind: 'clear' }]; w._planDay = w.clock.day; w.weather.wet = 0;
      const race = World.startRace(w, def, { rivals }); World.autopilot(w, skill);
      for (let i = 0; i < 120 * 500 && race.state !== 'done'; i++) World.step(w, null, PHYS.dt);
      const r = race.result, top = Math.min(...r.cars.filter((c) => !c.me && c.time).map((c) => c.time)); World.endRace(w);
      const field = Math.max(...rivals.map((x) => x.power + (x.skill - 0.5) * CAREER.skillPoints)), said = e.r + (skill - 0.5) * CAREER.skillPoints - field;
      n++; if (r.won) wins++; time += r.time; least = Math.min(least, r.time); places += r.place; let real = null;
      if (rivals.length && kind !== 'chase' && kind !== 'duel' && isFinite(top)) { real = Math.log(top / r.time) / CAREER.timePerPoint; const off = real - said; sum += off; sq += off * off; m++; }
      if (has('--rows')) console.log(`  ${def.id.padEnd(22)} ${e.b.car} ${e.r}  ${who} place ${r.place} ${r.time.toFixed(0)} s  score ${r.score}  rivals ${rivals.map((x) => x.car + ' ' + x.power + '/' + x.skill.toFixed(2)).join(' ')}  said ${said.toFixed(0)} real ${real === null ? '-' : real.toFixed(0)}${r.par ? '  par ' + r.par : ''}`);
    }
    console.log(`${kind.padEnd(8)} ${who.padEnd(8)} wins ${wins} of ${n} = ${Math.round(wins / n * 100)} %  mean place ${(places / n).toFixed(1)}  ${Math.round(time / n)} s (least ${Math.round(least)})${m ? `  start and passing ${Math.round(sum / m)} points, luck ${Math.round(Math.sqrt(Math.max(0, sq / m - (sum / m) ** 2)))}` : ''}`);
  }
} else if (has('--times')) {
  for (const d of G.RACES) { const mid = (d.rating[0] + Math.min(d.rating[1], 880)) / 2, a = [0, 1].map((k) => drive(d, near(mid, k).b, 0.6)); console.log(`${d.id.padEnd(22)} ${d.kind.padEnd(8)} ${Math.round((a[0].t + a[1].t) / 2)}  at ${Math.round(mid)}  back ${a[0].back + a[1].back}`); }
} else if (has('--drift')) {
  for (const d of G.RACES.filter((r) => r.kind === 'drift')) for (const r of [0, 0.5, 1].map((t) => d.rating[0] + (Math.min(d.rating[1], 880) - d.rating[0]) * t)) console.log(`${d.id.padEnd(20)} rating ${Math.round(r)}  ` + [0.3, 0.6, 0.9].map((s) => { const l = [0, 1, 2].map((k) => drive(d, near(r, k).b, s)); return `skill ${s}: ${l.map((x) => x.score).join(' ')} (${Math.round(l[0].t)} s)`; }).join('   '));
} else {
  const ids = ['glass-night-shift', 'old-lamplighter', 'harbour-night-cargo', 'hills-cedar-ring', 'iron-first-heat', 'coast-parasol', 'coast-dune-line', 'hills-lantern-up'], X = [], y = [], rows = [];
  ids.forEach((id, i) => {
    const d = G.RACES.find((r) => r.id === id), put = (e, skill, pace) => { const t = drive(d, e.b, skill, { pace }).t; X.push([...ids.map((_, k) => (k === i ? 1 : 0)), e.r / 1000, skill, Math.log(pace)]); y.push(Math.log(t)); rows.push({ id, car: e.b.car, r: e.r, skill, pace, t }); };
    for (const r of [160, 300, 440, 580, 720, 860]) for (const s of [0.3, 0.6, 0.9]) put(near(r, i % 2), s, 1);
    for (const p of [0.92, 0.96, 1.04]) put(near(440, i % 2), 0.6, p);
  });
  const k = fit(X, y), n = ids.length, [a, b, c] = k.slice(n), err = y.map((v, i) => v - X[i].reduce((s, x, j) => s + x * k[j], 0)), sd = Math.sqrt(err.reduce((s, e) => s + e * e, 0) / err.length);
  if (has('--rows')) rows.forEach((r, i) => console.log(`${r.id.padEnd(20)} ${r.car.padEnd(7)} ${r.r}  skill ${r.skill}  pace ${r.pace}  ${r.t.toFixed(1)} s  off ${(err[i] * 100).toFixed(1)} %`));
  for (const lo of [150, 350, 550, 750]) { const l = rows.map((r, i) => i).filter((i) => rows[i].r >= lo && rows[i].r < lo + 200); console.log(`rating ${lo}–${lo + 200}: mean error ${(l.reduce((s, i) => s + err[i], 0) / l.length * 100).toFixed(1)} %`); }
  console.log(`100 points of rating: ${(a / 10 * 100).toFixed(2)} % of time · skill 0 → 1: ${(b * 100).toFixed(1)} % = ${Math.round(b / a * 1000)} points · pace +1 %: ${c.toFixed(2)} % of time`);
  console.log(`CAREER.pacePerPoint = ${(a / 1000 / c).toFixed(5)} · scatter ${(sd * 100).toFixed(1)} % = ${Math.round(sd / Math.abs(a) * 1000)} points`);
}
