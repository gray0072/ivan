#!/usr/bin/env node
'use strict';

// Dev Life — tools/balance-report.js: the balance report. Runs every policy of tools/life-bot.js over the whole story
// (2010 → 2042, the 50th birthday) on a few seeds on Medium, and Balanced and Do nothing on Easy and Hard too, each
// life in its own child process (in parallel, at a low priority), and writes:
//   docs/balance/report.md        the promises of SPEC.md › Testing checked over the seeds (PASS / FAIL), the length
//                                 by speed (DAY_SECONDS and the decisions a year measured), the policies at 50, each
//                                 policy by chapter (title, salary before tax vs its band, net worth, cash, home,
//                                 partner and kids, Life Balance, dreams, burnouts, sick days; the meters' yearly
//                                 averages and lows; the hours of the year by activity), the three difficulties, the
//                                 dreams × policies matrix
//   docs/balance/*.svg            the charts: net worth over the 32 years, salary vs its band, salaries against the
//                                 titles' bases, the Life Balance by year, the meters (averages and lows) as heat maps
// All of them generated, committed, rewritten by each run (docs/balance/README.md says what was tuned and why). Prints
// a short summary: the promises and a line per policy. Exits 1 when a promise fails (or a life fails to run).
// Owner: session 6 · track A (balance).
//
// Usage: node dev-life/tools/balance-report.js [--seeds 1-3] [--policies all|balanced,nothing,…] [--years 32]
//                                              [--jobs 8] [--limit 900] [--no-write] [--no-difficulties]
//   --seeds      a seed or a range (default 1-3); every promise is checked on every seed
//   --policies   the policies on Medium (default all of tools/life-bot.js)
//   --jobs       lives run at once (default: the CPUs − 2, at most 12)
//   --limit      wall-clock seconds for the whole report (each life gets what is left of it)
//   --no-write   print only (no docs/balance/ files)
// About 40 lives: ≈ 1 minute on 12 cores. Internally: --child <policy> <seed> <difficulty> <years> runs one life and
// prints its numbers as JSON.

const os = require('os'), fs = require('fs'), path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs/balance');
const YEARS = 32;

// ── the length model's assumptions (not game tuning: how long a player takes, in real seconds) ──
// a decision card read and answered; the birthday report looked at; the tabs a year (the routine, learning, the
// shop, offers' comparisons); a PC assembled (a player builds 4–8 in a life)
const LEN = { card: 12, birthday: 60, planYear: 120, assembly: 300, assemblies: 6 };
// the share of the play time at each speed (▶, ▶▶, ▶▶▶) by chapter: the university is watched, later years run faster
const MIX = { 1: [0.5, 0.3, 0.2], 2: [0.3, 0.4, 0.3], 3: [0.3, 0.4, 0.3], late: [0.15, 0.35, 0.5] };
const SESSION_MIN = [20, 40];   // SPEC.md › Time and length: a session of 20–40 minutes ≈ 2–3 game years

// ── the promises' thresholds (SPEC.md › Testing; docs/balance/README.md) ──
const BAND = [0.75, 1.25];          // a salary before tax within this × its title's base (as tools/life-bot.js)
const WORK_BURNOUTS = [1, 5];       // Workaholic burns out a few times in a life, not a dozen
const OTHER_BURNOUTS_MAX = 1;       // the other policies (Party student's nights aside) at most this
const NEGLECT_MAX = 6;              // when a warning is ignored: a few consequences in a bad life (one in five years at worst)
const NEGLECT_BALANCED_MAX = 1;     // and rare for Balanced
const MONEY_SPREAD_MIN = 2;         // the Money sector at 50: the policies' range at least this (not 10 for all)
const JOB_SHARE_MIN = 0.7;          // Do nothing (and every policy on Hard): a job at least this share of the days
const ZERO_DAYS_MAX = 30;           // no meter at 0 for longer than this (days)
const YEAR_MIN = [11, 13];          // a game year at ▶ in real minutes (SPEC: ≈ 12)
const STORY_H = [5, 8];             // the whole story at mixed speeds, hours

const METERS = ['energy', 'rest', 'fitness', 'health', 'back', 'mood', 'calm', 'spark', 'friends', 'love'];
const SHORT = { energy: 'E', rest: 'R', fitness: 'F', health: 'H', back: 'B', mood: 'M', calm: 'C', spark: 'S', friends: 'Fr', love: 'L' };
const WHEEL = ['career', 'money', 'health', 'mind', 'love', 'friends', 'growth', 'home'];
const HOURS = ['sleep', 'work', 'commute', 'classes', 'study', 'side', 'sport', 'family', 'friends', 'hobby', 'chores'];
const MAIN5 = ['nothing', 'balanced', 'workaholic', 'learner', 'homebody'];

// ── one life (the child) ──

// the report's watch inside the life: each birthday-year's meters (daily averages and lows), job days, tight days,
// sick days, burnouts, the cards and the decisions (cards that pause on Important only), the salary against its band
const WATCH = `globalThis.REP = { years: [] };
REP.reset = () => { REP.cur = { days: 0, sum: {}, min: {}, job: 0, tight: 0, sick: 0, burn: 0, cards: 0, decisions: 0, band: [] }; };
REP.reset();
Bus.on('day', () => { const c = REP.cur; c.days++;
  for (const id of METER_IDS) { const v = S.meters[id]; if (typeof v !== 'number') continue; c.sum[id] = (c.sum[id] || 0) + v; if (c.min[id] === undefined || v < c.min[id]) c.min[id] = v; }
  if (S.job) c.job++; if (S.money.tight) c.tight++; if (S.body.illness || (S.routine.special && S.routine.special.kind === 'sick')) c.sick++; });
Bus.on('month', () => { const J = S.job; if (!J || !J.salary || ['freelancer', 'founder'].indexOf(J.title) >= 0) return;
  REP.cur.band.push(J.salary / (Offers.base(J.title) * (DIFFICULTY[S.difficulty] || DIFFICULTY.medium).salary)); });
Bus.on('burnout', () => { REP.cur.burn++; });
REP.warns = 0; Bus.on('cardDone', (d) => { if (/^neglect-.*-warn$|^neglect-love-(talk|divorce)$/.test(d.id)) REP.warns++; });
Bus.on('cardDone', (d) => { REP.cur.cards++; const c = Events.card(d.id); if (c && (c.pause || 'important') !== 'never') REP.cur.decisions++; });
Bus.on('birthday', (d) => { const c = REP.cur, p = S.people.partner, last = YearLog.last() || {}, h = typeof Home.def === 'function' ? Home.def() : null;
  const avg = {}, min = {}; for (const k of Object.keys(c.sum)) { avg[k] = Math.round(c.sum[k] / Math.max(1, c.days) * 10) / 10; min[k] = Math.round(c.min[k]); }
  const J = S.job, base = J && J.salary ? Offers.base(J.title) * (DIFFICULTY[S.difficulty] || DIFFICULTY.medium).salary : 0;
  REP.years.push({ age: d.age, y: Cal.at(S.hour).y, ch: S.chapter, title: J ? J.title : (S.uni.status === 'studying' ? 'student' : 'no job'),
    salary: J ? J.salary : 0, base: Math.round(base), bandMin: c.band.length ? Math.min(...c.band) : null, bandMax: c.band.length ? Math.max(...c.band) : null,
    worth: Money.worth(), freedom: Goals.metric('freedom'), cushion: Goals.metric('cushion-months'), cash: S.money.cash, savings: S.money.savings, fund: S.money.fund, debt: S.money.mortgage ? S.money.mortgage.principal || 0 : 0,
    pi: S.money.priceIndex, home: S.home.id, owned: !!(h && h.buy), partner: p ? p.stage : null, kids: S.people.kids.length, pet: !!S.people.pet,
    wheel: WHEEL_IDS.map((id) => S.goals.wheel[id]), bal: S.goals.balance, dreams: S.goals.dreamsDone.slice(),
    skills: SKILL_IDS.reduce((t, k) => t + S.skills[k].lvl, 0), hours: last.hours || {}, avg, min,
    job: c.job, days: c.days, tight: c.tight, sick: c.sick, burn: c.burn, cards: c.cards, decisions: c.decisions });
  REP.reset(); });`;

function child(pid, seed, difficulty, years) {
  try { os.setPriority(os.constants.priority.PRIORITY_LOW); } catch (e) { /* not allowed here */ }
  const { life } = require('./life-bot');
  const limit = +(process.env.BALANCE_LIMIT || 600);
  const a = life(pid, { seed, difficulty, years }, Date.now() + limit * 1000, WATCH);
  const c = a.ctx, b = a.bot;
  const t = c.run('Goals.title()');
  const past = c.run('YearLog.past()');
  const bals = past.filter((y) => typeof y.bal === 'number').map((y) => y.bal);
  const out = {
    pid, seed, difficulty, failed: a.failed, ms: a.ms, years: c.run('REP.years'),
    end: { title: t.t, wheelAdult: t.wheel, workH: t.workH, balMean: bals.length ? bals.reduce((x, y) => x + y, 0) / bals.length : 0,
      skills: a.skillSum, earned: b.earned, worth: c.run('Money.worth()'), dreamsChosen: c.run('S.goals.dreams'), dreamsMet: b.dreamsMet,
      jobShare: b.gradDays ? b.jobDays / b.gradDays : 0, maxZero: b.maxZero, bad: b.bad.length, badWhat: b.bad.slice(0, 2), tooRich: b.tooRich || null, tightDays: b.tightDays, cards: b.cards,
      stipend: b.levels, grad: b.grad, retakes: b.retakes, lostSessions: a.uni.sessions.filter((x) => x.lost).length,
      statuses: Object.keys(b.statuses), bandOutside: b.outside, bandSamples: b.samples,
      after: b.life && b.life.days ? Object.fromEntries(METERS.map((k) => [k, k === 'love' ? (b.life.love ? b.life.sum.love / b.life.love : null) : b.life.sum[k] / b.life.days])) : null,
      burnouts: b.life ? b.life.burnouts : 0, sick: b.life ? b.life.sick : 0,
      // when a warning is ignored (session 8): the warning cards and the consequences by area (S.neglect.times)
      warns: c.run('REP.warns'), neglect: c.run('Object.assign({}, (S.neglect && S.neglect.times) || {})') }
  };
  process.stdout.write(JSON.stringify(out));
}

// ── the parent: the runs ──

function args() {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] !== undefined ? a[i + 1] : d; };
  const sr = String(get('seeds', '1-3')).split('-').map(Number);
  return {
    seeds: sr.length > 1 ? Array.from({ length: sr[1] - sr[0] + 1 }, (_, i) => sr[0] + i) : sr,
    policies: get('policies', 'all'), years: +get('years', YEARS),
    jobs: +get('jobs', Math.max(1, Math.min(12, os.cpus().length - 2))), limit: +get('limit', 900),
    write: !a.includes('--no-write'), diffs: !a.includes('--no-difficulties')
  };
}

function runAll(list, o) {
  const deadline = Date.now() + o.limit * 1000;
  return new Promise((resolve) => {
    const res = [];
    let next = 0, running = 0;
    const kick = () => {
      if (next >= list.length && !running) { resolve(res); return; }
      while (running < o.jobs && next < list.length) {
        const job = list[next++];
        running++;
        const left = Math.max(5, Math.round((deadline - Date.now()) / 1000));
        const p = spawn(process.execPath, [__filename, '--child', job.pid, String(job.seed), job.difficulty, String(o.years)],
          { env: Object.assign({}, process.env, { BALANCE_LIMIT: String(left) }) });
        let out = '', err = '';
        const timer = setTimeout(() => { try { p.kill(); } catch (e) { /* gone */ } }, left * 1000 + 5000);
        p.stdout.on('data', (d) => { out += d; });
        p.stderr.on('data', (d) => { err += d; });
        p.on('close', () => {
          clearTimeout(timer);
          running--;
          try { res.push(JSON.parse(out)); } catch (e) { res.push(Object.assign({}, job, { failed: 'the child failed: ' + (err || out).slice(0, 300) })); }
          process.stderr.write('.');
          kick();
        });
      }
    };
    kick();
  });
}

// ── numbers ──

const n = (x) => (x === null || x === undefined || !isFinite(x) ? '–' : String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '));
const k = (x) => (x === null || x === undefined || !isFinite(x) ? '–' : (Math.round(x / 100) / 10).toFixed(1) + 'k');
const M = (x) => (x === null || x === undefined || !isFinite(x) ? '–' : (x / 1e6).toFixed(Math.abs(x) >= 1e7 ? 1 : 2) + 'M');
const r1 = (x) => (x === null || x === undefined || !isFinite(x) ? '–' : (Math.round(x * 10) / 10).toFixed(1));
const mean = (a) => { const v = a.filter((x) => typeof x === 'number' && isFinite(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const mode = (a) => { const c = {}; for (const x of a) c[x] = (c[x] || 0) + 1; return Object.keys(c).sort((p, q) => c[q] - c[p])[0]; };

function byYearAge(runs, age, f) { return mean(runs.map((r) => { const y = r.years.find((x) => x.age === age); return y ? f(y) : null; })); }

// ── the length by speed ──

function lengthModel(ctx, runs) {
  const DS = ctx.run('DAY_SECONDS.map((d) => d / GAME_PACES[GAME_PACES.length - 1])');   // at the fastest pace, 8×
  const decisionsBy = {};
  for (const r of runs) for (const y of r.years) (decisionsBy[y.ch] = decisionsBy[y.ch] || []).push(y.decisions);
  const decCh = {};
  for (const ch of Object.keys(decisionsBy)) decCh[ch] = mean(decisionsBy[ch]);
  const allDec = mean([].concat(...Object.values(decisionsBy)));
  const play = (s) => 365.25 * DS[s];                                   // real seconds a year runs at speed s
  const extra = (dec) => dec * LEN.card + LEN.birthday + LEN.planYear + LEN.assembly * LEN.assemblies / YEARS;
  const speeds = [1, 2, 3].map((s) => ({ s, day: DS[s], clockMin: play(s) / 60, yearMin: (play(s) + extra(allDec)) / 60, storyH: YEARS * (play(s) + extra(allDec)) / 3600 }));
  // the whole story at mixed speeds, chapter by chapter (the birthdays of each chapter)
  const chYears = {};
  for (const y of runs[0].years) chYears[y.ch] = (chYears[y.ch] || 0) + 1;
  let story = 0;
  const chapters = [];
  for (const ch of Object.keys(chYears).sort()) {
    const mix = MIX[ch] || MIX.late;
    const playS = mix[0] * play(1) + mix[1] * play(2) + mix[2] * play(3);
    const yearS = playS + extra(decCh[ch] || allDec);
    story += yearS * chYears[ch];
    chapters.push({ ch, years: chYears[ch], decisions: decCh[ch], yearMin: yearS / 60, chapterMin: yearS * chYears[ch] / 60 });
  }
  const yearMixMin = story / YEARS / 60;
  const early = chapters.filter((c) => +c.ch <= 2);
  return { DS, allDec, speeds, chapters, storyH: story / 3600, sessionYears: SESSION_MIN.map((m) => m / yearMixMin),
    early: early.reduce((s, c) => s + c.chapterMin, 0) / Math.max(1, early.reduce((s, c) => s + c.years, 0)) };
}

// ── the promises ──

function nextBest(s, ids, med, f, self, fmt) {
  let b = null;
  for (const p of ids) if (p !== self && med(p, s) && (b === null || f(med(p, s)) > f(med(b, s)))) b = p;
  return b ? b + ' ' + (fmt ? fmt(f(med(b, s))) : r1(f(med(b, s)))) : '–';
}

function promises(R, o, len) {
  const rows = [];
  const add = (name, per) => rows.push({ name, per, ok: per.every((x) => x.ok) });
  const med = (pid, seed) => R.find((r) => r.pid === pid && r.seed === seed && r.difficulty === 'medium');
  const at50 = (r) => r.years[r.years.length - 1] || {};
  const pol = [...new Set(R.filter((r) => r.difficulty === 'medium').map((r) => r.pid))];
  const each = (f) => o.seeds.filter((s) => pol.every((p) => med(p, s))).map((s) => Object.assign({ seed: s }, f(s)));
  const top = (s, ids, f, sign) => ids.filter((p) => med(p, s)).reduce((b, p) => (b === null || sign * f(med(p, s)) > sign * f(med(b, s)) ? p : b), null);
  const has = (...ids) => ids.every((p) => pol.indexOf(p) >= 0);
  const best = (name, self, ids, f, sign, fmt) => add(name, each((s) => {
    const t = top(s, ids, f, sign);
    const show = fmt || r1;
    return { ok: t === self, v: t + ' ' + show(f(med(t, s))) + (t === self ? ' (next ' + nextBest(s, ids, med, (r) => sign * f(r), self, (x) => show(sign * x)) + ')' : '') };
  }));

  if (has('balanced') && pol.length > 1) best('Balanced has the highest Life Balance (the mean of the years)', 'balanced', pol, (r) => r.end.balMean, 1);
  if (has('workaholic') && pol.length > 1) best('Workaholic has the highest net worth at 50', 'workaholic', pol, (r) => r.end.worth, 1, M);
  const ff = (r) => (r.end.wheelAdult[WHEEL.indexOf('friends')] || 0) + (r.end.wheelAdult[WHEEL.indexOf('love')] || 0);
  if (has('workaholic') && pol.length > 1) best('Workaholic has the lowest Friends + Love & Family (the wheel, the adult years\' mean)', 'workaholic', pol, ff, -1);
  if (has('learner') && pol.length > 1) best('Learner has the highest skills at 50', 'learner', pol, (r) => r.end.skills, 1, n);
  const mc = (r) => (r.end.after ? r.end.after.mood + r.end.after.calm : 0);
  if (has('homebody') && pol.length > 1) best('Homebody has the best Mood + Calm (after the university)', 'homebody', pol, mc, 1, n);
  const rank = (r) => { const y = at50(r); return (TITLE_RANK[y.title] || 0) * 1e6 + (y.salary || 0); };
  if (has(...MAIN5)) best('Homebody has the lowest career at 50 (title, then salary) of ' + MAIN5.join(', '), 'homebody', MAIN5, rank, -1,
    (x) => { const t = Object.keys(TITLE_RANK).find((q) => TITLE_RANK[q] === Math.floor(x / 1e6)); return (t || '?') + ' ' + k(x % 1e6); });
  add('Salaries within ' + BAND.join('–') + ' × their title\'s base (every month, every life)', each((s) => {
    const rs = R.filter((r) => r.seed === s);
    const out = rs.reduce((t, r) => t + (r.end.bandOutside || 0), 0);
    let lo = 9, hi = 0;
    for (const r of rs) for (const y of r.years) { if (y.bandMin !== null) lo = Math.min(lo, y.bandMin); if (y.bandMax !== null) hi = Math.max(hi, y.bandMax); }
    return { ok: !out, v: out + ' months out · × ' + r1(lo) + '–' + r1(hi) };
  }));
  // (session 8 · group 7: checked by the bot on one life before, by the report on none) money is whole and never below 0
  // in any life (tools/life-bot.js › WATCH), no net worth above its NET_WORTH_CAP (100 M nominal) at any month's end
  add('Money ≥ 0 and no net worth above 100 M in any life (every month)', each((s) => {
    const rs = R.filter((r) => r.seed === s);
    const rich = rs.filter((r) => r.end.tooRich), bad = rs.filter((r) => r.end.bad);
    const top = rs.reduce((m, r) => Math.max(m, r.end.worth || 0), 0);
    return { ok: !rich.length && !bad.length, v: (rich.length ? 'above: ' + rich.map((r) => r.pid + ' ' + r.end.tooRich).join(', ') : 'the most ' + M(top)) +
      (bad.length ? ' · below 0: ' + bad.map((r) => r.pid + ' ' + r.end.badWhat.join(' ')).join(', ') : '') };
  }));
  if (has('workaholic')) add('Workaholic burns out ' + WORK_BURNOUTS.join('–') + ' times; the others at most ' + OTHER_BURNOUTS_MAX + ' (Party student aside)', each((s) => {
    const wb = med('workaholic', s).end.burnouts;
    const others = pol.filter((p) => p !== 'workaholic' && p !== 'party').map((p) => [p, med(p, s).end.burnouts]).filter((x) => x[1] > OTHER_BURNOUTS_MAX);
    return { ok: wb >= WORK_BURNOUTS[0] && wb <= WORK_BURNOUTS[1] && !others.length, v: 'Workaholic ' + wb + (others.length ? ' · ' + others.map((x) => x.join(' ')).join(', ') : '') };
  }));
  const cons = (r) => Object.values(r.end.neglect || {}).reduce((t, x) => t + x, 0);
  const consAreas = (r) => Object.keys(r.end.neglect || {}).map((a) => a + ' ' + r.end.neglect[a]).join(', ') || '-';
  if (has('balanced')) add('When a warning is ignored: a few consequences in a bad life (at most ' + NEGLECT_MAX + '), at most ' + NEGLECT_BALANCED_MAX + ' for Balanced', each((s) => {
    const all = pol.map((p) => [p, cons(med(p, s))]);
    const top = all.reduce((a, b) => (b[1] > a[1] ? b : a));
    const bal = cons(med('balanced', s));
    return { ok: top[1] <= NEGLECT_MAX && bal <= NEGLECT_BALANCED_MAX, v: 'the most ' + top[0] + ' ' + top[1] + ' (' + consAreas(med(top[0], s)) + ') · Balanced ' + bal };
  }));
  if (pol.length > 3) add('The Money sector at 50 spreads the policies (a range ≥ ' + MONEY_SPREAD_MIN + ')', each((s) => {
    const v = pol.map((p) => at50(med(p, s)).wheel[WHEEL.indexOf('money')]);
    return { ok: Math.max(...v) - Math.min(...v) >= MONEY_SPREAD_MIN, v: r1(Math.min(...v)) + '–' + r1(Math.max(...v)) };
  }));
  if (has('nothing')) add('Do nothing: alive and well enough (no meter at 0 over ' + ZERO_DAYS_MAX + ' days, a job ≥ ' + JOB_SHARE_MIN * 100 + ' % of the days, money ≥ 0)', each((s) => {
    const r = med('nothing', s);
    const z = Math.max(0, ...Object.values(r.end.maxZero));
    const lowest = Math.min(...r.years.filter((y) => y.age > 22).map((y) => Math.min(...Object.values(y.min))));
    return { ok: z <= ZERO_DAYS_MAX && r.end.jobShare >= JOB_SHARE_MIN && !r.end.bad, v: 'at 0 ' + z + 'd · a job ' + Math.round(r.end.jobShare * 100) + ' % · lowest ' + lowest + ' · tight ' + r.end.tightDays + 'd' };
  }));
  if (has('balanced', 'jobonly', 'party', 'nothing')) add('The stipend: Balanced keeps it, a job without study loses it and graduates, Party student retakes, nobody leaves', each((s) => {
    const b = med('balanced', s).end, j = med('jobonly', s).end, p = med('party', s).end;
    const bl = (b.stipend.none || 0) + (b.stipend.social || 0);
    const left = R.filter((r) => r.seed === s).some((r) => r.end.statuses.some((x) => ['studying', 'graduated'].indexOf(x) < 0));
    return { ok: !bl && j.lostSessions > 0 && !!j.grad && p.retakes > 0 && !!med('nothing', s).end.grad && !left,
      v: 'Balanced lost ' + bl + ' months · job-only lost ' + j.lostSessions + ' sessions · Party ' + p.retakes + ' retakes' };
  }));
  if (pol.length > 3) add('Every policy reaches a Life Dream', each((s) => {
    const none = pol.filter((p) => !Object.keys(med(p, s).end.dreamsMet).length);
    return { ok: !none.length, v: none.length ? 'none: ' + none.join(', ') : 'at least ' + Math.min(...pol.map((p) => Object.keys(med(p, s).end.dreamsMet).length)) };
  }));
  if (pol.length > 3) add('No dream is out of reach for every policy', each((s) => {
    const all = new Set();
    for (const p of pol) for (const d of Object.keys(med(p, s).end.dreamsMet)) all.add(d);
    const out = DREAM_IDS.filter((d) => !all.has(d));
    return { ok: !out.length, v: out.length ? 'out: ' + out.join(', ') : all.size + '/' + DREAM_IDS.length };
  }));
  if (o.diffs && has('balanced', 'nothing')) add('Easy is cozier and Hard harder (the Life Balance of Balanced and Do nothing), Hard never lost', each((s) => {
    const parts = [], bad = [];
    for (const p of ['balanced', 'nothing']) {
      const v = ['easy', 'medium', 'hard'].map((d) => R.find((r) => r.pid === p && r.seed === s && r.difficulty === d));
      if (v.some((x) => !x)) { bad.push(p + ' missing'); continue; }
      const b = v.map((x) => x.end.balMean);
      parts.push(p + ' ' + b.map(r1).join(' › '));
      if (!(b[0] > b[1] && b[1] > b[2])) bad.push(p);
      const h = v[2].end;
      if (h.jobShare < JOB_SHARE_MIN || Math.max(0, ...Object.values(h.maxZero)) > ZERO_DAYS_MAX || h.bad || h.statuses.some((x) => ['studying', 'graduated'].indexOf(x) < 0)) bad.push(p + ' lost on Hard');
    }
    return { ok: !bad.length, v: parts.join(' · ') + (bad.length ? ' · ' + bad.join(', ') : '') };
  }));
  add('The length: a year at ▶ ≈ 12 min, the story ' + STORY_H.join('–') + ' h at mixed speeds, ' + SESSION_MIN.join('–') + ' min ≈ 2–3 years', [{
    seed: 'all', ok: len.speeds[0].clockMin >= YEAR_MIN[0] && len.speeds[0].clockMin <= YEAR_MIN[1] && len.storyH >= STORY_H[0] && len.storyH <= STORY_H[1],
    v: r1(len.speeds[0].clockMin) + ' min · ' + r1(len.storyH) + ' h · ' + len.sessionYears.map(r1).join('–') + ' years' }]);
  return rows;
}

// ── the charts (plain SVG, light, small multiples: one panel per policy, so 9 policies never need a 9th hue) ──

const C = { ink: '#191919', ink2: '#666666', grid: '#e6e6e6', axis: '#bdbdbd', line: '#257de0', band: '#cce3fd', ref: '#9c9c9c', ok: '#e3f1e5' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function multiples(opt) {
  const cols = 3, pw = 300, ph = 170, padL = 46, padR = 12, padT = 26, padB = 22, gap = 14, head = 56;
  const rows = Math.ceil(opt.panels.length / cols);
  const W = cols * pw + (cols - 1) * gap + 24, H = head + rows * ph + (rows - 1) * gap + 30;
  const [x0, x1] = opt.x, [y0, y1] = opt.y;
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui, -apple-system, Segoe UI, sans-serif">`,
    `<rect width="100%" height="100%" fill="#ffffff"/>`,
    `<text x="12" y="24" font-size="16" font-weight="600" fill="${C.ink}">${esc(opt.title)}</text>`,
    `<text x="12" y="44" font-size="12" fill="${C.ink2}">${esc(opt.sub)}</text>`];
  opt.panels.forEach((p, i) => {
    const ox = 12 + (i % cols) * (pw + gap), oy = head + Math.floor(i / cols) * (ph + gap);
    const iw = pw - padL - padR, ih = ph - padT - padB;
    const sx = (x) => ox + padL + (x - x0) / (x1 - x0) * iw;
    const sy = (y) => oy + padT + ih - (Math.max(y0, Math.min(y1, y)) - y0) / (y1 - y0) * ih;
    out.push(`<g><text x="${ox + padL}" y="${oy + 16}" font-size="13" font-weight="600" fill="${C.ink}">${esc(p.name)}</text>`);
    if (p.note) out.push(`<text x="${ox + pw - padR}" y="${oy + 16}" font-size="11" text-anchor="end" fill="${C.ink2}">${esc(p.note)}</text>`);
    for (const t of opt.yTicks) out.push(`<line x1="${ox + padL}" x2="${ox + padL + iw}" y1="${sy(t)}" y2="${sy(t)}" stroke="${C.grid}" stroke-width="1"/>` +
      `<text x="${ox + padL - 5}" y="${sy(t) + 4}" font-size="10" text-anchor="end" fill="${C.ink2}">${esc(opt.yFmt(t))}</text>`);
    for (const t of opt.xTicks) out.push(`<text x="${sx(t)}" y="${oy + ph - 6}" font-size="10" text-anchor="middle" fill="${C.ink2}">${t}</text>`);
    out.push(`<line x1="${ox + padL}" x2="${ox + padL + iw}" y1="${oy + padT + ih}" y2="${oy + padT + ih}" stroke="${C.axis}" stroke-width="1"/>`);
    for (const s of p.series) {
      if (s.area && s.area.length) {
        const pts = s.area.map((q) => `${sx(q[0]).toFixed(1)},${sy(q[2]).toFixed(1)}`).concat(s.area.slice().reverse().map((q) => `${sx(q[0]).toFixed(1)},${sy(q[1]).toFixed(1)}`));
        out.push(`<polygon points="${pts.join(' ')}" fill="${s.fill || C.band}" opacity="${s.opacity || 0.7}"/>`);
      }
      if (s.line && s.line.length) {
        const d = s.line.filter((q) => q[1] !== null && isFinite(q[1])).map((q, j) => (j ? 'L' : 'M') + sx(q[0]).toFixed(1) + ',' + sy(q[1]).toFixed(1)).join('');
        if (d) out.push(`<path d="${d}" fill="none" stroke="${s.color || C.line}" stroke-width="${s.width || 2}" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}><title>${esc(s.title || p.name)}</title></path>`);
      }
    }
    out.push('</g>');
  });
  if (opt.legend) {
    let lx = 12;
    const ly = H - 10;
    for (const l of opt.legend) {
      out.push(l.area ? `<rect x="${lx}" y="${ly - 9}" width="16" height="10" fill="${l.fill || C.band}"/>` :
        `<line x1="${lx}" x2="${lx + 16}" y1="${ly - 4}" y2="${ly - 4}" stroke="${l.color}" stroke-width="2"${l.dash ? ` stroke-dasharray="${l.dash}"` : ''}/>`);
      out.push(`<text x="${lx + 21}" y="${ly}" font-size="11" fill="${C.ink2}">${esc(l.text)}</text>`);
      lx += 34 + l.text.length * 6;
    }
  }
  out.push('</svg>');
  return out.join('\n');
}

// a heat map: rows × columns, one blue ramp by the value (0..100), the number in each cell
function heat(opt) {
  const cw = 64, rh = 26, left = 160, head = 70, W = left + opt.cols.length * cw + 16, H = head + opt.rows.length * rh + 34;
  const ramp = ['#f2f7fe', '#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui, -apple-system, Segoe UI, sans-serif">`,
    `<rect width="100%" height="100%" fill="#ffffff"/>`,
    `<text x="12" y="24" font-size="16" font-weight="600" fill="${C.ink}">${esc(opt.title)}</text>`,
    `<text x="12" y="44" font-size="12" fill="${C.ink2}">${esc(opt.sub)}</text>`];
  opt.cols.forEach((c, j) => out.push(`<text x="${left + j * cw + cw / 2}" y="${head - 8}" font-size="11" text-anchor="middle" fill="${C.ink2}">${esc(c)}</text>`));
  opt.rows.forEach((r, i) => {
    const y = head + i * rh;
    out.push(`<text x="${left - 8}" y="${y + rh / 2 + 4}" font-size="12" text-anchor="end" fill="${C.ink}">${esc(r.name)}</text>`);
    r.values.forEach((v, j) => {
      const x = left + j * cw;
      if (v === null || v === undefined || !isFinite(v)) { out.push(`<rect x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${rh - 2}" rx="2" fill="#f6f6f6"/>`); return; }
      const st = Math.max(0, Math.min(ramp.length - 1, Math.floor(v / 100 * ramp.length)));
      out.push(`<rect x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${rh - 2}" rx="2" fill="${ramp[st]}"><title>${esc(r.name + ' · ' + opt.cols[j] + ' ' + Math.round(v))}</title></rect>` +
        `<text x="${x + cw / 2}" y="${y + rh / 2 + 4}" font-size="11" text-anchor="middle" fill="${st >= 4 ? '#ffffff' : C.ink}">${Math.round(v)}</text>`);
    });
  });
  out.push(`<text x="12" y="${H - 10}" font-size="11" fill="${C.ink2}">0–100: darker is higher; grey: no such meter (Love without a partner)</text>`);
  out.push('</svg>');
  return out.join('\n');
}

function charts(R, pols, names, ctx) {
  const med = (p) => R.filter((r) => r.pid === p && r.difficulty === 'medium');
  const ages = [];
  for (let a = 19; a <= 50; a++) ages.push(a);
  const yr = (a) => 1992 + a;
  const series = (p, f) => ages.map((a) => [yr(a), byYearAge(med(p), a, f)]);
  const range = (p, f) => ages.map((a) => { const v = med(p).map((r) => { const y = r.years.find((x) => x.age === a); return y ? f(y) : null; }).filter((x) => x !== null); return [yr(a), v.length ? Math.min(...v) : 0, v.length ? Math.max(...v) : 0]; });
  const files = {};
  const xT = [2012, 2020, 2028, 2036, 2042];
  const from14 = ages.filter((a) => yr(a) >= 2014);
  // net worth, millions, in the year's money
  let top = 0;
  for (const p of pols) for (const q of range(p, (y) => y.worth / 1e6)) top = Math.max(top, q[2]);
  const yTop = Math.max(1, Math.ceil(top / 4) * 4);
  files['money.svg'] = multiples({ title: 'Net worth over the story', sub: 'cash + savings + fund + the own home − the mortgage, millions in the year\'s money · Medium · the line is the mean over the seeds, the band their range',
    x: [2011, 2042], y: [0, yTop], xTicks: xT, yTicks: [0, yTop / 4, yTop / 2, yTop * 3 / 4, yTop], yFmt: (t) => t + 'M',
    panels: pols.map((p) => ({ name: names[p], note: M(byYearAge(med(p), 50, (y) => y.worth)) + ' at 50',
      series: [{ area: range(p, (y) => y.worth / 1e6) }, { line: series(p, (y) => y.worth / 1e6) }] })),
    legend: [{ color: C.line, text: 'net worth (mean)' }, { area: true, text: 'range over the seeds' }] });
  // salary ÷ its title's base
  files['salary-band.svg'] = multiples({ title: 'Salary against its title\'s band', sub: 'the salary before tax ÷ the title\'s base that year (× the difficulty) on each birthday · Medium · shaded: the allowed ' + BAND.join('–'),
    x: [2014, 2042], y: [0.6, 1.4], xTicks: [2014, 2020, 2028, 2036, 2042], yTicks: [0.6, 0.8, 1, 1.2, 1.4], yFmt: (t) => '×' + t.toFixed(1),
    panels: pols.map((p) => ({ name: names[p], series: [{ area: from14.map((a) => [yr(a), BAND[0], BAND[1]]), fill: C.ok, opacity: 1 },
      { line: from14.map((a) => [yr(a), 1]), color: C.ref, width: 1, dash: '3 3' },
      { line: series(p, (y) => (y.base ? y.salary / y.base : null)).filter((q) => q[0] >= 2014) }] })),
    legend: [{ color: C.line, text: 'salary ÷ base (mean)' }, { area: true, fill: C.ok, text: 'the allowed band' }, { color: C.ref, dash: '3 3', text: '× 1' }] });
  // salaries in thousands with the bases of Junior, Senior and CTO
  const bases = {};
  for (const t of ['junior', 'senior', 'cto']) bases[t] = from14.map((a) => [yr(a), ctx.run(`S.difficulty = 'medium'; Offers.base('${t}', ${yr(a)})`) / 1000]);
  let sTop = 0;
  for (const p of pols) for (const q of series(p, (y) => y.salary / 1000)) sTop = Math.max(sTop, q[1] || 0);
  sTop = Math.ceil(Math.max(sTop, ...bases.cto.map((q) => q[1])) / 40) * 40;
  files['salary.svg'] = multiples({ title: 'Salary before tax', sub: 'a month, thousands in the year\'s money, on each birthday · Medium · dashed: the bases of Junior, Senior and CTO (spec/career.md › Salaries)',
    x: [2014, 2042], y: [0, sTop], xTicks: [2014, 2020, 2028, 2036, 2042], yTicks: [0, sTop / 4, sTop / 2, sTop * 3 / 4, sTop], yFmt: (t) => Math.round(t) + 'k',
    panels: pols.map((p) => ({ name: names[p], note: 'at 50: ' + mode(med(p).map((r) => r.years[r.years.length - 1].title)) + ' ' + k(byYearAge(med(p), 50, (y) => y.salary)),
      series: [{ line: bases.junior, color: C.ref, width: 1, dash: '2 3' }, { line: bases.senior, color: C.ref, width: 1, dash: '2 3' },
        { line: bases.cto, color: C.ref, width: 1, dash: '6 3' }, { line: series(p, (y) => y.salary / 1000).filter((q) => q[0] >= 2014) }] })),
    legend: [{ color: C.line, text: 'salary (mean)' }, { color: C.ref, dash: '2 3', text: 'Junior, Senior base' }, { color: C.ref, dash: '6 3', text: 'CTO base' }] });
  // the Life Balance, Balanced in grey for comparison
  files['life-balance.svg'] = multiples({ title: 'Life Balance by year', sub: 'the wheel of life\'s area score on each birthday, 0–100 · Medium · grey: Balanced, for comparison',
    x: [2011, 2042], y: [0, 100], xTicks: xT, yTicks: [0, 25, 50, 75, 100], yFmt: (t) => String(t),
    panels: pols.map((p) => ({ name: names[p], note: 'mean ' + r1(mean(med(p).map((r) => r.end.balMean))),
      series: [{ area: range(p, (y) => y.bal) }].concat(p !== 'balanced' && pols.indexOf('balanced') >= 0 ? [{ line: series('balanced', (y) => y.bal), color: C.ref, width: 1.5, title: 'Balanced' }] : []).concat([{ line: series(p, (y) => y.bal) }]) })),
    legend: [{ color: C.line, text: 'the policy (mean)' }, { area: true, text: 'range over the seeds' }, { color: C.ref, text: 'Balanced' }] });
  // the meters: the adult years' averages and the lows, policy × meter
  const adult = (p, f) => mean(med(p).map((r) => mean(r.years.filter((y) => y.age >= 23).map(f))));
  files['meters.svg'] = heat({ title: 'The meters after the university', sub: 'the yearly averages of the daily values, ages 23–50, the mean over the seeds · Medium',
    cols: METERS.map((m) => m[0].toUpperCase() + m.slice(1)), rows: pols.map((p) => ({ name: names[p], values: METERS.map((m) => adult(p, (y) => (y.avg[m] === undefined ? null : y.avg[m]))) })) });
  files['meters-low.svg'] = heat({ title: 'The meters\' lows', sub: 'the lowest daily value over the whole life (from 18), the lowest of the seeds · Medium',
    cols: METERS.map((m) => m[0].toUpperCase() + m.slice(1)), rows: pols.map((p) => ({ name: names[p], values: METERS.map((m) => { const v = [].concat(...med(p).map((r) => r.years.map((y) => y.min[m]))).filter((x) => x !== undefined); return v.length ? Math.min(...v) : null; }) })) });
  return files;
}

// ── the report ──

function table(head, rows) {
  return ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|'].concat(rows.map((r) => '| ' + r.join(' | ') + ' |')).join('\n');
}

function report(R, o, pols, names, len, P) {
  const L = [];
  const med = (p) => R.filter((r) => r.pid === p && r.difficulty === 'medium');
  L.push('# Dev Life — the balance report', '');
  L.push('Generated by `node dev-life/tools/balance-report.js` (' + R.length + ' lives: every policy of `tools/life-bot.js` on Medium' +
    (o.diffs ? ', Balanced and Do nothing on Easy and Hard' : '') + '; seeds ' + o.seeds.join(', ') + '; ' + o.years + ' years from 1 September 2010). ' +
    'Rewritten by each run — do not edit it; the decisions and their reasons are in [README.md](README.md).', '');
  L.push('## The promises (SPEC.md › Testing)', '');
  L.push(table(['Promise', 'Result'].concat(o.seeds.map((s) => 'seed ' + s)),
    P.map((p) => [p.name, p.ok ? '**PASS**' : '**FAIL**'].concat(o.seeds.map((s, i) => { const x = p.per.find((q) => q.seed === s) || (i === 0 && p.per[0].seed === 'all' ? p.per[0] : null); return x ? (x.ok ? '' : '✗ ') + x.v : ''; })))), '');
  L.push('## The length by speed (SPEC.md › Time and length)', '');
  L.push('`DAY_SECONDS` at the Game pace 8× = [' + len.DS.join(', ') + '] (1× is 8 times slower): a game year is 365.25 game days. The decisions are the cards that stop the clock on *Important only* (`pause` not `never`; ' +
    'the bot answers them itself or by its autopilot, a player on Medium answers them), measured over the lives above: **' + r1(len.allDec) + ' a year** on average. Assumed for a player: ' +
    LEN.card + ' s a card, ' + LEN.birthday + ' s the birthday report, ' + LEN.planYear / 60 + ' min a year in the tabs, ' + LEN.assemblies + ' PC assemblies of ' + LEN.assembly / 60 + ' min in a life.', '');
  L.push(table(['Speed', 'A game day', 'A year on the clock', 'A year with the decisions', 'The story (32 years)'],
    len.speeds.map((s) => [['▶', '▶▶', '▶▶▶'][s.s - 1], s.day + ' s', r1(s.clockMin) + ' min', r1(s.yearMin) + ' min', r1(s.storyH) + ' h'])), '');
  L.push('At mixed speeds (the share of the time at ▶ / ▶▶ / ▶▶▶: chapter 1 ' + MIX[1].join(' / ') + ', chapters 2–3 ' + MIX[2].join(' / ') + ', later ' + MIX.late.join(' / ') + '):', '');
  L.push(table(['Chapter', 'Birthdays in it', 'Decisions a year', 'A year', 'The chapter'],
    len.chapters.map((c) => [c.ch, c.years, r1(c.decisions), r1(c.yearMin) + ' min', Math.round(c.chapterMin) + ' min'])), '');
  L.push('**The whole story ≈ ' + r1(len.storyH) + ' h; a session of ' + SESSION_MIN.join('–') + ' min ≈ ' + len.sessionYears.map(r1).join('–') + ' game years** (chapters 1–2: ' +
    r1(len.early) + ' min a year). ⏭ (skip to the next event) shortens the calm later years further.', '');
  L.push('## The policies at 50 (Medium, the mean over the seeds)', '');
  const at50 = (p, f) => mean(med(p).map((r) => f(r.years[r.years.length - 1])));
  L.push(table(['Policy', 'Title at 50', 'Salary', 'Net worth', 'Life Balance (mean)', 'Wheel at 50: C Mo H Mi L Fr G Ho', 'Dreams', 'Burnouts', 'Warnings · consequences', 'Sick days', 'Skills', 'Mood + Calm', 'The life\'s title'],
    pols.map((p) => {
      const rs = med(p);
      return [names[p], mode(rs.map((r) => r.years[r.years.length - 1].title)), k(at50(p, (y) => y.salary)), M(at50(p, (y) => y.worth)), r1(mean(rs.map((r) => r.end.balMean))),
        WHEEL.map((w, i) => r1(at50(p, (y) => y.wheel[i]))).join(' '), r1(mean(rs.map((r) => Object.keys(r.end.dreamsMet).length))), r1(mean(rs.map((r) => r.end.burnouts))),
        r1(mean(rs.map((r) => r.end.warns))) + ' · ' + r1(mean(rs.map((r) => Object.values(r.end.neglect || {}).reduce((t, x) => t + x, 0)))),
        n(mean(rs.map((r) => r.end.sick))), n(mean(rs.map((r) => r.end.skills))), n(mean(rs.map((r) => (r.end.after ? r.end.after.mood + r.end.after.calm : null)))), mode(rs.map((r) => r.end.title))];
    })), '');
  L.push('![Net worth](money.svg)', '', '![Salary](salary.svg)', '', '![Salary against its band](salary-band.svg)', '', '![Life Balance](life-balance.svg)', '', '![The meters](meters.svg)', '', '![The meters\' lows](meters-low.svg)', '');
  L.push('## Each policy by chapter (Medium)', '');
  L.push('A row is the birthdays inside the chapter, the mean over the seeds: the title and the salary before tax at its last birthday (÷ the title\'s base), the net worth and the cash there, ' +
    'the home and the partner (+ the kids), the most common; the Life Balance (the mean of its years), the dreams reached by then, the burnouts and the sick days in it; then the meters\' yearly averages (the lowest daily value) and the hours of an average year.', '');
  for (const p of pols) {
    const rs = med(p);
    const chs = [...new Set(rs[0].years.map((y) => y.ch))].sort((a, b) => a - b);
    L.push('### ' + names[p], '');
    const rowsA = [], rowsB = [];
    for (const ch of chs) {
      const ys = rs.map((r) => r.years.filter((y) => y.ch === ch)).filter((x) => x.length);
      const lastOf = (f) => mean(ys.map((x) => f(x[x.length - 1])));
      const all = [].concat(...ys);
      const last = ys.map((x) => x[x.length - 1]);
      const ratio = lastOf((y) => (y.base ? y.salary / y.base : null));
      rowsA.push([ch, (last[0].age - ys[0].length + 1) + '–' + last[0].age, mode(last.map((y) => y.title)), k(lastOf((y) => y.salary)) + (ratio ? ' (×' + r1(ratio) + ')' : ''),
        M(lastOf((y) => y.worth)), k(lastOf((y) => y.cash)), mode(last.map((y) => y.home + (y.owned ? ' (own)' : ''))), mode(last.map((y) => (y.partner || '–') + (y.kids ? ' +' + y.kids : ''))),
        r1(mean(all.map((y) => y.bal))), r1(lastOf((y) => y.dreams.length)), r1(mean(ys.map((x) => x.reduce((t, y) => t + y.burn, 0)))), n(mean(ys.map((x) => x.reduce((t, y) => t + y.sick, 0))))]);
      rowsB.push([ch, METERS.map((m) => { const a = mean(all.map((y) => y.avg[m])); const lo = all.map((y) => y.min[m]).filter((x) => x !== undefined); return a === null ? '–' : Math.round(a) + ' (' + Math.min(...lo) + ')'; }).join(' · '),
        HOURS.map((h) => n(mean(all.map((y) => y.hours[h] || 0)))).join(' · ')]);
    }
    L.push(table(['Ch', 'Age', 'Title', 'Salary (÷ base)', 'Worth', 'Cash', 'Home', 'Partner +kids', 'Life Balance', 'Dreams', 'Burnouts', 'Sick days'], rowsA), '');
    L.push(table(['Ch', 'Meters: ' + METERS.map((m) => SHORT[m]).join(' · ') + ' (lowest)', 'Hours a year: ' + HOURS.join(' · ')], rowsB), '');
  }
  if (o.diffs) {
    L.push('## The three difficulties (Balanced and Do nothing)', '');
    const rows = [];
    for (const p of ['balanced', 'nothing']) for (const d of ['easy', 'medium', 'hard']) {
      const rs = R.filter((r) => r.pid === p && r.difficulty === d);
      if (!rs.length) continue;
      const a50 = (f) => mean(rs.map((r) => f(r.years[r.years.length - 1])));
      rows.push([names[p], d, r1(mean(rs.map((r) => r.end.balMean))), mode(rs.map((r) => r.years[r.years.length - 1].title)), k(a50((y) => y.salary)), M(a50((y) => y.worth)),
        Math.round(mean(rs.map((r) => r.end.jobShare)) * 100) + ' %', n(mean(rs.map((r) => r.end.tightDays))), r1(mean(rs.map((r) => r.end.burnouts))),
        Math.min(...[].concat(...rs.map((r) => r.years.map((y) => Math.min(...Object.values(y.min)))))), r1(mean(rs.map((r) => r.end.retakes))), r1(mean(rs.map((r) => Object.keys(r.end.dreamsMet).length)))]);
    }
    L.push(table(['Policy', 'Level', 'Life Balance', 'Title at 50', 'Salary', 'Net worth', 'A job', 'Days tight', 'Burnouts', 'Lowest meter', 'Retakes', 'Dreams'], rows), '');
  }
  L.push('## Dreams × policies (Medium: the seeds that reached it, the earliest year)', '');
  L.push(table(['Dream'].concat(pols.map((p) => names[p])), DREAM_IDS.map((d) => [d].concat(pols.map((p) => {
    const ys = med(p).map((r) => r.end.dreamsMet[d]).filter(Boolean);
    const ch = med(p)[0].end.dreamsChosen.indexOf(d) >= 0 ? ' ★' : '';
    return ys.length ? ys.length + '/' + med(p).length + ' ' + ys.sort()[0].slice(0, 4) + ch : '–' + ch;
  })))), '');
  L.push('★ the policy picked the dream at the start (`tools/life-bot.js` › GOAL_DREAMS).', '');
  return L.join('\n');
}

let TITLE_RANK = {}, DREAM_IDS = [];

async function main() {
  const o = args();
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { /* not allowed here */ }
  const { POLICIES } = require('./life-bot');
  const { load } = require('./sim-files');
  const ctx = load({ storage: true });
  ctx.run("S = State.newLife({ seed: 1, difficulty: 'medium' });");
  TITLE_RANK = ctx.run('TITLE_RANK');
  DREAM_IDS = ctx.run('DREAMS.map((d) => d.id)');
  const pols = o.policies === 'all' ? Object.keys(POLICIES) : o.policies.split(',');
  for (const p of pols) if (!POLICIES[p]) { console.error('no policy ' + p); process.exit(2); }
  const names = {};
  for (const p of Object.keys(POLICIES)) names[p] = POLICIES[p].name;
  const list = [];
  for (const s of o.seeds) for (const p of pols) list.push({ pid: p, seed: s, difficulty: 'medium' });
  if (o.diffs) for (const s of o.seeds) for (const p of ['balanced', 'nothing']) if (pols.indexOf(p) >= 0) for (const d of ['easy', 'hard']) list.push({ pid: p, seed: s, difficulty: d });
  const t0 = Date.now();
  process.stderr.write(list.length + ' lives, ' + o.jobs + ' at a time ');
  const R = await runAll(list, o);
  process.stderr.write(' ' + Math.round((Date.now() - t0) / 1000) + ' s\n');
  const broken = R.filter((r) => r.failed || !r.years);
  for (const b of broken) console.log('FAILED to run: ' + b.pid + ' seed ' + b.seed + ' ' + b.difficulty + ': ' + b.failed);
  const ok = R.filter((r) => r.years && !r.failed);
  const run = pols.filter((p) => ok.some((r) => r.pid === p && r.difficulty === 'medium'));
  if (!run.length) process.exit(1);
  const len = lengthModel(ctx, ok.filter((r) => r.difficulty === 'medium'));
  const P = promises(ok, o, len);
  console.log('Promises:');
  for (const p of P) console.log('  ' + (p.ok ? 'PASS ' : 'FAIL ') + p.name + ' — ' + p.per.map((x) => (x.seed !== 'all' && o.seeds.length > 1 ? 's' + x.seed + ' ' : '') + x.v).join(' | '));
  console.log('Policies at 50 (Medium, the mean):');
  for (const p of run) {
    const rs = ok.filter((r) => r.pid === p && r.difficulty === 'medium');
    const e = (f) => mean(rs.map((r) => f(r)));
    const last = (r) => r.years[r.years.length - 1];
    console.log('  ' + names[p].padEnd(22) + mode(rs.map((r) => last(r).title)).padEnd(9) + ' ' + k(e((r) => last(r).salary)).padStart(6) +
      ' · worth ' + M(e((r) => r.end.worth)).padStart(6) + ' · LB ' + r1(e((r) => r.end.balMean)) + ' · Money ' + r1(e((r) => last(r).wheel[1])) + ' (freedom ' + r1(e((r) => last(r).freedom)) + ')' +
      ' · Fr+L ' + r1(e((r) => r.end.wheelAdult[5] + r.end.wheelAdult[4])) + ' · M+C ' + n(e((r) => (r.end.after ? r.end.after.mood + r.end.after.calm : 0))) +
      ' · skills ' + n(e((r) => r.end.skills)) + ' · burnouts ' + r1(e((r) => r.end.burnouts)) + ' · warned ' + r1(e((r) => r.end.warns)) + ', neglect ' + r1(e((r) => Object.values(r.end.neglect || {}).reduce((t, x) => t + x, 0))) +
      ' · dreams ' + r1(e((r) => Object.keys(r.end.dreamsMet).length)));
  }
  console.log('Length: a year at ▶ ' + r1(len.speeds[0].clockMin) + ' min on the clock, ' + r1(len.speeds[0].yearMin) + ' min with ' + r1(len.allDec) + ' decisions · the story ≈ ' +
    r1(len.storyH) + ' h at mixed speeds · ' + SESSION_MIN.join('–') + ' min ≈ ' + len.sessionYears.map(r1).join('–') + ' years');
  if (o.write) {
    fs.mkdirSync(OUT, { recursive: true });
    const files = charts(ok, run, names, ctx);
    for (const f of Object.keys(files)) fs.writeFileSync(path.join(OUT, f), files[f] + '\n');
    fs.writeFileSync(path.join(OUT, 'report.md'), report(ok, o, run, names, len, P) + '\n');
    console.log('Written: dev-life/docs/balance/report.md, ' + Object.keys(files).join(', '));
  }
  const fails = P.filter((p) => !p.ok).length + broken.length;
  console.log(fails ? fails + ' failures' : 'all promises hold');
  process.exit(fails ? 1 : 0);
}

if (process.argv[2] === '--child') child(process.argv[3], isNaN(+process.argv[4]) ? process.argv[4] : +process.argv[4], process.argv[5], +process.argv[6]);
else main();
