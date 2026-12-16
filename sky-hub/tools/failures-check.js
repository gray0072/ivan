#!/usr/bin/env node
'use strict';

// Sky Hub — the technical service and the systems' failures (playtest round 6 · group 8), held against the sim:
//   · the ladder's data is sane (breakdown chance and repair time fall, price and running cost rise);
//   · the failure RATE: many seeded played months of the systems (Systems.dawn + Systems.step, the same code as a played day) with no service and at each
//     level — the breakdowns and failed updates a year agree with `TechService.forecast` (the card's number) and fall by the level's factor,
//     with tolerances for the sample; some failures always remain;
//   · the REPAIR TIME: the mean minutes of a failure fall by the level's repair factor; a power cut is neither rarer nor shorter;
//   · the EXPRESS REPAIR: its price (per minute saved, with a floor, × the level's factor), what it saves, the refusals (no service, a power cut, a
//     linked system, money, once only), the linked systems of an integrated failure come back with their cause, the money is spent;
//   · the service's own money: set-up price, refund for a lower level, the crew and parts in Finance.monthly and the night's books;
//   · determinism (the same months twice give the same failures), an old save without `service` loads, saves and loads again;
//   · the Advice entry (frequent failures and no service → the Technical service is advised; a service at the top, or no failures seen → not);
//   · (round 7 · Л) every service integrated (13 in Sweden): an integrated failure stops all 13 at once without the backup servers and only its own with
//     them, their failures a year and services stopped a year agree with the forecast and fall by REDUND_FAIL; the drill shortens a repair by
//     DRILL_FIX_CUT; the backup's price, month, books, refund, rank lock, an old save, the remedies (the backup first for a shared failure), a row's
//     risk (Systems.risk), the last stop, the advice (integrated and failing → advised; two plain systems → not), a team's strike risk;
//   · with --play: the bot plays a game to rank 5 and must buy the service and see fewer failures a month than the game without it;
//   · with --measure [country site seed difficulty]: one bot game to rank 6 with the failures counted per rank (what SPEC.md "Playtest round 6 ·
//     group 8" quotes): per game month, by system, minutes, the tasks they sent to the tray.
// Prints each failed check and a count; exits 1 on any failure. About 3 minutes without --play (a played day of the systems takes 0.1 s).
//
//   node sky-hub/tools/failures-check.js [--play] [--months 300]
//   node sky-hub/tools/failures-check.js --measure se capital 1 medium [--no-service] [--no-failures] [--no-backup] [--integrate]
// (round 7 · Л: the measure also counts the outages — every service a failure, a power cut or a cyber attack stops at one moment —, how many stop at once,
// how long, and the tray tasks while 3 or more are down; --integrate makes every service integrated at rank 5, as the owner's son did; a last line
// `MEASURE {json}` for a script that adds several games up)
// Run it after changing sim/service.js, sim/systems.js (fail, step, dawn, remedies, risk), data/service.js, data/domains.js (mtbf / fix), UPDATE_FAIL, SERVICE_*, REDUND_*, DRILL_*, the Advice entries.

const { load } = require('./sim-files');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };

if (args.includes('--measure')) { measure(); return; }

const MONTHS = +opt('--months', 120), SEEDS = [11, 12, 13];
const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };
const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b));

function airport(seed, difficulty, levels) {
  const ctx = load({ minimal: true });
  const r = (c) => ctx.run(c);
  r('I18N.set("en", false); newGame({ country: "se", site: "capital", seed: ' + seed + ', difficulty: "' + (difficulty || 'medium') + '" }); MinimalAirport.build(); Construction.finishAll();');
  r('game.rank = 5; game.money = 5e10; game.stats.firstFlight = 1; Events.dawn = () => {};');   // (no random events: a cyber attack or an event's failed update are not what the forecast says)
  // the services at their levels: a system for each (retrained, as bought), IT opened
  r('(' + ((lv) => { for (const k of Object.keys(lv)) Systems.setLevel(k, lv[k], 'retrain'); }).toString() + ')(' + JSON.stringify(levels) + ')');
  return ctx;
}
// plays `months` days of the systems alone and returns what happened { fails, minutes, up (updates), log: [[month, dom, why, minutes]], seq }
function play(ctx, months, from) {
  return JSON.parse(ctx.run('JSON.stringify((' + ((months, from) => {
    const out = { fails: 0, breakdowns: 0, updates: 0, power: 0, minutes: 0, powerMin: 0, log: [] };
    const h = GameEvents.on('systemDown', (e) => {
      if (e.why === 'linked' || e.why === 'cyber') return;
      const m = Math.round(e.until - game.clock);
      if (e.why === 'power') { out.power++; out.powerMin += m; return; }
      out.fails++; out.minutes += m; if (e.why === 'update') out.updates++; else out.breakdowns++;
      out.log.push([game.month, e.dom, e.why, m]);
    });
    for (let i = 0; i < months; i++) {
      game.month = from + i; Day.begin();
      for (let t = DAY_START; t <= DAY_END; t += DAY_STEP) { game.clock = t; Systems.step(t); }
      Systems.night();
    }
    GameEvents.off('systemDown', h);
    return out;
  }).toString() + ')(' + months + ', ' + (from || 1) + '))'));
}

const LV2 = { stands: 2, turnaround: 2, baggage: 2, checkin: 2, security: 2, passport: 2, info: 2, birds: 2 };
const LV3 = { stands: 3, turnaround: 3, baggage: 3, checkin: 3 };

// ── 1. the data ──
{
  const L = JSON.parse(load({}).run('JSON.stringify(SERVICE_LEVELS)'));
  check(L.length === 4, 'three levels and "none"');
  let sane = true;
  for (let i = 2; i < L.length; i++) sane = sane && L[i].fail < L[i - 1].fail && L[i].fix < L[i - 1].fix && L[i].price > L[i - 1].price && L[i].month > L[i - 1].month && L[i].perSystem > L[i - 1].perSystem && L[i].express <= L[i - 1].express;
  check(sane, 'each level breaks less, mends sooner, costs more');
  check(L[3].fail >= 0.3 && L[3].fix >= 0.4, 'even the top level leaves failures: breakdown chance ≥ 30 %, repair ≥ 40 % of the time', [L[3].fail, L[3].fix]);
  check(L.slice(1).every((x) => x.name && x.text.length > 30), 'every level has a name and a plain line');
  check(load({}).run('SERVICE_RANK') === 3, 'it opens at rank 3, with the first systems');
}

// ── 2. the failure rate: with and without each level ──
const stat = {};
{
  console.log('-- rates over ' + MONTHS + ' months × ' + SEEDS.length + ' seeds, 8 systems at level 2');
  for (const lv of [0, 1, 2, 3]) {
    let fails = 0, min = 0, upd = 0, pw = 0, fc = null;
    for (const seed of SEEDS) {
      const ctx = airport(seed, 'medium', LV2);
      ctx.run('game.service.level = ' + lv);
      const p = play(ctx, MONTHS, 1);
      fails += p.fails; min += p.minutes; upd += p.updates; pw += p.power;
      fc = JSON.parse(ctx.run('JSON.stringify(TechService.forecast())'));
    }
    const perYear = fails / (MONTHS * SEEDS.length) * 12, fix = fails ? min / fails : 0;
    stat[lv] = { perYear, fix, fc, power: pw / (MONTHS * SEEDS.length) * 12 };
    check(near(perYear, fc.fails, 0.12), 'level ' + lv + ': failures a year ' + perYear.toFixed(1) + ' vs forecast ' + fc.fails.toFixed(1) + ' (±12 %)');
    check(near(fix, fc.fix, 0.1), 'level ' + lv + ': a failure lasts ' + fix.toFixed(0) + ' min vs forecast ' + fc.fix + ' (±10 %)');
    check(perYear > 1, 'level ' + lv + ': failures remain (' + perYear.toFixed(1) + ' a year)');
  }
  const L = JSON.parse(load({}).run('JSON.stringify(SERVICE_LEVELS)'));
  for (const lv of [1, 2, 3]) {
    const ratio = stat[lv].perYear / stat[0].perYear;
    // the breakdown chance falls by `fail`, the renewal effect (fewer blocked hours) lets a few more happen: the ratio is a little above `fail`
    check(ratio > L[lv].fail * 0.85 && ratio < L[lv].fail * 1.25, 'level ' + lv + ': failures × ' + ratio.toFixed(2) + ' of the unserviced (factor ' + L[lv].fail + ')');
    check(near(stat[lv].fix / stat[0].fix, L[lv].fix, 0.1), 'level ' + lv + ': repair time × ' + (stat[lv].fix / stat[0].fix).toFixed(2) + ' (factor ' + L[lv].fix + ', ±10 %)');
    check(stat[lv].perYear < stat[lv - 1].perYear, 'level ' + lv + ' fails less often than level ' + (lv - 1));
  }
  check(near(stat[3].power, stat[0].power, 0.35) || (stat[3].power < 4 && stat[0].power < 4), 'a power cut is neither rarer nor shorter with the service (it is the grid\'s)', [stat[0].power, stat[3].power]);
  console.log('   per year: ' + [0, 1, 2, 3].map((l) => l + ': ' + stat[l].perYear.toFixed(1) + ' (' + stat[l].fix.toFixed(0) + ' min)').join('  '));
}

// ── 3. the mix of integrated systems; Hard and Easy ──
{
  for (const d of ['easy', 'hard']) {
    const a = airport(21, d, LV2), b = airport(21, d, LV2);
    b.run('game.service.level = 2');
    const pa = play(a, 100, 1), pb = play(b, 100, 1);
    check(pb.fails < pa.fails * 0.7 && pb.fails > pa.fails * 0.3, d + ': level 2 takes the failures from ' + pa.fails + ' to ' + pb.fails + ' in 100 months');
  }
  const a = airport(22, 'medium', LV3), b = airport(22, 'medium', LV3);
  b.run('game.service.level = 3');
  const pa = play(a, 100, 1), pb = play(b, 100, 1);
  check(pb.fails < pa.fails * 0.6 && pb.fails > 0, 'integrated systems: level 3 takes the failures from ' + pa.fails + ' to ' + pb.fails);
}

// ── 3b. (round 7 · Л) the owner's son's airport: every service integrated (13 in Sweden) — the outages, the backup servers, the drill ──
const LV13 = { stands: 3, turnaround: 3, baggage: 3, checkin: 3, security: 3, passport: 3, snow: 3, deice: 3, info: 3, parking: 3, birds: 3, maintenance: 3, fire: 3 };
// plays `months` days and counts the outages: every systemDown of one moment is one outage (its cause and the services it stops)
function outages(ctx, months) {
  return JSON.parse(ctx.run('JSON.stringify((' + ((months) => {
    const out = { n: 0, stopped: 0, max: 0, min: 0, fails: 0, power: 0, list: [] };
    let cur = null;
    const h = GameEvents.on('systemDown', (e) => {
      if (cur && cur.m === game.month && cur.t === game.clock) { cur.n++; return; }
      cur = { m: game.month, t: game.clock, why: e.why, n: 1, min: Math.round(e.until - game.clock) };
      out.list.push(cur);
    });
    for (let i = 0; i < months; i++) {
      game.month = 1 + i; Day.begin();
      for (let t = DAY_START; t <= DAY_END; t += DAY_STEP) { game.clock = t; Systems.step(t); }
      Systems.night();
    }
    GameEvents.off('systemDown', h);
    for (const o of out.list) {
      if (o.why === 'power') { out.power++; continue; }
      out.n++; out.fails++; out.stopped += o.n; out.max = Math.max(out.max, o.n); out.min += o.min;
    }
    out.min = out.n ? out.min / out.n : 0;
    delete out.list;
    return out;
  }).toString() + ')(' + months + '))'));
}
{
  const M13 = Math.min(MONTHS, 60);   // (13 systems fail often: 60 months × 3 seeds is ~ 270 outages each way)
  console.log('-- 13 integrated systems (Sweden, rank 5): ' + M13 + ' months × ' + SEEDS.length + ' seeds, without and with the backup servers');
  const R = {};
  for (const bk of [0, 1]) {
    const s = { n: 0, stopped: 0, max: 0, min: 0, power: 0, fc: null };
    for (const seed of SEEDS) {
      const ctx = airport(seed, 'medium', LV13);
      ctx.run('game.service.backup = ' + bk + '; for (const k of Systems.list()) game.systems[k].drill = 0;');
      const fc = JSON.parse(ctx.run('JSON.stringify(TechService.forecast())'));
      const o = outages(ctx, M13);
      s.n += o.n; s.stopped += o.stopped; s.max = Math.max(s.max, o.max); s.min += o.min / SEEDS.length; s.power += o.power; s.fc = fc;
    }
    const years = M13 * SEEDS.length / 12;
    R[bk] = { fails: s.n / years, stopped: s.stopped / years, max: s.max, min: s.min, fc: s.fc, power: s.power / years };
    console.log('   ' + (bk ? 'with the backup:   ' : 'without a backup:  ') + R[bk].fails.toFixed(1) + ' failures a year (forecast ' + s.fc.fails.toFixed(1) + '), ' +
      R[bk].stopped.toFixed(0) + ' services stopped a year (forecast ' + s.fc.stops.toFixed(0) + '), at most ' + s.max + ' at once (forecast ' + s.fc.atOnce + '), ' + R[bk].min.toFixed(0) + ' min each');
  }
  check(R[0].max === 13 && R[0].fc.atOnce === 13, 'without a backup an integrated failure stops all 13 services at once', R[0].max);
  check(R[1].max === 1 && R[1].fc.atOnce === 1, 'with the backup servers a failure stops only its own service', R[1].max);
  check(near(R[0].fails, R[0].fc.fails, 0.12) && near(R[1].fails, R[1].fc.fails, 0.12), 'the forecast of failures a year holds, without and with (±12 %)', [R[0].fails, R[0].fc.fails, R[1].fails, R[1].fc.fails]);
  check(near(R[0].stopped, R[0].fc.stops, 0.15) && near(R[1].stopped, R[1].fc.stops, 0.15), 'the forecast of services stopped a year holds (±15 %)', [R[0].stopped, R[0].fc.stops, R[1].stopped, R[1].fc.stops]);
  const K = load({}).run('REDUND_FAIL'), ratio = R[1].fails / R[0].fails;
  check(ratio > K * 0.85 && ratio < K * 1.3, 'the backup: failures × ' + ratio.toFixed(2) + ' (factor ' + K + ')');
  check(R[1].stopped < R[0].stopped / 8, 'the backup: services stopped a year ' + R[0].stopped.toFixed(0) + ' → ' + R[1].stopped.toFixed(0));
  check(R[1].fails > 1, 'failures remain with the backup (' + R[1].fails.toFixed(1) + ' a year)');
  // the drill shortens a repair: the same months with the staff fully drilled every month and with none
  const cut = load({}).run('DRILL_FIX_CUT');
  const dr = (pct) => {
    const ctx = airport(81, 'medium', LV2);
    ctx.run('Systems.night = ((f) => function () { const o = f.apply(this, arguments); for (const k of Systems.list()) game.systems[k].drill = ' + pct + '; return o; })(Systems.night); for (const k of Systems.list()) game.systems[k].drill = ' + pct + ';');
    const p = play(ctx, MONTHS, 1);
    return p.fails ? p.minutes / p.fails : 0;
  };
  const m0 = dr(0), m1 = dr(100);
  check(near(m1 / m0, 1 - cut, 0.04), 'the drill shortens a repair: ' + m0.toFixed(0) + ' → ' + m1.toFixed(0) + ' min (× ' + (m1 / m0).toFixed(2) + ', factor ' + (1 - cut) + ')');
}

// ── 3c. (round 7 · Л) the backup servers' money, the risk on the rows, the remedies, the strike risk ──
{
  const ctx = airport(91, 'medium', LV13);
  const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
  const pm = j('countryDef().price');
  const c = j('Redundancy.check(true)');
  check(c.ok && c.price === Math.round(j('REDUND_PRICE') * pm) && c.monthly.to === Math.round(j('REDUND_MONTH') * 13 * pm), 'the backup: its price and its month for 13 systems', c);
  const e = j('Redundancy.effect()');
  check(e.a.atOnce === 13 && e.b.atOnce === 1 && e.b.fails < e.a.fails && e.b.stops < e.a.stops / 8, 'its effect: at once 13 → 1, failures ' + e.a.fails.toFixed(0) + ' → ' + e.b.fails.toFixed(0) + ', services stopped a year ' + e.a.stops.toFixed(0) + ' → ' + e.b.stops.toFixed(0));
  const rk = j('Systems.risk("checkin")');
  check(rk && rk.atOnce === 13 && rk.stopped > rk.fails * 5 && rk.last === null, 'a row\'s risk: its own failures, stopped with the others, 13 at once, no last yet', rk);
  check(j('Systems.risk("checkin")') && j('Systems.risk("nope")') === null, 'no risk for a service that is not a system');
  // a shared failure: the remedies put the backup first after the repair and the drill, the record keeps the last stop
  r('game.month = 3; Day.begin(); game.clock = 9 * 60; Systems.fail("checkin", "breakdown", 60, game.clock);');
  const rem = j('Systems.remedies("checkin").map((x) => x.id)'), remL = j('Systems.remedies("stands").map((x) => x.id)');
  check(rem.indexOf('backup') >= 0 && rem.indexOf('backup') < rem.indexOf('service'), 'an integrated failure: the backup is offered before the technical service', rem);
  check(remL.indexOf('backup') >= 0, 'and on a system it took down with it', remL);
  check(j('game.systems.stands.last.m') === 3 && j('game.systems.checkin.last.t') === 540, 'the last stop is kept for the failed system and the ones it took down');
  // bought: money, the month's books, a failure stops one service
  const m0 = j('game.money');
  r('Actions.setBackup(true)');
  check(j('Redundancy.on()') && j('game.money') === m0 - c.price && j('Finance.monthly().backup') === c.monthly.to, 'bought: its price paid, its month in the monthly costs');
  check(j('Systems.remedies("checkin").every((x) => x.id !== "backup")'), 'bought: not offered again');
  r('game.day.down = {}; Systems.fail("security", "breakdown", 60, game.clock);');
  check(j('Object.keys(game.day.down).length') === 1, 'bought: a failure of an integrated system stops only its own service');
  const pay = j('(() => { const m = Finance.monthly().backup; game.money = 5e10; const e = Finance.closeMonth(); return { m, out: e.out.backup }; })()');
  check(pay.m > 0 && pay.out === pay.m, 'the month\'s books carry the backup servers', pay);
  const off = j('Redundancy.check(false)');
  check(off.ok && off.refund === Math.round(c.price * j('DEMOLISH_REFUND')), 'switched off: part of the price back', off);
  // save and load, an old save
  const save = JSON.parse(r('JSON.stringify(game)'));
  r('setGame(JSON.parse(' + JSON.stringify(JSON.stringify(save)) + '))');
  check(j('Redundancy.on()'), 'a save with the backup loads with it');
  delete save.service.backup;
  r('setGame(JSON.parse(' + JSON.stringify(JSON.stringify(save)) + '))');
  check(!j('Redundancy.on()') && j('game.service.backup') === 0, 'an old save has no backup servers');
  r('game.rank = 2;');
  check(!j('Redundancy.check(true)').ok && /rank 3/.test(j('Redundancy.check(true)').reason), 'locked before rank ' + j('REDUND_RANK'), j('Redundancy.check(true).reason'));
  check(airport(92, 'medium', {}).run('Redundancy.check(true).reason') === 'Needs 2 systems: you have 0', 'no system, no backup');
  // (final pass) one condition everywhere: with one system the backup is not sold, not named as a remedy, not advised
  {
    const o = airport(96, 'medium', { checkin: 2 }), jo = (q) => JSON.parse(o.run('JSON.stringify(' + q + ')'));
    o.run('game.rank = 3; game.service.level = 1; game.month = 3; Day.begin(); game.clock = 9 * 60; Systems.fail("checkin", "breakdown", 60, game.clock);');
    check(!jo('Redundancy.offered()') && jo('Redundancy.check(true).reason') === 'Needs 2 systems: you have 1', 'one system: the backup is not offered, its refusal counts the systems', jo('Redundancy.check(true).reason'));
    check(jo('Systems.remedies("checkin").every((x) => x.id !== "backup")'), 'one system: its failure does not name the backup as a remedy', jo('Systems.remedies("checkin").map((x) => x.id)'));
    o.run('Systems.setLevel("security", 2, "retrain");');
    check(jo('Redundancy.offered()') && jo('Systems.remedies("checkin").some((x) => x.id === "backup")'), 'two systems: offered, and named for the failure');
  }
  // (final pass) bought, then every system stepped down: it bills nothing and can still be switched off (its row stays while it is on)
  {
    const o = airport(97, 'medium', LV13), jo = (q) => JSON.parse(o.run('JSON.stringify(' + q + ')'));
    o.run('Actions.setBackup(true); for (const k of Systems.ids()) while (Systems.level(k) > 1) { if (!Actions.setLevel(k, Systems.level(k) - 1).ok) break; }');
    const st = jo('({ n: Systems.list().length, on: Redundancy.on(), monthly: Redundancy.monthly(), books: Finance.monthly().backup || 0, off: Redundancy.check(false).ok, offered: Redundancy.offered() })');
    check(st.n === 0 && st.on && st.monthly === 0 && st.books === 0, 'bought, then no system left: it bills nothing', st);
    check(st.off && !st.offered, 'and it can be switched off (the row shows while it is on), not offered again', st);
    o.run('Systems.setLevel("checkin", 2, "retrain");');
    check(jo('Redundancy.monthly()') === Math.round(jo('REDUND_MONTH') * jo('countryDef().price')), 'one system again: one system\'s month');
  }
  // the advice: an integrated airport with failures seen
  const a = airport(93, 'medium', LV13), ja = (q) => JSON.parse(a.run('JSON.stringify(' + q + ')'));
  const hasB = () => ja('Advice.candidates().some((x) => x.id === "backup")');
  check(!hasB(), 'no failures seen yet: the backup is not advised');
  a.run('for (let i = 0; i < 6; i++) game.service.log.push({ m: i, n: 3, min: 150 });');
  check(hasB(), 'integrated systems failing: the backup servers are advised');
  const rec = ja('Advice.candidates().find((x) => x.id === "backup")');
  check(rec.kind === 'fix' && rec.act.type === 'ops' && rec.act.dom === 'backup' && /13/.test(rec.why), 'its text names the 13 at once, its button opens its row', rec);
  a.run('game.service.backup = 1;');
  check(!hasB(), 'bought: not advised');
  const b = airport(94, 'medium', { stands: 2, checkin: 2 });
  b.run('for (let i = 0; i < 6; i++) game.service.log.push({ m: i, n: 3, min: 150 });');
  check(!JSON.parse(b.run('JSON.stringify(Advice.candidates().some((x) => x.id === "backup"))')), 'two plain systems (rank 3-like): the backup is not advised — not a no-brainer');
  // the strike risk of a team
  const t = airport(95, 'medium', { stands: 1, checkin: 1 }), jt = (q) => JSON.parse(t.run('JSON.stringify(' + q + ')'));
  t.run('game.people.depts.stands.morale = 80; game.people.depts.stands.union.next = game.month + 10;');
  check(jt('People.strikeRisk("stands").level') === 'low', 'a happy team far from its talks: strike risk low');
  t.run('game.people.depts.stands.union.next = game.month + 1;');
  check(jt('People.strikeRisk("stands").why') === 'soon' && jt('People.strikeRisk("stands").level') === 'medium', 'talks next month: medium');
  t.run('game.people.depts.stands.morale = 30;');
  check(jt('People.strikeRisk("stands").level') === 'high', 'morale under the strike line: high');
  check(jt('People.strikeRisk("it")') === null, 'IT is no team: no strike risk');
}

// ── 4. determinism ──
{
  const a = airport(31, 'medium', LV2), b = airport(31, 'medium', LV2);
  a.run('game.service.level = 2'); b.run('game.service.level = 2');
  check(JSON.stringify(play(a, 60, 1)) === JSON.stringify(play(b, 60, 1)), 'the same months twice give the same failures');
}

// ── 5. the express repair ──
{
  const ctx = airport(41, 'medium', LV3);
  const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
  r('game.month = 3; Day.begin(); game.clock = 8 * 60;');
  r('Systems.fail("checkin", "breakdown", 120, game.clock);');   // (a long one: the price is above the floor)
  let e = j('TechService.expressCheck("checkin")');
  check(!e.ok && /technical service/i.test(e.reason), 'no service: the express repair says it needs the technical service', e.reason);
  check(e.cost > 0 && e.save > 0, 'no service: its price and savings are still told (' + e.cost + ', ' + e.save + ' min)');
  let rem = j('Systems.remedies("checkin")');
  check(rem.some((x) => x.id === 'repair' && x.ok === false) && rem.some((x) => x.id === 'service' && x.open), 'the failure\'s remedies list the repair (refused) and the service');
  r('game.service.level = 1;');
  e = j('TechService.expressCheck("checkin")');
  const per = j('SERVICE_EXPRESS_PER_MIN'), floor = j('SERVICE_EXPRESS_FLOOR'), min = j('SERVICE_EXPRESS_MIN');
  const want = Math.round(Math.max(floor, e.save * per * 1) * j('countryDef().price'));
  check(e.ok && e.cost === want && e.save === e.left - min && e.until === Math.round(8 * 60 + min), 'level 1: price per minute saved with a floor, saves left − ' + min, e);
  r('game.service.level = 3;');
  const e3 = j('TechService.expressCheck("checkin")');
  check(e3.cost < e.cost * 0.6 && e3.cost >= floor, 'level 3 pays about half for the same express repair (the level\'s factor)', [e.cost, e3.cost]);
  // linked: an integrated system takes the other integrated ones down with it
  const linked = j('Object.keys(game.day.down).filter((k) => game.day.down[k].by === "checkin")');
  check(linked.length >= 1, 'an integrated failure takes the other integrated systems down', linked);
  const lk = linked[0], eL = j('TechService.expressCheck(' + JSON.stringify(lk) + ')');
  check(!eL.ok && /first/i.test(eL.reason), 'a linked system is mended through its cause', eL.reason);
  const before = j('game.money');
  const res = j('Actions.expressRepair("checkin")');
  check(res.ok && j('game.money') === before - e3.cost, 'the express repair spends its price', [before - j('game.money'), e3.cost]);
  check(j('game.day.down.checkin.until') === Math.round(8 * 60 + min) && linked.every((k) => j('game.day.down[' + JSON.stringify(k) + '].until') <= 8 * 60 + min), 'the system and its linked ones are back ' + min + ' min after the order');
  check(j('Actions.expressRepair("checkin")').ok === false && /on their way/.test(j('TechService.expressCheck("checkin")').reason), 'a second order is refused: the engineers are on their way');
  check(j('game.service.express') === 1 && j('game.service.spent') === e3.cost, 'the service counts its express repairs');
  r('game.clock = 8 * 60 + 11; Systems.step(game.clock);');
  check(j('Systems.down("checkin")') === null, 'it is up after the time');
  // a power cut is not repaired by money
  r('game.day.down = {}; Systems.powerCut(game.clock);');
  const eP = j('TechService.expressCheck("checkin")');
  check(!eP.ok && /grid/.test(eP.reason), 'a power cut cannot be bought off', eP.reason);
  check(j('Systems.remedies("checkin")').every((x) => x.id !== 'repair'), 'a power cut has no repair remedy');
  // money
  r('game.day.down = {}; game.service.level = 1; Systems.fail("stands", "breakdown", 120, game.clock); game.money = 1000;');
  const eM = j('TechService.expressCheck("stands")');
  check(!eM.ok && eM.reason === 'Not enough money', 'a poor airport: the reason stays "Not enough money"', eM.reason);
  r('game.money = 5e10;');
  r('game.day.down = {}; Systems.fail("stands", "breakdown", 14, game.clock);');
  check(j('TechService.expressCheck("stands")').ok === false, 'a failure that ends in a few minutes is not worth it');
  // the failure card text of ui/news is in the lang check; here the data it reads
  const f = j('Systems.failure("stands")');
  check(f && 'short' in f && 'express' in f, 'Systems.failure carries short and express');
}

// ── 6. the service's money ──
{
  const ctx = airport(51, 'medium', LV2);
  const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
  const pm = j('countryDef().price'), L = j('SERVICE_LEVELS');
  const c1 = j('TechService.check(1)'), c3 = j('TechService.check(3)');
  check(c1.ok && c1.price === Math.round(L[1].price * pm) && c3.price === Math.round((L[1].price + L[2].price + L[3].price) * pm), 'prices add up level by level', [c1.price, c3.price]);
  const m0 = j('Finance.monthly().total');
  r('Actions.setService(2)');
  check(j('TechService.level()') === 2 && j('Finance.monthly().service') === j('TechService.monthlyAt(2)') && j('Finance.monthly().total') > m0, 'level 2: its crew and parts are in the monthly costs', j('Finance.monthly().service'));
  const jobs = j('TechService.jobs(2)'), need = Math.max(2, Math.ceil(8 * L[2].perSystem));
  check(jobs === need, 'the crew grows with the systems it looks after (' + jobs + ' jobs for 8 systems)');
  check(j('TechService.monthlyAt(3)') > j('TechService.monthlyAt(2)') && j('TechService.monthlyAt(2)') > j('TechService.monthlyAt(1)'), 'a higher level costs more a month');
  const before = j('game.money'), down = j('TechService.check(1)');
  check(down.ok && down.refund > 0 && down.cost < 0, 'a lower level gives back part of the price', down.refund);
  r('Actions.setService(1)');
  check(j('game.money') > before && j('TechService.level()') === 1, 'going down is paid back');
  r('Actions.setService(0)');
  check(j('TechService.monthly()') === 0, 'closed: no cost');
  r('game.rank = 2;');
  check(j('TechService.check(1)').reason === 'Locked: rank 3', 'locked below rank 3');
  r('game.rank = 5; game.money = 1000;');
  check(j('TechService.check(1)').reason === 'Not enough money' && /short/.test(j('Lacks.text(TechService.check(1))')), 'a poor airport is told the price and what is short', j('Lacks.text(TechService.check(1))'));
  const e1 = airport(52, 'medium', {});
  check(e1.run('TechService.check(1).reason') === 'No system to look after yet', 'no system, no service');
  // the night spends the month's wages and parts
  const n = airport(53, 'medium', LV2);
  n.run('Actions.setService(2); game.money = 5e10;');
  const pay = JSON.parse(n.run('JSON.stringify((() => { const m = Finance.monthly().service, e = Finance.closeMonth(); return { m, out: e.out.service }; })())'));
  check(pay.m > 0 && pay.out === pay.m, 'the month\'s books carry the technical service', pay);
}

// ── 7. an old save, a save and a load ──
{
  const ctx = airport(61, 'medium', LV2);
  const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
  r('Actions.setService(2); game.service.saved = 77; game.service.log.push({ m: 1, n: 2, min: 90 });');
  const old = JSON.parse(r('JSON.stringify(game)'));
  const again = JSON.stringify(old);
  r('setGame(JSON.parse(' + JSON.stringify(again) + '))');
  check(j('TechService.level()') === 2 && j('game.service.saved') === 77 && j('game.service.log.length') === 1, 'a save with the service loads back as it was');
  delete old.service;
  r('setGame(JSON.parse(' + JSON.stringify(JSON.stringify(old)) + '))');
  check(j('TechService.level()') === 0 && j('Array.isArray(game.service.log)') && j('TechService.history().n') === 0, 'an old save without the service loads as level 0, no failures logged');
  r('Systems.fail("checkin", "breakdown", 0, game.clock); Systems.night(); Month.update(0.0001);');
  check(j('game.service.log.length') >= 1, 'and keeps working: the failure is logged at the night');
  // a down object of an old save has no `short`
  r('game.day.down.stands = { why: "breakdown", from: 0, until: game.clock + 30, by: null }');
  check(j('Systems.failure("stands").short') === 0 && j('Systems.remedies("stands").length') >= 1, 'a failure of an old save (no `short`) reads fine');
}

// ── 8. the Advice entry ──
{
  const ctx = airport(71, 'medium', LV3);
  const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
  const has = () => j('Advice.candidates().some((c) => c.id.indexOf("service:") === 0)');
  check(!has(), 'no failures seen yet: no advice');
  r('for (let i = 0; i < 6; i++) game.service.log.push({ m: i, n: 3, min: 150 });');
  check(j('TechService.forecast(0).fails') >= j('SERVICE_ADVICE_FAILS'), 'the expectation of this airport is above the advice\'s limit', j('TechService.forecast(0).fails'));
  check(has(), 'frequent failures and no service: the Technical service is advised');
  const rec = j('Advice.candidates().find((c) => c.id.indexOf("service:") === 0)');
  check(rec.kind === 'fix' && rec.act.type === 'ops' && rec.price > 0 && /breakdowns/.test(rec.why), 'its text, price and button', rec);
  check(j('Advice.top(3).some((c) => c.subject === "service")') || j('Advice.top(3).length') === 3, 'it can reach the top of the screen');
  r('game.money = 1000;');
  check(!has(), 'too poor for it even in a few months: not advised');
  r('game.money = 5e10; game.service.level = 3;');
  check(!has(), 'the top level: nothing more to advise');
  r('game.service.level = 0; game.rank = 2;');
  check(!has(), 'before rank 3: not advised');
  r('Ranks.opens(3)');
  check(j('Ranks.opens(3).some((o) => o.id === "service")'), 'rank 3 names the technical service among what it opens');
}

// ── 9. the bot plays ──
if (args.includes('--play')) {
  console.log('-- the bot plays se.capital to rank 5 (several minutes)');
  const bot = require('./bot.js');
  const run = (noSvc) => {
    let tot = null;
    const res = bot.play({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', profile: 'sensible', months: 200, until: 5, limit: 900, json: true,
      init: noSvc ? 'TechService.setLevel = () => ({ ok: false, reason: "off" });' : '',
      onEnd: (ctx) => { tot = JSON.parse(ctx.run('JSON.stringify({ lv: TechService.level(), saved: game.service.saved, ex: game.service.express, systems: Systems.list().map((k) => game.systems[k].fails) })')); } });
    return { res, tot };
  };
  const a = run(true), b = run(false);
  const f = (x) => x.tot.systems.reduce((s, v) => s + v, 0);
  check(b.tot.lv >= 1, 'the bot bought the service (level ' + b.tot.lv + ')');
  check(f(b) < f(a), 'fewer failures with the service than without: ' + f(b) + ' vs ' + f(a) + ' in the whole game');
  console.log('   rank 5 at ' + (a.res.ranks[5] ? (a.res.ranks[5].real / 3600).toFixed(2) : '-') + ' h without, ' + (b.res.ranks[5] ? (b.res.ranks[5].real / 3600).toFixed(2) : '-') + ' h with');
}

console.log(fails.length ? '\n' + fails.length + ' FAILED:\n  ' + fails.join('\n  ') : '\nall ok');
process.exit(fails.length ? 1 : 0);

// ── the investigation: one bot game, the failures counted by rank ──
function measure() {
  const bot = require('./bot.js');
  const i = args.indexOf('--measure');
  const [country, site, seed, difficulty] = [args[i + 1] || 'se', args[i + 2] || 'capital', +(args[i + 3] || 1), args[i + 4] || 'medium'];
  const MASS = 3;
  // --integrate: the owner's son's airport — at rank LEVEL_RANK[3] every service goes integrated at once (paid by a gift, so the bot's money is as it was)
  const INTEGRATE = `GameEvents.on('rank', (e) => { if (e.rank < LEVEL_RANK[3] || e.from >= LEVEL_RANK[3]) return;
      for (const k of Systems.ids()) { const c = Systems.check(k, 3, 'retrain'); if (c.cost > 0) game.money += c.cost; Systems.setLevel(k, 3, 'retrain'); } });`;
  // (round 7 · Л) an outage is every systemDown of one moment (a breakdown with the integrated ones it takes, a power cut, a cyber attack): how many
  // services it stops at once, how long, and the tray tasks that come while MASS or more services are down
  const hooks = `
    globalThis.FM = { downs: [], trayFail: {}, tray: {}, mins: {}, outs: [], trayMass: {} };
    GameEvents.on('systemDown', (e) => {
      FM.downs.push({ m: game.month, rank: game.rank, dom: e.dom, why: e.why, min: Math.round(e.until - game.clock), lv: Systems.level(e.dom), linked: (e.linked || []).length, sv: TechService.level() });
      const o = FM.outs[FM.outs.length - 1];
      if (o && o.m === game.month && o.t === game.clock) { o.n++; o.min = Math.max(o.min, Math.round(e.until - game.clock)); if (o.why === 'linked') o.why = e.why; }
      else FM.outs.push({ m: game.month, t: game.clock, rank: game.rank, why: e.why, n: 1, min: Math.round(e.until - game.clock), integ: Systems.list().filter((k) => Systems.level(k) >= 3).length,
        bk: typeof Redundancy !== 'undefined' && Redundancy.on() ? 1 : 0 });
    });
    GameEvents.on('taskNew', (e) => { const k = game.rank, dom = TASK_DOMAIN[e.task.kind]; FM.tray[k] = (FM.tray[k] || 0) + 1; if (dom && Systems.level(dom) >= 2 && Systems.down(dom)) FM.trayFail[k] = (FM.trayFail[k] || 0) + 1;
      if (dom && Systems.level(dom) >= 2 && Systems.down(dom) && Systems.list().filter((x) => Systems.down(x)).length >= ${MASS}) FM.trayMass[k] = (FM.trayMass[k] || 0) + 1; });
    ${args.includes('--no-failures') ? 'Systems.fail = () => false;' : ''}
    ${args.includes('--no-service') ? 'TechService.setLevel = () => ({ ok: false, reason: "off" });' : ''}
    ${args.includes('--no-backup') ? 'if (typeof Redundancy !== "undefined") Redundancy.set = () => ({ ok: false, reason: "off" });' : ''}
    ${args.includes('--integrate') ? INTEGRATE : ''}`;
  const months = [];
  let FM = null;
  const res = bot.play({ country, site, seed, difficulty, profile: 'sensible', months: 200, until: 6, limit: 1500, json: true, init: hooks,
    onMonth: (ctx, line) => months.push({ m: line.m, rank: line.rank, lost: line.lost, money: line.money, perMin: line.perMin, duty: line.duty, systems: +ctx.run('Systems.list().length'), integ: +ctx.run('Systems.list().filter((k) => Systems.level(k) >= 3).length'), sv: +ctx.run('TechService.level()'),
      bk: +ctx.run('typeof Redundancy !== "undefined" && Redundancy.on() ? 1 : 0') }),
    onEnd: (ctx) => { FM = JSON.parse(ctx.run('JSON.stringify(FM)')); } });
  console.log('game ' + country + '.' + site + ' seed ' + seed + ' ' + difficulty + ': ' + res.end + ', rank 6 at ' + (res.ranks[6] ? (res.ranks[6].real / 3600).toFixed(2) + ' h' : '-'));
  console.log('rank  months  systems  fails/month  (breakdown, update, power)  mean min  tasks to tray by failure / all tasks  service level at the end of the rank');
  for (let k = 3; k <= 6; k++) {
    const ms = months.filter((x) => x.rank === k), d = FM.downs.filter((x) => x.rank === k && x.why !== 'linked');
    if (!ms.length) continue;
    const by = (w) => d.filter((x) => x.why === w).length, mean = d.filter((x) => x.why !== 'power').reduce((s, x) => s + x.min, 0) / Math.max(1, d.filter((x) => x.why !== 'power').length);
    console.log(String(k).padEnd(5) + String(ms.length).padEnd(8) + String((ms.reduce((s, x) => s + x.systems, 0) / ms.length).toFixed(1)).padEnd(9) + String((d.length / ms.length).toFixed(2)).padEnd(13) +
      ('(' + (by('breakdown') / ms.length).toFixed(2) + ', ' + (by('update') / ms.length).toFixed(2) + ', ' + (by('power') / ms.length).toFixed(2) + ')').padEnd(28) + String(mean.toFixed(0)).padEnd(10) +
      ((FM.trayFail[k] || 0) + ' / ' + (FM.tray[k] || 0)).padEnd(38) + ms[ms.length - 1].sv);
  }
  const byDom = {};
  for (const x of FM.downs) if (x.why !== 'linked' && x.rank >= 4 && x.rank <= 5) { byDom[x.dom] = byDom[x.dom] || { n: 0, min: 0 }; byDom[x.dom].n++; byDom[x.dom].min += x.min; }
  console.log('ranks 4-5 by system: ' + Object.keys(byDom).map((k) => k + ' ' + byDom[k].n + ' (' + Math.round(byDom[k].min / byDom[k].n) + ' min)').join(', '));
  console.log('lost flights a day (diverted + cancelled): ' + [3, 4, 5, 6].map((k) => { const ms = months.filter((x) => x.rank === k); return k + ': ' + (ms.length ? (ms.reduce((s, x) => s + x.lost, 0) / ms.length).toFixed(1) : '-'); }).join(', '));
  // (round 7 · Л) the outages that stop MASS or more services at once: how often, how many, how long, the tasks they throw at the tray
  console.log('rank  months  integrated  backup  outages/month  of them ' + MASS + '+ at once/month  services stopped (mean, max)  mean min  tasks while ' + MASS + '+ down / all');
  const sum = {};
  for (let k = 3; k <= 6; k++) {
    const ms = months.filter((x) => x.rank === k), o = FM.outs.filter((x) => x.rank === k), big = o.filter((x) => x.n >= MASS);
    if (!ms.length) continue;
    const r = { months: ms.length, integ: ms.reduce((s, x) => s + x.integ, 0) / ms.length, bk: ms[ms.length - 1].bk, outs: o.length / ms.length, mass: big.length / ms.length,
      n: big.length ? big.reduce((s, x) => s + x.n, 0) / big.length : 0, max: o.reduce((m, x) => Math.max(m, x.n), 0), min: big.length ? big.reduce((s, x) => s + x.min, 0) / big.length : 0,
      trayMass: FM.trayMass[k] || 0, tray: FM.tray[k] || 0, why: big.reduce((a, x) => { a[x.why] = (a[x.why] || 0) + 1; return a; }, {}) };
    sum[k] = r;
    console.log(String(k).padEnd(6) + String(r.months).padEnd(8) + r.integ.toFixed(1).padEnd(12) + String(r.bk).padEnd(8) + r.outs.toFixed(2).padEnd(15) + r.mass.toFixed(2).padEnd(26) +
      (r.n.toFixed(1) + ', ' + r.max).padEnd(29) + r.min.toFixed(0).padEnd(10) + r.trayMass + ' / ' + r.tray + '  ' + JSON.stringify(r.why));
  }
  console.log('MEASURE ' + JSON.stringify({ game: country + '.' + site + '.' + seed + '.' + difficulty, r6: res.ranks[6] ? res.ranks[6].real / 3600 : null, end: res.end, ranks: sum,
    fails45: (() => { const ms = months.filter((x) => x.rank === 4 || x.rank === 5), d = FM.downs.filter((x) => (x.rank === 4 || x.rank === 5) && x.why !== 'linked'); return ms.length ? d.length / ms.length : null; })(),
    stopped45: (() => { const ms = months.filter((x) => x.rank === 4 || x.rank === 5), d = FM.downs.filter((x) => x.rank === 4 || x.rank === 5); return ms.length ? d.length / ms.length : null; })() }));
}
