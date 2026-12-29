#!/usr/bin/env node
'use strict';

// School Defence — plays days in Node through the public functions of sim/ only (build, upgradePost, throwStone,
// useTeacher, repair, callNextWave), at human speed, and prints how they went. The table of docs/balance.md.
//
//   node school-defence/tools/day-bot.js [--days 1-14] [--difficulty easy,medium,hard] [--policy nothing,simple,good] [--seeds 5]
//        --campaign   day after day with the stars earned being spent (a lost day is tried again up to 3 times, then
//                     counts as one star); without it a day starts with the upgrades its stars would have bought
//        --margin     instead of the table: how many times healthier the zombies may be before the policy wins less than
//                     half of the days (1.00 = on the edge; the measure of how hard a day is)
//        --log        one day step by step (with --days N --difficulty D --policy P)
//        --check      exits with an error when a goal of docs/balance.md is missed (tools/run-order.sh)
//
// Policies: nothing (builds nothing, throws nothing); simple (the cheapest shooter lane by lane, a stone now and then);
// good (looks at what comes, walls, mixed posts, levels, teachers on packs, repairs, stones that interrupt).

const os = require('os'), { fork } = require('child_process');
const load = require('./sim-load');

// runs inside the game's context
function botCode() {
  const ACT_GAP = 0.7;          // s between two actions of the hand
  const LOOK_GAP = 0.2;         // s between two looks at the yard when there is nothing to do
  const STONE_HITS = 0.7;       // the share of taps that find their zombie
  const FASTEST_TAP = 0.3;      // s between two stones at best
  const LAZY_STONE = 1.6;       // s between the stones of the simple player (a fifth of it when stones are all there is)
  const DAY_LIMIT = 1500;       // s: longer means a day that does not end
  const STARS = { nothing: [1], simple: [2, 1, 2], good: [3, 2, 3] };
  const SHOPPING = {
    nothing: [],
    simple: ['slingshot', 'planks', 'pocket', 'room1', 'hands', 'lockers', 'fund', 'mop'],
    good: ['slingshot', 'pocket', 'hands', 'planks', 'marbles', 'fund', 'ricochet', 'chemistry1', 'room1', 'pe1', 'lockers', 'bell', 'bigshot', 'chemistry2', 'mop', 'workshop', 'pe2', 'room2']
  };

  function shop(p, policy) {
    for (const id of SHOPPING[policy]) { if (p.upgrades[id]) continue; if (!Progress.buy(p, id).ok) break; }
  }
  // the progress a player of this kind would have on the morning of a day
  function usualProgress(day, policy) {
    const p = Progress.empty(), s = STARS[policy];
    for (let d = 1; d < day; d++) { p.stars.medium[d] = s[d % s.length]; shop(p, policy); }
    return p;
  }

  // ── what a player sees ──
  const alive = () => S.zombies.filter((z) => !zombieOut(z) && z.x <= 9.4);
  const health = (z) => z.hp + z.armour * (z.kind === 'sign' ? 0.8 : 1.6);
  const shooters = (lane) => S.posts.filter((p) => p.lane === lane && POSTS[p.kind].damage > 0);
  function firepower(p) {
    const s = postStats(p.kind, p.level, p.mastery);
    const many = p.kind === 'balloon' ? 1.8 : p.kind === 'books' ? 0.8 : 1;
    return s.damage * s.rate * many * (p.kind === 'chalk' && S.weather.rain ? 0.75 : 1);
  }
  const free = (kind, lane, cols) => cols.find((col) => !S.blocked[lane + ',' + col] && !postAt(lane, col, POSTS[kind].floor));
  const open = (kind) => S.belt ? S.belt.includes(kind) : S.loadout.posts.includes(kind);
  const count = (kind, lane) => S.posts.filter((p) => p.kind === kind && p.lane === lane).length;

  // ── the simple player ──
  function simpleAct() {
    if (S.def.special === 'slingshot') return false;
    if (S.belt && !S.belt.some((k) => k !== 'desk')) {
      if (!S.belt.length) return false;
      const lane = S.lanes.slice().sort((a, b) => count('desk', a) - count('desk', b))[0], col = free('desk', lane, [5, 6, 4, 7]);
      return col !== undefined && build('desk', lane, col).ok;
    }
    const kind = S.belt ? S.belt.find((k) => k !== 'desk') : 'chalk';
    const lane = S.lanes.slice().sort((a, b) => shooters(a).length - shooters(b).length)[0];
    const col = free(kind, lane, [0, 1, 2, 3, 4, 5, 6, 7]);
    return col !== undefined && build(kind, lane, col).ok;
  }
  const simpleStone = () => alive().sort((a, b) => a.x - b.x)[0];

  // ── the good player ──
  function goodStone() {
    let best = null, top = -Infinity;
    for (const z of alive()) {
      const ahead = S.posts.some((p) => p.lane === z.lane && !POSTS[p.kind].floor && !POSTS[p.kind].tall && z.x - (p.col + 1) > -0.1 && z.x - (p.col + 1) < 1.3);
      let v = 20 - z.x * 1.5;
      if (z.act === 'cast') v += 100;
      else if (z.flags.pole && ahead) v += 60;
      else if (z.flags.sign && !z.flags.signDown && z.x < 7) v += 14;
      if (S.time < z.immuneUntil && z.act !== 'cast') v -= 9;
      if (z.kind === 'runner' || z.kind === 'rider') v += 5;
      if (!shooters(z.lane).some((p) => p.col < z.x)) v += 8;
      if (z.boss) v -= 4;
      if (v > top) { top = v; best = z; }
    }
    return best;
  }
  function goodTeacher() {
    const zs = alive();
    if (!zs.length) return false;
    const ready = (id) => S.teachers[id] && S.teachers[id].cd <= 0;
    const packAt = (r) => {
      let best = { v: 0 };
      for (const z of zs) {
        if (z.x < 1 || z.x > 8.5) continue;
        const v = zs.reduce((n, o) => n + (inArea(o, z.lane, z.x, r) ? Math.min(3, health(o) / 100) * (o.x < 4 ? 1.5 : 1) : 0), 0);
        if (v > best.v) best = { v, lane: z.lane, x: z.x };
      }
      return best;
    };
    if (ready('pe')) { const k = packAt(teacherStats('pe').r); if (k.v >= 4.5) return useTeacher('pe', k.lane, k.x).ok; }
    if (ready('chemistry')) { const k = packAt(teacherStats('chemistry').r); if (k.v >= 3.5) return useTeacher('chemistry', k.lane, Math.max(0.5, k.x - 0.7)).ok; }
    if (ready('cook')) { const k = packAt(2); if (k.v >= 5) return useTeacher('cook', k.lane, Math.min(8.5, k.x + 0.5)).ok; }
    if (ready('craft')) {
      for (const lane of S.lanes) {
        const b = S.barricades[lane];
        const lost = b.hpMax - b.hp + S.posts.reduce((n, p) => n + (p.lane === lane ? (p.hpMax - p.hp) * (POSTS[p.kind].damage ? 2 : 1) : 0), 0);
        if (lost > 260) return useTeacher('craft', lane, 1).ok;
      }
    }
    return false;
  }
  function goodRepair() {
    for (const lane of S.lanes) {
      const b = S.barricades[lane];
      const near = alive().some((z) => z.lane === lane && z.x < 4);
      if (b.broken && near && S.parts >= 25) return repair(lane).ok;
      if (b.hp < b.hpMax * 0.5 && S.parts >= 25 && (near || S.parts > 120)) return repair(lane).ok;
    }
    return false;
  }
  // what the day brings (the briefing shows it)
  function dayKinds() { return Progress.dayZombies(S.day); }
  function goodBuild() {
    if (S.def.special === 'slingshot') {
      const p = S.posts.filter((q) => q.kind === 'desk' && canUpgrade(q).ok).sort((a, b) => a.hp - b.hp)[0];
      return !!p && S.parts >= upgradePrice(p) + 60 && upgradePost(p).ok;
    }
    const zs = alive(), kinds = dayKinds();
    const lanes = S.lanes.map((lane) => {
      const mine = zs.filter((z) => inLane(z, lane));
      const power = shooters(lane).reduce((n, p) => n + firepower(p), 0);
      const threat = mine.reduce((n, z) => n + health(z) * (z.x < 4 ? 1.6 : 1), 0) + S.incoming.filter((q) => q.lane === lane).length * 100;
      return { lane, power, threat, mine, need: (threat + 150) / (power + 4) };
    }).sort((a, b) => b.need - a.need);
    const jumpers = kinds.includes('jumper'), armour = kinds.some((k) => k === 'bucket' || k === 'big' || k === 'sign');
    let best = null;
    const offer = (v, price, act) => { if (v > 0 && (!best || v > best.v)) best = { v, price, act }; };
    lanes.forEach((l, i) => {
      const weight = l.need, shoots = shooters(l.lane);
      const gain = (kind, power, cols, extra) => {
        if (!open(kind)) return;
        const col = free(kind, l.lane, cols), price = S.belt ? 1 : POSTS[kind].price;
        if (col === undefined) return;
        offer(weight * power / (S.belt ? 60 : price) * (extra || 1), S.belt ? 0 : price, () => build(kind, l.lane, col).ok);
      };
      const back = [1, 0, 2, 3, 4];
      gain('chalk', firepower({ kind: 'chalk', level: 1 }), back);
      gain('tennis', firepower({ kind: 'tennis', level: 1 }), back);
      // a splash is for packs and for what hides behind a sign; one for two lanes is enough at first
      gain('balloon', firepower({ kind: 'balloon', level: 1 }), back, l.power < 14 ? 0.6 : count('balloon', l.lane) ? 0.7 : armour ? 1.6 : 1.2);
      gain('books', firepower({ kind: 'books', level: 1 }), [3, 4, 2], l.power < 14 ? 0.5 : count('books', l.lane) ? 0.8 : armour ? 1.5 : 0.7);
      if (l.power >= 14 && !count('desk', l.lane)) gain('desk', 14, jumpers ? [6, 5, 7] : [5, 6, 4], shoots.length > 1 ? 1.2 : 0.8);
      if (l.power >= 28 && count('soap', l.lane) < 2) gain('soap', 9, [6, 5, 7, 4], jumpers || kinds.includes('runner') ? 1 : 0.6);
      for (const p of shoots) {
        const can = canUpgrade(p);
        if (p.level >= Progress.maxLevel(S.day) || (can.why && can.why !== '{n} parts short')) continue;
        const add = firepower({ kind: p.kind, level: p.level + 1 }) - firepower(p);
        offer(weight * add / can.price * (free('chalk', l.lane, back) === undefined ? 1.4 : 0.95), can.price, () => upgradePost(p).ok);
      }
    });
    if (!best) return false;
    if (best.price > S.parts) {
      // saves for it while nothing presses, else takes the quick help
      const pressed = lanes[0].threat > lanes[0].power * 6 || S.phase === 'ready';
      if (!pressed) return false;
      const col = open('chalk') ? free('chalk', lanes[0].lane, [1, 0, 2, 3, 4]) : undefined;
      return col !== undefined && canBuild('chalk', lanes[0].lane, col).ok && build('chalk', lanes[0].lane, col).ok;
    }
    return best.act();
  }
  function goodCall() {
    if (S.phase !== 'break' || S.breakLeft < 4) return false;
    const zs = alive();
    const calm = S.lanes.every((lane) => {
      const power = shooters(lane).reduce((n, p) => n + firepower(p), 0);
      return zs.filter((z) => inLane(z, lane)).reduce((n, z) => n + health(z), 0) < power * 3 && S.barricades[lane].hp > S.barricades[lane].hpMax * 0.4;
    });
    return calm && zs.length < 4 && callNextWave() > 0;
  }

  const POLICIES = {
    nothing: { act: () => false, stone: () => null, every: 9 },
    simple: { act: simpleAct, stone: simpleStone, every: LAZY_STONE },
    good: { act: () => goodRepair() || goodTeacher() || goodBuild() || goodCall(), stone: goodStone, every: 0 }
  };

  // One day. Returns the figures of the table.
  function playDay(day, difficulty, policy, seed, progress, hpFactor, log) {
    startDay(day, { difficulty, seed, progress, hpFactor });
    const bot = POLICIES[policy], chance = makeRng(seed * 31 + day * 7 + 5);
    let handAt = 0, stoneAt = 0, startedAt = null, wasted = 0, emptyFor = 0, longestEmpty = 0, partsSum = 0, steps = 0, most = 0;
    while (!S.result && S.time < DAY_LIMIT) {
      simStep(SIM_DT);
      if (S.result) break;
      if (S.phase !== 'ready') {
        if (startedAt === null) startedAt = S.time;
        const n = alive().length;
        most = Math.max(most, n);
        emptyFor = n ? 0 : emptyFor + SIM_DT;
        longestEmpty = Math.max(longestEmpty, emptyFor);
        partsSum += S.parts; steps++;
      }
      let acted = false;
      if (S.time >= handAt) {
        const before = S.parts;
        acted = bot.act();
        if (acted) { handAt = S.time + ACT_GAP; stoneAt = Math.max(stoneAt, S.time + ACT_GAP / 2); if (log) log(before); }
        else if (S.phase === 'ready') startWaves();
        else handAt = S.time + LOOK_GAP;
      }
      if (!acted && S.time >= stoneAt && S.hero.reload <= 0) {
        const z = bot.stone();
        if (z) {
          const gap = Math.max(FASTEST_TAP, heroStats().reload, S.def.special === 'slingshot' ? bot.every / 5 : bot.every);
          if (chance() < STONE_HITS) throwStone(z.id);
          stoneAt = S.time + gap;
        }
      }
    }
    const r = S.result;
    return {
      stuck: !r, won: !!r && r.won, stars: r ? r.stars : 0, lost: r ? r.livesLost : 0, minutes: (S.time - (startedAt || 0)) / 60,
      parts: S.parts, meanParts: steps ? partsSum / steps : 0, empty: longestEmpty, most, wave: S.wave, stats: S.stats, posts: S.posts.length
    };
  }
  return { playDay, usualProgress, shop };
}

function makeBot() {
  const ctx = load();
  ctx.run('var Bot = (' + botCode.toString() + ')();');
  return ctx;
}

// ── the command line ──

async function main() {
  const arg = (name, base) => { const i = process.argv.indexOf('--' + name); return i < 0 ? base : process.argv[i + 1]; };
  const flag = (name) => process.argv.includes('--' + name);
  const [from, to] = arg('days', '1-14').split('-').map(Number);
  const days = []; for (let d = from; d <= (to || from); d++) days.push(d);
  const difficulties = arg('difficulty', 'easy,medium,hard').split(',');
  const policies = arg('policy', 'nothing,simple,good').split(',');
  const seeds = Number(arg('seeds', 5));
    const pad = (v, n) => String(v).padStart(n);
  const mean = (list, f) => list.reduce((n, r) => n + f(r), 0) / list.length;

  if (flag('log')) {
    const ctx = makeBot(), Bot = ctx.Bot, p = Bot.usualProgress(days[0], policies[0]);
    console.log('upgrades: ' + Object.keys(p.upgrades).join(' '));
    let last = '';
    const say = (s) => console.log(ctx.run('S.time').toFixed(1).padStart(6) + '  ' + s);
    ctx.run('var sayBot;'); ctx.sayBot = say;
    ctx.run(`for (const e of ['build', 'upgrade']) GameEvents.on(e, (d) => sayBot(e + ' ' + d.post.kind + d.post.level + ' lane ' + d.post.lane + ' col ' + d.post.col + '   parts ' + S.parts));
      for (const e of ['postFall', 'barricadeBreak', 'through', 'repair', 'teacher', 'bossCome', 'bossCast', 'bossCancel']) GameEvents.on(e, (d) => sayBot('  ' + e + ' ' + JSON.stringify({ lane: d.lane, id: d.id, x: d.x && +d.x.toFixed(1), kind: d.post && d.post.kind, z: d.z && d.z.kind, lives: d.lives })));
      GameEvents.on('waveStart', (d) => sayBot('== wave ' + d.wave + '   parts ' + S.parts + '   zombies ' + S.zombies.length + '   posts ' + S.posts.length));`);
    const r = Bot.playDay(days[0], difficulties[0], policies[0], Number(arg('seed', 1)), p, Number(arg('hp', 1)), () => {});
    console.log(last + JSON.stringify(r));
    return;
  }

  // the work is split over a few processes: one day (or one campaign) each
  const jobs = [];
  for (const policy of policies) for (const difficulty of difficulties) {
    if (flag('campaign')) for (let s = 1; s <= seeds; s++) jobs.push({ job: 'campaign', policy, difficulty, days, seed: s });
    else for (const day of days) jobs.push({ job: flag('margin') ? 'margin' : 'day', policy, difficulty, day, seeds });
  }
  const done = await runJobs(jobs);

  if (flag('margin')) {
    console.log('how much healthier the zombies may be before less than half of the days are won');
    console.log('day  ' + policies.map((p) => difficulties.map((d) => pad(p.slice(0, 6) + ' ' + d.slice(0, 1), 9)).join(' ')).join(' '));
    for (const day of days) console.log(pad(day, 3) + '  ' + policies.map((p) => difficulties.map((d) =>
      pad(done.find((j) => j.policy === p && j.difficulty === d && j.day === day).result.toFixed(2), 9)).join(' ')).join(' '));
    return;
  }

  const table = {}, fails = [];
  for (const policy of policies) for (const difficulty of difficulties) for (const day of days) {
    const mine = done.filter((j) => j.policy === policy && j.difficulty === difficulty);
    const runs = flag('campaign') ? mine.map((j) => j.result[days.indexOf(day)]) : mine.find((j) => j.day === day).result;
    if (runs.some((r) => r.stuck)) fails.push(`day ${day} ${difficulty} ${policy}: the day does not end`);
    table[policy + difficulty + day] = {
      won: mean(runs, (r) => r.won ? 100 : 0), stars: mean(runs, (r) => r.stars), lost: mean(runs, (r) => r.lost), minutes: mean(runs, (r) => r.minutes),
      parts: mean(runs, (r) => r.parts), meanParts: mean(runs, (r) => r.meanParts), empty: Math.max(...runs.map((r) => r.empty)), most: Math.max(...runs.map((r) => r.most))
    };
  }
  console.log(`${seeds} seeds${flag('campaign') ? ', campaign' : ''}.  won %, stars, lives lost, minutes, parts left at the end (mean during the day)`);
  for (const policy of policies) {
    console.log('\n' + policy.toUpperCase().padEnd(5) + difficulties.map((d) => d.padStart(11).padEnd(38)).join('|'));
    for (const day of days) {
      console.log(pad(day, 3) + '  ' + difficulties.map((d) => {
        const t = table[policy + d + day];
        return `${pad(t.won.toFixed(0), 4)}% ${t.stars.toFixed(1)}* -${pad(t.lost.toFixed(1), 4)} ${t.minutes.toFixed(1)}m ${pad(t.parts.toFixed(0), 4)} (${pad(t.meanParts.toFixed(0), 3)}) ${pad(t.most, 2)}z`;
      }).join(' | '));
    }
  }
  if (flag('check')) {
    const want = (ok, text) => { if (!ok) fails.push(text); };
    for (const day of days) for (const d of difficulties) {
      const nothing = table['nothing' + d + day], simple = table['simple' + d + day], good = table['good' + d + day];
      if (nothing) want(nothing.won === 0, `day ${day} ${d}: won with nothing built`);
      if (simple && d === 'easy' && day <= 10) want(simple.won >= 60, `day ${day} easy: the simple player wins only ${simple.won.toFixed(0)} %`);
      if (simple && d === 'hard' && day >= 5) want(simple.won <= 50, `day ${day} hard: the simple player wins ${simple.won.toFixed(0)} %`);
      if (good && d !== 'hard') want(good.won >= 80 && good.stars >= 1.8, `day ${day} ${d}: the good player wins ${good.won.toFixed(0)} % with ${good.stars.toFixed(1)} stars`);
      if (good && d === 'hard') want(good.won >= 50, `day ${day} hard: the good player wins only ${good.won.toFixed(0)} %`);
// the simple player never calls a wave early: that is how long a day is
      if (simple && simple.won >= 90) want(simple.minutes >= (day === 1 ? 1.3 : day <= 3 ? 1.9 : 2.7) && simple.minutes <= 6.5, `day ${day} ${d}: ${simple.minutes.toFixed(1)} minutes`);
    }
  }
  for (const f of fails) console.log('FAIL: ' + f);
  if (flag('check')) console.log(fails.length ? `day-bot: ${fails.length} goals missed` : 'day-bot: every goal is met');
  if (fails.length) process.exitCode = 1;
}

// one job in a worker process
function work(Bot, j) {
  if (j.job === 'campaign') {
    const p = Bot.usualProgress(j.days[0], j.policy), list = [];
    for (const day of j.days) {
      const r = Bot.playDay(day, j.difficulty, j.policy, j.seed, p, 1);
      list.push(r);
      let stars = r.stars;
      for (let again = 1; again < 3 && !stars; again++) stars = Bot.playDay(day, j.difficulty, j.policy, j.seed + 100 * again, p, 1).stars;
      p.stars[j.difficulty][day] = stars || 1;
      Bot.shop(p, j.policy);
    }
    return list;
  }
  const progress = Bot.usualProgress(j.day, j.policy);
  if (j.job === 'day') { const list = []; for (let s = 1; s <= j.seeds; s++) list.push(Bot.playDay(j.day, j.difficulty, j.policy, s, progress, 1)); return list; }
  const wins = (k) => { let n = 0; for (let s = 1; s <= j.seeds; s++) if (Bot.playDay(j.day, j.difficulty, j.policy, s, progress, k).won) n++; return n / j.seeds; };
  let lo = 0.6, hi = 3;
  for (let i = 0; i < 5; i++) { const m = Math.sqrt(lo * hi); if (wins(m) >= 0.5) lo = m; else hi = m; }
  return Math.sqrt(lo * hi);
}
function runJobs(jobs) {
  const next = jobs.map((j, i) => i).reverse(), n = Math.min(jobs.length, Math.max(1, Math.floor(os.cpus().length / 2)));
  return new Promise((resolve, reject) => {
    let left = jobs.length;
    for (let i = 0; i < n; i++) {
      const child = fork(__filename, ['--worker']);
      const give = () => { if (next.length) { const k = next.pop(); child.send({ k, job: jobs[k] }); } else child.disconnect(); };
      child.on('message', ({ k, result }) => { jobs[k].result = result; if (!--left) resolve(jobs); give(); });
      child.on('exit', (code) => { if (code) reject(new Error('a worker stopped with an error')); });
      give();
    }
  });
}

if (process.argv.includes('--worker')) {
  const Bot = makeBot().Bot;
  process.on('message', ({ k, job }) => process.send({ k, result: work(Bot, job) }));
} else if (require.main === module) main().catch((e) => { console.log('FAIL: ' + e.stack); process.exitCode = 1; });
module.exports = makeBot;
