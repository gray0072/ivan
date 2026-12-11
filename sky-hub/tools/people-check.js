#!/usr/bin/env node
'use strict';

// Sky Hub — the people and the automation of session 3 (sim/people.js, sim/systems.js), headless. It plays a year
// frame by frame at 1× (as game.js does) on a mid-size airport — the minimal airport of tools/minimal-airport.js grown
// like day-check's bigger one (a medium domestic terminal with all its counters and lanes, 18 C stands, runway lights)
// with its airlines set to about 20 flights a day — three ways, each with the hands bot of tools/day-check.js (it
// does the oldest task of the tray once it has seen it for 3 real seconds, at most 5 a real minute):
//   · hands   — every service by hand: the session 2 warning, ~20 flights a day bring 9–10 tasks in the busiest minute (round 3: capped by TRAY_RATE_MAX);
//   · teams   — rank 2: a team for every service at once, the first candidate hired as chief, the unions offered
//               their demand less one point (some refuse: strikes);
//   · systems — rank 3: a system for every service whose payback at today's traffic is within PAYBACK_NEVER months
//               (re-checked every night, the freed jobs retrained), a team for the rest, a drill when it falls below 50 %.
// For each it prints by month the flights, the tray's tasks a real minute and the busiest minute, the tasks the teams
// and systems did and those that came back to the tray, strikes, breakdowns, the Staff meter and the morale, the
// month's money in and out and the money; then the money by the new lines (teams, IT, licences …). Then the rules:
// teams bring the busiest minute well under 8; a system at low traffic does not pay back and at high traffic does;
// the actions (levels up and down, fire or retrain, chiefs, talks, drills, training), vetting, July, a strike, a
// breakdown with its drill, a power cut and the backup power station, an integrated failure taking the others down,
// the difficulty's trouble, the cheats (Shift+K, F, A), the save mid-day, session 1 and 2 saves, determinism.
// Exits 1 when a rule is broken.
//
//   node sky-hub/tools/people-check.js                    all: the year three ways and the rules
//   node sky-hub/tools/people-check.js --months 6         a shorter year
//   node sky-hub/tools/people-check.js --only rules       (or hands, teams, systems, year = the three)
//   node sky-hub/tools/people-check.js --set "HOLIDAY_SHARE=0.25"   a tuning trial without editing constants.js
// Run it after changing sim/people.js, sim/systems.js, sim/tasks.js, data/domains.js, data/people.js or their numbers.

const { load } = require('./sim-files');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const MONTHS = +opt('--months', 12), ONLY = opt('--only', null);
const overrides = {};
args.forEach((a, i) => { if (a === '--set' && args[i + 1]) { const k = args[i + 1].indexOf('='); overrides[args[i + 1].slice(0, k)] = args[i + 1].slice(k + 1); } });

const fails = [], warns = [];
const fail = (what, detail) => fails.push(what + (detail === undefined ? '' : ': ' + JSON.stringify(detail)));
const warn = (what) => warns.push(what);
const want = (n) => !ONLY || ONLY === n || (ONLY === 'year' && ['hands', 'teams', 'systems'].includes(n));

// ── the code that runs inside the game's context: the hands bot, the policies, the frame loop ──
function inContext() {
  globalThis.PC = {
    FRAME: 0.1, REACT: 3, PER_MIN: 5,
    policy: 'hands', real: 0, seen: {}, done: [], made: [], offerAt: null, dayReal: 0, ev: {}, bad: [],
    start(policy) {
      this.policy = policy;
      GameEvents.on('taskNew', (d) => { this.seen[d.task.id] = this.real; this.made.push(this.real); });
      GameEvents.on('offer', () => { this.offerAt = this.real; });
      for (const k of ['strikeStart', 'strikeEnd', 'systemDown', 'powerCut', 'talksDue', 'talksAnswered', 'chiefLeft', 'fluWave', 'vettingDone', 'levelSet'])
        GameEvents.on(k, (d) => { if (k === 'systemDown' && d.why === 'linked') return; this.ev[k] = (this.ev[k] || 0) + 1; });
      this.act();
    },
    // the policy's decisions (at the start and after every night)
    act() {
      const p = game.people;
      if (this.policy === 'hands') return;
      for (const id of People.list()) if (People.candidates(id).length) Actions.hireChief(id, 0);
      for (const t of p.talks.slice()) Actions.answerUnion(t.dept, Math.max(0, t.demand - 0.01));
      for (const k of Systems.ids()) {
        const lv = Systems.level(k);
        if (this.policy === 'systems' && lv < 2) {
          const pb = Systems.payback(k);
          if (pb && pb.now.pays && game.money > pb.price + 60 * MIO) { Actions.buySystem(k, 'retrain'); continue; }
        }
        if (lv === 0) Actions.hireTeam(k);
      }
      for (const k of Systems.list()) if (Systems.drillOf(k) < 50) Actions.drill(k);
      for (const id of People.list()) if (People.candidates(id).length) Actions.hireChief(id, 0);
    },
    frame() {
      Month.update(this.FRAME);
      this.real += this.FRAME;
      if (game.phase === 'day') this.dayReal += this.FRAME;
      if (game.offer && this.offerAt !== null && this.real - this.offerAt >= this.REACT) { Actions.answerOffer('accept'); this.offerAt = null; }
      if (game.offer && this.offerAt === null) this.offerAt = this.real;
      if (game.day && game.phase === 'day') {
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
      if (!isFinite(game.money)) this.bad.push(['money', game.money]);
    },
    // plays to the end of this month's day and through its night → the month's numbers
    month() {
      let rep = null;
      const h = GameEvents.on('night', (d) => { rep = d.report; });
      const r0 = this.real, d0 = this.dayReal, m0 = this.made.length, ev0 = Object.assign({}, this.ev);
      let guard = 0;
      while (!rep && guard++ < 1e6) this.frame();
      GameEvents.off('night', h);
      this.act();
      while (game.phase === 'night') this.frame();
      const made = this.made.slice(m0);
      let peak = 0;
      for (let i = 0, j = 0; i < made.length; i++) { while (made[i] - made[j] > 60) j++; peak = Math.max(peak, i - j + 1); }
      const ev = {};
      for (const k of Object.keys(this.ev)) ev[k] = this.ev[k] - (ev0[k] || 0);
      const depts = People.list();
      const morale = depts.length ? depts.reduce((s, id) => s + People.dept(id).morale, 0) / depts.length : null;
      const d = rep.day;
      return {
        label: rep.label, flights: d ? d.dep : 0, scheduled: d ? d.flights : 0, tasks: made.length, peak, dayReal: this.dayReal - d0,
        team: d ? d.tasks.team : 0, duty: d ? d.tasks.duty : 0, back: d ? d.tasks.back || 0 : 0, score: d ? d.score.score : 0,
        ev, staff: game.meters.staff, morale, income: rep.income, spent: rep.spent, money: game.money, out: rep.out,
        levels: Systems.ids().map((k) => Systems.level(k)).join(''), eff: rep.eff
      };
    }
  };
}

function context() {
  const ctx = load({ minimal: true, overrides });
  ctx.run('(' + inContext.toString() + ')()');
  return ctx;
}

// the mid-size airport in the start plot's frame (like day-check's bigger one, with more stands), its airlines set to
// about 20 flights a day
function midSource() {
  return `(() => {
    Cheats.rank(3);
    const P = game.plot, F = P.frame, mid = Math.floor((P.pw - 42) / 2) + 21;
    const tile = (a, b) => [F.ox + a * F.ax + b * F.bx, F.oy + a * F.ay + b * F.by];
    const pt = (a, b) => { const t = tile(a, b); return { x: t[0], y: t[1] }; };
    const span = (a0, b0, a1, b1) => { const p = tile(a0, b0), q = tile(a1, b1); return { x0: p[0], y0: p[1], x1: q[0], y1: q[1] }; };
    const out = [];
    const step = (what, r) => { if (!r.ok) out.push(what + ': ' + r.reason); return r; };
    for (let i = 0; i < 8; i++) Cheats.money();
    step('apron', Actions.tiles('apron', ...Object.values(span(mid - 16, 5, mid - 2, 6))));
    step('apron right', Actions.tiles('apron', ...Object.values(span(mid + 6, 5, mid + 14, 6))));
    for (let a = mid - 16; a <= mid - 2; a++) Actions.place('standC', pt(a, 6));
    for (let a = mid + 6; a <= mid + 14; a++) Actions.place('standC', pt(a, 6));
    const term = game.buildings.find((b) => b.type === 'terminal');
    step('expand', Actions.expand(term.id));
    step('lights', Actions.upgrade(game.buildings.find((b) => b.type === 'runway').id, 'lights'));
    step('fire trucks', Actions.upgrade(game.buildings.find((b) => b.type === 'fire').id, 'trucks'));
    Construction.finishAll();
    for (const k of ['counters', 'lanes']) while (Actions.buyDesk(term.id, k).ok);
    Month.skip();
    for (let i = 0; i < 6; i++) { game.offer = null; game.offerNext = 0; Cheats.offer(); if (game.offer) Actions.answerOffer('accept'); }
    const want = { sas: 9, bra: 6, vistajet: 2, netjets: 1 };
    for (const id of Object.keys(want)) if (game.airlines[id]) game.airlines[id].flights = want[id];
    Month.skip();
    game.money = 400 * MIO;
    game.cheated = false;
    return out;
  })()`;
}

function play(policy, months, opts) {
  const o = opts || {};
  const ctx = context();
  const r = (c) => ctx.run(c);
  r(`newGame({ country: '${o.country || 'se'}', site: 'capital', seed: ${o.seed || 1}, difficulty: '${o.difficulty || 'medium'}' })`);
  const built = JSON.parse(r('JSON.stringify(MinimalAirport.build())'));
  if (built.failed.length) fail(policy + ': the minimal airport', built.failed);
  r('Construction.finishAll()');
  const extra = JSON.parse(r('JSON.stringify(' + midSource() + ')'));
  if (extra.length) fail(policy + ': the mid-size airport', extra);
  r(`game.rank = ${policy === 'teams' ? 2 : 3}; PC.start('${policy}')`);
  const res = { policy, months: [] };
  for (let m = 0; m < months; m++) res.months.push(JSON.parse(r('JSON.stringify(PC.month())')));
  const bad = JSON.parse(r('JSON.stringify(PC.bad.slice(0, 3))'));
  if (bad.length) fail(policy + ': money not finite', bad);
  res.lines = JSON.parse(r(`JSON.stringify((() => { const o = {}; for (const h of game.finance.history.slice(-${months})) for (const k of Object.keys(h.out)) o[k] = (o[k] || 0) + h.out[k]; return o; })())`));
  res.people = JSON.parse(r('JSON.stringify(game.people.stats)'));
  res.chiefs = JSON.parse(r('JSON.stringify(People.list().map((id) => [id, People.dept(id).chief ? People.dept(id).chief.name + " (" + People.dept(id).chief.traits.join(", ") + ")" : "—"]))'));
  res.ctx = ctx;
  return res;
}

const pad = (s, n) => String(s).padEnd(n);
const num = (v) => (v === null || v === undefined ? '–' : Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)));

function report(res) {
  console.log('\n── ' + res.policy + ' ── levels by service: ' + Object.keys(DOMAINS_ORDER).join(' '));
  console.log(pad('month', 16) + pad('flights', 9) + pad('tray', 6) + pad('/min', 6) + pad('peak', 6) + pad('team', 6) + pad('back', 6) + pad('duty', 6) +
    pad('strike', 7) + pad('break', 6) + pad('staff', 7) + pad('morale', 8) + pad('score', 7) + pad('in', 8) + pad('out', 8) + pad('money', 9) + 'levels');
  for (const m of res.months) {
    const perMin = m.dayReal ? m.tasks / (m.dayReal / 60) : 0;
    console.log(pad(m.label, 16) + pad(m.flights + '/' + m.scheduled, 9) + pad(m.tasks, 6) + pad(perMin.toFixed(1), 6) + pad(m.peak, 6) + pad(m.team, 6) +
      pad(m.back, 6) + pad(m.duty, 6) + pad(m.ev.strikeStart || 0, 7) + pad((m.ev.systemDown || 0) + (m.ev.powerCut ? '+p' : ''), 6) +
      pad(Math.round(m.staff), 7) + pad(m.morale === null ? '–' : Math.round(m.morale), 8) + pad(m.score.toFixed(2), 7) +
      pad(num(m.income), 8) + pad(num(m.spent), 8) + pad(num(m.money), 9) + m.levels);
  }
  const L = res.lines, keys = ['wages', 'teams', 'it', 'licences', 'systems', 'hiring', 'retraining', 'severance', 'drills', 'upkeep', 'desks', 'fines'];
  console.log('  the year out: ' + keys.filter((k) => L[k]).map((k) => k + ' ' + num(L[k])).join(', '));
  const s = res.people;
  console.log('  people: strikes ' + s.strikes + ', talks ' + s.talks + ' (refused ' + s.refused + '), chiefs hired ' + s.chiefs + ', left ' + s.chiefsLeft + ', jobs freed: retrained ' + s.retrained + ', let go ' + s.fired);
  if (res.chiefs.length) console.log('  chiefs: ' + res.chiefs.map((c) => c[0] + ' ' + c[1]).join('; '));
}

// the services in order (for the levels column)
let DOMAINS_ORDER = {};

// ── the year three ways ──
const runs = [];
for (const policy of ['hands', 'teams', 'systems']) if (want(policy)) runs.push(play(policy, MONTHS));
if (runs.length) {
  DOMAINS_ORDER = JSON.parse(runs[0].ctx.run('JSON.stringify(Object.fromEntries(Systems.ids().map((k) => [k, 1])))'));
  for (const res of runs) report(res);
}

// the year's rules
const by = (p) => runs.find((x) => x.policy === p);
const peakOf = (res) => Math.max(...res.months.map((m) => m.peak));
const perMinOf = (res) => { const t = res.months.reduce((s, m) => s + m.tasks, 0), d = res.months.reduce((s, m) => s + m.dayReal, 0); return d ? t / (d / 60) : 0; };
if (by('hands')) {
  const h = by('hands');
  console.log('\nhands: the busiest minute ' + peakOf(h) + ' tasks, ' + perMinOf(h).toFixed(1) + ' a real minute on average');
  // (round 3 · BAL: the tray takes TRAY_RATE_MAX tasks in a game hour, so by hand the busiest minute is at the cap, a little above where the pace changes inside the minute)
  if (peakOf(h) < 6) warn('the hands baseline is not busy: its busiest minute is ' + peakOf(h) + ' tasks (session 2 measured 9–10 at ~20 flights a day; round 3 caps the tray at TRAY_RATE_MAX tasks an hour)');
}
for (const p of ['teams', 'systems']) {
  const t = by(p);
  if (!t) continue;
  console.log(p + ': the busiest minute ' + peakOf(t) + ' tasks, ' + perMinOf(t).toFixed(1) + ' a real minute on average');
  // "well under 8": at most 5 in any month without a strike (the July holidays included), and under 8 with one — session 4's
  // faster airline growth (every happy airline grows) brings ~45 flights a day by the second spring, and a strike then
  // sends the whole team's work to the tray (6 in the busiest minute)
  const calm = t.months.filter((m) => !(m.ev && m.ev.strikeStart));
  if (calm.length && Math.max(...calm.map((m) => m.peak)) > 5) fail(p + ': the busiest minute of the tray is not well under 8', t.months.map((m) => m.peak));
  if (peakOf(t) >= 8) fail(p + ': the busiest minute of the tray reaches 8 in a strike month', t.months.map((m) => m.peak));
  if (by('hands') && perMinOf(t) > perMinOf(by('hands')) * 0.5) fail(p + ': the tray is not much lighter than by hand', [perMinOf(t), perMinOf(by('hands'))]);
  const served = t.months.reduce((s, m) => s + m.flights, 0), sched = t.months.reduce((s, m) => s + m.scheduled, 0);
  if (served < sched * 0.9) fail(p + ': few flights served', [served, sched]);
  if (!t.lines.teams) fail(p + ': no wages of departments in the books');
}
if (by('systems')) {
  const s = by('systems');
  if (!s.lines.licences || !s.lines.it) warn('systems: no system was worth buying at the mid-size airport (no licences in the books)');
  const brk = s.months.reduce((a, m) => a + (m.ev.systemDown || 0), 0);
  console.log('systems: ' + brk + ' breakdowns in the year');
}
if (by('teams')) {
  const t = by('teams');
  const st = t.months.reduce((a, m) => a + (m.ev.strikeStart || 0), 0);
  console.log('teams: ' + st + ' strikes in the year, Staff meter ' + Math.round(t.months[t.months.length - 1].staff));
}
if (by('hands') && by('teams')) {
  const h = by('hands'), t = by('teams');
  const sh = h.months.reduce((s, m) => s + m.score, 0) / h.months.length, stt = t.months.reduce((s, m) => s + m.score, 0) / t.months.length;
  console.log('the day\'s score on average: hands ' + sh.toFixed(2) + ', teams ' + stt.toFixed(2) + (by('systems') ? ', systems ' + (by('systems').months.reduce((s, m) => s + m.score, 0) / by('systems').months.length).toFixed(2) : ''));
  console.log('money after the year: ' + runs.map((r) => r.policy + ' ' + num(r.months[r.months.length - 1].money)).join(', '));
}

// ── the rules of the people and the systems ──
function rules() {
  const R = (ctx, code) => JSON.parse(ctx.run('JSON.stringify((() => {' + code + '})())'));
  const check = (what, res) => { for (const k of Object.keys(res)) if (res[k] === false) fail(what + ': ' + k, res); };
  const fresh = (country, difficulty, seed) => {
    const c = context();
    c.run(`newGame({ country: '${country || 'se'}', site: 'capital', seed: ${seed || 1}, difficulty: '${difficulty || 'medium'}' }); MinimalAirport.build(); Construction.finishAll(); Month.skip(); Actions.answerOffer('accept'); game.money = 2000 * MIO;`);
    return c;
  };

  // payback: a system at low traffic does not pay back, at high traffic it does
  {
    const c = fresh();
    const res = R(c, `
      const low = { flights: 5, pax: 500, intl: 0 }, high = { flights: 150, pax: 18000, intl: 5000 };
      const out = { lines: [] };
      for (const k of ['stands', 'turnaround', 'baggage', 'checkin', 'security']) {
        const a = Systems.payback(k, low), b = Systems.payback(k, high);
        out.lines.push(k + ' ' + (a.now.pays ? Math.round(a.now.months) + ' mo' : 'never') + ' / ' + (b.now.pays ? Math.round(b.now.months) + ' mo' : 'never'));
        out[k + ' low never'] = !a.now.pays;
        out[k + ' high pays'] = b.now.pays && b.now.months < 60;
        out[k + ' double saves more'] = b.double.saving > b.now.saving;
      }
      return out;`);
    console.log('\npayback of the first system at 5 flights / 150 flights a day: ' + res.lines.join(', '));
    delete res.lines;
    check('payback', res);
  }

  // the ladder: rank locks, snow, up and down, fire or retrain, the books
  {
    const c = fresh();
    const res = R(c, `
      const out = {};
      game.rank = 1;
      out.lockedRank1 = !Actions.hireTeam('stands').ok && Systems.check('stands', 1).reason.indexOf('rank 2') >= 0;
      game.rank = 2;
      out.lockedSystem = !Systems.check('stands', 2).ok;
      const m0 = game.money;
      const h = Actions.hireTeam('stands');
      out.team = h.ok && Systems.level('stands') === 1 && People.has('stands') && People.candidates('stands').length === 2 && game.money === m0 - h.cost;
      const cand = People.candidates('stands');
      out.candidates = cand.every((x) => x.name && x.strengths.length === 2 && x.weakness && x.look && x.look.outfit === 'suit' && x.look.country === 'se' && (x.look.gender === 'f' || x.look.gender === 'm'));
      out.chief = Actions.hireChief('stands', 1).ok && People.dept('stands').chief.name === cand[1].name && !People.candidates('stands').length;
      game.rank = 3;
      Actions.hireTeam('turnaround'); Actions.hireTeam('checkin');
      const n0 = game.meters.neighbours, mo0 = People.dept('checkin').morale;
      const jobs = People.jobs('stands');
      const f = Actions.buySystem('stands', 'fire');
      out.fire = f.ok && f.freed === jobs - People.jobsAt('stands', 2) && f.severance > 0 && game.finance.cur.out.severance === f.severance && game.finance.cur.out.systems === f.price;
      out.fireHurts = game.meters.neighbours < n0 && People.dept('checkin').morale < mo0;
      out.itDept = People.has('it') && People.jobs('it') === DOMAINS.stands.levels[2].it && People.candidates('it').length === 2;
      out.drillFired = Systems.drillOf('stands') === DRILL_FIRED;
      const mo1 = People.dept('turnaround').morale;
      const t = Actions.buySystem('turnaround', 'retrain');
      out.retrain = t.ok && t.retrain > 0 && game.finance.cur.out.retraining === t.retrain && People.dept('turnaround').morale > mo1 && Systems.drillOf('turnaround') === DRILL_RETRAINED;
      out.locked3 = !Systems.check('stands', 3).ok;
      out.lines = Finance.monthly().licences > 0 && Finance.monthly().it > 0 && Finance.monthly().teams > 0;
      const back = Actions.setLevel('turnaround', 1);
      out.down = back.ok && back.refund > 0 && Systems.level('turnaround') === 1 && !game.systems.turnaround;
      const gone = Actions.setLevel('checkin', 0, 'fire');
      out.letGo = gone.ok && !People.has('checkin') && gone.severance > 0;
      out.noIT = Actions.setLevel('stands', 1).ok && !People.has('it');
      Month.skip();
      const h1 = game.finance.history[game.finance.history.length - 1];
      out.booksAtNight = h1.out.teams > 0;
      return out;`);
    check('the ladder', res);
    const es = fresh('es');
    const snow = R(es, `game.rank = 5; return { snowOnly: !Systems.check('snow', 1).ok && Systems.check('snow', 1).reason === 'Only in countries with snow' && Systems.ids().indexOf('snow') < 0 };`);
    check('snow only where it snows', snow);
  }

  // tasks: a team does them, vetting holds security back a month, a strike sends them to the tray, July and the flu
  {
    const c = fresh();
    const res = R(c, `
      const out = {};
      game.rank = 2;
      for (const k of ['stands', 'turnaround', 'checkin', 'security']) Actions.hireTeam(k);
      out.vetting = Systems.route('security', 'lane', 1) === null && !People.ready('security') && People.ready('checkin');
      const r = Systems.route('stands', 'stand', 'f1');
      out.teamRoutes = !!r && r.by === 'team' && r.delay > 0;
      Day.runTo(14 * 60);
      out.teamDid = game.day.st.tasks.team > 0;
      Month.skip();
      out.vetted = People.ready('security');
      // a strike: almost every task of the team to the tray
      game.people.strike = null;
      out.strike = People.strike('stands', 'cheat') && People.striking('stands') && People.capacity('stands') === STRIKE_CAPACITY;
      let tray = 0;
      for (let i = 0; i < 200; i++) { game.clock = DAY_START + i * 0.25; if (Systems.route('stands', 'stand', 'x' + i) === null) tray++; }
      out.strikeTray = tray > 150;
      game.clock = DAY_START;
      const may = People.absence('stands');
      // to July
      while (Calendar.of(game.month).m !== HOLIDAY_MONTH) Month.skip();
      out.strikeOver = !game.people.strike;
      out.july = game.day.away.stands > may + HOLIDAY_SHARE * 0.8 && People.capacity('stands') < 1;
      out.staffMeter = game.meters.staff !== METERS_START.staff;
      return out;`);
    check('the teams at work', res);
  }

  // the unions: a generous offer is taken, a mean one may not be; unanswered talks count as a refusal
  {
    const c = fresh();
    const res = R(c, `
      const out = {};
      game.rank = 2;
      Actions.hireTeam('turnaround'); Actions.hireTeam('stands');
      game.people.depts.turnaround.union.next = game.month; game.people.depts.stands.union.next = game.month;
      Month.skip();
      const t = People.talk('turnaround');
      out.due = !!t && t.demand >= TALKS_DEMAND[0] && t.demand <= TALKS_DEMAND[1] + 0.02;
      out.chanceFull = People.chance('turnaround', t.demand) === 1;
      out.chanceLow = People.chance('turnaround', 0) < 0.5;
      const w0 = People.dept('turnaround').wageX;
      const a = Actions.answerUnion('turnaround', t.demand);
      out.accepted = a.ok && a.accepted && People.dept('turnaround').wageX > w0 && !People.talk('turnaround');
      // the other is left unanswered: refused at its deadline
      let auto = null;
      GameEvents.on('talksAnswered', (e) => { if (e.auto) auto = e; });
      for (let k = 0; k < TALKS_KEEP + 1; k++) Month.skip();
      out.unanswered = !!auto && !auto.accepted;
      return out;`);
    check('the unions', res);
  }

  // the systems: a breakdown and the drill, a power cut and the backup station, an integrated failure, the drill fading
  {
    const c = fresh();
    const res = R(c, `
      const out = {};
      game.rank = 5;
      for (const k of ['stands', 'turnaround', 'checkin']) { Actions.hireTeam(k); Actions.buySystem(k, 'retrain'); }
      out.system = Systems.route('stands', 'stand', 'f1').by === 'system';
      game.systems.stands.drill = 0;
      Systems.fail('stands', 'breakdown');
      out.down = !!Systems.down('stands') && Systems.route('stands', 'stand', 'f1') === null;
      game.systems.stands.drill = 100;
      const r = Systems.route('stands', 'stand', 'f2');
      out.drilledFallback = !!r && r.by === 'team';
      Day.runTo(game.clock + DOMAINS.stands.levels[2].fix * 2 + 1);
      out.repaired = !Systems.down('stands');
      // a power cut without and with a backup power station
      Systems.powerCut(game.clock);
      out.powerCut = Systems.list().every((k) => !!Systems.down(k));
      Day.runTo(game.clock + POWER_CUT_MIN + 1);
      const P = game.plot, F = P.frame;
      let placed = false;
      for (let a = 0; a < P.pw && !placed; a++) for (let b = 0; b < P.ph && !placed; b++) placed = Actions.place('power', { x: F.ox + a * F.ax + b * F.bx, y: F.oy + a * F.ay + b * F.by, dir: 0 }).ok;
      Construction.finishAll();
      out.backupBuilt = placed && Systems.backup();
      Systems.powerCut(game.clock);
      out.backupSaves = Systems.list().every((k) => !Systems.down(k));
      // integrated: one failure takes the other integrated systems down
      Actions.buySystem('stands', 'retrain'); Actions.buySystem('turnaround', 'retrain');
      Systems.fail('stands', 'breakdown');
      out.linked = !!Systems.down('turnaround') && Systems.down('turnaround').why === 'linked' && !Systems.down('checkin');
      // the drill fades a month and a drill day brings it back
      const d0 = Systems.drillOf('checkin');
      Month.skip();
      out.fades = Systems.drillOf('checkin') === Math.max(0, d0 - DRILL_DECAY);
      out.drill = Actions.drill('checkin').ok && Systems.drillOf('checkin') === 100 && game.finance.cur.out.drills > 0;
      out.train = Actions.setLevel('security', 1).ok && Actions.train('security').ok && People.dept('security').skill > SKILL_START;
      return out;`);
    check('the systems', res);
  }

  // the difficulty: Easy's systems break down less often than Hard's
  {
    const count = (difficulty) => {
      const c = fresh('se', difficulty, 2);
      return +c.run(`(() => { let n = 0; GameEvents.on('systemDown', (e) => { if (e.why === 'breakdown') n++; });
        Cheats.levelsUp(); Cheats.levelsUp(); for (let k = 0; k < 18; k++) Month.skip(); return n; })()`);
    };
    const e = count('easy'), h = count('hard');
    console.log('breakdowns in 18 played days with every service on a system: Easy ' + e + ', Hard ' + h);
    if (!(e < h)) fail('the difficulty: Easy breaks down no less than Hard', [e, h]);
  }

  // the cheats
  {
    const c = fresh();
    const res = R(c, `
      const out = {};
      game.cheated = false;
      const a = Cheats.byKey({ shiftKey: true, code: 'KeyA' });
      out.levelsUp = /services one level up/.test(a) && Systems.ids().every((k) => Systems.level(k) === 1) && game.cheated;
      const k = Cheats.byKey({ shiftKey: true, code: 'KeyK' });
      out.strike = /on strike/.test(k) && !!game.people.strike;
      const f0 = Cheats.byKey({ shiftKey: true, code: 'KeyF' });
      out.noSystem = /no system/.test(f0);
      Cheats.levelsUp();
      const f = Cheats.byKey({ shiftKey: true, code: 'KeyF' });
      out.breakdown = /broke down/.test(f) && Systems.list().some((x) => !!Systems.down(x));
      return out;`);
    check('the cheats', res);
  }

  // a game saved mid-day with people and systems goes on, after loading, to the same night; session 1 and 2 saves load
  {
    const a = fresh(), b = context();
    a.run(`game.rank = 3; for (const k of ['stands', 'turnaround', 'checkin', 'security']) Actions.hireTeam(k); Actions.buySystem('stands', 'retrain');
      for (const id of People.list()) if (People.candidates(id).length) Actions.hireChief(id, 0); Month.skip(); Day.runTo(12 * 60); Systems.fail('stands', 'breakdown');`);
    const saved = a.run('Store.packGame(game)');
    b.run('setGame(Store.unpackGame(' + JSON.stringify(saved) + '))');
    const go = (c) => c.run(`(() => { while (game.phase === 'day') { Day.step(game.clock); game.clock += DAY_STEP; for (const k of game.day.tasks.slice()) Actions.doTask(k.id); if (game.clock >= DAY_END) Month.night(); }
      return JSON.stringify([game.money, game.month, game.meters.staff, People.list().length, Systems.list(), !!People.dept('stands').chief]); })()`);
    const ra = JSON.parse(go(a)), rb = JSON.parse(go(b));
    if (Math.abs(ra[0] - rb[0]) > 2000 || JSON.stringify(ra.slice(1)) !== JSON.stringify(rb.slice(1))) fail('a game with people loaded mid-day ends its month otherwise', [ra, rb]);
    for (const drop of [['people', 'systems'], ['people', 'systems', 'charges', 'airlines', 'offer', 'offerNext', 'offersMade', 'declined', 'loan', 'meters', 'stats', 'domains', 'day']]) {
      const c = context();
      c.run("newGame({ country: 'fi', site: 'capital', seed: 5 }); MinimalAirport.build(); Construction.finishAll(); Month.skip(); Actions.answerOffer('accept'); Day.runTo(11 * 60);");
      const old = c.run(`(() => { const g = Object.assign({}, game); for (const k of ${JSON.stringify(drop)}) delete g[k];
        if (g.day) { g.day = JSON.parse(JSON.stringify(g.day)); for (const k of ['away', 'down', 'downMin', 'sched']) delete g.day[k]; delete g.day.st.byDom; delete g.day.st.tasks.back; }
        g.buildings = g.buildings.map((b) => { const o = Object.assign({}, b); if (${drop.length > 2}) { delete o.desks; delete o.shops; } return o; }); return Store.packGame(g); })()`);
      const d = context();
      const ok = d.run(`(() => { const g = Store.unpackGame(${JSON.stringify(old)}); if (!g) return 'no game'; setGame(g);
        if (!game.people || !game.systems) return 'missing';
        game.rank = 3; if (!Actions.hireTeam('stands').ok) return 'cannot hire';
        for (let i = 0; i < 3000; i++) Month.update(0.1); Month.skip(); Month.skip();
        return game.phase === 'day' && game.day && game.day.away && People.has('stands') ? 'ok' : 'broken'; })()`);
      if (ok !== 'ok') fail('a session ' + (drop.length > 2 ? 1 : 2) + ' save', ok);
    }
  }

  // determinism: the same game twice gives the same months
  {
    const one = () => {
      const c = fresh('no', 'medium', 3);
      return c.run(`(() => { game.rank = 3; Cheats.levelsUp(); Actions.buySystem('stands', 'fire'); for (let k = 0; k < 6; k++) Month.skip();
        return JSON.stringify([game.money, game.meters.staff, game.people.stats, Object.keys(game.systems).map((k) => game.systems[k].fails)]); })()`);
    };
    const x = one(), y = one();
    if (x !== y) fail('the same seed gives other months', [x, y]);
  }
}
if (!ONLY || ONLY === 'rules') rules();

for (const r of runs) delete r.ctx;
if (warns.length) { console.log('\nWarnings:'); for (const w of warns) console.log('  WARN ' + w); }
if (fails.length) { console.log('\nFailures:'); for (const f of fails) console.log('  FAIL ' + f); process.exit(1); }
console.log('\nall good');
