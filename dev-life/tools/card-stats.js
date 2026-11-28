#!/usr/bin/env node
'use strict';

// Dev Life — tools/card-stats.js: which event cards fire in a life and what they do to it — for balance work. Runs
// lives headless with the policies of tools/life-bot.js (the same setup and answers) and counts each card answered:
// how often, in which years, which choice, and the summed effects of the choices taken (meters, money in 2010 money,
// free hours, sleep debt, study points on subjects, skill XP; an `odds` outcome counts at its probability). With
// --exams it lists every exam sat (the subject, the try, the grade, the progress, Rest, Calm and the sleep debt that
// day) and the cards answered in the days before each failed one. Owner: session 6 (balance); reuse it, extend it.
//
// Usage: node dev-life/tools/card-stats.js [--policy balanced|nothing|party|jobonly|all] [--seeds 1|1-5] [--years 4]
//                                          [--from 2010] [--to 2014] [--kind student] [--top 40] [--exams] [--before 10]
//                                          [--difficulty medium]
//   --policy   one policy or a comma list (default: nothing,balanced); `all` = every policy of life-bot.js
//   --seeds    one seed or a range; the counts are summed over the seeds (n = all the seeds' cards)
//   --years    game years from 1 September 2010 (as life-bot.js)
//   --from/--to  count only the cards answered in these calendar years
//   --kind     count only the cards of these kinds (a comma list: student,mishap,health …)
//   --top      the rows printed per policy, by count (default 40; 0 = all)
//   --exams    list the exams, and the cards answered in the --before days (default 10) before a failed one
//
// A row: n · the card · its kind · per-year counts · the choices taken · the summed fx (E energy, R rest, F fitness,
// H health, B back, M mood, C calm, S spark, Fr friends, L love, kr money, h hours, debt sleep debt, subj study
// points, xp skill XP). Example: node dev-life/tools/card-stats.js --policy balanced --seeds 1-3 --kind student --exams

const { POLICIES, life } = require('./life-bot');

function args() {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] !== undefined ? a[i + 1] : d; };
  const seeds = String(get('seeds', '1')).split('-').map(Number);
  const pol = get('policy', 'nothing,balanced');
  return {
    policies: pol === 'all' ? Object.keys(POLICIES) : pol.split(','),
    seeds: seeds.length > 1 ? Array.from({ length: seeds[1] - seeds[0] + 1 }, (_, i) => seeds[0] + i) : seeds,
    years: +get('years', 4), from: +get('from', 0), to: +get('to', 9999), kinds: get('kind', '') ? get('kind').split(',') : null,
    top: +get('top', 40), exams: a.includes('--exams'), before: +get('before', 10), difficulty: get('difficulty', 'medium')
  };
}

// inside the life's context: each card answered with its resolved fx (odds at their p), each exam with its inputs
const WATCH = `globalThis.STATS = { cards: [], exams: [], params: {} };
Bus.on('cardOpen', (d) => {
  const E = S.events, inst = E.open && E.open.iid === d.iid ? E.open : E.queue.find((x) => x.iid === d.iid);
  if (inst) STATS.params[d.iid] = inst.params || {};
});
Bus.on('cardDone', (d) => {
  const c = Events.card(d.id), ch = c && (c.choices || []).find((x) => x.id === d.choice);
  const p = STATS.params[d.iid] || {};
  delete STATS.params[d.iid];
  const fx = [];
  if (ch && ch.fx) fx.push([1, Events.resolve(ch.fx, p)]);
  for (const o of (ch && ch.odds) || []) fx.push([o.p, Events.resolve(o.fx, p)]);
  STATS.cards.push({ id: d.id, kind: c ? c.kind : '?', choice: d.choice, hour: S.hour, y: Cal.at(S.hour).y, fx });
});
Bus.on('exam', (d) => {
  const s = S.uni.subjects.find((x) => x.id === d.subject);
  STATS.exams.push({ hour: S.hour, ym: Cal.ym(S.hour) + '-' + String(Cal.at(S.hour).d).padStart(2, '0'), subject: d.subject, try: d.try,
    grade: d.grade, progress: s ? Math.round(s.progress) : null, attendance: s ? Math.round(s.attendance) : null,
    hard: UNI.subjects[d.subject] ? UNI.subjects[d.subject].hardness : null,
    rest: Math.round(S.meters.rest), calm: Math.round(S.meters.calm), debt: Math.round(S.body.sleepDebt * 10) / 10 });
});`;

const SHORT = { energy: 'E', rest: 'R', fitness: 'F', health: 'H', back: 'B', mood: 'M', calm: 'C', spark: 'S', friends: 'Fr', love: 'L' };
const num = (x) => (typeof x === 'number' && isFinite(x) ? x : 0);

// the summed fx of one card's answers: { E: …, kr: …, h: …, debt: …, subj: …, xp: … }
function addFx(sum, w, fx) {
  for (const k of Object.keys(fx || {})) {
    const v = fx[k];
    if (SHORT[k]) sum[SHORT[k]] = (sum[SHORT[k]] || 0) + w * num(v);
    else if (k === 'money' || k === 'moneyNow') sum.kr = (sum.kr || 0) + w * num(v);
    else if (k === 'hours') sum.h = (sum.h || 0) + w * num(v);
    else if (k === 'sleepDebt') sum.debt = (sum.debt || 0) + w * num(v);
    else if (k === 'subject') for (const s of Object.keys(v || {})) sum.subj = (sum.subj || 0) + w * num(v[s]);
    else if (k === 'xp') for (const s of Object.keys(v || {})) sum.xp = (sum.xp || 0) + w * num(v[s]);
    else if (k === 'illness') sum.ill = (sum.ill || 0) + w;
    else if (k === 'special' && v && v.kind) sum[v.kind] = (sum[v.kind] || 0) + w * (num(v.days) || 1);
  }
}

const fmtSum = (sum) => Object.keys(sum).filter((k) => Math.round(sum[k] * 10) !== 0)
  .map((k) => k + (sum[k] > 0 ? '+' : '') + (Math.abs(sum[k]) >= 10 ? Math.round(sum[k]) : Math.round(sum[k] * 10) / 10)).join(' ');

function main() {
  const o = args();
  for (const id of o.policies) if (!POLICIES[id]) { console.error('no policy ' + id + ' (' + Object.keys(POLICIES).join(', ') + ')'); process.exit(2); }
  const deadline = Date.now() + 3600 * 1000;
  for (const pid of o.policies) {
    const rows = {};
    const total = {};
    let n = 0;
    const exams = [];
    for (const seed of o.seeds) {
      const r = life(pid, { seed: String(seed), years: o.years, difficulty: o.difficulty }, deadline, WATCH);
      if (r.failed) console.log('  seed ' + seed + ': ' + r.failed);
      const st = r.ctx.run('STATS');
      for (const c of st.cards) {
        if (c.y < o.from || c.y > o.to || (o.kinds && o.kinds.indexOf(c.kind) < 0)) continue;
        const row = rows[c.id] = rows[c.id] || { id: c.id, kind: c.kind, n: 0, years: {}, choices: {}, sum: {} };
        row.n++; n++;
        row.years[c.y] = (row.years[c.y] || 0) + 1;
        row.choices[c.choice] = (row.choices[c.choice] || 0) + 1;
        for (const [w, fx] of c.fx) { addFx(row.sum, w, fx); addFx(total, w, fx); }
      }
      if (o.exams) exams.push({ seed, list: st.exams, cards: st.cards });
    }
    console.log(POLICIES[pid].name + ' · seeds ' + o.seeds.join(',') + ' · ' + o.years + ' years' + (o.kinds ? ' · ' + o.kinds.join(',') : '') +
      ' · ' + n + ' cards, ' + Object.keys(rows).length + ' kinds · total fx: ' + fmtSum(total));
    const list = Object.values(rows).sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1));
    for (const r of o.top ? list.slice(0, o.top) : list) {
      console.log('  ' + String(r.n).padStart(4) + ' ' + r.id.padEnd(28) + ' ' + r.kind.padEnd(8) + ' ' +
        Object.keys(r.years).map((y) => y.slice(2) + ':' + r.years[y]).join(' ').padEnd(30) + ' ' +
        Object.keys(r.choices).map((c) => c + ' ' + r.choices[c]).join(', ').padEnd(24) + ' ' + fmtSum(r.sum));
    }
    for (const e of exams) {
      console.log('  exams, seed ' + e.seed + ': ' + e.list.length + ', failed ' + e.list.filter((x) => !x.grade).length);
      for (const x of e.list) {
        console.log('    ' + x.ym + ' ' + x.subject.padEnd(18) + ' try ' + x.try + ' grade ' + x.grade + ' · progress ' + x.progress +
          ' att ' + x.attendance + ' hard ' + x.hard + ' · R' + x.rest + ' C' + x.calm + ' debt ' + x.debt);
        if (x.grade) continue;
        const near = e.cards.filter((c) => c.hour <= x.hour && c.hour > x.hour - o.before * 24);
        for (const c of near) {
          const sum = {};
          for (const [w, fx] of c.fx) addFx(sum, w, fx);
          console.log('      ' + Math.round((x.hour - c.hour) / 24) + 'd before: ' + c.id + ' → ' + c.choice + ' · ' + fmtSum(sum));
        }
      }
    }
  }
}

main();
