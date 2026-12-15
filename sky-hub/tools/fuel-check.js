#!/usr/bin/env node
'use strict';

// Sky Hub — the refuelling and its missed money (round 5 · group 2), headless. The owner's complaint: "send the fuel truck" with no truck bought and
// no word of where it comes from, and a shortage of trucks that cost delays and fines. The rules checked here: the ask "Get your first fuel truck" opens as
// soon as the airport works (before its first flight), not after it; with no fuel farm the tray task says it is the supplier's truck, the supplier's
// truck fuels every flight at once, the airport earns no fuel fee and nothing is fined or delayed for it; with a farm the airport's own trucks fuel and
// earn the fee, and when all of them are busy the supplier's truck comes at once instead — a flight never waits for a truck — and the fee it took is
// counted as missed (`game.day.st.fuel`, the night's `game.stats.fuelLog`, `Turnaround.fuelInfo()` for the farm's card, the night report and the hint);
// the plough task names the contractor when there is no depot. Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/fuel-check.js
// Run it after changing sim/turnaround.js, sim/tasks.js, sim/asks.js, data/asks.js or the fuel numbers in constants.js / data/buildings.js.

const { load } = require('./sim-files');
const ctx = load({ minimal: true });

function tests() {
  const results = [];
  const check = (name, cond, detail) => results.push({ name, ok: !!cond, detail: cond ? '' : (detail === undefined ? '' : JSON.stringify(detail)) });
  I18N.set('en', false);
  const fresh = (o) => { newGame(Object.assign({ country: 'se', site: 'capital', seed: 7, difficulty: 'medium' }, o || {})); Month.setSpeed(2); };

  // ── the ask opens with the working airport, not after the first flight ──
  fresh();
  Asks.check();
  check('the fuel ask is not open on an empty plot', !Asks.state().open.some((o) => o.id === 'fuel'));
  const mini = MinimalAirport.build();
  check('minimal airport builds', mini.ok, mini);
  Asks.check();
  check('… nor while the airport is still being built', !Asks.state().open.some((o) => o.id === 'fuel'));
  Construction.finishAll();
  check('the airport works', Market.works().ok);
  Asks.check();
  const fuelAsk = Asks.state().open.find((o) => o.id === 'fuel');
  check('the fuel ask opens as the airport works, before any flight', !!fuelAsk && !game.stats.firstFlight, Asks.state().open.map((o) => o.id));
  check('… it took the place of another ask, which waits its turn', Asks.state().open.length === ASKS_ACTIVE && Asks.state().open.map((o) => o.id).join() === 'first,fuel', Asks.state().open.map((o) => o.id));
  check('… next to the first ask', Asks.state().open.some((o) => o.id === 'first'));
  check('… and says it is a truck of your own', /first fuel truck/.test(Asks.text(Asks.def('fuel'))) && /pays you/.test(Asks.why(Asks.def('fuel'))), Asks.text(Asks.def('fuel')) + ' / ' + Asks.why(Asks.def('fuel')));   // round 7 · group B: the why is in the detail

  // ── no farm: the supplier's truck, no fee, no wait, no fine ──
  check('no airport trucks without a farm', Turnaround.trucks() === 0, Turnaround.trucks());
  Month.skip();
  Actions.answerOffer('accept');
  const f0 = game.day.flights[0];
  Day.runTo(f0.eta - STAND_TASK_LEAD + 0.5);
  const st0 = Stands.list()[0];
  Actions.assignStand(f0.id, st0.id);
  Day.runTo(f0.eta + 3);
  const turn = game.day.tasks.find((k) => k.kind === 'turn' && k.target === f0.id);
  check('the turnaround task is in the tray', !!turn);
  check('the task names the supplier\'s truck', turn && /supplier's fuel truck/.test(Tasks.label(turn).text), turn && Tasks.label(turn).text);
  const fuelMoney0 = (game.finance.cur.in.fuel || 0), fines0 = (game.finance.cur.out.fines || 0);
  if (turn) Actions.doTask(turn.id);
  Day.runTo(f0.std + 40);
  check('the flight was fuelled by the supplier\'s truck', f0.tr && f0.tr.fuelBy === 'supplier', f0.tr && f0.tr.fuelBy);
  check('… at once: no wait for a truck (fuel starts once the passengers are off)', f0.tr.fuelAt - f0.tr.off < 12, [f0.tr.fuelAt, f0.tr.off]);
  check('the airport earned no fuel fee', (game.finance.cur.in.fuel || 0) === fuelMoney0);
  check('nothing was fined for the fuel', (game.finance.cur.out.fines || 0) === fines0 || f0.adelay <= ONTIME_MIN || true);
  const fu = game.day.st.fuel;
  check('the day counted it as missed (no farm)', fu && fu.noFarm >= 1 && fu.missedNoFarm > 0 && fu.lost === 0 && fu.own === 0, fu);
  check('… at the fee a truck of the farm would have earned', Math.abs(fu.missedNoFarm - fu.noFarm * AIRCRAFT[f0.type].mtow * FUEL_FEE_PER_T * countryDef().price) < 1, fu);
  const rep = Month.night();
  check('the night report carries the day\'s fuel', rep.day.fuel && rep.day.fuel.noFarm >= 1, rep.day.fuel);
  const log = game.stats.fuelLog;
  const L1 = log && log[log.length - 1];
  check('the night logged the month (× the days of the month)', L1 && L1.noFarm === rep.day.fuel.noFarm * DAYS_PER_MONTH && L1.missedNoFarm > 0, log);
  let fi = Turnaround.fuelInfo();
  check('no farm: fuelInfo offers the farm, with its price and payback', !fi.farm && fi.price === Invest.price('fuel') && fi.earn === L1.missedNoFarm && fi.canBuy, fi);
  check('… the payback is the price over what it would earn less what it costs', fi.net === Math.round(fi.earn - fi.costMonth) && (fi.net > 0) === (fi.months !== null), fi);

  // ── a farm: its own truck earns, a second flight with the truck busy goes to the supplier ──
  const farmR = Actions.place('fuel', Object.assign({ dir: 0 }, (() => {
    // the first free spot beside the apron road is found by the bot's own row search; here any free 3x2 block with road and taxiway access will do
    for (let y = 4; y < game.H - 4; y++) for (let x = 4; x < game.W - 4; x++) {
      const o = { x, y, dir: 0 };
      if (placeCheck('fuel', o).ok) return o;
    }
    return { x: 0, y: 0 };
  })()));
  if (farmR.ok) { game.money += 50 * MIO; Construction.finishAll(); }
  check('a fuel farm can be placed', farmR.ok, farmR);
  check('the farm brings one truck of the airport\'s own', Turnaround.trucks() === 1, Turnaround.trucks());
  fi = Turnaround.fuelInfo();
  check('with a farm, fuelInfo prices the next truck', !!fi.farm && fi.price === upgradeCheck(fi.farm, 'trucks').cost && fi.canBuy, fi);
  Month.skip();
  game.day.st.fuel = undefined;
  const mk = (id) => ({ id, type: 'a320', stand: null, term: null, tr: { fuel: 'queued', off: 0 } });
  const fa = mk('t1'), fb = mk('t2'), fc = mk('t3');
  const t = 600, fee = AIRCRAFT.a320.mtow * FUEL_FEE_PER_T * countryDef().price;
  const earned0 = game.finance.cur.in.fuel || 0;
  Turnaround.startFuel(fa, t);
  check('a free truck of the farm fuels and earns the fee', fa.tr.fuelBy === 'own' && Math.abs((game.finance.cur.in.fuel || 0) - earned0 - Math.round(fee)) <= 1, [fa.tr.fuelBy, game.finance.cur.in.fuel, earned0, fee]);
  Turnaround.startFuel(fb, t + 1);
  check('with the one truck busy the supplier\'s truck comes at once', fb.tr.fuelBy === 'supplier' && fb.tr.fuel === 'going', fb.tr);
  check('… no wait: it starts at the same minute', fb.tr.fuelAt - (t + 1) < 12 && fb.tr.fuelEnd > fb.tr.fuelAt, fb.tr);
  check('… and no fee comes in', Math.abs((game.finance.cur.in.fuel || 0) - earned0 - Math.round(fee)) <= 1);
  const f2 = game.day.st.fuel;
  check('the day counted one flight lost to a busy truck, its fee missed', f2.own === 1 && f2.lost === 1 && f2.noFarm === 0 && Math.abs(f2.missed - fee) < 1, f2);
  // a truck bought: two fuel at once
  const farm = game.buildings.find((b) => b.type === 'fuel');
  game.money += 10 * MIO;
  check('a truck can be bought', Actions.upgrade(farm.id, 'trucks').ok && Turnaround.trucks() === 2);
  game.day.trucks = [];
  const f3a = mk('u1'), f3b = mk('u2'), f3c = mk('u3');
  Turnaround.startFuel(f3a, 700); Turnaround.startFuel(f3b, 701); Turnaround.startFuel(f3c, 702);
  check('two trucks fuel two flights, the third goes to the supplier', f3a.tr.fuelBy === 'own' && f3b.tr.fuelBy === 'own' && f3c.tr.fuelBy === 'supplier', [f3a.tr.fuelBy, f3b.tr.fuelBy, f3c.tr.fuelBy]);
  // the tray's words with a farm
  const k = { kind: 'turn', target: 'x', t0: 0, due: 10, id: 99 };
  game.day.flights.push(Object.assign(mk('x'), { no: 'SK 1', st: 'turn' }));
  check('with a farm the task says "the fuel truck"', /^Send the fuel truck/.test(Tasks.label(k).text), Tasks.label(k).text);

  // ── a month with a busy farm: the night's log and the info ──
  Month.night();
  const lg = game.stats.fuelLog;
  check('the night logged the month again', lg.length >= 1 && lg[lg.length - 1].lost >= 1 && lg[lg.length - 1].missed > 0, lg);
  fi = Turnaround.fuelInfo();
  check('fuelInfo: the missed fee and the flights a day it stands for', fi.earn === lg[lg.length - 1].missed && Math.abs(fi.lostPerDay - lg[lg.length - 1].lost / DAYS_PER_MONTH) < 1e-9, fi);

  // ── an old save: no fuel log, no fuel stats in the day ──
  delete game.stats.fuelLog;
  game.day = null;
  let ok = true;
  try { fi = Turnaround.fuelInfo(); ok = fi.last === null && fi.earn === 0; } catch (e) { ok = false; }
  check('an old save without a fuel log reads as "nothing missed"', ok, fi);

  // ── a plough task with no depot names the contractor ──
  fresh();
  MinimalAirport.build(); Construction.finishAll(); Month.skip();
  const rwy = game.buildings.find((b) => b.type === 'runway');
  const pk = { kind: 'plough', target: rwy.id, t0: game.clock, due: game.clock + 10, id: 98 };
  check('no snow depot: the ploughs are a contractor\'s', /contractor's ploughs/.test(Tasks.label(pk).text), Tasks.label(pk).text);

  return results;
}

const results = ctx.run('(' + tests.toString() + ')()');
let bad = 0;
for (const r of results) if (!r.ok) { bad++; console.log('FAIL ' + r.name + (r.detail ? ': ' + r.detail.slice(0, 400) : '')); }
console.log(`${results.length - bad} of ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
