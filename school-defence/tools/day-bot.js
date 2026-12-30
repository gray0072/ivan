#!/usr/bin/env node
'use strict';

// School Defence — plays days in Node with the players of tools/bot-players.js and prints how they went: the tables of
// docs/balance.md. The work is split over at most WORKERS processes.
//
//   node school-defence/tools/day-bot.js [--days 1-30] [--difficulty easy,medium,hard] [--policy simple,human,good] [--seeds 5]
//        --campaign   day after day with the stars earned being spent (a lost day is tried again up to 3 times, then
//                     counts as one star); without it a day starts with the upgrades its stars would have bought
//        --tries 5    how often a lost day is played in a --campaign at most (3)
//        --margin     instead of the table: how many times healthier the zombies may be before the player wins less than
//                     half of the days (1.00 = on the edge; the measure of how hard a day is)
//        --edge       how wide the middle ground of a day is: won % · stars at 0.7 … 2.0 times the health of the zombies
//                     (--at 0.8,1,1.2 for others)
//        --ways       is there one way to win everything: good+only:<post> for each post, good+no:teachers, good+no:stones,
//                     how much each post is missed (good+no:<post>) and whether it is worth its parts (good+with:<post>); on Medium, the days of --days; with --margin
//                     too; --few leaves out the last two
//        --from 101   the first seed (the days were tuned on 1–28: a last table is made with others)
//        --hp 1.3     the zombies so many times healthier (with the table and --ways)
//        --log        one day step by step (with --days N --difficulty D --policy P --seed S)
//        --check      exits with an error when a goal of docs/balance.md is missed (tools/run-order.sh)

const { fork } = require('child_process');
const load = require('./sim-load');
const Bot = require('./bot-players');
const WORKERS = 6;

const mean = (list, f) => list.reduce((n, r) => n + f(r), 0) / list.length;
const pad = (v, n) => String(v).padStart(n);

function logDay(day, difficulty, player, seed, hp) {
  const p = Bot.usualProgress(day, player);
  console.log('upgrades: ' + Object.keys(p.upgrades).join(' '));
  const say = (s) => console.log(S.time.toFixed(1).padStart(6) + '  ' + s);
  GameEvents.on('dayStart', () => say('posts: ' + S.loadout.posts.join(' ') + '   teachers: ' + S.loadout.teachers.join(' ')));
  for (const e of ['build', 'upgrade']) GameEvents.on(e, (d) => say(`${e} ${d.post.kind}${d.post.level}${d.post.mastery || ''} lane ${d.post.lane} col ${d.post.col}   parts ${S.parts}`));
  for (const e of ['postFall', 'barricadeBreak', 'through', 'repair', 'teacher', 'bossCome', 'bossCast', 'bossMove', 'bossCancel', 'bossPart', 'dawn']) {
    GameEvents.on(e, (d) => say('  ' + e + ' ' + JSON.stringify({ lane: d.lane, id: d.id, x: d.x && +d.x.toFixed(1), kind: d.post && d.post.kind, move: d.move, part: d.part, z: d.z && d.z.kind, zx: d.z && +d.z.x.toFixed(1), lives: d.lives })));
  }
  GameEvents.on('waveStart', (d) => say(`== wave ${d.wave}   parts ${S.parts}   zombies ${S.zombies.length}   posts ${S.posts.length}`));
  const r = Bot.playDay(day, difficulty, player, seed, p, hp, () => {});
  console.log(JSON.stringify(r));
}

async function main() {
  const arg = (name, usual) => { const i = process.argv.indexOf('--' + name); return i < 0 ? usual : process.argv[i + 1]; };
  const flag = (name) => process.argv.includes('--' + name);
  const days = [];
  for (const part of arg('days', '1-30').split(',')) { const [from, to] = part.split('-').map(Number); for (let d = from; d <= (to || from); d++) days.push(d); }
  const difficulties = arg('difficulty', flag('ways') ? 'medium' : 'easy,medium,hard').split(',');
  let players = arg('policy', flag('ways') ? 'good' : flag('check') ? 'nothing,simple,child,human,good' : 'simple,human,good').split(',');
  const seeds = Number(arg('seeds', flag('ways') ? 4 : 5));

  if (flag('log')) { logDay(days[0], difficulties[0], players[0], Number(arg('seed', 1)), Number(arg('hp', 1))); return; }

  const at = arg('at', EDGE).split(',').map(Number);
  load();
  const kind = flag('margin') ? 'margin' : flag('edge') ? 'edge' : 'day';
  if (flag('ways')) {
    const who = players[0];
    players = [who, who + '+no:teachers', who + '+no:stones', ...POST_IDS.map((id) => `${who}+only:${id}`), ...(flag('few') ? [] : ['no', 'with'].flatMap((how) => POST_IDS.map((id) => `${who}+${how}:${id}`)))];
  }
  const jobs = [];
  for (const player of players) for (const difficulty of difficulties) {
    if (flag('campaign')) for (let s = 1; s <= seeds; s++) jobs.push({ job: 'campaign', player, difficulty, days, seed: s + Number(arg('from', 1)) - 1, tries: Number(arg('tries', 3)) });
    else for (const day of days) {
      const what = player.match(/\+(?:only|no|with):(\w+)/), post = what && POSTS[what[1]];
      if (post && post.opens > day) continue;
      if (flag('check') && player === 'child' && day > CHILD_DAYS) continue;
      if (flag('check') && CHECK_NOT.includes(player + ' ' + difficulty)) continue;
      const n = flag('check') ? CHECK_SEEDS[player] : seeds;
      jobs.push({ job: kind, player, difficulty, day, seeds: n, from: Number(arg('from', 1)), hp: Number(arg('hp', 1)), at });
    }
  }
  const done = await runJobs(jobs);
  const of = (player, difficulty, day) => done.find((j) => j.player === player && j.difficulty === difficulty && j.day === day);

  if (flag('margin') && !flag('ways')) {
    console.log('how much healthier the zombies may be before less than half of the days are won');
    console.log('day  ' + players.map((p) => difficulties.map((d) => pad(p.slice(0, 6) + ' ' + d.slice(0, 1), 9)).join(' ')).join(' '));
    for (const day of days) console.log(pad(day, 3) + '  ' + players.map((p) => difficulties.map((d) => pad(of(p, d, day).result.toFixed(2), 9)).join(' ')).join(' '));
    return;
  }
  if (flag('edge')) {
    console.log('won % · mean stars at so many times the health of the zombies: ' + at.join(' '));
    for (const p of players) for (const d of difficulties) for (const day of days) console.log(`${p} ${d} ${pad(day, 2)}  ` + of(p, d, day).result.map((r) => `${pad(r.won, 3)}·${r.stars.toFixed(1)}`).join('  '));
    return;
  }
  if (flag('ways')) {
    console.log(`${flag('margin') ? 'margin' : 'won % · mean stars'}, ${seeds} seeds, ${difficulties[0]}; a post is not tried before its day`);
    console.log(' '.repeat(18) + days.map((d) => pad(d, 7)).join(''));
    for (const p of players) console.log(p.padEnd(18) + days.map((day) => { const j = of(p, difficulties[0], day); return pad(!j ? '' : flag('margin') ? j.result.toFixed(2) : `${mean(j.result, (r) => r.won ? 100 : 0).toFixed(0)}·${mean(j.result, (r) => r.stars).toFixed(1)}`, 7); }).join(''));
    return;
  }

  const table = {}, fails = [];
  for (const player of players) for (const difficulty of difficulties) for (const day of days) {
    const runs = flag('campaign') ? done.filter((j) => j.player === player && j.difficulty === difficulty).map((j) => j.result[days.indexOf(day)]) : (of(player, difficulty, day) || {}).result;
    if (!runs) continue;
    if (runs.some((r) => r.stuck)) fails.push(`day ${day} ${difficulty} ${player}: the day does not end`);
    table[player + difficulty + day] = {
      day, won: mean(runs, (r) => r.won ? 100 : 0), stars: mean(runs, (r) => r.stars), lost: mean(runs, (r) => r.lost), minutes: mean(runs, (r) => r.minutes), tries: Math.max(...runs.map((r) => r.tries || 1)),
      parts: mean(runs, (r) => r.parts), meanParts: mean(runs, (r) => r.meanParts), empty: Math.max(...runs.map((r) => r.empty)), most: Math.max(...runs.map((r) => r.most)), koX: mean(runs, (r) => r.koX), busy: mean(runs, (r) => r.busy),
      close: mean(runs, (r) => (r.lost > 0 && r.won) ? 100 : 0), danger: mean(runs, (r) => r.danger ? 100 : 0), end: mean(runs, (r) => r.end)
    };
  }
  console.log(`${seeds} seeds${flag('campaign') ? ', campaign' : ''}.  won %, stars, lives lost, minutes, parts left at the end (mean during the day), most zombies, x where they are knocked out, % of the time somebody is in the yard, % of days won with lives lost, % of days with a moment of danger (a zombie at the school or a barricade below half), s from the last zombie to come to the end${flag('campaign') ? ', most tries' : ''}`);
  for (const player of players) {
    console.log('\n' + player.toUpperCase().padEnd(5) + difficulties.map((d) => d.padStart(11).padEnd(65)).join('|'));
    for (const day of days) {
      console.log(pad(day, 3) + '  ' + difficulties.map((d) => {
        const t = table[player + d + day];
        if (!t) return ''.padEnd(65);
        return `${pad(t.won.toFixed(0), 4)}% ${t.stars.toFixed(1)}* -${pad(t.lost.toFixed(1), 4)} ${t.minutes.toFixed(1)}m ${pad(t.parts.toFixed(0), 4)} (${pad(t.meanParts.toFixed(0), 3)}) ${pad(t.most, 2)}z x${t.koX.toFixed(1)} ${pad(t.busy.toFixed(0), 3)}% ${pad(t.close.toFixed(0), 3)}% d${pad(t.danger.toFixed(0), 3)}% ${pad(t.end.toFixed(0), 3)}s${flag('campaign') ? ' ' + t.tries : ''}`;
      }).join(' | '));
    }
    if (days.length > 1) console.log('     ' + difficulties.map((d) => { const all = days.map((day) => table[player + d + day]).filter(Boolean); return !all.length ? ''.padEnd(65) : `mean ${mean(all, (t) => t.won).toFixed(0)}% ${mean(all, (t) => t.stars).toFixed(2)}* x${mean(all, (t) => t.koX).toFixed(1)} ${mean(all, (t) => t.busy).toFixed(0)}% close ${mean(all, (t) => t.close).toFixed(0)}% danger ${mean(all, (t) => t.danger).toFixed(0)}% ${all.reduce((n, t) => n + t.minutes, 0).toFixed(0)} min`.padEnd(65); }).join('| '));
  }
  if (flag('check')) checkGoals(table, days, difficulties, fails);
  for (const f of fails) console.log('FAIL: ' + f);
  if (flag('check')) console.log(fails.length ? `day-bot: ${fails.length} goals missed` : 'day-bot: every goal is met');
  if (fails.length) process.exitCode = 1;
}

// The goals of docs/balance.md: the means of a month as they stand there, a single day looser, as few seeds need it (the
// list is there too, "What --check allows"): a day out of its band by chance is not an alarm, a month is.
const CHECK_SEEDS = { nothing: 1, simple: 2, child: 5, human: 3, good: 2 }; // the games of a day …
const CHECK_NOT = ['human hard', 'good easy', 'child medium', 'child hard']; // … and what is not played: known to be lost, known to be won
const CHILD_DAYS = 10;             // the days an eight-year-old has to win on Easy
const DANGER_EASY = 35;            // % of the games from day 3 on: a zombie at the school or a barricade below half (the goal is 40, 3 games a day give ± 5)
const LIVES_NOISE = 2.5;           // lives: so many more may be lost on Easy than on Medium on one day by chance
function checkGoals(table, days, difficulties, fails) {
  const want = (ok, text) => { if (!ok) fails.push(text); };
  for (const day of days) for (const d of difficulties) {
    const at = (player) => table[player + d + day], nothing = at('nothing'), simple = at('simple'), good = at('good'), human = at('human');
    if (nothing) want(day === 1 ? nothing.stars <= 1 : nothing.won === 0, `day ${day} ${d}: won with nothing built`);
    if (simple && d === 'easy' && day <= 12) want(simple.won >= 50, `day ${day} easy: the simple player wins only ${simple.won.toFixed(0)} %`);
    if (at('child')) want(at('child').won >= 60, `day ${day} ${d}: the child wins only ${at('child').won.toFixed(0)} %`);
    if (simple && d === 'medium' && day >= 15) want(simple.won <= 50, `day ${day} medium: chalk alone wins ${simple.won.toFixed(0)} %`);
    if (simple && d === 'hard' && day >= 5) want(simple.won <= 50, `day ${day} hard: the simple player wins ${simple.won.toFixed(0)} %`);
    if (good && d === 'medium') want(good.won >= 100 && good.stars >= 2, `day ${day} medium: the good player wins ${good.won.toFixed(0)} % with ${good.stars.toFixed(1)} stars`);
    if (human && d === 'easy') want(human.won >= 66, `day ${day} easy: the human player wins only ${human.won.toFixed(0)} %`);
    const easy = table['humaneasy' + day];
    if (human && d === 'medium' && easy) want(easy.lost <= human.lost + LIVES_NOISE, `day ${day}: ${easy.lost.toFixed(1)} lives lost on easy, ${human.lost.toFixed(1)} on medium`);
    if (human && d === 'medium') {
      const boss = DAYS[day].boss, longest = day === 30 ? 8.8 : boss || day === 28 ? 7.8 : 7;
      want(human.won >= 33, `day ${day} medium: the human player wins only ${human.won.toFixed(0)} %`);
      want(human.most <= (day <= CROWD_EARLY_DAYS ? CROWD_MAX_EARLY : CROWD_MAX) + 5, `day ${day} medium: ${human.most} zombies at once`);
      if (human.won >= 66) want(human.minutes >= (day === 1 ? 1.3 : day <= 2 ? 1.7 : 2.4) && human.minutes <= longest, `day ${day} medium: ${human.minutes.toFixed(1)} minutes`);
    }
  }
  const young = days.map((day) => table['childeasy' + day]).filter(Boolean);
  if (young.length) want(mean(young, (t) => t.won) >= 80, `the child wins ${mean(young, (t) => t.won).toFixed(0)} % of the first days on easy: 80 wanted`);
  for (const [player, d, from, low, high] of [['human', 'easy', 1, 97, 100], ['human', 'medium', 5, 65, 96], ['good', 'hard', 5, 55, 95]]) {
    const late = days.filter((day) => day >= from).map((day) => table[player + d + day]).filter(Boolean);
    if (late.length < 10) continue;
    const won = mean(late, (t) => t.won), stars = mean(late, (t) => t.stars), danger = mean(late.filter((t) => t.day >= 3), (t) => t.danger);
    want(won >= low && won <= high, `the ${player} player wins ${won.toFixed(0)} % of the days on ${d}: ${low}–${high} wanted`);
    if (d === 'easy') {
      const both = days.filter((day) => table['humanmedium' + day]), lost = (level) => mean(both, (day) => table['human' + level + day].lost);
      want(danger >= DANGER_EASY, `on easy only ${danger.toFixed(0)} % of the games have a moment of danger`);
      want(stars >= 2.3, `the human player gets ${stars.toFixed(1)} stars a day on easy: 2.3–3 wanted`);
      if (both.length) want(lost('easy') < lost('medium'), `${lost('easy').toFixed(1)} lives a day are lost on easy, ${lost('medium').toFixed(1)} on medium`);
    }
    if (player + d !== 'humanmedium') continue;
    const x = mean(late, (t) => t.koX), busy = mean(late, (t) => t.busy), minutes = late.reduce((n, t) => n + t.minutes, 0) / late.length * 26;
    want(stars >= 1.8 && stars <= 2.7, `the human player gets ${stars.toFixed(1)} stars a day on medium: about 2–2.5 wanted`);
    want(minutes <= 160, `days 5–30 last ${minutes.toFixed(0)} minutes`);
    want(x >= 3 && x <= 6.5, `zombies are knocked out at x ${x.toFixed(1)}: 3–6.5 wanted`);
    want(busy >= 80, `somebody is in the yard only ${busy.toFixed(0)} % of the time`);
  }
}

// ── one job in a worker process ──

const EDGE = '0.7,0.85,1,1.15,1.3,1.5,1.75,2';
function work(j) {
  if (j.job === 'campaign') {
    const p = Bot.usualProgress(j.days[0], j.player), list = [];
    for (const day of j.days) {
      const r = Bot.playDay(day, j.difficulty, j.player, j.seed, p, 1);
      list.push(r);
      let stars = r.stars;
      r.tries = 1;
      for (; r.tries < j.tries && !stars; r.tries++) stars = Bot.playDay(day, j.difficulty, j.player, j.seed + 100 * r.tries, p, 1).stars;
      if (!stars) r.tries = 9;
      p.stars[j.difficulty][day] = stars || 1;
      Bot.shop(p, j.player);
    }
    return list;
  }
  const progress = Bot.usualProgress(j.day, j.player);
  const play = (hp) => { const list = []; for (let s = j.from; s < j.from + j.seeds; s++) list.push(Bot.playDay(j.day, j.difficulty, j.player, s, progress, hp)); return list; };
  if (j.job === 'day') return play(j.hp || 1);
  if (j.job === 'edge') return j.at.map((k) => { const runs = play(k); return { won: Math.round(mean(runs, (r) => r.won ? 100 : 0)), stars: mean(runs, (r) => r.stars) }; });
  let lo = 0.5, hi = 8;
  for (let i = 0; i < 5; i++) { const m = Math.sqrt(lo * hi); if (mean(play(m), (r) => r.won ? 1 : 0) >= 0.5) lo = m; else hi = m; }
  return Math.sqrt(lo * hi);
}
function runJobs(jobs) {
  // the long ones (late days) first, so that no process is left alone with one at the end
  const next = jobs.map((j, i) => i).sort((a, b) => (jobs[a].day || 0) - (jobs[b].day || 0)), n = Math.min(jobs.length, WORKERS);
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

if (process.argv.includes('--worker')) process.on('message', ({ k, job }) => process.send({ k, result: work(job) }));
else main().catch((e) => { console.log('FAIL: ' + e.stack); process.exitCode = 1; });
