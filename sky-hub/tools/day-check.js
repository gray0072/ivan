#!/usr/bin/env node
'use strict';

// Sky Hub — plays months of the played day headless (sim/month.js Day, at the pace of sim/pace.js, frame by frame as
// game.js does) and prints the balance of session 2, by airport and by bot:
//   · minimal — the minimal airport of tools/minimal-airport.js (Medium, Sweden, capital), built at the start;
//   · bigger  — the minimal airport, then (rank 3 by the cheat) the terminal grown to medium, more C stands, an E
//               stand, runway lights, a baggage hall, a fuel farm;
//   · the hands bot plays as a person would: it answers an airline's offer "Accept" and does the oldest task of the
//     tray once it has seen it for 3 real seconds, at most 5 tasks a real minute at 1× (▶); the idle bot answers the
//     offers and never touches the tray (the duty officer does everything late).
// For each it prints the flights served, diverted and cancelled, the delays, the queue peaks, the tasks a real minute
// (the target: 2–5 early, at most 8 at the peak), the real minutes of the played day, the money of the month by line,
// and the real time from the new game to the first flight (the target: well within 5–10 minutes of play).
// It also checks what must hold: no exception, every position finite, the same seed giving the same months, a game
// saved mid-day and loaded going on to the same night, a session 1 save loading, Hard able to start with a loan, the
// tray's actions doing what they say. Exits 1 when any of these fails (the balance targets only warn).
//
//   node sky-hub/tools/day-check.js                 all, 6 months each
//   node sky-hub/tools/day-check.js --months 12
//   node sky-hub/tools/day-check.js --only minimal  (or bigger, countries)
//   node sky-hub/tools/day-check.js --set PACE_LOOKAHEAD=10 --set "HOUR_SECONDS={ busy: 50, idle: 6, empty: 1 }"
//                                                   a tuning trial: constants replaced without editing constants.js
// Run it after changing anything in sim/ or the numbers of constants.js and data/.

const { load } = require('./sim-files');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const MONTHS = +opt('--months', 6), ONLY = opt('--only', null);
const overrides = {};
args.forEach((a, i) => { if (a === '--set' && args[i + 1]) { const k = args[i + 1].indexOf('='); overrides[args[i + 1].slice(0, k)] = args[i + 1].slice(k + 1); } });

const fails = [], warns = [];
const fail = (what, detail) => fails.push(what + (detail === undefined ? '' : ': ' + JSON.stringify(detail)));
const warn = (what) => warns.push(what);

// ── the code that runs inside the game's context (the bot and the frame loop) ──
function inContext() {
  // eslint-disable-next-line no-unused-vars
  globalThis.DayCheck = {
    FRAME: 0.1,                  // real seconds a frame (game.js: at most 0.1)
    REACT: 3,                    // the hands bot sees a task for this long before it acts
    PER_MIN: 5,                  // … and does at most this many a real minute
    bot: 'hands', real: 0, seen: {}, done: [], made: [], offerAt: null, firstReal: null, bad: [], dayReal: 0, nights: 0,
    start(bot) {
      this.bot = bot;
      GameEvents.on('taskNew', (d) => { this.seen[d.task.id] = this.real; this.made.push(this.real); });
      GameEvents.on('offer', () => { this.offerAt = this.real; });
      GameEvents.on('flightLanded', () => { if (this.firstReal === null) this.firstReal = this.real; });
      if (game.offer) this.offerAt = this.real;
    },
    frame() {
      Month.update(this.FRAME);
      this.real += this.FRAME;
      if (game.phase === 'day') this.dayReal += this.FRAME;
      if (game.offer && this.offerAt !== null && this.real - this.offerAt >= this.REACT) { Actions.answerOffer('accept'); this.offerAt = null; }
      if (game.offer && this.offerAt === null) this.offerAt = this.real;
      if (this.bot === 'hands' && game.day && game.phase === 'day') {
        while (this.done.length && this.done[0] < this.real - 60) this.done.shift();
        const list = game.day.tasks.slice().sort((a, b) => a.t0 - b.t0);
        for (const k of list) {
          if (this.done.length >= this.PER_MIN) break;
          const at = this.seen[k.id] === undefined ? (this.seen[k.id] = this.real) : this.seen[k.id];
          if (this.real - at < this.REACT) continue;
          Actions.doTask(k.id);
          this.done.push(this.real);
        }
      }
      // every position is a finite number
      if (game.day && Math.round(this.real * 10) % 20 === 0) {
        const ok = (p) => !p || (isFinite(p.u) && isFinite(p.v) && isFinite(p.z) && isFinite(p.hdg));
        for (const f of game.day.flights) if (!ok(f.pos)) this.bad.push(['flight', f.no, f.st, f.pos]);
        for (const v of run.vehicles) if (!ok(v.pos)) this.bad.push(['vehicle', v.type, v.pos]);
      }
    },
    // plays to the end of this month's day and through its night → the night report and the real seconds it took
    month() {
      let rep = null;
      const h = GameEvents.on('night', (d) => { rep = d.report; });
      const r0 = this.real, d0 = this.dayReal, m0 = this.made.length;
      let guard = 0;
      while (!rep && guard++ < 1e6) this.frame();
      GameEvents.off('night', h);
      while (game.phase === 'night') this.frame();
      // the busiest real minute of tasks made
      const made = this.made.slice(m0);
      let peak = 0;
      for (let i = 0, j = 0; i < made.length; i++) { while (made[i] - made[j] > 60) j++; peak = Math.max(peak, i - j + 1); }
      return { rep, real: this.real - r0, dayReal: this.dayReal - d0, tasks: made.length, peak };
    },
    // builds and runs until the first flight lands (or `max` real seconds)
    untilFirst(max) {
      while (this.firstReal === null && this.real < max) this.frame();
      return this.firstReal;
    }
  };
}

function context() {
  const ctx = load({ minimal: true, overrides });
  ctx.run('(' + inContext.toString() + ')()');
  return ctx;
}

// the bigger airport's extra steps, in the start plot's frame like tools/minimal-airport.js
function biggerSource() {
  return `(() => {
    Cheats.rank(3);
    const P = game.plot, F = P.frame, mid = Math.floor((P.pw - 42) / 2) + 21;
    const tile = (a, b) => [F.ox + a * F.ax + b * F.bx, F.oy + a * F.ay + b * F.by];
    const pt = (a, b) => { const t = tile(a, b); return { x: t[0], y: t[1] }; };
    const corner = (a0, a1, b0, b1) => { const p = tile(a0, b0), q = tile(a1, b1); return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]) }; };
    const span = (a0, b0, a1, b1) => { const p = tile(a0, b0), q = tile(a1, b1); return { x0: p[0], y0: p[1], x1: q[0], y1: q[1] }; };
    const face = SIDE_STEP.findIndex(([dx, dy]) => dx === -F.bx && dy === -F.by);
    const out = [];
    const step = (what, r) => { if (!r.ok) out.push(what + ': ' + r.reason); return r; };
    for (let i = 0; i < 8; i++) Cheats.money();
    step('apron', Actions.tiles('apron', ...Object.values(span(mid - 12, 5, mid - 2, 6))));
    step('apron right', Actions.tiles('apron', ...Object.values(span(mid + 6, 5, mid + 9, 6))));
    for (const a of [mid - 2, mid - 3, mid - 4, mid - 5, mid - 6]) step('stand C', Actions.place('standC', pt(a, 6)));
    step('stand E', Actions.place('standE', corner(mid - 9, mid - 8, 5, 6)));
    const term = game.buildings.find((b) => b.type === 'terminal');
    step('expand', Actions.expand(term.id));
    const rw = game.buildings.find((b) => b.type === 'runway');
    step('lights', Actions.upgrade(rw.id, 'lights'));
    step('fire trucks', Actions.upgrade(game.buildings.find((b) => b.type === 'fire').id, 'trucks'));
    Construction.finishAll();
    for (const k of ['counters', 'lanes']) while (Actions.buyDesk(term.id, k).ok);
    return out;
  })()`;
}

// one airport played by one bot → its numbers
function play(name, bot, months, opts) {
  const o = opts || {};
  const ctx = context();
  const r = (c) => ctx.run(c);
  r(`newGame({ country: '${o.country || 'se'}', site: '${o.site || 'capital'}', seed: ${o.seed || 1}, difficulty: '${o.difficulty || 'medium'}' })`);
  const built = JSON.parse(r('JSON.stringify(MinimalAirport.build())'));
  if (built.failed.length) fail(name + ': the minimal airport', built.failed);
  r(`DayCheck.start('${bot}')`);
  const res = { name, bot, months: [], firstReal: null, extra: [] };
  if (o.bigger) {
    // the bigger airport is built on a working one
    r('Construction.finishAll()');
    res.extra = JSON.parse(r('JSON.stringify(' + biggerSource() + ')'));
  }
  res.firstReal = r('DayCheck.untilFirst(1800)');
  // the month of the first flight is played to its end, then `months` whole ones
  r('DayCheck.month()');
  for (let m = 0; m < months; m++) {
    const mo = JSON.parse(r('JSON.stringify(DayCheck.month())'));
    mo.airlines = JSON.parse(r('JSON.stringify(Object.keys(game.airlines).map((id) => id + ' + "'×'" + ' + game.airlines[id].flights + " " + Math.round(game.airlines[id].mood)))'));
    mo.meters = JSON.parse(r('JSON.stringify({ a: Math.round(game.meters.airlines), p: Math.round(game.meters.passengers) })'));
    mo.money = r('game.money');
    mo.short = r('Market.summary().line');
    res.months.push(mo);
  }
  const bad = JSON.parse(r('JSON.stringify(DayCheck.bad.slice(0, 5))'));
  if (bad.length) fail(name + ' ' + bot + ': positions not finite', bad);
  res.ctx = ctx;
  return res;
}

const pad = (s, n) => String(s).padEnd(n);
const num = (v) => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)));

function report(res) {
  console.log('\n── ' + res.name + ' · ' + res.bot + ' bot ── first flight after ' + (res.firstReal === null ? 'never' : (res.firstReal / 60).toFixed(1) + ' real min') +
    (res.extra.length ? ' · not built: ' + res.extra.join('; ') : ''));
  console.log(pad('month', 15) + pad('flights', 9) + pad('div/can', 8) + pad('onTime', 7) + pad('delay', 11) + pad('queues ci/sec/pp/claim', 23) +
    pad('tasks', 7) + pad('late', 5) + pad('/min', 6) + pad('peak', 5) + pad('day min', 8) + pad('score', 6) + pad('in', 8) + pad('out', 8) + 'money');
  for (const m of res.months) {
    const d = m.rep.day;
    if (!d) { console.log(pad(m.rep.label, 15) + 'no day'); continue; }
    const q = d.maxWait, perMin = m.dayReal ? m.tasks / (m.dayReal / 60) : 0;
    console.log(pad(m.rep.label, 15) + pad(d.dep + '/' + d.flights, 9) + pad(d.diverted + '/' + d.cancelled, 8) +
      pad(d.offBlock ? Math.round(d.onTime / d.offBlock * 100) + '%' : '–', 7) + pad(d.delay.toFixed(0) + '/' + d.airportDelay.toFixed(0) + ' min', 11) +
      pad([q.checkin, q.security, q.passport, q.claim].map((x) => Math.round(x)).join('/') + ' min', 23) +
      pad(m.tasks, 7) + pad(d.tasks.expired + d.tasks.overflow, 5) + pad(perMin.toFixed(1), 6) + pad(m.peak, 5) + pad((m.dayReal / 60).toFixed(1), 8) + pad(d.score.score.toFixed(2), 6) +
      pad(num(m.rep.income), 8) + pad(num(m.rep.spent), 8) + num(m.money));
  }
  const lost = {};
  for (const m of res.months) if (m.rep.day) for (const k of Object.keys(m.rep.day.lost)) lost[k] = (lost[k] || 0) + m.rep.day.lost[k];
  if (Object.keys(lost).length) console.log('  flights lost by reason: ' + Object.keys(lost).map((k) => k + ' ' + lost[k]).join(', '));
  const last = res.months[res.months.length - 1];
  if (last) {
    const lines = (o) => Object.keys(o).filter((k) => o[k]).sort((a, b) => o[b] - o[a]).map((k) => k + ' ' + num(o[k])).join(', ');
    console.log('  last month in:  ' + lines(last.rep.in));
    console.log('  last month out: ' + lines(last.rep.out));
    console.log('  airlines: ' + (last.airlines.join(', ') || 'none') + ' · meters airlines ' + last.meters.a + ', passengers ' + last.meters.p);
    console.log('  ' + last.short);
  }
}

// ── the balance runs ──
const runs = [];
const want = (n) => !ONLY || ONLY === n;
if (want('minimal')) {
  runs.push(play('minimal', 'hands', MONTHS));
  runs.push(play('minimal', 'idle', MONTHS));
}
if (want('bigger')) {
  runs.push(play('bigger', 'hands', MONTHS, { bigger: true }));
  runs.push(play('bigger', 'idle', MONTHS, { bigger: true }));
}
for (const res of runs) report(res);

// every country's capital (or its first site), idle, a few months: nothing breaks, flights fly
if (!ONLY || ONLY === 'countries') {
  console.log('\n── every country · minimal airport · idle bot · 3 months ──');
  const c0 = context();
  const sites = JSON.parse(c0.run("JSON.stringify(Object.keys(COUNTRIES).map((c) => [c, COUNTRIES[c].sites ? COUNTRIES[c].sites[0] : 'capital']))"));
  for (const [country, site] of sites) {
    const res = play(country + '.' + site, 'idle', 3, { country, site, seed: 4 });
    const last = res.months[res.months.length - 1], d = last && last.rep.day;
    console.log(pad(country + '.' + site, 14) + 'first flight ' + (res.firstReal === null ? 'never' : (res.firstReal / 60).toFixed(1) + ' min') +
      ' · ' + (d ? d.dep + '/' + d.flights + ' flights, ' + d.diverted + ' diverted, ' + d.cancelled + ' cancelled' : 'no day') +
      ' · ' + last.airlines.join(', ') + ' · money ' + num(last.money));
    if (res.firstReal === null) fail(country + '.' + site + ': no flight ever landed');
  }
}

// the balance targets (warnings)
for (const res of runs) {
  if (res.firstReal === null) { fail(res.name + ' ' + res.bot + ': no flight ever landed'); continue; }
  if (res.firstReal > 300) warn(res.name + ' ' + res.bot + ': the first flight after ' + (res.firstReal / 60).toFixed(1) + ' real minutes of waiting (over 5)');
  for (const m of res.months) {
    const d = m.rep.day;
    if (!d || !d.flights) continue;
    const weather = (d.lost.wind || 0) + (d.lost.dark || 0);
    if (res.bot === 'hands' && d.dep < (d.flights - weather) * 0.85) fail(res.name + ' hands: few flights served in ' + m.rep.label, [d.dep, d.flights, d.lost]);
    const perMin = m.dayReal ? m.tasks / (m.dayReal / 60) : 0;
    if (res.bot === 'hands' && res.name === 'minimal' && (perMin < 1 || perMin > 6)) warn(res.name + ' ' + m.rep.label + ': ' + perMin.toFixed(1) + ' tasks a real minute (target 2–5)');
    if (m.peak > 8 && res.months.indexOf(m) < 6) warn(res.name + ' ' + res.bot + ' ' + m.rep.label + ': ' + m.peak + ' tasks in the busiest real minute (target ≤ 8)');
  }
  const h = runs.find((x) => x.name === res.name && x.bot === 'hands'), i = runs.find((x) => x.name === res.name && x.bot === 'idle');
  if (res === h && i && h.months.length && i.months.length) {
    const hs = h.months.reduce((s, m) => s + (m.rep.day ? m.rep.day.score.score : 0), 0), is = i.months.reduce((s, m) => s + (m.rep.day ? m.rep.day.score.score : 0), 0);
    if (hs <= is) fail(res.name + ': the hands bot scores no better than the idle one', [hs, is]);
  }
}

// ── what must hold ──
function checks() {
  // determinism: the same game twice gives the same months
  {
    const a = play('det', 'hands', 1), b = play('det', 'hands', 1);
    const key = (r) => JSON.stringify(r.months.map((m) => [m.money, m.rep.day && m.rep.day.dep, m.tasks]));
    if (key(a) !== key(b)) fail('the same seed gives other months', [key(a), key(b)]);
  }
  // a game saved mid-day goes on, after loading, to the same night
  {
    const a = context(), b = context();
    a.run("newGame({ country: 'se', site: 'capital', seed: 3 }); MinimalAirport.build(); Construction.finishAll(); Month.skip(); Actions.answerOffer('accept');");
    a.run('Day.runTo(13 * 60); for (const k of game.day.tasks.slice()) Actions.doTask(k.id);');
    const saved = a.run('Store.packGame(game)');
    b.run('setGame(Store.unpackGame(' + JSON.stringify(saved) + '))');
    const go = (c) => c.run(`(() => { while (game.phase === 'day') { Day.step(game.clock); game.clock += DAY_STEP; for (const k of game.day.tasks.slice()) Actions.doTask(k.id); if (game.clock >= DAY_END) Month.night(); } return JSON.stringify([game.money, game.month, game.finance.history[game.finance.history.length - 1].income]); })()`);
    const ra = JSON.parse(go(a)), rb = JSON.parse(go(b));
    if (Math.abs(ra[0] - rb[0]) > 2000 || ra[1] !== rb[1]) fail('a game loaded mid-day ends its month otherwise', [ra, rb]);
    const size = saved.length;
    if (size > 1.5e6) fail('the save mid-day is too big', size);
  }
  // a session 1 save (no session 2 fields) loads and plays
  {
    const c = context();
    c.run("newGame({ country: 'no', site: 'coast', seed: 2 }); MinimalAirport.build();");
    const old = c.run(`(() => { const g = Object.assign({}, game); for (const k of ['charges', 'airlines', 'offer', 'offerNext', 'offersMade', 'declined', 'loan', 'meters', 'stats', 'domains', 'day', 'people', 'systems']) delete g[k];
      g.buildings = g.buildings.map((b) => { const o = Object.assign({}, b); delete o.desks; delete o.shops; return o; }); return Store.packGame(g); })()`);
    const d = context();
    const ok = d.run(`(() => { const g = Store.unpackGame(${JSON.stringify(old)}); if (!g) return 'no game'; setGame(g); Construction.finishAll(); Month.skip(); Month.skip();
      for (let i = 0; i < 100; i++) Month.update(0.1); return game.phase === 'day' && game.day && game.meters && game.charges && game.buildings.find((b) => b.type === 'terminal').desks ? 'ok' : 'missing'; })()`);
    if (ok !== 'ok') fail('a session 1 save', ok);
  }
  // Hard: the minimal airport with a loan
  {
    const c = context();
    const res = JSON.parse(c.run(`(() => { newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'hard' });
      const plan = MinimalAirport.plan(); const money = game.money, limit = Loans.limit();
      Loans.take(limit);
      const b = MinimalAirport.build();
      return JSON.stringify({ money, limit, failed: b.failed, cost: b.cost, left: game.money, loan: game.loan }); })()`));
    if (res.failed.length) fail('Hard cannot build the minimal airport even with its loan', res);
    console.log('\nHard start: budget ' + num(res.money) + ', loan limit ' + num(res.limit) + ', minimal airport ' + num(res.cost) + ', left ' + num(res.left));
    const rp = JSON.parse(c.run(`(() => { const i0 = Loans.interest(); const a = Actions.repayLoan(); return JSON.stringify([i0, a.ok, game.loan]); })()`));
    if (!(rp[0] > 0 && rp[1])) fail('the loan: interest and repay', rp);
  }
  // the tray's actions
  {
    const c = context();
    const res = JSON.parse(c.run(`(() => { newGame({ country: 'se', site: 'capital', seed: 1 }); MinimalAirport.build(); Construction.finishAll(); Month.skip();
      const out = {};
      out.offer = !!game.offer;
      out.accept = Actions.answerOffer('accept').ok && Object.keys(game.airlines).length === 1;
      const f = game.day.flights[0];
      Day.runTo(f.eta - STAND_TASK_LEAD + 0.5);
      const k = game.day.tasks.find((x) => x.kind === 'stand');
      out.standTask = !!k;
      const st = Stands.list()[2];
      out.assign = k ? Actions.assignStand(f.id, st.id).ok && f.stand === st.id && !game.day.tasks.includes(k) : false;
      out.label = k ? Tasks.label(k).text : '';
      Day.runTo(f.eta + 30);
      out.turnTask = game.day.tasks.some((x) => x.kind === 'turn') || game.day.later.some((x) => x.kind === 'turn') || (f.tr && f.tr.bags !== 'asked');
      const q = Actions.doOldest();
      out.q = q.ok || q.reason === 'No tasks';
      const term = Terminal.list()[0];
      out.open = Actions.setOpen(term.id, 'counters', 3).ok && Terminal.open(term, 'counters') === 3;
      out.buy = Actions.buyDesk(term.id, 'lanes').ok && term.desks.lanes === 2;
      out.charges = Actions.setCharges('dom', 'high').ok && game.charges.dom === 'high';
      out.loan = Actions.takeLoan().ok && game.loan === LOAN_STEP;
      out.who = Airlines.whoComes().length > 5;
      out.bottlenecks = typeof Market.summary().line === 'string';
      out.pace = ['busy', 'idle', 'empty'].includes(Month.pace());
      Cheats.offer();
      out.cheatOffer = true;
      return JSON.stringify(out); })()`));
    for (const k of Object.keys(res)) if (res[k] === false || res[k] === '') fail('the tray and the actions: ' + k, res);
    console.log('A stand task reads: "' + res.label + '"');
  }
  // the offer's three answers, its expiry; Easy slows down with three tasks
  {
    const c = context();
    const res = JSON.parse(c.run(`(() => { newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'easy' }); MinimalAirport.build(); Construction.finishAll(); Month.skip();
      const out = {};
      let o = game.offer; out.offer = !!o;
      out.no = Actions.answerOffer('no').ok && !game.offer && game.declined[o.airline] === game.month + OFFER_DECLINED_MONTHS;
      out.again = !Cheats.offer().includes('waiting') && !!game.offer && game.offer.airline !== o.airline;
      o = game.offer;
      out.discount = Actions.answerOffer('discount').ok && game.airlines[o.airline].flights === o.flights && game.airlines[o.airline].disc.bonus >= 1 && Airlines.feeK(o.airline) === 1 - o.terms.discount.cut;   // (round 6 · group 6: the discount is the same flights now, a deeper cut, more flights when it ends)
      out.today = game.day.flights.some((f) => f.al === o.airline);
      Cheats.offer(); const o2 = game.offer;
      for (let k = 0; k < OFFER_KEEP_MONTHS; k++) Month.skip();
      out.expired = !game.offer || game.offer.id !== (o2 && o2.id);
      const t0 = game.clock, n0 = game.day.tasks.length;
      for (let i = 0; i < AUTO_SLOW_TASKS; i++) game.day.tasks.push({ id: 900 + i, kind: 'lane', target: 0, t0, due: t0 + 5 });
      const m = Pace.mode();
      out.slow = m.why === 'slow' && Pace.update() === HOUR_SECONDS.busy * AUTO_SLOW_X;
      game.day.tasks.splice(n0);
      out.who = Airlines.whoComes().filter((w) => w.needs.length)[0].text;
      return JSON.stringify(out); })()`));
    for (const k of Object.keys(res)) if (res[k] === false || res[k] === '') fail('the offers and the pace: ' + k, res);
    console.log('Who comes if…: "' + res.who + '"');
  }
}
checks();

for (const r of runs) delete r.ctx;
if (warns.length) { console.log('\nBalance warnings:'); for (const w of warns) console.log('  WARN ' + w); }
if (fails.length) { console.log('\nFailures:'); for (const f of fails) console.log('  FAIL ' + f); process.exit(1); }
console.log('\nall good');
