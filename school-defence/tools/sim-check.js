#!/usr/bin/env node
'use strict';

// School Defence — checks the rules of sim/ in Node: determinism, every post, zombie, boss, teacher and upgrade built so
// far, refusals, the special days, stars, the events of spec/contracts.md, no NaN, every day comes to an end.
//   node school-defence/tools/sim-check.js [--verbose]
// The scenes stand on data/ and constants.js, so a new number does not break them; only a new rule does.

const makeBot = require('./day-bot');
const ctx = makeBot();
ctx.checkLog = (s) => console.log(s);
ctx.verbose = process.argv.includes('--verbose');

function scenes() {
  let passed = 0, failed = 0, scene = '';
  const ok = (cond, text) => { if (cond) { passed++; if (verbose) checkLog('  ok ' + scene + ': ' + text); } else { failed++; checkLog('FAIL: ' + scene + ': ' + text); } };
  const near = (a, b, text, tol) => ok(Math.abs(a - b) <= (tol === undefined ? 1e-6 : tol), `${text} (${a} and ${b})`);
  const events = [];
  const TYPES = ['dayStart', 'waveStart', 'waveClear', 'breakStart', 'bossCome', 'bossCast', 'bossCancel', 'dayEnd', 'spawn', 'shoot', 'stone', 'hit',
    'armourBreak', 'stumble', 'interrupt', 'slip', 'push', 'ko', 'jump', 'bang', 'build', 'upgrade', 'sell', 'postFall', 'repair', 'barricadeBreak',
    'through', 'slam', 'mop', 'teacher', 'teacherReady', 'splash', 'parts'];
  // the fields every event carries (spec/contracts.md › Events)
  const FIELDS = {
    waveStart: ['wave', 'last'], waveClear: ['wave', 'bonus'], breakStart: ['left'], bossCome: ['z'], bossCast: ['z', 'move'], bossCancel: ['z'], dayEnd: ['won', 'stars'],
    spawn: ['z'], shoot: ['post', 'shot'], stone: ['shot'], hit: ['z', 'damage', 'kind', 'x', 'y', 'lane'], armourBreak: ['z', 'what'], stumble: ['z'], interrupt: ['z', 'what'],
    slip: ['z'], push: ['z'], ko: ['z', 'parts'], jump: ['z'], bang: ['target', 'z'], build: ['post'], upgrade: ['post'], sell: ['post', 'parts'], postFall: ['post'],
    repair: ['lane'], barricadeBreak: ['lane'], through: ['z', 'lane', 'lives'], slam: ['lane'], mop: ['z'], teacher: ['id', 'lane', 'x', 'r'], teacherReady: ['id'],
    splash: ['lane', 'x', 'r', 'kind'], parts: ['n', 'lane', 'x'], dayStart: []
  };
  const seen = {}, bare = new Set();
  for (const t of TYPES) GameEvents.on(t, (d) => {
    seen[t] = (seen[t] || 0) + 1;
    events.push({ t, d });
    if (events.length > 5000) events.splice(0, 2500);
    for (const f of FIELDS[t]) if (d[f] === undefined) bare.add(t + '.' + f);
  });
  const got = (t) => events.filter((e) => e.t === t);

  // an empty yard of a day with nobody coming; zombies are put in by hand
  function yard(name, day, opts) {
    scene = name;
    const o = Object.assign({ difficulty: 'medium', seed: 3 }, opts), p = Progress.empty();
    for (const id of o.upgrades || []) p.upgrades[id] = true;
    startDay(day, { difficulty: o.difficulty, seed: o.seed, progress: p });
    S.phase = 'wave'; S.wave = 1; S.waves = 99; S.queue = [{ kind: 'walker', lane: 2, t: 1e9, wave: 1 }]; S.nextQueue = null; S.parts = 5000; S.mopLeft = S.mopLeft;
    if (!o.rain) S.weather.rain = false;
    S.blocked = {};
    S.belt = null; S.posts = [];
    events.length = 0;
    return S;
  }
  const put = (kind, lane, x) => { const z = spawnZombie(kind, lane, x, 1); if (!z.boss) z.speed = z.baseSpeed = ZOMBIES[kind].speed; return z; };
  const run = (s) => { for (let i = 0; i < Math.round(s / SIM_DT); i++) simStep(SIM_DT); };
  const until = (cond, limit) => { const from = S.time; while (!cond() && S.time - from < (limit || 60) && !S.result) simStep(SIM_DT); return S.time - from; };
  const place = (kind, lane, col, level) => placePost(kind, lane, col, level || 1, 0);

  // ── posts ──
  yard('chalk', 13); { const z = put('walker', 2, 6); place('chalk', 2, 1); run(1.2); ok(z.hp === z.hpMax - POSTS.chalk.damage, 'one shot does its damage'); ok(got('shoot').length === 1 && got('hit').length === 1, 'shoot and hit are told'); }
  yard('chalk, other lane', 13); { const z = put('walker', 1, 6); place('chalk', 2, 1); run(3); ok(z.hp === z.hpMax, 'does not shoot into another lane'); }
  yard('chalk, behind', 13); { const z = put('walker', 2, 1); place('chalk', 2, 4); run(2); ok(z.hp === z.hpMax, 'does not shoot back'); }
  yard('chalk, rain', 13, { rain: true }); { const z = put('walker', 2, 6); place('chalk', 2, 1); run(1.2); near(z.hp, z.hpMax - POSTS.chalk.damage * RAIN_CHALK, 'soggy chalk is weaker'); }
  yard('levels', 13); {
    for (const kind of ['chalk', 'desk', 'balloon', 'soap', 'tennis', 'books']) {
      const a = postStats(kind, 1), b = postStats(kind, 2), c = postStats(kind, 3);
      ok(kind === 'soap' ? a.slow > b.slow && b.slow > c.slow : a.hp < b.hp && b.hp < c.hp && a.damage <= b.damage && b.damage <= c.damage, kind + ' grows with each level');
    }
    const p = build('chalk', 2, 0).post; p.hp = 50;
    const before = S.parts, up = upgradePost(p);
    ok(up.ok && p.level === 2 && S.parts === before - Math.round(POSTS.chalk.price * LEVEL_PRICE[1]), 'level 2 is paid for');
    ok(p.hp === 50 + POSTS.chalk.levels[1].hp - POSTS.chalk.levels[0].hp, 'the new health is added, the damage stays');
    ok(upgradePost(p).ok && p.level === 3 && !upgradePost(p).ok, 'level 3, then no mastery before its day');
  }
  yard('masteries', 16); { const p = place('desk', 2, 3, 3); S.weather.night = false; ok(!upgradePost(p).ok && upgradePost(p, 'a').ok && p.hpMax === POSTS.desk.a.hp && !canUpgrade(p, 'b').ok, 'one of the two, once'); }
  yard('desk', 13); {
    const z = put('walker', 2, 4.5), d = place('desk', 2, 3);
    run(4); near(z.x, 4, 'a zombie stops before the wall'); ok(z.act === 'bang' && d.hp < d.hpMax && got('bang').length > 0, 'and bangs on it');
    until(() => !S.posts.length); ok(got('postFall').length === 1, 'the wall falls'); run(1); ok(z.x < 4 && z.act === 'walk', 'and the zombie walks on');
    near(got('bang').length, d.hpMax / ZOMBIES.walker.bang, 'after its health in bangs', 1);
  }
  yard('balloon', 13); {
    const a = put('walker', 2, 6), b = put('walker', 1, 6), c = put('walker', 2, 3.9), far = put('walker', 4, 6); c.x = 7.5;
    place('balloon', 2, 1); run(1.3);
    ok(a.hp < a.hpMax && b.hp < b.hpMax, 'the splash hits its lane and the one beside'); ok(c.hp === c.hpMax && far.hp === far.hpMax, 'and nobody further away');
    ok(isWet(a) && S.stats.soaked === 2 && got('splash').length === 1, 'they are wet and counted'); run(WET_TIME); ok(!isWet(b) || b.wetUntil > S.time, 'wet for a while');
  }
  yard('soap', 13); {
    place('soap', 2, 5); const a = put('walker', 2, 5.9), b = put('walker', 1, 5.9); run(1);
    near((5.9 - a.x) / (5.9 - b.x), POSTS.soap.slow, 'half speed', 0.02);
    const r = put('runner', 2, 5.9); until(() => got('slip').length, 5); ok(r.act !== 'ko' && got('slip').length === 1 && S.stats.slipped === 1, 'a runner slips'); run(4); ok(got('slip').length === 1, 'once');
    ok(build('chalk', 2, 5).ok, 'a post can stand on it'); ok(!canBuild('soap', 2, 5).ok, 'two floors cannot');
  }
  yard('tennis', 13); { const z = put('big', 2, 6); place('tennis', 2, 1); run(3); near((z.hpMax - z.hp) / POSTS.tennis.damage, 3 * POSTS.tennis.rate, 'many balls', 3); }
  yard('books', 13); {
    const z = put('big', 2, 7.4); place('books', 2, 1); run(3); ok(z.hp === z.hpMax, 'only near it');
    const b = put('bucket', 2, 3.5); run(1); ok(b.armour === b.armourMax - POSTS.books.damage && b.hp === b.hpMax, 'whole damage to armour');
  }
  yard('off', 13); { const z = put('walker', 2, 6), p = place('chalk', 2, 1); p.off = S.time + 3; run(2.5); ok(z.hp === z.hpMax, 'a silent post does not shoot'); }

  // ── zombies ──
  yard('walker', 1); { const z = put('walker', 2, 5); run(5); near(z.x, 5 - 5 * ZOMBIES.walker.speed, 'walks at its speed', 0.02); }
  yard('runner', 13); {
    const z = put('runner', 2, 5); place('chalk', 2, 2).cd = 99; run(8); ok(z.x < 2, 'runs round a post');
    place('desk', 1, 2); const b = put('runner', 1, 5); run(8); near(b.x, 3, 'but not round a wall');
  }
  yard('bucket', 13); {
    const z = put('bucket', 2, 6); damageZombie(z, 40, 'light', true); near(z.armour, z.armourMax - 40 * LIGHT_VS_ARMOUR, 'light hits do half to the bucket'); ok(z.hp === z.hpMax, 'and nothing to the zombie');
    damageZombie(z, z.armour + 30, 'heavy'); near(z.hp, z.hpMax - 30, 'what is left of a heavy hit goes on'); ok(got('armourBreak').length === 1 && !z.flags.bucket && S.stats.hats === 1, 'the bucket is gone');
  }
  yard('jumper', 13); {
    const z = put('jumper', 2, 4.5); place('desk', 2, 3); until(() => z.act === 'jump', 5); run(JUMP_TIME / 2); ok(z.y > 0.5, 'it is in the air'); run(JUMP_TIME); ok(z.x < 3 && z.y === 0 && !z.flags.pole && got('jump').length === 1, 'jumps over the first post');
    place('desk', 2, 1); until(() => z.act === 'bang', 20); near(z.x, 2, 'not over the second');
    const t = put('jumper', 1, 4.5); place('books', 1, 3).cd = 99; run(4); near(t.x, 4, 'a tall post stops it');
    const s = put('jumper', 3, 5.5); throwStone(s.id); run(0.5); ok(!s.flags.pole && got('interrupt').some((e) => e.d.what === 'pole'), 'a stone knocks the pole away');
  }
  yard('jumper, hit in the air', 13); { const z = put('jumper', 2, 4.5); place('desk', 2, 3); until(() => z.act === 'jump', 5); S.hero.reload = 0; throwStone(z.id); run(0.6); ok(z.x >= 4 && z.y === 0, 'it falls back in front of the post'); }
  yard('sign', 13); {
    const z = put('sign', 2, 6); damageZombie(z, 50, 'light', true); ok(z.hp === z.hpMax && z.armour === z.armourMax - 50, 'the sign takes a straight shot'); damageZombie(z, 50, 'splash', false); near(z.hp, z.hpMax - 50, 'a splash flies over it');
    throwStone(z.id); run(0.4); ok(z.flags.signDown, 'a stone lowers it'); const hp = z.hp; damageZombie(z, 10, 'light', true); near(z.hp, hp - 10, 'now it is open'); run(SIGN_DOWN_TIME + 1.5); ok(!z.flags.signDown, 'and up again');
  }
  yard('piggy', 13); {
    const z = put('piggy', 2, 5); damageZombie(z, 999, 'light', true); const r = S.zombies.find((q) => q.kind === 'rider'); ok(r && !zombieOut(r), 'the small one runs on');
    const y = put('piggy', 1, 5); damageZombie(y, 999, 'splash', false); ok(S.zombies.filter((q) => q.kind === 'rider' && !zombieOut(q)).length === 1, 'a splash gets both');
  }
  yard('barricade', 13); {
    const z = put('walker', 2, 1), b = S.barricades[2]; until(() => z.act === 'bang'); near(z.x, BARRICADE_X, 'it stops at the barricade');
    until(() => b.broken); ok(got('barricadeBreak').length === 1, 'the barricade breaks'); const lives = S.lives; until(() => z.gone); ok(S.lives === lives - 1 && got('through').length === 1 && S.stats.through[2] === 1, 'a life is lost');
    ok(got('slam').length === 1 && !b.broken && b.hp === b.hpMax * SLAM_BARRICADE, 'the door is slammed, the barricade stands again');
    const next = put('walker', 2, 0.5), far = put('walker', 2, 8), side = put('walker', 1, 0.5); slamDoor(2); near(next.x, 0.5 + SLAM_PUSH, 'the others fly back'); ok(far.x === 8 && side.x === 0.5, 'only those near, only in that lane'); S.zombies = [];
    b.hp = 0; b.broken = true;
    near(repairPrice(2), Math.ceil(b.hpMax / REPAIR_HP * REBUILD_FACTOR), 'a broken one costs twice'); S.parts = 10; const r = repair(2); ok(r.ok && r.spent === 10 && !b.broken && S.parts === 0, 'repairs what the parts allow'); ok(!repair(2).ok, 'no parts, no repair');
    ok(S.stats.repairs === 1, 'counted');
  }

  // ── bosses ──
  yard('strongman', 5); {
    const z = put('strongman', 2, 8), p = place('desk', 2, 3); ok(S.boss === z && got('bossCome').length === 1, 'the boss is known'); until(() => z.act === 'cast', 20); ok(got('bossCast').length === 1, 'he lifts a dumbbell'); run(ZOMBIES.strongman.castTime + 1); near(p.hp, p.hpMax - ZOMBIES.strongman.throwDamage, 'and it hits the nearest post');
    until(() => z.act === 'cast', 20); S.hero.reload = 0; throwStone(z.id); run(0.4); ok(got('bossCancel').length === 1 && z.act !== 'cast', 'a stone stops him'); run(2); near(p.hp, p.hpMax - ZOMBIES.strongman.throwDamage, 'no dumbbell'); const x = z.x; pushZombie(z, 1); ok(z.x === x, 'he cannot be pushed');
    z.x = 0.3; for (const b of S.barricades) { b.hp = 0; b.broken = true; } run(20); ok(S.result && !S.result.won && S.lives === 0, 'a boss inside takes every life');
  }
  yard('bus', 10); {
    const z = put('bus', 1, 9.6); until(() => z.phase === 2, 10); near(z.x, ZOMBIES.bus.parkX, 'it stops at the gate'); until(() => S.zombies.length > 1, 10); ok(S.zombies.length === 5 && S.zombies.some((q) => q.lane === 1 && q !== z) && S.zombies.some((q) => q.lane === 2), 'four get out in two lanes');
    const h = z.hp; place('chalk', 2, 6); S.zombies = [z]; run(2.4); ok(z.hp < h, 'it can be hit in its second lane'); S.posts = [];
    until(() => z.act === 'cast', 40); S.hero.reload = 0; throwStone(z.id); run(0.4); ok(z.act !== 'cast' && got('bossCancel').length === 1, 'a stone stops the honking'); const lane = z.lane; until(() => z.phase === 3, 40); until(() => z.phase === 1, 10); ok(z.lane !== lane, 'it moves to other lanes');
    damageZombie(z, 1e6, 'heavy'); ok(S.zombies.some((q) => q.kind === 'big') && !S.boss, 'the driver climbs out');
  }
  yard('bus, patience', 10); { put('bus', 1, 9.6); for (const p of S.lanes) S.barricades[p].hp = 1; until(() => S.result, 400); ok(S.result && !S.result.won, 'at last it drives into the school'); }

  // ── the hero ──
  yard('stone', 13); {
    const z = put('walker', 2, 6), r = throwStone(z.id); ok(r.ok && !throwStone(z.id).ok && throwStone(z.id).why === '', 'reloading is refused without a message'); run(STONE_FLIGHT + 0.1); ok(z.act === 'stumble' && z.hp === z.hpMax - STONE_DMG, 'it stumbles and is hurt');
    const x = z.x; run(0.6); ok(z.x === x, 'it stands'); run(0.6); ok(z.act === 'walk', 'and walks on'); throwStone(z.id); run(0.4); ok(z.act === 'walk' && z.hp === z.hpMax - 2 * STONE_DMG, 'no second stumble at once'); run(STUMBLE_IMMUNE); throwStone(z.id); run(0.4); ok(z.act === 'stumble' && S.stats.stumbles === 2 && S.stats.stones === 3, 'later again');
  }
  for (const [d, t] of [['easy', 1.5], ['medium', 1], ['hard', 0.8]]) { yard('stone, ' + d, 13, { difficulty: d }); near(heroStats().stumble, t, 'the stumble of the level'); }
  yard('hero upgrades', 13); { S.up = { slingshot: true }; const a = heroStats(); ok(a.damage === 12 && a.flight === STONE_FLIGHT / 2, 'slingshot'); S.up.hands = true; near(heroStats().reload, 0.35, 'quick hands'); S.up.marbles = true; ok(heroStats().damage === 20 && heroStats().stumble === 1.5, 'marbles'); }
  yard('ricochet', 13, { upgrades: ['slingshot', 'hands', 'marbles', 'ricochet'] }); { const a = put('walker', 2, 6), b = put('walker', 1, 6.5), c = put('walker', 4, 6); throwStone(a.id); run(0.6); ok(a.hp < a.hpMax && b.hp < b.hpMax && c.hp === c.hpMax && b.act === 'stumble', 'one more zombie near it'); }
  yard('big shot', 13, { upgrades: ['slingshot', 'hands', 'marbles', 'ricochet', 'bigshot'] }); { const z = put('big', 2, 6); for (let i = 0; i < 7; i++) { throwStone(z.id); run(0.5); } const x = z.x, hp = z.hp; throwStone(z.id); run(0.3); near(hp - z.hp, UPGRADES.bigshot.bigDamage, 'every eighth is a chestnut'); ok(z.x > x + 0.8 && got('push').length === 1, 'and pushes'); }

  // ── the teachers ──
  yard('chemistry', 13); { const a = put('walker', 2, 6), b = put('walker', 4, 6); ok(useTeacher('chemistry', 2, 6).ok && !useTeacher('chemistry', 2, 6).ok, 'once, then it reloads'); run(2); near((6 - a.x) / (6 - b.x), TEACHERS.chemistry.slow, 'the puddle slows', 0.02); run(TEACHERS.chemistry.cd); ok(S.teachers.chemistry.cd === 0 && got('teacherReady').length === 1, 'ready again'); }
  yard('craft', 13); {
    const p = place('desk', 2, 3), q = place('desk', 1, 3); p.hp = q.hp = 100; S.barricades[2].hp = 0; S.barricades[2].broken = true; useTeacher('craft', 2, 3); ok(p.hp === p.hpMax && !S.barricades[2].broken && S.barricades[2].hp === S.barricades[2].hpMax && q.hp === 100, 'the lane is whole again');
    S.up.craft1 = true; p.hp = q.hp = 100; S.teachers.craft.cd = 0; useTeacher('craft', 2, 3); near(q.hp, 100 + (q.hpMax - 100) / 2, 'with Helping hands half of the lanes beside');
  }
  yard('pe', 13); { const a = put('big', 2, 6), b = put('big', 2, 7.8); useTeacher('pe', 2, 6); run(0.1); ok(a.act === 'stun' && a.hp === a.hpMax - TEACHERS.pe.damage && b.hp === b.hpMax, 'stuns and hits around'); run(TEACHERS.pe.stun); ok(a.act === 'walk', 'for its time'); }
  yard('cook', 15); { const a = put('walker', 2, 6), b = put('walker', 1, 3), c = put('walker', 4, 5), s = put('strongman', 2, 7); useTeacher('cook', 2, 5); const x = s.x; run(3); ok(a.act === 'eat' && b.act === 'eat' && Math.abs(b.x - 5) < 0.4, 'they come to eat'); ok(c.act === 'walk' && s.x < x, 'not the fourth lane, not a boss'); run(TEACHERS.cook.last); ok(a.act === 'walk', 'and go on'); }
  yard('teacher upgrades', 26); { S.up = { chemistry1: true, chemistry2: true, pe1: true, cook1: true }; ok(teacherStats('chemistry').r === 2 && teacherStats('chemistry').cd === TEACHERS.chemistry.up2.cd && teacherStats('pe').stun === 4.5 && teacherStats('cook').last === 9 && teacherStats('chemistry').name === 'Chemistry teacher', 'the numbers of up1 and up2'); }

  // ── the school's upgrades ──
  scene = 'school upgrades';
  {
    const p = Progress.empty(), start = (ids) => { p.upgrades = {}; for (const id of ids) p.upgrades[id] = true; return startDay(6, { difficulty: 'medium', progress: p }); };
    const base = start([]).parts;
    ok(start(['planks']).barricades[0].hp === 350 && start(['planks', 'lockers']).barricades[0].hp === 550 && start(['planks', 'lockers', 'shutters']).barricades[0].hp === 800, 'barricades');
    ok(start(['room1', 'room2']).livesMax === DIFFICULTY.medium.lives + 2, 'lives'); ok(start(['pocket', 'fund']).parts === base + 75, 'parts');
    start(['workshop']); S.barricades[1].hp = 100; near(repairPrice(1), Math.ceil(100 / REPAIR_HP * 0.7), 'cheaper repairs');
    start([]); const a = build('chalk', 0, 0).post; near(sellValue(a), Math.floor(50 * SELL_SHARE), 'a post sells for its share'); a.hp = a.hpMax / 2; near(sellValue(a), Math.floor(25 * SELL_SHARE), 'a damaged one for less');
    start(['receipts']); near(sellValue(build('chalk', 0, 0).post), 50, 'receipts'); const had = S.parts; ok(sellPost(S.posts[0]).ok && S.parts === had + 50 && !S.posts.length, 'sold');
    start([]); S.phase = 'break'; S.breakLeft = 10; const plain = earlyBonus(); start(['bell']); S.phase = 'break'; S.breakLeft = 10; ok(plain === 10 * EARLY_BONUS && earlyBonus() === plain * 1.5, 'early bell');
    start(['mop']); S.phase = 'wave'; S.wave = 1; for (const b of S.barricades) { b.hp = 0; b.broken = true; } const first = spawnZombie('walker', 2, 0.1, 1); events.length = 0; until(() => first.gone); ok(S.lives === S.livesMax && got('mop').length === 1, 'the mop sweeps one out'); const next = spawnZombie('walker', 2, 0.1, 1); until(() => next.gone); ok(S.lives === S.livesMax - 1, 'only one');
    S.weather.night = true; S.posts = []; ok(isLit(2, 5) === 0, 'dark'); S.up.lamps = true; ok(isLit(2, 5) === 1, 'lamps');
    let sum = 0; for (const id of UPGRADE_IDS) sum += UPGRADES[id].stars; ok(sum === 90, 'the board costs 90 stars');
  }

  // ── refusals ──
  scene = 'refusals';
  {
    startDay(3, { difficulty: 'medium' });
    const why = (r) => r.why, no = (r, text) => ok(!r.ok && r.why === text, text);
    no(canBuild('tennis', 2, 1), 'Opens on day {day}'); ok(canBuild('tennis', 2, 1).params.day === 11, 'names the day'); no(canBuild('chalk', 0, 1), 'Nobody comes this way today'); no(canBuild('chalk', 1, 5), 'A bench is in the way'); no(canBuild('chalk', 1, 8), 'Too close to the gate');
    build('chalk', 1, 0); no(canBuild('desk', 1, 0), 'Something stands here'); S.parts = 20; no(canBuild('chalk', 1, 1), '{n} parts short'); ok(canBuild('chalk', 1, 1).params.n === 30, 'names what is missing');
    S.parts = 500; upgradePost(S.posts[0]); no(canUpgrade(S.posts[0]), 'Opens on day {day}'); no(useTeacher('chemistry', 1, 3), 'Opens on day {day}'); no(repair(1), 'This barricade is whole'); no(throwStone(12345), 'Too late: already asleep'); ok(callNextWave() === 0, 'no wave to call before the first');
    const p = Progress.empty(); no(Progress.canBuy(p, 'planks'), 'Opens on day {day}'); p.stars.easy = { 1: 1, 2: 1 }; no(Progress.canBuy(p, 'planks'), '{n} stars short'); ok(Progress.canBuy(p, 'planks').params.n === 1, 'names the stars'); no(Progress.canBuy(p, 'hands'), 'Buy the one before it first'); no(Progress.canBuy(p, 'pe1'), 'Opens on day {day}'); ok(Progress.buy(p, 'slingshot').ok && Progress.starsFree(p) === 0, 'bought'); no(Progress.canBuy(p, 'slingshot'), 'Already bought'); Progress.reset(p); ok(Progress.starsFree(p) === 2, 'taken back');
    cheat(1); no(canBuild('chalk', 1, 1), 'The day is over'); void why;
  }

  // ── special days ──
  scene = 'delivery'; {
    startDay(7, { difficulty: 'medium' }); ok(S.belt.length === BELT_START, 'boxes wait at the start'); const kind = S.belt[0], n = S.belt.filter((k) => k === kind).length, parts = S.parts; ok(build(kind, 0, 0).ok && S.parts === parts && S.belt.filter((k) => k === kind).length === n - 1, 'building takes a box and no parts'); ok(sellValue(S.posts[0]) === 0, 'a free post sells for nothing');
    S.belt = []; ok(canBuild('chalk', 0, 1).why === 'Wait for this box on the belt', 'nothing without a box'); run(20); ok(!S.belt.length, 'the belt stands before the first wave'); startWaves(); run(BELT_PERIOD * 8); ok(S.belt.length === BELT_MAX, 'and fills up to its limit');
  }
  scene = 'slingshot'; {
    startDay(14, { difficulty: 'medium' }); ok(S.posts.length === DAYS[14].prebuilt.length && !canBuild('chalk', 0, 0).ok, 'walls stand, nothing is built'); ok(heroStats().damage === SLING_BASE * SLING_DAMAGE && heroStats().reload === HERO_RELOAD * SLING_RELOAD, 'the stones are strong and fast'); ok(teacherStats('chemistry').cd === TEACHERS.chemistry.cd * SLING_TEACHERS && S.teachers.chemistry.cdMax === teacherStats('chemistry').cd, 'teachers twice as often');
  }

  // ── the course of a day ──
  scene = 'waves'; {
    startDay(1, { difficulty: 'medium', seed: 5 }); run(5); ok(S.phase === 'ready' && !S.zombies.length, 'waits for the player'); startWaves(); ok(S.phase === 'wave' && S.wave === 1 && S.incoming.length === 0, 'the first wave'); simStep(SIM_DT); ok(S.incoming.length > 0 && S.incoming[0].in <= INCOMING_TIME && S.incoming[0].lane === 2, 'a shadow first');
    until(() => S.phase === 'break'); near(S.breakLeft, WAVE_BREAK, 'a break', 0.1); const parts = S.parts, paid = callNextWave(); ok(paid > 0 && S.parts === parts + paid && S.wave === 2, 'calling the wave pays');
    startDay(2, { difficulty: 'hard', seed: 5 }); ok(S.breakLeft === DIFFICULTY.hard.firstWave, 'Hard has a clock'); run(DIFFICULTY.hard.firstWave + 0.2); ok(S.phase === 'wave', 'and starts by itself');
    startDay(2, { difficulty: 'easy', seed: 5 }); startWaves(); S.barricades[1].hp = 100; until(() => S.phase === 'break'); near(S.barricades[1].hp, 100 + BARRICADE_HP * DIFFICULTY.easy.freeRepair, 'a free repair in the break');
    const n = (d) => { startDay(9, { difficulty: d, seed: 5 }); let k = 0; for (let w = 1; w <= S.waves; w++) k += planWave(w).length; return k; }; let raw = 0; for (const w of DAYS[9].waves) for (const g of w) raw += g.n; near(n('medium'), raw, 'the zombies of Medium'); near(n('easy') / raw, DIFFICULTY.easy.count, 'of Easy', 0.03); near(n('hard') / raw, DIFFICULTY.hard.count, 'of Hard', 0.03);
  }
  scene = 'stars'; {
    const end = (lost) => { startDay(4, { difficulty: 'medium' }); S.lives -= lost; cheat(1); S.cheated = false; return S.result; };
    ok(end(0).stars === 3 && end(1).stars === 2 && end(3).stars === 2 && end(4).stars === 1, 'three, two, one'); startDay(4, { difficulty: 'medium' }); cheat(2); ok(S.result.stars === 0 && !S.result.won, 'none for a lost day');
    const p = Progress.empty(); startDay(5, { difficulty: 'hard', progress: p }); cheat(1); ok(Progress.finish(p, S).reward === null && Progress.nextDay(p) === 1, 'a cheated day does not count'); S.cheated = false; const f = Progress.finish(p, S); ok(f.newBest && f.reward === 'balloon' && p.stars.hard[5] === 3, 'a won day does'); ok(!Progress.finish(p, S).newBest && Progress.finish(p, S).reward === null, 'once');
    ok(Progress.openPosts(p, 5).join() === 'chalk,desk' && Progress.openPosts(p, 6).includes('balloon') && Progress.maxLevel(1) === 1 && Progress.maxLevel(7) === 2 && Progress.maxLevel(8) === 3 && !Progress.masteriesOpen(15) && Progress.masteriesOpen(16), 'what is open');
    ok(Progress.loadout(p, 16).posts.length === 6 && Progress.loadout(p, 16, { posts: ['soap', 'chalk'], teachers: ['cook'] }).posts.includes('soap') && Progress.loadout(p, 26).teachers.length === 3, 'the pick of a day');
  }
  scene = 'cheats'; {
    startDay(5, { difficulty: 'medium', seed: 2 }); startWaves(); const parts = S.parts; ok(cheat(3) && S.parts === parts + CHEAT_PARTS && S.cheated, 'parts'); run(3); cheat(5); ok(S.zombies.every(zombieOut) && S.stats.knocked > 0, 'knocked out'); cheat(4); ok(S.wave === 2, 'the next wave'); S.barricades[0].hp = 1; S.lives = 1; cheat(6); ok(S.lives === S.livesMax && S.barricades[0].hp === S.barricades[0].hpMax, 'whole'); useTeacher('chemistry', 1, 3); cheat(7); ok(S.teachers.chemistry.cd === 0, 'teachers'); cheat(8); run(4); ok(S.wave === S.waves && S.boss, 'the boss'); ok(!cheat(9), 'no such cheat here');
  }

  // ── determinism, NaN, every day ends ──
  scene = 'determinism'; {
    const print = (seed) => { const r = Bot.playDay(12, 'hard', 'good', seed, Bot.usualProgress(12, 'good'), 1); return JSON.stringify([r, S.time, S.zombies, S.posts, S.barricades, S.parts]); };
    const a = print(4), b = print(4); ok(a === b, 'the same seed gives the same day'); ok(a !== print(5), 'another seed another one');
  }
  scene = 'whole days'; {
    const bad = (o, path, depth) => { for (const k in o) { const v = o[k]; if (typeof v === 'number' && Number.isNaN(v)) return path + '.' + k; if (v && typeof v === 'object' && depth && k !== 'def' && k !== 'diff') { const b = bad(v, path + '.' + k, depth - 1); if (b) return b; } } return null; };
    let nan = null, lanes = true; GameEvents.on('waveStart', () => { nan = nan || bad(S, 'S', 3); lanes = lanes && S.zombies.every((z) => z.lane >= 0 && z.lane < LANES && z.x <= 11 && z.x > -1); });
    for (let day = 1; day <= DAY_COUNT; day++) {
      if (!DAYS[day].waves.length) continue;
      for (const policy of ['nothing', 'simple', 'good']) { const r = Bot.playDay(day, 'hard', policy, 1, Bot.usualProgress(day, policy), 1); ok(!r.stuck, `day ${day}, ${policy}: comes to an end`); if (policy === 'good') ok(r.empty < 20, `day ${day}: never 20 s with an empty yard (${r.empty.toFixed(0)} s)`); }
      for (const w of DAYS[day].waves) ok(Math.min(...w.map((g) => g.at)) <= 3, `day ${day}: each wave starts at once`);
      ok(DAYS[day].waves.every((w) => w.every((g) => ZOMBIES[g.kind].boss || ZOMBIES[g.kind].from <= day)), `day ${day}: no zombie before its day`);
    }
    ok(!nan, 'no NaN: ' + nan); ok(lanes, 'zombies stay in the yard');
  }
  scene = 'events'; { for (const t of TYPES) ok(seen[t] > 0, t + ' is emitted'); ok(!bare.size, 'with all their fields: ' + [...bare].join(' ')); }
  return { passed, failed };
}

const r = ctx.run('(' + scenes.toString() + ')()');
console.log(`sim-check: ${r.passed} checks passed, ${r.failed} failed`);
process.exitCode = r.failed ? 1 : 0;
