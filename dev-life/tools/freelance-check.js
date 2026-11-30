#!/usr/bin/env node
'use strict';

// Dev Life — tools/freelance-check.js: is freelance a fair trade against a job? Runs the Balanced bot's life
// (tools/life-bot.js) twice with the same seed: one stays employed, the other goes freelance on --from (the first
// day it has a job then; never open to offers after it, so it stays a freelancer). From that day on it counts, a
// year at a time, each life's work money after tax — salary, bonus, paid overtime, freelance pay, unemployment money
// — less what work costs a freelancer and an employee who is away from it (the money lines `unpaid`: the pay cut for
// unpaid days off and sick days; `cover`: a freelancer's own insurance and pension), the work hours of the day plans
// and the days off (vacation and sick days), and prints both with the freelancer's share of the employee's money and
// of its money an hour (and the freelancer's rate and reputation). --hours N sets the freelancer's weekday work to N
// hours (the employee's 8: the same hours). Run it after changing FREELANCE_*, VACATION_DAYS, SICK_PAY or the
// freelance rate (docs/balance/README.md › Freelance). Exits 1 when, over the years summed on any seed, the
// freelancer earns more than --max (default 1.15) × the employee (a free win) or less than --min (default 0.9) × the
// employee's money an hour (not worth it). Owner: session 8 (balance).
//
// Usage: node dev-life/tools/freelance-check.js [--seeds 1-3] [--from 2018] [--years 8] [--difficulty medium]
//                                               [--hours 6] [--min 0.9] [--max 1.15]

const { life } = require('./life-bot');

function args() {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] !== undefined ? a[i + 1] : d; };
  const seeds = String(get('seeds', '1-3')).split('-').map(Number);
  return {
    seeds: seeds.length > 1 ? Array.from({ length: seeds[1] - seeds[0] + 1 }, (_, i) => seeds[0] + i) : seeds,
    from: +get('from', 2018), years: +get('years', 8), difficulty: get('difficulty', 'medium'),
    min: +get('min', 0.9), max: +get('max', 1.15), hours: get('hours', null)
  };
}

// inside the life's context: the year's work money, hours and days off from 1 September of `from`
function watch(from, free, hours) {
  return `globalThis.FREE = { from: Cal.hourOf(${from}, 9, 1, 0), years: {}, went: null };
const FY = () => { const a = Cal.at(S.hour); return a.m >= 9 ? a.y : a.y - 1; };
const FROW = () => FREE.years[FY()] || (FREE.years[FY()] = { money: 0, cost: 0, hours: 0, off: 0, sick: 0, title: '' });
Bus.on('money', (d) => {
  if (S.hour < FREE.from) return;
  if (['salary', 'bonus', 'overtime', 'freelance', 'benefit'].indexOf(d.line) >= 0 && d.kr > 0) FROW().money += d.kr;
  if (['unpaid', 'cover'].indexOf(d.line) >= 0 && d.kr < 0) FROW().cost -= d.kr;
});
Bus.on('day', () => {
  if (S.hour < FREE.from) return;
  if (${free} && !FREE.went && S.job && S.job.title !== 'freelancer') { if (Career.goFreelance()) { FREE.went = Cal.ym(S.hour);${hours ? ` Routine.set('weekday', 'work', ${+hours});` : ''} } }
  if (${free} && S.job && S.job.title === 'freelancer' && S.career.openToOffers) Career.setOpen(false);
  const r = FROW(), sp = S.routine.special, day = S.hour / 24 - 1;
  r.hours += Routine.planFor(day).work || 0;
  if (sp && sp.kind === 'vacation') r.off++;
  if (sp && (sp.kind === 'sick' || sp.kind === 'recovery')) r.sick++;
  r.title = S.job ? S.job.title + (S.job.rate ? ' ' + S.job.rate + '/h r' + Math.round(S.career.reputation) : '') : 'no job';
});`;
}

function main() {
  const o = args();
  const end = o.from + o.years;
  const n = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  let failed = 0;
  console.log('Freelance against a job · the Balanced life · from September ' + o.from + ' for ' + o.years + ' years · ' + o.difficulty);
  for (const seed of o.seeds) {
    const run = (free) => {
      const r = life('balanced', { seed, years: end - 2010, difficulty: o.difficulty }, Date.now() + 300e3, watch(o.from, free, o.hours));
      if (r.failed) throw new Error('seed ' + seed + ': ' + r.failed);
      return { years: r.ctx.run('FREE.years'), went: r.ctx.run('FREE.went') };
    };
    const job = run(false), fl = run(true);
    console.log('seed ' + seed + ' · went freelance ' + (fl.went || 'never'));
    let sj = 0, sf = 0, hj = 0, hf = 0;
    for (let y = o.from; y < end; y++) {
      const a = job.years[y] || { money: 0, cost: 0, hours: 0, off: 0, sick: 0, title: '-' }, b = fl.years[y] || { money: 0, cost: 0, hours: 0, off: 0, sick: 0, title: '-' };
      const nj = a.money - a.cost, nf = b.money - b.cost;
      sj += nj; sf += nf; hj += a.hours; hf += b.hours;
      console.log('  ' + y + '/' + String(y + 1).slice(2) + ' · job ' + a.title + ' ' + n(nj) + ' (' + n(a.hours) + ' h, ' + a.off + ' days off, ' + a.sick + ' sick)' +
        ' · ' + b.title + ' ' + n(b.money) + ' − ' + n(b.cost) + ' = ' + n(nf) + ' (' + n(b.hours) + ' h, ' + b.off + ' days off, ' + b.sick + ' sick)' +
        ' · × ' + (nj ? (nf / nj).toFixed(2) : '-'));
    }
    const k = sj ? sf / sj : 0, kh = sj && hf ? (sf / hf) / (sj / Math.max(1, hj)) : 0;
    console.log('  sum · job ' + n(sj) + ' (' + n(sj / Math.max(1, hj)) + ' an hour) · freelance ' + n(sf) + ' (' + n(sf / Math.max(1, hf)) + ' an hour) · × ' + k.toFixed(2) + ', an hour × ' + kh.toFixed(2));
    if (k > o.max) { failed++; console.log('  FAIL: the freelancer earns × ' + k.toFixed(2) + ' of the employee (a free win above ' + o.max + ')'); }
    if (kh < o.min) { failed++; console.log('  FAIL: the freelancer earns × ' + kh.toFixed(2) + ' of the employee an hour (below ' + o.min + ')'); }
  }
  console.log(failed ? failed + ' failures' : 'all checks passed');
  process.exit(failed ? 1 : 0);
}

main();
