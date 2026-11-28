#!/usr/bin/env node
'use strict';

// Dev Life — tools/life-bot.js: runs lives headless in Node with a seed and a policy, prints a line a year (the
// date, the age, the money, the weight, the meters, the skills, the cards) and checks the design's promises that the
// core sim can already keep (SPEC.md › Testing): money whole and never below 0, every meter a number in 0..100, none
// stuck at 0 for more than LIMIT_ZERO_DAYS days in a row; with --twice the same seed runs twice in fresh contexts and
// must give the same life (the lines and the hash of the final state). Exits 1 on a failure. Owner: session 1 · track
// A (core sim); more policies and checks: session 2 · track A (Party student, the student's checks), session 4 ·
// track A (the rest).
//
// Usage: node dev-life/tools/life-bot.js [--policy nothing|balanced|party|jobonly|all] [--seed 1] [--years 4] [--twice]
//                                        [--difficulty medium] [--limit 120] [--quiet]
//   --policy     a policy below (default: all of them, one after the other)
//   --years      game years from the start (1 September 2010); a line at each 1 September
//   --twice      run each life twice and compare (determinism)
//   --limit      wall-clock seconds for the whole run (past it the run stops with a failure)
//   --quiet      only the summary lines
//
// A line: date · age · cash, savings, net worth · the year's money in and out · days "tight" that year · weight and
// band · the meters (E energy, R rest, F fitness, H health, B back & eyes, M mood, C calm, S spark, Fr friends, L love)
// as the year's averages of the daily values · skill levels above 0 · cards answered so far. Then the lowest value
// of each meter over the life.
//
// Policies so far: nothing — "Do nothing": the default routine, the autopilot on, a card gets its `auto` choice (else
// its first allowed one); balanced — the Balanced preset, 60 % of the study hours to the university (all of them in an
// exam session), the rest to a web → backend → databases learning plan, cards as Do nothing; as a student it takes a
// summer job each May and the best internship offered. tools/card-stats.js reuses the policies and life() (exported).
//
// The student years (session 2 · track A): party — "Party student": skips most classes (2 h of the timetable), no
// study, friends every evening, a café job; jobonly — "Student job, no study": attends the classes, no study, a café
// job. A `student` line per policy (the average grade, the exams and retakes, the sessions without a stipend, the
// months by stipend level, graduation, the first month 9 000 was put aside) and the checks of SPEC.md › Testing for
// the student years, once the run reaches September 2014: Do nothing graduates (retakes allowed); Balanced keeps
// at least the base stipend after the first session and can afford the first PC (9 000) before the 3rd year;
// Student job, no study loses the stipend at least once and still graduates; Party student ends with retakes, not
// expelled (on Medium); no policy ever leaves the university (on every level).

const os = require('os');
const { load } = require('./sim-files');

const LIMIT_ZERO_DAYS = 30;

// a policy's student moves, run after every step of the bot (at most a week): a summer job each May, the best internship
const STUDENT_SUMMER = "if (S.uni.status === 'studying') { const it = University.internship();" +
  " if (it && !it.taken && !it.result && it.offers.length) University.takeInternship(it.offers[0].id);" +
  " if (Cal.at(S.hour).m === 5 && !S.uni.job && !(it && it.taken && !it.result)) University.takeJob('cafe', 'summer'); }";

// the Balanced student in an exam session (or with an exam still to sit): every study hour to the university, as the
// University tab's chances suggest; back to 60 % for the learning plan when the exams are over
const BALANCED_SESSION = " Bus.on('day', () => { if (S.uni.status !== 'studying') return;" +
  " const u = S.uni.phase === 'session' || S.uni.exams.length ? 1 : 0.6; if (S.routine.choices.uniShare !== u) Routine.choose('uniShare', u); });";

const POLICIES = {
  nothing: {
    name: 'Do nothing',
    setup: 'S.autopilot.on = true;'
  },
  balanced: {
    name: 'Balanced',
    setup: "S.autopilot.on = true; Routine.preset('balanced'); S.routine.choices.uniShare = 0.6; S.routine.choices.learn = 'web';" +
      " S.learn.queue = [{ skill: 'web', target: 4, method: 'free' }, { skill: 'backend', target: 4, method: 'free' }, { skill: 'db', target: 3, method: 'free' }];" +
      BALANCED_SESSION,
    student: STUDENT_SUMMER
  },
  party: {
    name: 'Party student',
    setup: "S.autopilot.on = true; Routine.set('weekday', 'classes', 2); Routine.set('weekday', 'study', 0); Routine.set('weekend', 'study', 0);" +
      " Routine.set('weekday', 'friends', 5); Routine.set('weekend', 'friends', 8); University.takeJob('cafe');"
  },
  jobonly: {
    name: 'Student job, no study',
    setup: "S.autopilot.on = true; Routine.set('weekday', 'study', 0); Routine.set('weekend', 'study', 0); University.takeJob('cafe');"
  }
};

function args() {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] !== undefined ? a[i + 1] : d; };
  return {
    policy: get('policy', 'all'), seed: get('seed', '1'), years: +get('years', 4), twice: a.includes('--twice'),
    difficulty: get('difficulty', 'medium'), limit: +get('limit', 120), quiet: a.includes('--quiet')
  };
}

// the open card's answer by the policy: the `auto` choice, else the first allowed one
const ANSWER = `(function () {
  const inst = S.events.open, c = Events.card(inst.id);
  const ok = (ch) => !ch.needs || Events.test(ch.needs);
  const ch = (c.choices || []).find((x) => x.auto && ok(x)) || (c.choices || []).find(ok);
  return ch ? Events.choose(inst.iid, ch.id, false) : false;
})()`;

// the bot's watch inside the life's context: each day the meters' range, the days at 0, the money's sanity
const WATCH = `globalThis.BOT = { zero: {}, maxZero: {}, min: {}, bad: [], tightDays: 0, cards: 0, yin: 0, yout: 0, sum: {}, days: 0 };
Bus.on('cardDone', () => { BOT.cards++; });
Bus.on('money', (d) => { if (d.line === 'move') return; if (d.kr > 0) BOT.yin += d.kr; else BOT.yout -= d.kr; });
Bus.on('day', () => {
  for (const id of METER_IDS) {
    const v = S.meters[id];
    if (v === null || v === undefined) continue;   // love without a partner; kids are the children's bonds
    BOT.sum[id] = (BOT.sum[id] || 0) + v;
    if (typeof v !== 'number' || !isFinite(v) || v < 0 || v > 100) BOT.bad.push(id + '=' + v + ' on ' + Cal.ym(S.hour));
    if (BOT.min[id] === undefined || v < BOT.min[id]) BOT.min[id] = v;
    BOT.zero[id] = v < 1 ? (BOT.zero[id] || 0) + 1 : 0;
    BOT.maxZero[id] = Math.max(BOT.maxZero[id] || 0, BOT.zero[id]);
  }
  for (const k of ['cash', 'savings', 'fund']) {
    const v = S.money[k];
    if (!(v >= 0) || v !== Math.round(v)) BOT.bad.push(k + '=' + v + ' on ' + Cal.ym(S.hour));
  }
  if (S.money.tight) BOT.tightDays++;
  BOT.days++;
});`;

// the student years' watch: exams and retakes, the stipend by month, graduation, the first month 9 000 was put aside
const STUDENT_WATCH = `Object.assign(BOT, { exams: 0, retakes: 0, notPassed: 0, levels: {}, statuses: {}, grad: null, honours: false, rich: null });
Bus.on('exam', (d) => { BOT.exams++; if (d.try > 1) BOT.retakes++; if (!d.grade) BOT.notPassed++; });
Bus.on('graduation', (d) => { if (!BOT.grad) { BOT.grad = Cal.ym(S.hour); BOT.honours = !!d.honours; } });
Bus.on('month', () => {
  BOT.statuses[S.uni.status] = (BOT.statuses[S.uni.status] || 0) + 1;
  if (S.uni.status === 'studying' && S.money.month.ym >= '2011-02') { const l = Money.stipendLevel(); BOT.levels[l] = (BOT.levels[l] || 0) + 1; }
});
Bus.on('day', () => { if (BOT.rich === null && S.money.cash + S.money.savings >= 9000) BOT.rich = Cal.ym(S.hour); });`;

const SHORT = { energy: 'E', rest: 'R', fitness: 'F', health: 'H', back: 'B', mood: 'M', calm: 'C', spark: 'S', friends: 'Fr', love: 'L' };
const n = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function yearLine(ctx, yearIn, yearOut, tight) {
  const s = ctx.run('S');
  const a = ctx.run('Cal.at(S.hour)');
  const bot = ctx.run('BOT');
  const meters = Object.keys(SHORT).filter((k) => bot.sum[k] !== undefined).map((k) => SHORT[k] + Math.round(bot.sum[k] / Math.max(1, bot.days))).join(' ');
  const skills = Object.entries(s.skills).filter(([, v]) => v.lvl > 0).sort((x, y) => y[1].lvl - x[1].lvl)
    .map(([k, v]) => k + ' ' + v.lvl).join(', ');
  return a.y + '-' + String(a.m).padStart(2, '0') + '-' + String(a.d).padStart(2, '0') + ' · ' + ctx.run('State.age()') +
    ' · cash ' + n(s.money.cash) + ' sav ' + n(s.money.savings) + ' worth ' + n(ctx.run('Money.worth()')) +
    ' · year in ' + n(yearIn) + ' out ' + n(yearOut) + ' · tight ' + tight + 'd · ' + s.hero.weightKg.toFixed(1) + ' kg ' + s.calc.weightBand +
    ' · ' + meters + ' · ' + skills + ' · cards ' + ctx.run('BOT.cards');
}

// watch: extra code run in the life's context after the bot's own watch (tools/card-stats.js adds its counters)
function life(pid, o, deadline, watch) {
  const pol = POLICIES[pid];
  const ctx = load({ storage: true });
  ctx.run('Bus.clear(); S = State.newLife(' + JSON.stringify({ seed: isNaN(+o.seed) ? o.seed : +o.seed, difficulty: o.difficulty }) + ');');
  ctx.run(WATCH);
  ctx.run(STUDENT_WATCH);
  if (watch) ctx.run(watch);
  ctx.run("Bus.emit('lifeStart', { hour: S.hour }); Clock.ensure();");
  ctx.run(pol.setup);
  const lines = [];
  const t0 = Date.now();
  let failed = null;
  for (let k = 1; k <= o.years && !failed; k++) {
    const target = ctx.run('Cal.hourOf(' + (2010 + k) + ', 9, 1, 8)');
    const tight0 = ctx.run('BOT.tightDays');
    while (ctx.run('S.hour') < target) {
      if (Date.now() > deadline) { failed = 'the wall-clock limit ran out'; break; }
      const done = ctx.run('Clock.advance(' + Math.min(24 * 7, target - ctx.run('S.hour')) + ')');
      if (ctx.run('S.events.open')) {
        if (!ctx.run(ANSWER)) { failed = 'a card the policy cannot answer: ' + ctx.run('S.events.open.id'); break; }
      } else if (!done) { failed = 'the clock does not move'; break; }
      if (pol.student) ctx.run(pol.student);
    }
    lines.push(yearLine(ctx, ctx.run('BOT.yin'), ctx.run('BOT.yout'), ctx.run('BOT.tightDays') - tight0));
    ctx.run('BOT.yin = 0; BOT.yout = 0; BOT.sum = {}; BOT.days = 0;');
  }
  return { lines, bot: ctx.run('BOT'), uni: ctx.run('S.uni'), avg: ctx.run('University.average()'), hash: ctx.run('Rng.hash(JSON.stringify(S)).toString(16)'), ms: Date.now() - t0, failed,
    size: ctx.run('JSON.stringify(S).length'), ctx };
}

// the student years (SPEC.md › Testing): a line, and the promises once the run reaches September 2014
function studentChecks(id, a, o, fail) {
  const b = a.bot, u = a.uni;
  const lost = u.sessions.filter((x) => x.lost).length;
  const lv = Object.keys(b.levels).map((k) => k + ' ' + b.levels[k]).join(', ') || '-';
  const debts = u.debts.length + u.subjects.filter((s) => s.grade === null && s.tries > 0 && s.run !== 'debt').length;
  console.log('  student: ' + u.status + (b.grad ? ' ' + b.grad + (b.honours ? ' with honours' : '') + (u.diploma && u.diploma.offer ? ', offer ' + u.diploma.offer : '') : ', year ' + u.year) +
    ' · avg ' + (a.avg === null ? '-' : a.avg.toFixed(2)) + ' · exams ' + b.exams + ' (retakes ' + b.retakes + ', not passed ' + b.notPassed + ')' +
    (debts ? ' · open debts ' + debts : '') + ' · sessions without a stipend ' + lost + '/' + u.sessions.length + ' · stipend months: ' + lv +
    ' · 9 000 put aside ' + (b.rich || 'never'));
  if (o.years < 4) return;
  const left = Object.keys(b.statuses).filter((s) => ['studying', 'graduated'].indexOf(s) < 0);
  if (left.length) fail('the student left the university: ' + left.join(', '));
  if (o.difficulty !== 'medium') return;            // the promises are the default level's; Easy and Hard only must not lose the student
  if (id === 'nothing' && !b.grad) fail('Do nothing did not graduate');
  if (id === 'balanced') {
    const none = (b.levels.none || 0) + (b.levels.social || 0);
    if (none) fail('Balanced lost the stipend for ' + none + ' months');
    if (!b.rich || b.rich >= '2012-09') fail('Balanced could not afford the first PC (9 000) before the 3rd year');
  }
  if (id === 'jobonly') {
    if (!lost) fail('a student job without study kept the stipend');
    if (!b.grad) fail('a student job without study did not graduate');
  }
  if (id === 'party' && !b.retakes) fail('Party student had no retakes');
}

function main() {
  const o = args();
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { /* not allowed here */ }
  const ids = o.policy === 'all' ? Object.keys(POLICIES) : [o.policy];
  for (const id of ids) if (!POLICIES[id]) { console.error('no policy ' + id + ' (' + Object.keys(POLICIES).join(', ') + ')'); process.exit(2); }
  const deadline = Date.now() + o.limit * 1000;
  let failures = 0;
  const fail = (msg) => { failures++; console.log('  FAIL ' + msg); };
  for (const id of ids) {
    const runs = [];
    for (let r = 0; r < (o.twice ? 2 : 1); r++) runs.push(life(id, o, deadline));
    const a = runs[0];
    console.log(POLICIES[id].name + ' · seed ' + o.seed + ' · ' + o.difficulty + ' · ' + o.years + ' years · ' + a.ms + ' ms · state ' +
      n(a.size) + ' chars · hash ' + a.hash);
    if (!o.quiet) for (const l of a.lines) console.log('  ' + l);
    if (a.failed) fail(a.failed);
    for (const b of a.bot.bad.slice(0, 5)) fail('out of range: ' + b);
    for (const k of Object.keys(a.bot.maxZero)) if (a.bot.maxZero[k] > LIMIT_ZERO_DAYS) fail(k + ' stuck at 0 for ' + a.bot.maxZero[k] + ' days');
    studentChecks(id, a, o, fail);
    console.log('  lowest: ' + Object.keys(SHORT).filter((k) => a.bot.min[k] !== undefined).map((k) => SHORT[k] + Math.round(a.bot.min[k])).join(' ') +
      ' · days tight ' + a.bot.tightDays + ' · cards ' + a.bot.cards);
    if (o.twice) {
      const b = runs[1];
      const same = a.hash === b.hash && a.lines.join('\n') === b.lines.join('\n');
      console.log('  twice: ' + (same ? 'the same life (hash ' + a.hash + ')' : 'DIFFERENT (' + a.hash + ' / ' + b.hash + ')'));
      if (!same) fail('not deterministic');
    }
  }
  console.log(failures ? failures + ' failures' : 'all checks passed');
  process.exit(failures ? 1 : 0);
}

if (require.main === module) main();
module.exports = { POLICIES, life };
