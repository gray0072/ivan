#!/usr/bin/env node
'use strict';

// School Defence — checks the rules of sim/ in Node: every post, mastery, zombie, boss, teacher and upgrade, refusals, the
// special days, stars, the events of spec/contracts.md, determinism, no NaN, every day comes to an end.
//   node school-defence/tools/sim-check.js [--verbose] [--part late]
// The scenes stand on data/ and constants.js, so a new number does not break them; only a new rule does. They are in
// sim-scenes.js (days 1–14) and sim-scenes-late.js; whole days are played here. PARTS run in processes of their own.

const { fork } = require('child_process');
const DAYS_IN_ALL = 30;
const PARTS = {
  scenes: (kit) => require('./sim-scenes')(kit),
  late: (kit) => require('./sim-scenes-late')(kit),
  easy: easierThanMedium,
  days1: (kit) => wholeDays(kit, 1, 3), days2: (kit) => wholeDays(kit, 2, 3), days3: (kit) => wholeDays(kit, 3, 3),
  same1: campaign, same2: campaign
};

// the events and the fields each carries (spec/contracts.md › Events)
const FIELDS = {
  dayStart: [], waveStart: ['wave', 'last'], waveClear: ['wave', 'bonus'], breakStart: ['left'], dayEnd: ['won', 'stars'],
  bossCome: ['z'], bossCast: ['z', 'move'], bossMove: ['z', 'move'], bossCancel: ['z'], bossPart: ['z', 'part'], dawn: ['z'], dose: ['z', 'left'], cured: ['z'],
  spawn: ['z'], shoot: ['post', 'shot'], zap: ['post', 'points'], skill: ['post', 'mastery'], magnet: ['post', 'z'], stone: ['shot'],
  hit: ['z', 'damage', 'kind', 'x', 'y', 'lane'], armourBreak: ['z', 'what'], stumble: ['z'], interrupt: ['z', 'what'], slip: ['z'], push: ['z'], ko: ['z', 'parts'],
  jump: ['z'], bang: ['target', 'z'], build: ['post'], upgrade: ['post'], sell: ['post', 'parts'], postFall: ['post', 'parts'], repair: ['lane'], barricadeBreak: ['lane'],
  through: ['z', 'lane', 'lives'], slam: ['lane'], mop: ['z'], teacher: ['id', 'lane', 'x', 'r'], teacherReady: ['id'], splash: ['lane', 'x', 'r', 'kind'], supplies: ['n', 'left'], parts: ['n', 'lane', 'x']
};

function makeKit(verbose) {
  require('./sim-load')();
  const kit = { passed: 0, failed: 0, seen: {}, bare: new Set(), events: [] };
  let name = '';
  const { events, seen, bare } = kit;
  kit.scene = (s) => { name = s; };
  kit.ok = (cond, text) => { if (cond) { kit.passed++; if (verbose) console.log('  ok ' + name + ': ' + text); } else { kit.failed++; console.log('FAIL: ' + name + ': ' + text); } };
  kit.near = (a, b, text, tol) => kit.ok(Math.abs(a - b) <= (tol === undefined ? 1e-6 : tol), `${text} (${a} and ${b})`);
  for (const t in FIELDS) GameEvents.on(t, (d) => {
    seen[t] = true;
    events.push({ t, d });
    if (events.length > 5000) events.splice(0, 2500);
    for (const f of FIELDS[t]) if (d[f] === undefined) bare.add(t + '.' + f);
  });
  kit.got = (t) => events.filter((e) => e.t === t);

  // an empty yard of a day with nobody coming; zombies are put in by hand
  kit.yard = (title, day, opts) => {
    name = title;
    const o = Object.assign({ difficulty: 'medium', seed: 3 }, opts), p = Progress.empty();
    for (const id of o.upgrades || []) p.upgrades[id] = true;
    startDay(day, { difficulty: o.difficulty, seed: o.seed, progress: p, loadout: o.loadout });
    S.phase = 'wave'; S.wave = 1; S.waves = 99; S.queue = [{ kind: 'walker', lane: 2, t: 1e9, wave: 1 }]; S.nextQueue = null; S.parts = 5000;
    if (!o.rain) S.weather.rain = false;
    if (!o.night) { S.weather.night = false; S.lamps = []; }
    S.blocked = {}; S.puddles = [];
    S.belt = null; S.posts = [];
    events.length = 0;
    return S;
  };
  kit.put = (kind, lane, x, opts) => { const z = spawnZombie(kind, lane, x, 1, opts); if (!z.boss) z.speed = z.baseSpeed = z.def.speed; return z; };
  kit.run = (s) => { for (let i = 0; i < Math.round(s / SIM_DT); i++) simStep(SIM_DT); };
  kit.until = (cond, limit) => { const from = S.time; while (!cond() && S.time - from < (limit || 60) && !S.result) simStep(SIM_DT); return S.time - from; };
  kit.place = (kind, lane, col, level, mastery) => { const p = placePost(kind, lane, col, level || 1, 0); if (mastery) { p.mastery = mastery; p.hp = p.hpMax = postStats(kind, p.level, mastery).hp; } return p; };
  return kit;
}

// Easy is easier in every number a player can see: on no day more health, more zombies in a wave, fewer parts or lives
function easierThanMedium({ ok, scene }) {
  scene('easy');
  const look = (day, difficulty) => {
    startDay(day, { difficulty, seed: 1, progress: Progress.empty() });
    const waves = S.def.waves.map((w, i) => (i ? planWave(i + 1) : S.nextQueue).length), health = {};
    if (S.def.dawn) waves.push(planGroups(S.def.dawn, S.waves).length);
    for (const kind of [...Progress.dayZombies(day), ...(S.def.special ? [] : ['rider'])]) { const z = spawnZombie(kind, 2, 9, 1); health[kind] = [z.hpMax, z.armourMax, z.def.speed, z.def.bang]; }
    return { waves, health, parts: S.parts, lives: S.lives, boxes: S.supplies.map((b) => b.parts), stumble: heroStats().stumble };
  };
  for (let day = 1; day <= DAY_COUNT; day++) {
    const e = look(day, 'easy'), m = look(day, 'medium');
    for (const kind in m.health) ok(e.health[kind].every((v, i) => v <= m.health[kind][i]), `day ${day}: ${kind} is not stronger than on Medium (${e.health[kind]} and ${m.health[kind]})`);
    ok(e.waves.every((n, i) => n <= m.waves[i]), `day ${day}: not more zombies in any wave (${e.waves} and ${m.waves})`);
    ok(e.parts >= m.parts && e.boxes.every((n, i) => n >= m.boxes[i]), `day ${day}: not fewer parts`);
    ok(e.lives > m.lives && e.stumble > m.stumble, `day ${day}: more lives, longer stumbles`);
  }
  // the same zombie does not change its health in a jump from one day to the next; after a boss a day may be a little easier
  for (const level in DIFFICULTY) {
    let before = 0;
    for (let day = 1; day <= DAY_COUNT; day++) {
      startDay(day, { difficulty: level, seed: 1, progress: Progress.empty() });
      const hp = spawnZombie('walker', 2, 9, 1).hpMax, least = DAYS[day - 1] && DAYS[day - 1].boss ? 0.69 : 0.74;
      if (before) ok(hp / before <= 1.26 && hp / before >= least, `day ${day} ${level}: a Walker has ${hp}, the day before ${before}`);
      before = hp;
    }
  }
}

// every `of`-th day: played by three players, it ends, nothing turns into NaN, no zombie leaves the yard
function wholeDays({ ok, scene }, first, of) {
  const Bot = require('./bot-players');
  scene('whole days');
  const bad = (o, path, depth) => { for (const k in o) { const v = o[k]; if (typeof v === 'number' && Number.isNaN(v)) return path + '.' + k; if (v && typeof v === 'object' && depth && k !== 'def' && k !== 'diff' && k !== 'moves') { const b = bad(v, path + '.' + k, depth - 1); if (b) return b; } } return null; };
  let nan = null, lanes = true;
  GameEvents.on('waveStart', () => { nan = nan || bad(S, 'S', 3); lanes = lanes && S.zombies.every((z) => z.lane >= 0 && z.lane < LANES && z.x <= 11 && z.x > -1); });
  for (let day = first; day <= DAY_COUNT; day += of) {
    const def = DAYS[day];
    ok(def.waves.length > 0, `day ${day}: has waves`);
    for (const [player, difficulty] of [['nothing', 'hard'], ['good', 'hard'], ['human', 'medium']]) {
      const r = Bot.playDay(day, difficulty, player, 1, Bot.usualProgress(day, player), 1);
      ok(!r.stuck, `day ${day}, ${player}: comes to an end`);
      if (player === 'nothing') ok(day === 1 ? r.stars < 2 : !r.won, `day ${day}: is lost when nothing is done (the first costs only stars)`);
      else { ok(r.empty < 20, `day ${day}, ${player}: never 20 s with an empty yard (${r.empty.toFixed(0)} s)`); ok(r.most <= CROWD_MAX + 10, `day ${day}, ${player}: never more than fits (${r.most})`); }
    }
    for (const w of def.waves) ok(Math.min(...w.map((g) => g.at)) <= 3, `day ${day}: each wave starts at once`);
    ok(def.waves.every((w) => w.every((g) => ZOMBIES[g.kind].boss || ZOMBIES[g.kind].from <= day)), `day ${day}: no zombie before its day`);
    ok(def.waves.every((w) => w.every((g) => g.lanes === 'any' || g.lanes.every((l) => def.lanes.includes(l)))), `day ${day}: only open lanes`);
    ok(!def.boss || def.waves.some((w) => w.some((g) => g.kind === def.boss)), `day ${day}: its boss comes`);
    ok(def.blocked.every(([lane, col]) => lane >= 0 && lane < LANES && col >= 0 && col < BUILD_COLS), `day ${day}: blocked cells are in the yard`);
  }
  ok(!nan, 'no NaN: ' + nan); ok(lanes, 'zombies stay in the yard');
}

// the same seed gives the same campaign to the last number: played in two processes, the parent compares the prints
function campaign({ ok, scene }) {
  const Bot = require('./bot-players'), { createHash } = require('crypto'), p = Progress.empty(), prints = [];
  scene('campaign');
  for (let day = 1; day <= DAY_COUNT; day++) {
    const r = Bot.playDay(day, 'medium', 'human', 7, p, 1);
    ok(!r.stuck, `day ${day} comes to an end`);
    prints.push(createHash('md5').update(JSON.stringify([r, S.time, S.zombies, S.posts, S.barricades, S.parts, S.rng()])).digest('hex'));
    p.stars.medium[day] = r.stars || 1;
    Bot.shop(p, 'human');
  }
  return prints;
}

function runPart(part, verbose) {
  const kit = makeKit(verbose);
  const prints = PARTS[part](kit);
  return { prints, passed: kit.passed, failed: kit.failed, seen: Object.keys(kit.seen), bare: [...kit.bare] };
}

async function main() {
  const verbose = process.argv.includes('--verbose'), i = process.argv.indexOf('--part'), names = i < 0 ? Object.keys(PARTS) : [process.argv[i + 1]];
  const results = await Promise.all(names.map((part) => new Promise((resolve) => {
    const child = fork(__filename, ['--worker', part, ...(verbose ? ['--verbose'] : [])]);
    let result = null;
    child.on('message', (r) => { result = r; });
    child.on('exit', (code) => { if (!result) console.log(`FAIL: the part ${part} stopped with ${code}`); resolve(result || { passed: 0, failed: 1, seen: [], bare: [] }); });
  })));
  let passed = 0, failed = 0;
  for (const r of results) { passed += r.passed; failed += r.failed; }
  const say = (good, text) => { if (good) passed++; else { failed++; console.log('FAIL: ' + text); } };
  const [a, b] = results.map((r) => r.prints).filter(Boolean);
  if (a && b) for (let d = 0; d < DAYS_IN_ALL; d++) say(a[d] && a[d] === b[d], `determinism: day ${d + 1} is the same twice`);
  if (a && b) say(new Set(a).size === DAYS_IN_ALL, 'determinism: the days differ');
  if (names.length > 1) for (const t in FIELDS) say(results.some((r) => r.seen.includes(t)), 'events: ' + t + ' is emitted');
  const bare = [...new Set(results.flatMap((r) => r.bare))];
  say(!bare.length, 'events: all their fields: ' + bare.join(' '));
  console.log(`sim-check: ${passed} checks passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

const w = process.argv.indexOf('--worker');
if (w > 0) process.send(runPart(process.argv[w + 1], process.argv.includes('--verbose')), () => process.disconnect());
else main();
