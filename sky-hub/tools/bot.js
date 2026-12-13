#!/usr/bin/env node
'use strict';

// Sky Hub — the bot-director (session 4 · track A): plays one whole game headless, from an empty site to rank 6, with a
// person's hands and a person's clock, and prints what it took. It starts from the minimal airport
// (tools/minimal-airport.js) and grows it month by month with the decisions of tools/policy.js; the played day runs
// step by step at the pace of sim/pace.js (Month.update with the real seconds of each step: a game hour is
// HOUR_SECONDS[pace] real seconds at 1×), so its real time is a player's: the busy pace while tasks wait in the tray.
// The hands: it sees a task, reacts after REACT real seconds and does at most PER_MIN tasks a real minute (the oldest
// first); it answers an airline's offer after REACT seconds; every build action (a building, a line, land, a desk, a
// team) costs BUILD_SECONDS of real time with the game paused (a paving or land drag that comes with it BUILD_MINOR). Nothing here touches the DOM.
//
//   node sky-hub/tools/bot.js                                   sensible, Sweden, capital, Medium, seed 1
//   node sky-hub/tools/bot.js --country gr --site island --difficulty hard --profile onlylcc --seed 2
//   node sky-hub/tools/bot.js --months 120 --limit 600 --until 6 --json      (--json: one line of JSON at the end)
//   node sky-hub/tools/bot.js --set HUB_K=0.6                   a tuning trial (tools/sim-files.js overrides)
//
// Profiles (tools/policy.js): sensible, donothing (must go bankrupt), nohire (must get stuck before rank 3), onlylcc,
// onlydom, onlyintl. --limit is the wall-clock limit in seconds (the game stops where it is). Used by tools/balance.js
// (child processes), and by hand to watch one game (--verbose prints every month).

const fs = require('fs'), path = require('path');
const { load } = require('./sim-files');

// (BUILD_MINOR: a drag that comes with a placement — the apron and taxiway under a stand, the land a plan needs — is
// quicker than choosing a building's place; the minimal airport's twelve pieces count BUILD_SECONDS each; BUILD_TAP: a
// button with nothing to place — a desk, a team, a system, a drill, a loan, Expand, the runway's lights)
const REACT = 3, PER_MIN = 5, BUILD_SECONDS = 15, BUILD_MINOR = 5, BUILD_TAP = 5;

function parse(argv) {
  const args = argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
  const overrides = {};
  args.forEach((a, i) => { if (a === '--set' && args[i + 1]) { const k = args[i + 1].indexOf('='); overrides[args[i + 1].slice(0, k)] = args[i + 1].slice(k + 1); } });
  return {
    country: opt('--country', 'se'), site: opt('--site', 'capital'), difficulty: opt('--difficulty', 'medium'), profile: opt('--profile', 'sensible'),
    seed: +opt('--seed', 1), months: +opt('--months', 160), limit: +opt('--limit', 900), until: +opt('--until', 6),
    json: args.includes('--json'), verbose: args.includes('--verbose'), map: args.includes('--map'), overrides
  };
}

// ── the code that runs inside the game's context ──
function inContext() {
  globalThis.Bot = {
    real: 0, dayReal: 0, seen: {}, done: [], offerAt: null, made: [], firstReal: null, rankReal: {}, months: [], profile: 'sensible',
    REACT: 0, PER_MIN: 0, BUILD: 0, MINOR: 0, TAP: 0,
    start(profile, REACT, PER_MIN, BUILD, MINOR, TAP) {
      Object.assign(this, { profile, REACT, PER_MIN, BUILD, MINOR, TAP });
      run.noCheckpoints = true;
      GameEvents.on('taskNew', (d) => { this.seen[d.task.id] = this.real; this.made.push(this.real); });
      GameEvents.on('flightLanded', () => { if (this.firstReal === null) this.firstReal = this.real; });
      GameEvents.on('rank', (d) => { if (!d.cheat && d.rank > d.from) this.rankReal[d.rank] = { real: Math.round(this.real), month: game.month }; });
      Policy.init(profile);
    },
    // the human time of the build actions since the last call
    paid: 0,
    paidMinor: 0,
    paidTaps: 0,
    payActs() {
      const n = Policy.acts - this.paid, m = Policy.minor - this.paidMinor, t = Policy.taps - this.paidTaps;
      this.paid = Policy.acts; this.paidMinor = Policy.minor; this.paidTaps = Policy.taps;
      this.real += (n - t) * this.BUILD + t * this.TAP + m * this.MINOR;
    },
    hands() {
      if (this.profile === 'donothing' || !game.day || game.phase !== 'day') return;
      if (Policy.express && Policy.useExpress) Policy.express();
      while (this.done.length && this.done[0] < this.real - 60) this.done.shift();
      if (this.done.length >= this.PER_MIN || !game.day.tasks.length) return;
      const list = game.day.tasks.slice().sort((a, b) => a.t0 - b.t0);
      for (const k of list) {
        if (this.done.length >= this.PER_MIN) break;
        const at = this.seen[k.id] === undefined ? (this.seen[k.id] = this.real) : this.seen[k.id];
        if (this.real - at < this.REACT) continue;
        Actions.doTask(k.id);
        this.done.push(this.real);
      }
    },
    offers() {
      if (!game.offer) { this.offerAt = null; return; }
      if (this.offerAt === null) { this.offerAt = this.real; return; }
      if (this.real - this.offerAt < this.REACT) return;
      const a = Policy.offer(game.offer);
      if (a) Actions.answerOffer(a);
      this.offerAt = null;
    },
    // the played day to its end, the night and the dawn → the month's line
    month() {
      const m = game.month, r0 = this.real, d0 = this.dayReal, k0 = this.made.length;
      let steps = 0;
      const tasks0 = Object.assign({}, game.day ? game.day.st.tasks : {});
      while (game.phase === 'day' && !game.over && steps++ < 20000) {
        const hs = Pace.update(), dt = DAY_STEP * hs / 60 / Math.max(1e-9, Month.speed());
        Month.update(dt * (1 + 1e-9));
        this.real += dt; this.dayReal += dt;
        this.hands();
        this.offers();
      }
      const rep = this.lastReport;
      if (game.over) return this.line(m, r0, d0, k0, rep);
      while (game.phase === 'night' && !game.over) { Month.update(NIGHT_SECONDS / 4); this.real += NIGHT_SECONDS / 4; }
      // the dawn: the director decides
      Policy.taskLoad = this.byDom || {};
      Policy.dawn();
      this.payActs();
      return this.line(m, r0, d0, k0, rep);
    },
    line(m, r0, d0, k0, rep) {
      const made = this.made.slice(k0);
      let peak = 0;
      for (let i = 0, j = 0; i < made.length; i++) { while (made[i] - made[j] > 60) j++; peak = Math.max(peak, i - j + 1); }
      const day = rep && rep.day;
      const o = { m, label: Calendar.label(m), real: Math.round(this.real), dayMin: +((this.dayReal - d0) / 60).toFixed(2), rank: game.rank, pax: game.paxYear,
        money: Math.round(game.money), loan: game.loan || 0, debt: (game.debt && game.debt.months) || 0, flights: day ? day.flights : 0,
        dep: day ? day.dep : 0, lost: day ? day.diverted + day.cancelled : 0, score: day ? +day.score.score.toFixed(2) : 0,
        tasks: made.length, perMin: this.dayReal - d0 > 0 ? +(made.length / ((this.dayReal - d0) / 60)).toFixed(2) : 0, peak,
        duty: day ? day.tasks.duty : 0, meters: Object.assign({}, game.meters), airlines: Object.keys(game.airlines).length,
        income: rep ? rep.income : 0, spent: rep ? rep.spent : 0, stands: Stands.list().length, terms: Terminal.list().map((b) => b.kind[0] + b.size).join(''),
        runways: Runways.list().map((b) => b.len).join('/'), levels: Object.values(game.domains).reduce((s, v) => s + v, 0), acts: Policy.acts };
      this.months.push(o);
      return o;
    }
  };
  GameEvents.on('night', (d) => {
    Bot.lastReport = d.report;
    const by = Bot.byDom = Bot.byDom || {};
    // the tasks of the month by service, for the policy's hiring (the hands' tasks: made in the tray)
    for (const k of Object.keys(by)) by[k] *= 0.5;
  });
  GameEvents.on('taskNew', (d) => { const by = Bot.byDom = Bot.byDom || {}; const k = TASK_DOMAIN[d.task.kind]; by[k] = (by[k] || 0) + 1; });
}

function play(o) {
  const t0 = Date.now();
  const ctx = load({ minimal: true, overrides: o.overrides || {} });
  ctx.run(fs.readFileSync(path.join(__dirname, 'policy.js'), 'utf8'));
  ctx.run('(' + inContext.toString() + ')()');
  if (o.init) ctx.run(o.init);   // (other tools: code to run in the context before the game)
  const r = (c) => ctx.run(c);
  r(`newGame({ country: '${o.country}', site: '${o.site}', seed: ${o.seed}, difficulty: '${o.difficulty}' })`);
  r(`Bot.start('${o.profile}', ${REACT}, ${PER_MIN}, ${BUILD_SECONDS}, ${BUILD_MINOR}, ${BUILD_TAP})`);
  // the minimal airport; what the start money does not cover is borrowed (Hard: LOAN_MIN is there for it), the rest built
  const built = JSON.parse(r(`(() => {
    const b = MinimalAirport.build(), poor = (x) => x.failed.some((f) => f.reason === tr('Not enough money'));
    for (let k = 0; k < 30 && poor(b) && Loans.room() > 0; k++) {
      Loans.take(LOAN_STEP);
      const again = MinimalAirport.build();
      b.built = b.built.concat(again.built);
      b.failed = again.failed.filter((f) => f.reason === tr('Not enough money'));
    }
    return JSON.stringify(b);
  })()`));
  r(`Bot.real += ${built.built.length * BUILD_SECONDS}`);
  const res = { country: o.country, site: o.site, difficulty: o.difficulty, profile: o.profile, seed: o.seed, minimal: built.failed.map((f) => f.what + ': ' + f.reason),
    months: [], ranks: {}, firstReal: null, end: null, wall: 0 };
  let lastRank = 1, lastRankMonth = 0;
  for (let i = 0; i < o.months; i++) {
    const line = JSON.parse(r('JSON.stringify(Bot.month())'));
    res.months.push(line);
    if (typeof o.onMonth === 'function') o.onMonth(ctx, line, i + 1);     // (round 6 · group 5: a check looks at the airport after each month it plays: onMonth(ctx, line, monthsPlayed))
    if (o.verbose && !o.json) console.log(fmtLine(line));
    if (line.rank > lastRank) { lastRank = line.rank; lastRankMonth = line.m; }
    if (r('!!game.over')) { res.end = 'bankrupt'; break; }
    if (line.rank >= o.until) { res.end = 'rank ' + o.until; break; }
    if ((Date.now() - t0) / 1000 > o.limit) { res.end = 'wall-clock limit'; break; }
    if (line.m - lastRankMonth > 72 && (line.rank < +r('FINALE_RANK') || o.until < 7)) { res.end = 'stuck at rank ' + line.rank; break; }   // (round 3 · LATE: past the final a run goes on to --months when --until is beyond the ranks)
  }
  if (!res.end) res.end = 'months';
  res.firstReal = r('Bot.firstReal');
  res.ranks = JSON.parse(r('JSON.stringify(Bot.rankReal)'));
  res.real = r('Math.round(Bot.real)');
  res.stuck = JSON.parse(r('JSON.stringify(Policy.stuck)'));
  res.log = JSON.parse(r("JSON.stringify(Policy.log.filter((l) => !l.ok).slice(-12))"));
  res.acts = o.json ? undefined : JSON.parse(r("JSON.stringify(Policy.log.slice(0, 200))"));
  // what would pay back at the end (sim/invest.js; the next system of each service: Systems.payback)
  res.invest = JSON.parse(r(`JSON.stringify((() => {
    const out = [], fin = (m) => (isFinite(m) ? Math.round(m) : null);
    for (const t of ['parking', 'parkingL', 'fuel', 'hotel', 'offices', 'cargo', 'busStop', 'rail', 'solar', 'standC', 'standE', 'runway']) {
      const v = Invest.of(t); if (v.now) out.push({ key: t, name: v.name, pays: v.now.pays, paysDouble: v.double.pays, months: v.now.pays ? fin(v.now.months) : null });
    }
    for (const k of TERMINAL_KIND_ORDER) { const v = Invest.of('terminal', { kind: k, size: 0 }); out.push({ key: 'terminal' + k, name: v.name, pays: v.now.pays, paysDouble: v.double.pays, months: v.now.pays ? fin(v.now.months) : null }); }
    for (const k of Systems.ids()) { const p = Systems.payback(k); if (p) out.push({ key: 'sys:' + k, name: DOMAINS[k].name + ' — ' + DOMAINS[k].levels[p.to].name, pays: p.now.pays, paysDouble: p.double.pays, months: p.now.pays ? fin(p.now.months) : null }); }
    return out;
  })())`));
  res.records = JSON.parse(r('JSON.stringify(Ranks.records())'));
  res.asks = JSON.parse(r('JSON.stringify(game.asks.done)'));
  res.later = JSON.parse(r('JSON.stringify(game.asks.later)'));          // (round 3 · LATE) the later list, the grand programmes bought and the money they took
  res.prog = JSON.parse(r('JSON.stringify(game.prog || null)'));
  res.progSpent = r('game.stats.progSpent || 0');
  if (o.map) res.map = r('(' + mapText.toString() + ')()');
  // (other tools: a last look into the game's context)
  if (typeof o.onEnd === 'function') o.onEnd(ctx, res);
  res.wall = Math.round((Date.now() - t0) / 100) / 10;
  return res;
}

// the airport at the end as text, in the start plot's frame (a across the page, b down it; tools/policy.js): runways
// R, taxiways -, aprons ., roads =, the highway H, terminals D / I / L (lower case: the reserve of the plot), stands c /
// e / f, other buildings by the first letter of their type; the land: town #, water ~, hills h, mountains M, forest
// ' (owned land ',' when bare)
function mapText() {
  const F = game.plot.frame, rows = [];
  for (let b = -26; b <= game.plot.ph + 8; b++) {
    let s = (String(b).padStart(3)) + ' ';
    for (let a = -50; a <= game.plot.pw + 50; a++) {
      const x = F.ox + a * F.ax + b * F.bx, y = F.oy + a * F.ay + b * F.by;
      if (!inMap(x, y)) { s += ' '; continue; }
      const i = idx(x, y), l = game.layer[i], t = game.terrain[i], id = run.occ[i];
      let c = t === T_TOWN ? '#' : t === T_WATER ? '~' : t === T_HILL ? 'h' : t === T_MOUNTAIN ? 'M' : t === T_FOREST ? "'" : game.owned[i] ? ',' : ' ';
      if (l === L_TAXIWAY) c = '-'; else if (l === L_APRON) c = '.'; else if (l === L_ROAD) c = '='; else if (l === L_HIGHWAY) c = 'H'; else if (l === L_FENCE) c = '|';
      if (id) {
        const bb = run.byId.get(id);
        if (bb.type === 'runway') c = 'R';
        else if (bb.type === 'terminal') {
          const r = terminalBuildingRect(bb, bb.size);
          const ch = { dom: 'D', intl: 'I', lcc: 'L' }[bb.kind];
          const inB = r && x >= bb.x + r.x && x < bb.x + r.x + r.w && y >= bb.y + r.y && y < bb.y + r.y + r.h;
          c = inB || !r ? ch : ch.toLowerCase();
        } else if (/^stand/.test(bb.type)) c = bb.type.slice(5).toLowerCase();
        else c = bb.type[0].toUpperCase();
      }
      s += c;
    }
    rows.push(s.replace(/\s+$/, ''));
  }
  return rows.join('\n');
}

function fmtLine(l) {
  const M = (v) => (v / 1e6).toFixed(0) + 'M';
  return [l.label.padEnd(16), ('r' + l.rank).padEnd(3), String(Math.round(l.real / 60) + 'm').padEnd(5), ('pax ' + (l.pax / 1e6).toFixed(2) + 'M').padEnd(11),
    ('fl ' + l.flights).padEnd(7), ('lost ' + l.lost).padEnd(8), ('t/min ' + l.perMin).padEnd(11), ('pk ' + l.peak).padEnd(6), ('$ ' + M(l.money)).padEnd(9),
    ('loan ' + M(l.loan)).padEnd(10), ('al ' + l.airlines).padEnd(6), ('st ' + l.stands).padEnd(6), l.terms.padEnd(8), l.runways.padEnd(10), 'lv ' + l.levels,
    'A' + Math.round(l.meters.airlines) + ' P' + Math.round(l.meters.passengers) + ' N' + Math.round(l.meters.neighbours) + ' S' + Math.round(l.meters.safety)].join(' ');
}

if (require.main === module) {
  const o = parse(process.argv);
  const res = play(o);
  if (o.json) { process.stdout.write(JSON.stringify(res) + '\n'); return; }
  if (!o.verbose) for (const l of res.months.filter((x, i) => i % 6 === 5 || i === res.months.length - 1)) console.log(fmtLine(l));
  console.log('end: ' + res.end + ' after ' + res.months.length + ' months, ' + (res.real / 3600).toFixed(2) + ' h real, wall ' + res.wall + ' s');
  console.log('first flight after ' + (res.firstReal / 60).toFixed(1) + ' real min; ranks: ' + Object.keys(res.ranks).map((k) => k + ' at ' + (res.ranks[k].real / 60).toFixed(0) + ' min (month ' + res.ranks[k].month + ')').join(', '));
  if (Object.keys(res.stuck).length) console.log('wants: ' + JSON.stringify(res.stuck));
  if (res.log.length) console.log('failed acts: ' + JSON.stringify(res.log));
  if (res.map) console.log(res.map);
}

module.exports = { play, parse, fmtLine };
