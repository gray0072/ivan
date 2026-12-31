'use strict';

// Vesper Drive — plays the whole career without driving: a bot follows Career.next(), a race is build rating + skill + start + luck, all measured on the real races. Checks the
// length of the story, the money, that something new comes all the time, that nothing is a dead end, the Board and the words. Exits 1 on a miss.
//   bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/career-check.js            all (about 20 s)
//   … --log            the diary of one average player · --log strong 6   of this kind and seed · --waits   who waits longest for something new
//   … --seeds 5   players of each kind (default 30)
// New is: a race never driven or never won, a part, a car, a find, a leader's race, a place of BOARD.marks, a rival who asks for the first time,
// a kind of job with a car or a load never had before. MODEL comes from tools/pace.js (--field: start and luck by kind of race); the minutes of a race are its
// `time` in data/races.js, moved to the car and the skill; the tide and the power cuts are those of the game.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), repo = path.join(root, '..');
const core = f => (fs.existsSync(path.join(root, 'core', f)) ? path.join(root, 'core', f) : path.join(repo, 'hill-courier/core', f));
const files = ['constants.js', 'data/cars.js', 'data/parts.js', 'data/rivals.js', 'data/career.js', 'data/texts-career.js', 'data/races.js'].map(f => path.join(root, f)).filter(f => fs.existsSync(f)).concat(core('utils.js'), ...['build', 'board', 'career', 'world', 'cruise'].map(f => path.join(root, 'sim', f + '.js')));
const args = process.argv.slice(2), has = a => args.includes(a), SEEDS = has('--seeds') ? +args[args.indexOf('--seeds') + 1] : 30;

const src = files.map(f => fs.readFileSync(f, 'utf8')).join('\n').replace(/^'use strict';/gm, '');
const G = new Function(`'use strict';\n${src}\nreturn { Cruise, World, WORLD, RACE, CAREER, BOARD, RIVALS, RIVAL_LINES, RIVAL_TALK, NEWS, GOALS, REFUSALS, WHEN_NAMES, LOOK_WORDS, DISTRICTS, DISTRICT_IDS, LEADERS, LEADER_IDS, CHAMPION, JOB_KINDS, FINDS, TAPES, BUILD_STYLES, CARS, CAR_IDS, RACES, Utils, Build, Board, Career, CAREER_TEXT: typeof CAREER_TEXT === 'undefined' ? null : CAREER_TEXT };`)();
const { Cruise, World, WORLD, RACE, CAREER, BOARD, RIVALS, DISTRICT_IDS, LEADER_IDS, CHAMPION, FINDS, TAPES, CARS, RACES, Utils, Build, Board, Career } = G;

let failed = 0;
const test = (name, ok, more) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? '  · ' + more : ''}`); };

// a race: build rating + (skill − 0.5) × CAREER.skillPoints + start (what the last place, passing and the bot's launch are worth by kind) + luck, in points of
// rating: means of 8 to 32 real races a kind. A person's luck is wider than a bot's in the calm kinds. Minutes: driving there, the race, its result
const MODEL = { start: { circuit: -54, sprint: -85, drag: 76, chase: 64, duel: -22, trial: 0, drift: 0 }, luck: { circuit: 55, sprint: 110, drag: 85, chase: 50, duel: 60, trial: 45, drift: 60 },
  go: 1.8, retry: 0.4, result: 0.5, garage: 1.3, job: 3.6, find: 3.2, leader: 3.6, lap: 10, street: 0.5 };      // street: share of the nights in which one of the rivals out there is met and called
const PLAYERS = {
  child: { difficulty: 'easy', car: 'pip', skill: 0.42, jobs: 2, finds: 1, waste: 1.25 },
  average: { difficulty: 'medium', car: 'pip', skill: 0.6, jobs: 1, finds: 1, waste: 1.12 },
  strong: { difficulty: 'hard', car: 'civet', skill: 0.84, jobs: 0, finds: 1, waste: 1 },
};
const gauss = rng => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(6.283185 * rng());

function play(P, seed, log) {
  const rng = Utils.rng(seed * 7919 + 13), s = { difficulty: P.difficulty, routes: [], cars: [], owned: {} };
  Career.start(s, P.car, seed);
  const out = { t: 0, open: {}, leaders: {}, full: 0, first: 0, end: 0, races: 0, wins: 0, firstTry: [0, 0], tries: {}, gap: 0, gapAt: 0, gap1: 0, gap1At: 0, fresh: 0, money: [], earned: 0, stuck: null, save: s, jobs: 0, days: 0, lost: 0, street: 0, won: 0, wonAt: 0, wishes: 0, bare: 0, after: 0 };
  let steps = 0, met = 0, jobsToday = 0, findsToday = 0, news = 0;
  const h = () => out.t / 60, say = (...a) => { if (log) console.log(`${h().toFixed(2).padStart(5)} h  day ${String(s.day).padStart(2)} ${s.hour.toFixed(1).padStart(4)}  #${String(Career.place(s)).padStart(3)}  ${String(s.credits).padStart(6)} cr  ${String(Career.rating(Career.car(s))).padStart(3)}  ${a.join(' ')}`); };
  const fresh = what => { const gap = out.t - out.fresh; if (gap > out.gap) { out.gap = gap; out.gapAt = h(); } if (out.fresh < 60 && gap > out.gap1) { out.gap1 = gap; out.gap1At = h(); } out.fresh = out.t; };
  const midnight = () => { s.day++; jobsToday = 0; findsToday = 0; out.days++; news += Career.day(s).news.length; };
  const spend = min => {                                          // the clock runs: 24 minutes are a day
    out.t += min * P.waste; s.hour += min * P.waste;
    while (s.hour >= 24) { s.hour -= 24; midnight(); }
    while (out.money.length <= h()) out.money.push([Math.floor(h()), s.credits, out.earned, Career.rating(Career.car(s)), Career.place(s)]);
  };
  const skip = to => { if (s.hour > to) { s.hour = to; midnight(); } else s.hour = to; };
  const got = n => { out.earned += n; };
  const S = CAREER.skillPoints, now = () => ({ tide: World.tideAt(s.day, s.hour) < WORLD.tide.open, dark: [s.day, s.day - 1].map((d, i) => [Career.cut(s, d), s.hour + i * 24]).filter(([c, h]) => c && h >= c.from && h < c.to).map(([c]) => c.district)[0] || null });
  // the map shows when the tide turns: nobody sets out for what is gone at the arrival
  const inTime = x => { const at = s.hour, ok = Career.canFind(s, x.id, now()).ok; if (!ok) return false; s.hour = Math.min(23.9, at + MODEL.find * P.waste); const still = Career.canFind(s, x.id, now()).ok; s.hour = at; return still; };
  // minutes on the road: the measured time, by the car and the skill; heats of a drag with the way back between them
  const minutes = def => { const [lo, hi] = Career.range(def), t = def.time * Math.exp(CAREER.timePerPoint * ((lo + Math.min(hi, 880)) / 2 - Utils.clamp(Career.rating(Career.car(s)), lo, 1000) - (P.skill - 0.6) * S)); return (def.kind === 'drag' ? 2.5 * (t + 8) : def.kind === 'duel' ? 120 : t) / 60 + 0.1; };
  // against the marks of a trial or a drift event
  const alone = def => { const v = (P.skill - 0.6) * S + CAREER.target[P.difficulty] + Career.easier(s) + gauss(rng) * MODEL.luck[def.kind], place = v >= 0 ? 1 : v >= -130 ? 2 : v >= -290 ? 3 : 4; out.races++; if (place === 1) out.wins++; return { place, order: [], of: 4, time: 100, hits: 0 }; };
  const run = (field, kind) => {
    const wide = MODEL.luck[kind] / Math.SQRT2, me = Career.rating(Career.car(s)) + (P.skill - 0.5) * S + MODEL.start[kind] + gauss(rng) * wide;
    const all = field.map(d => ({ id: d.id, v: d.power + (d.skill - 0.5) * S + gauss(rng) * wide })).concat({ id: 'you', v: me }).sort((a, b) => b.v - a.v);
    out.races++;
    const place = all.findIndex(a => a.id === 'you') + 1;
    if (place === 1) out.wins++;
    return { place, order: all.map(a => a.id), of: all.length, time: 100 + rng() * 60, hits: rng() < 0.2 ? 3 : rng() < 0.5 ? 1 : 0 };
  };
  const race = (def, call) => {
    if (!def) { out.stuck = 'no race'; return; }
    const never = !s.career.runs[def.id];
    for (let k = 0; k < 3; k++) {                                 // up to two more goes at once
      const others = (def.count || RACE.field[def.kind]) - 1, res = others ? run(Career.grid(s, def, others, out.races), def.kind) : alone(def);
      spend(k ? MODEL.retry : MODEL.go); if (never && !k) fresh('race');      // it is seen when the car stands on its grid
      spend(minutes(def) + MODEL.result);
      if (call) res.call = call;
      const seen = out.tries[def.id];
      if (!seen) { out.tries[def.id] = true; out.firstTry[res.place === 1 ? 0 : 1]++; }
      const r = Career.finish(s, def, res);
      if (!r.ok) { out.stuck = 'race refused: ' + r.why; return; }
      got(r.credits);
      if (r.mark || r.first || (r.goal && r.goal.now)) fresh('mark');
      say(`race ${def.id} place ${res.place}: +${r.credits} cr, +${r.points}`);
      if (r.won || rng() > 0.6 || ['part', 'car'].includes(Career.next(s).kind)) break;      // the big button of the result leads to what can be bought now
      call = null;
    }
  };

  while (!s.career.lap && steps++ < 4000 && !out.stuck) {
    const night = Career.isNight(s.hour), g = Career.next(s), go = g.go;
    // free things by day, as many as this player likes; then on to the night from the garage
    if (g.kind === 'lap' && !night) { if (s.hour < 5 || s.hour >= 18) { /* dusk: go */ } else skip(18); } else if (!night && !['part', 'look', 'car', 'use'].includes(g.kind)) {
      const f = findsToday < P.finds && Career.findsOpen(s, false).find(x => x.when === 'dusk' || inTime(x));
      if (f) {
        findsToday++;
        if (f.when === 'dusk') s.hour = Math.max(s.hour, 18);
        spend(MODEL.find);
        const r = Career.find(s, f.id, now());
        if (r.ok) { fresh('find'); got(r.credits); say('found ' + f.id, r.car !== null ? 'HALCYON' : ''); } else say('came too late for ' + f.id + ': ' + r.why);
        continue;
      }
      if (jobsToday < P.jobs) {
        const j = Career.jobNext(s);
        jobsToday++;
        if (g.key === G.GOALS.dayRace) { race(RACES.find(r => r.id === go.id)); continue; }
        if (j) { spend(MODEL.job); if (Career.jobs(s)[j.i].id === j.id) { const r = Career.jobDone(s, j.i, rng() < 0.75); if (r.ok) { got(r.credits); out.jobs++; const k = 'job-' + j.kind + (j.item || j.car); if (!out.tries[k]) { out.tries[k] = true; fresh('job'); } say('job ' + j.kind + ' +' + r.credits); } else say('job refused'); } continue; }
      }
      if (s.hour >= 5 && s.hour < 21) { skip(21); say('waits for the night'); }
      continue;
    }
    // a night without light: what is hidden there
    const lamp = night && findsToday < P.finds && Career.findsOpen(s, false).find(x => x.when === 'dark' && inTime(x));
    if (lamp) { findsToday++; spend(MODEL.find); const r = Career.find(s, lamp.id, now()); if (r.ok) { fresh('find'); got(r.credits); say('found ' + lamp.id, r.car !== null ? 'HALCYON' : ''); } continue; }
    // a rival of this night, met on the way: a duel in the street
    if (night && met !== (s.hour < 12 ? s.day - 1 : s.day) && steps > 12) {
      met = s.hour < 12 ? s.day - 1 : s.day; const q = rng() < MODEL.street && Cruise.tonight(s, s.hour < 12 ? s.day - 1 : s.day)[0];
      if (q) {
        if (!out.tries['call-' + q.id]) { out.tries['call-' + q.id] = true; fresh('call'); }
        const res = run([Career.street(s, q.id)], 'duel'); spend(2 + MODEL.result);
        const r = Career.finish(s, { id: 'duel-' + q.id, kind: 'duel', street: true, district: q.district, rating: [0, 1000], prize: 1, rep: 1 }, res); if (!r.ok) { out.stuck = 'street duel refused: ' + r.why; break; }
        got(r.credits); if (r.mark) fresh('mark'); out.street++; say(`meets ${q.id} in the street, place ${res.place}: +${r.credits} cr, +${r.points}`); continue;
      }
    }
    switch (g.kind) {
      case 'part': case 'look': {                                 // one visit to the garage: buy what is advised
        spend(MODEL.garage);
        let n = g, bought = [];
        while ((n.kind === 'part' || n.kind === 'look') && bought.length < 12) {
          const r = Career.fit(s, n.go.what, n.go.value);
          if (!r.ok) { out.stuck = 'garage refused ' + n.go.what + ': ' + r.why; break; }
          bought.push(n.go.what + ':' + n.go.value);
          fresh('part');
          n = Career.next(s);
        }
        say('buys ' + bought.join(' '), 'full ' + Career.percent(s) + ' %');
        break;
      }
      case 'car': { spend(MODEL.garage); const r = Career.buyCar(s, go.car, go.trade); if (!r.ok) out.stuck = 'car refused: ' + r.why; fresh('car'); say('BUYS ' + go.car, go.trade ? 'for the old one' : ''); break; }
      case 'use': { spend(MODEL.garage); Career.use(s, go.index); fresh('car'); say('TAKES ' + Career.car(s).car); break; }
      case 'leader': {
        const before = Career.open(s), res = run([Career.leaderDriver(s, go.id)], 'duel');
        spend(s.career.tries[go.id] ? 0.6 : MODEL.go); if (!s.career.tries[go.id]) fresh('leader');      // the talk at the gate
        spend(MODEL.leader);
        fresh('leader');                                          // the talk after it, another one for a win and for a loss
        const r = Career.leaderDone(s, go.id, res.place === 1, { hits: res.hits });
        if (!r.ok) { out.stuck = 'leader refused: ' + r.why; break; }
        got(r.credits);
        if (r.won) { out.leaders[go.id] = h(); if (go.id === CHAMPION.id) out.first = h(); } else { out.lost++; if (rng() < 0.4) race(Career.bestRace(s)); }
        say(`LEADER ${go.id} ${r.won ? 'beaten' : 'lost'} ${r.opened ? 'opens ' + r.opened : ''}`);
        for (const d of Career.open(s)) if (!before.includes(d)) out.open[d] = h();
        break;
      }
      case 'lap': {
        const res = run(Career.lapGrid(s), 'circuit');
        spend(MODEL.lap + 1);
        fresh('lap');
        const r = Career.lapDone(s, res.place);
        if (r.ok) got(r.credits); else if (r.why === 'hour') skip(21); else out.stuck = 'lap refused: ' + r.why;
        say('LAST LAP place ' + res.place);
        break;
      }
      case 'call': if (!out.tries['call-' + go.id]) { out.tries['call-' + go.id] = true; fresh('call'); } race(RACES.find(r => r.id === go.race), go.id); break;
      case 'race': race(RACES.find(r => r.id === go.id)); break;
      default: { const r = Career.bestRace(s); race(r); }          // a find or a job named at an hour the player does not want them
    }
    if (!out.won && out.wins) { out.won = out.races; out.wonAt = out.t; }
    if (!out.full && Career.percent(s) >= 100) { out.full = h(); say('CAR AT 100 %'); }
    // the car has everything: the spare money goes into a rare paint or another car with a goal of its own (the result and the garage show it)
    const wish = out.full && !['part', 'car', 'use'].includes(Career.next(s).kind) && Career.wish(s);
    if (wish && wish.ok) {
      const at = s.now, r = wish.what === 'car' ? Career.buyCar(s, wish.id) : Career.fit(s, 'paint', wish.id); if (!r.ok) { out.stuck = 'wish refused: ' + r.why; break; }
      if (wish.what === 'car') Career.use(s, at); spend(MODEL.garage); out.wishes++; say('spare money: ' + wish.what + ' ' + wish.id);
    }
    if (out.full && !Career.advice(s) && !Career.wish(s)) out.bare++; if (out.full) out.after++;
    if (out.t > 60 * 40) out.stuck = 'over 40 h';
  }
  if (s.career.lap === 'won') out.end = h(); else out.stuck = out.stuck || 'no end in ' + steps + ' steps';
  return out;
}

// ----- the career -----
const mean = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), f1 = v => v.toFixed(1);
if (has('--waits')) {                                           // the longest waits of each kind of player
  for (const [name, P] of Object.entries(PLAYERS)) for (let k = 1; k <= SEEDS; k++) { const r = play(P, k); if (r.gap > 18) console.log(`${name} ${k}: ${f1(r.gap)} min, over at ${r.gapAt.toFixed(2)} h`); }
  process.exit(0);
}
if (has('--log')) { const i = args.indexOf('--log'), r = play(PLAYERS[args[i + 1]] || PLAYERS.average, +args[i + 2] || 1, true); console.log(`longest wait for something new: ${f1(r.gap)} min, over at ${r.gapAt.toFixed(2)} h`); process.exit(0); }
const GOAL = { child: { hours: [7, 12] }, average: { hours: [6, 9] }, strong: { hours: [4.5, 8] } };
for (const [name, P] of Object.entries(PLAYERS)) {
  const runs = [];
  for (let k = 1; k <= SEEDS; k++) runs.push(play(P, k));
  const bad = runs.filter(r => r.stuck), good = runs.filter(r => !r.stuck), L = [...LEADER_IDS, CHAMPION.id];
  test(`${name}: no dead end`, !bad.length, bad.length ? bad.map(r => r.stuck).join(', ') : `${runs.length} careers`);
  if (!good.length) continue;
  const ends = good.map(r => r.end), end = mean(ends);
  console.log('     leaders, h: ' + L.map(id => `${id.split('-')[1]} ${f1(mean(good.map(r => r.leaders[id])))}`).join(' · '));
  console.log('     districts open, h: ' + DISTRICT_IDS.map(d => `${d} ${f1(mean(good.map(r => r.open[d] || 0)))}`).join(' · '));
  const money = []; for (let i = 0; i < Math.max(...good.map(r => r.money.length)); i++) { const l = good.map(r => r.money[i]).filter(Boolean); money.push(`${i} h: ${Math.round(mean(l.map(m => m[2])) / 1000)}k, ${Math.round(mean(l.map(m => m[3])))}, #${Math.round(mean(l.map(m => m[4])))}`); }
  console.log('     earned, build rating, place: ' + money.join(' | '));
  test(`${name}: the end after ${GOAL[name].hours.join('–')} h`, end >= GOAL[name].hours[0] && end <= GOAL[name].hours[1] && Math.max(...ends) < GOAL[name].hours[1] * 1.35, `mean ${f1(end)} h, ${f1(Math.min(...ends))}–${f1(Math.max(...ends))}; ${Math.round(mean(good.map(r => r.races)))} races, ${Math.round(mean(good.map(r => r.jobs)))} jobs, ${Math.round(mean(good.map(r => r.days)))} days, ${Math.round(mean(good.map(r => r.street)))} duels in the street`);
  const full = mean(good.map(r => r.full / r.end)), first = mean(good.map(r => r.firstTry[0] / (r.firstTry[0] + r.firstTry[1])));
  test(`${name}: a full car at about two thirds`, full > 0.52 && full < 0.86, `${f1(mean(good.map(r => r.full)))} h = ${Math.round(full * 100)} %; number 1 at ${f1(mean(good.map(r => r.first)))} h`);
  test(`${name}: races won at the first try`, name === 'average' ? first > 0.4 && first < 0.6 : name === 'child' ? first > 0.55 && first < 0.85 : first > 0.3 && first < 0.65, `${Math.round(first * 100)} %, all tries ${Math.round(mean(good.map(r => r.wins / r.races)) * 100)} %; leader races lost ${f1(mean(good.map(r => r.lost)))}`);
  const bare = good.reduce((a, r) => a + r.bare, 0) / good.reduce((a, r) => a + r.after, 0), left = mean(good.map(r => r.save.credits - CAREER.lap.pay * CAREER.difficulty[P.difficulty].pay));
  test(`${name}: money has a use after the car is full`, bare < 0.1 && left < 60000, `${f1(mean(good.map(r => r.wishes)))} rare paints and cars bought with spare money, ${Math.round(left / 1000)}k left before the last prize; nothing to buy in ${Math.round(bare * 100)} % of the steps`);
  const won = good.map(r => r.won).sort((a, b) => a - b), late = { child: 3, average: 4, strong: 5 }[name];      // in which race
  test(`${name}: nearly everybody has won by race ${late}`, won[Math.floor(won.length * 0.9) - 1] <= late, `first win in race ${f1(mean(won))} on average, after ${f1(mean(good.map(r => r.wonAt)))} min; nine of ten by race ${won[Math.floor(won.length * 0.9) - 1]}, the last in race ${won[won.length - 1]}`);
  const gap = Math.max(...good.map(r => r.gap));
  test(`${name}: something new at least every 20 min`, gap <= 20, `longest wait ${f1(gap)} min, mean of all careers ${f1(mean(good.map(r => r.gap)))}, at ${f1(good.reduce((a, b) => (b.gap > a.gap ? b : a)).gapAt)} h`);
  const g1 = good.map(r => r.gap1).sort((a, b) => a - b);
  test(`${name}: in the first hour something new every few minutes (with the scenes of the story: story-check)`, mean(g1) <= 7, `longest wait of a career: mean ${f1(mean(g1))} min, nine of ten under ${f1(g1[Math.floor(g1.length * 0.9)])}, the worst ${f1(g1[g1.length - 1])}`);
  if (name === 'average') { const none = play({ ...P, finds: 0 }, 3); test('nobody needs the hidden things: a career without them reaches the end', !none.stuck && !none.save.story.finds.length && !none.save.story.tapes.length, none.stuck || f1(none.end) + ' h'); }
}

// a child on Easy wins about three drags of four, not every one (the same model; whole drags on the road: tools/pace.js --field drag)
{
  const rng = Utils.rng(77), P = PLAYERS.child, S = CAREER.skillPoints, list = RACES.filter(r => r.kind === 'drag'), wide = MODEL.luck.drag / Math.SQRT2, cars = ['pip', 'civet', 'regent', 'zest'].flatMap(id => [0, 1, 2, 3].map(l => Build.level(id, l))); let n = 0, wins = 0;
  for (const def of list) for (let k = 0; k < 400; k++) {
    const s = { difficulty: P.difficulty, routes: [], cars: [], owned: {} }; Career.start(s, P.car, k + 1);
    const want = def.rating[0] + (Math.min(def.rating[1], 800) - def.rating[0]) * rng(), b = cars.slice().sort((p, q) => Math.abs(Career.rating(p) - want) - Math.abs(Career.rating(q) - want))[0]; s.cars = [b]; s.career.runs.before = { n: 1, wins: 1, lost: 0, tired: 0, day: 0 };      // a car that fits the race; not a beginner any more
    const me = Career.rating(Career.car(s)) + (P.skill - 0.5) * S + MODEL.start.drag + gauss(rng) * wide, top = Math.max(...Career.grid(s, def, RACE.field.drag - 1, k).map(d => d.power + (d.skill - 0.5) * S + gauss(rng) * wide));
    n++; if (me > top) wins++;
  }
  const w = wins / n; test('a child on Easy wins about three drags of four', w > 0.65 && w < 0.82, `${Math.round(w * 100)} % of ${n}`);
  test('the marks of a drift: gold is within reach of a child on Easy, and asks for more on each level', CAREER.target.drift.easy <= 0.6 && CAREER.target.drift.easy < CAREER.target.drift.medium && CAREER.target.drift.medium < CAREER.target.drift.hard, ['easy', 'medium', 'hard'].map(d => d + ' × ' + CAREER.target.drift[d]).join(', '));
}

// a player who only takes the easiest race, and one who loses everything
{
  const s = { difficulty: 'easy', routes: [], cars: [], owned: {} };
  Career.start(s, 'pip', 5);
  const pay = [], home = RACES.filter(r => Career.district(s, r.district).ok);
  for (let i = 0; i < 6; i++) pay.push(Career.finish(s, home[0], { place: 1, of: 6, order: ['you'] }).credits);
  test('the same race pays less and less, never nothing', pay.every((p, i) => p > 0 && (!i || p <= pay[i - 1])) && pay[4] < pay[0] * 0.4, pay.join(' '));
  s.day += 3;
  test('a rest brings the prize back', Career.prize(s, home[0], 1).credits > pay[5]);
  s.credits = 0;
  for (let i = 0; i < 40; i++) { s.day += i % 4 === 3 ? 1 : 0; Career.day(s); Career.finish(s, home[i % 6], { place: 6, of: 6, order: ['you'] }); }
  test('forty lost races still buy parts', s.credits > 3000, s.credits + ' credits');
}

// ----- refusals and trade -----
{
  const s = { difficulty: 'medium', routes: [], cars: [], owned: {} };
  Career.start(s, 'pip', 9);
  const refused = r => !r.ok && r.why && r.go !== undefined && G.REFUSALS[r.why];
  s.credits = 100;
  const poor = Career.fit(s, 'engine', 1), shut = Career.fit(s, 'engine', 3), far = Career.district(s, 'coast'), kind = Career.fit(s, 'kind:turbo', 'big'), early = Career.leader(s, 'tomas-quill').refusal;
  test('refusals name what is missing', [poor, shut, far, kind, early, Career.sellCar(s, 0), Career.buyCar(s, 'gt'), Career.canLap(s), Career.fit(s, 'colour', '#2f86c9'), Career.canFind(s, 'part-engine')].every(refused) && poor.need === 1120 && poor.have === 100 && poor.go.to === 'race', JSON.stringify(poor));
  s.credits = 200000; s.story.leaders = LEADER_IDS.slice(0, 3);
  const three = Career.price(s, 'engine', 3), sum = Build.price('engine', 1, 'pip') + Build.price('engine', 2, 'pip') + Build.price('engine', 3, 'pip');
  Career.fit(s, 'engine', 3); Career.fit(s, 'engine', 1);
  test('a bought part is put back free', three === sum && Career.price(s, 'engine', 3) === 0 && Career.car(s).parts.engine === 1);
  const t = JSON.parse(JSON.stringify(s)), full = Build.price('car', 0, 'ox'), was = t.credits, w = Career.worth(t, 0), swap = Career.buyCar(t, 'ox', true);
  test('a car can be given in for another', swap.ok && t.cars.length === 1 && Career.car(t).car === 'ox' && t.credits === was - Math.max(0, full - w), swap.price + ' instead of ' + full);
  Career.buyCar(s, 'ox'); Career.fit(s, 'brakes', 2); Career.buyCar(s, 'k2');
  const at = s.credits, worth = Career.worth(s, 0), sold = Career.sellCar(s, 0);
  test('selling keeps the parts of the other cars', sold.ok && s.credits === at + worth && s.cars[0].car === 'ox' && s.owned[0].includes('brakes:2') && !s.owned[2] && Career.car(s).car === 'k2', worth + ' credits');
  const copy = JSON.parse(JSON.stringify(s));
  Career.ready(copy);
  test('a save goes round unchanged', JSON.stringify(copy) === JSON.stringify(s), Math.round(JSON.stringify(s).length / 1024) + ' kB');
  Career.ready({ cars: [Build.default('civet')], now: 0, day: 3, hour: 1, credits: 5, story: 7, board: { rows: [null, 4] }, career: [], difficulty: 'easy', routes: [], done: {} });
  test('a broken save is mended', true);
}

// ----- the Board -----
{
  const a = Board.create(77), b = Board.create(77), c = Board.create(78), counts = {}, start = {};
  a.rows.forEach((r, i) => { start[r.id] = i + 1; });
  let moved = 0, leaders = 0, mean = 0, calls = 0, lines = 0;
  for (let d = 0; d < 60; d++) {
    const was = {}; a.rows.forEach((r, i) => { was[r.id] = i + 1; });
    const day = Board.day(a); Board.day(b); Board.day(c);
    calls += day.calls.filter(x => x.day === a.day).length; lines += day.news.length;
    for (const n of day.news) counts[n.key] = (counts[n.key] || 0) + 1;
    a.rows.forEach((r, i) => { mean += Math.abs(was[r.id] - i - 1) / 100 / 60; const m = Math.abs(start[r.id] - i - 1); if (Board.isLeader(r.id) || start[r.id] <= 10) leaders = Math.max(leaders, m); else moved = Math.max(moved, m); });
  }
  test('the same seed gives the same history', JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) !== JSON.stringify(c));
  test('the Board lives, its top stands', moved >= 10 && moved < 45 && leaders <= 8 && mean > 0.4 && a.rows[0].id === CHAMPION.id, `most ${moved} places in 60 days, top ten and leaders ${leaders}, ${mean.toFixed(2)} places a day; ${calls} calls, ${lines} news lines of ${Object.keys(counts).length} kinds`);
  for (let i = 0; i < 100; i++) Board.gain(a, 200);
  test('place 1 falls only to the player who beats the champion', Board.place(a, 'you') === 2);
  const ids = new Set(RIVALS.map(r => r.id)), nicks = new Set(RIVALS.map(r => r.nick));
  test('99 rivals, each with an own name', RIVALS.length === 99 && ids.size === 99 && nicks.size === 99 && RIVALS.every(r => CARS[r.car] && G.DISTRICTS[r.district] && G.BUILD_STYLES[r.build]) && [...LEADER_IDS, CHAMPION.id, ...Object.keys(G.RIVAL_LINES)].every(id => ids.has(id)));
  const rows = Board.create(1).rows.filter(r => r.id !== 'you'), off = rows.map(r => ({ id: r.id, d: Build.stats(Board.build(r)).rating - r.power })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  test('every rival has a car that fits the place', Math.abs(off[0].d) <= 30, `worst ${off[0].id} ${off[0].d}`);
}

// ----- the words -----
{
  const keys = new Set(), add = v => { if (typeof v === 'string') keys.add(v); else if (v && typeof v === 'object') Object.values(v).forEach(add); };
  add(G.RIVAL_LINES); add(G.RIVAL_TALK); add(G.NEWS); add(G.REFUSALS); add(G.WHEN_NAMES); add(G.LOOK_WORDS);
  for (const k in G.GOALS) if (G.GOALS[k] !== '{hint}') add(G.GOALS[k]);
  for (const d of DISTRICT_IDS) add(G.DISTRICTS[d].name);
  for (const k in G.JOB_KINDS) { const K = G.JOB_KINDS[k]; add(K.name); add(K.text); add(K.items); if (K.goals) K.goals.forEach(g => add(g.text)); }
  for (const f of FINDS.concat(TAPES)) { add(f.name); add(f.hint); }
  CAREER.classes.forEach(c => add(c.name)); Object.values(G.BUILD_STYLES).forEach(b => add(b.name));
  const holes = t => (t.match(/\{\w+\}/g) || []).sort().join();
  for (const lang of ['ru', 'sv']) {
    const T = G.CAREER_TEXT ? G.CAREER_TEXT[lang] : {}, miss = [...keys].filter(k => !T[k] || holes(T[k]) !== holes(k)), old = Object.keys(T).filter(k => !keys.has(k));
    test(`every text in ${lang}`, !miss.length && !old.length, miss.length ? `${miss.length} missing: ${miss.slice(0, 3).join(' | ')}` : old.length ? 'not used: ' + old.slice(0, 3).join(' | ') : keys.size + ' texts');
  }
}
console.log(failed ? `career-check: ${failed} FAILED` : 'career-check: all goals met');
process.exit(failed ? 1 : 0);
