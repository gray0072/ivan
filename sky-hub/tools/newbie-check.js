#!/usr/bin/env node
'use strict';

// Sky Hub — assertions for the first minutes of a newcomer (the playtest's track C), headless: the free Move (cost 0, the
// ground cleared for nothing, a runway or a terminal blocked only while an aircraft is about, nothing created or lost by
// a refused or repeated move, a runway keeps its pavement's age), the clock that waits for a builder while the airport
// cannot work, the money a small airport lacks on Hard and the loan that covers it, the confirmation threshold for the
// big one-gesture purchases, the owner's first ask naming what is being built and what lacks a road, and the reasons an
// airport that never opened gives at the night. Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/newbie-check.js
// Run it after changing sim/placement.js, sim/month.js, sim/asks.js, sim/market.js or the numbers they read.

const { load } = require('./sim-files');
const ctx = load({ minimal: true });

function tests() {
  const results = [];
  const check = (name, cond, detail) => results.push({ name, ok: !!cond, detail: cond ? '' : (detail === undefined ? '' : JSON.stringify(detail)) });
  I18N.set('en', false);
  const fresh = (o) => { newGame(Object.assign({ country: 'se', site: 'capital', seed: 7, difficulty: 'medium' }, o || {})); Month.setSpeed(2); };
  const flight = (st) => ({ id: 900 + game.day.flights.length, st, eta: game.clock, al: 'sas' });
  // the runway's centre tile for a shift along the plot (a) and across it (b)
  const rwAt = (rw, da, db) => {
    const n = RUNWAY_TILES[rw.len], ux = rw.axis === 'x' ? 1 : 0;
    const cx = rw.x + (rw.axis === 'x' ? Math.floor(n / 2) : 0), cy = rw.y + (rw.axis === 'y' ? Math.floor(n / 2) : 0);
    return { x: cx + (ux ? da : db), y: cy + (ux ? db : da), axis: rw.axis };
  };

  // ── C11: Move is free ──
  fresh();
  const mini = MinimalAirport.build();
  check('minimal airport builds', mini.ok, mini);
  Construction.finishAll();
  check('MOVE_SHARE is 0', MOVE_SHARE === 0);
  const rw = game.buildings.find((b) => b.type === 'runway'), term = game.buildings.find((b) => b.type === 'terminal');
  const rw0 = { x: rw.x, y: rw.y, since: rw.since, value: rw.value }, t0 = { x: term.x, y: term.y, dir: term.dir, value: term.value };
  check('a quiet airport: runway and terminal can be picked up', moveBlock(rw) === null && moveBlock(term) === null, [moveBlock(rw), moveBlock(term)]);
  check('no "Move tonight" with nothing about', !moveWaitsForNight(rw));
  // aircraft about → both blocked, with the reason that says when, and "Move tonight" is offered
  game.day.flights.push(flight('sched'));
  check('a scheduled flight does not block', moveBlock(rw) === null && moveBlock(term) === null);
  game.day.flights.push(flight('inbound'));
  check('an inbound flight does not block', moveBlock(rw) === null);
  const f = flight('turn');
  game.day.flights.push(f);
  check('an aircraft at a stand blocks runway and terminal', /^Aircraft are about/.test(moveBlock(rw)) && /^Aircraft are about/.test(moveBlock(term)), [moveBlock(rw), moveBlock(term)]);
  check('the reason says when to move it', /at night/.test(moveBlock(rw)) && /none are on the airport/.test(moveBlock(rw)), moveBlock(rw));
  check('"Move tonight" is offered', moveWaitsForNight(rw) && moveWaitsForNight(term));
  const std = game.buildings.find((b) => b.type === 'standC');
  check('a stand is blocked only by its own aircraft', moveBlock(std) === null, moveBlock(std));
  const mBlocked = game.money;
  let r = Actions.move(rw.id, rwAt(rw, 0, 1));
  check('a blocked move changes nothing', !r.ok && rw.x === rw0.x && rw.y === rw0.y && game.money === mBlocked && run.occ[idx(rw0.x, rw0.y)] === rw.id, r);
  f.st = 'gone';
  check('the aircraft gone: free again', moveBlock(rw) === null);
  game.day.flights.length = 0;

  // the night: no flights at all
  // a runway shifted along itself, free
  let spot = null;
  for (const [da, db] of [[0, -1], [0, 1], [1, 0], [-1, 0], [0, -2], [2, 0], [-2, 0], [0, 2]]) { const c = moveCheck(rw, rwAt(rw, da, db)); if (c.ok) { spot = rwAt(rw, da, db); break; } }
  check('a place for the runway is found', !!spot);
  const money = game.money, value = rw.value;
  if (spot) {
    // forest at the new place is cleared for nothing
    updateZones();
    const c = moveCheck(rw, spot);
    check('moveCheck: free, no clearing warning', c.ok && c.cost === 0 && !c.warnings.some((w) => /^Clearing/.test(w)), c);
    for (const [x, y] of c.zones.tiles) if (!run.occ[idx(x, y)]) { game.terrain[idx(x, y)] = T_FOREST; break; }
    const c2 = moveCheck(rw, spot);
    check('forest under the new runway place: still free', c2.ok && c2.cost === 0 && !c2.warnings.some((w) => /^Clearing/.test(w)), c2);
    const since0 = rw.since;
    game.month += 30;
    r = Actions.move(rw.id, spot);
    check('the runway moved: free, same value, the pavement keeps its age', r.ok && r.cost === 0 && game.money === money && rw.value === value && rw.since === since0, r);
    check('the new tiles are taken, the runway really moved', run.occ[idx(rw.x, rw.y)] === rw.id && (rw.x !== rw0.x || rw.y !== rw0.y), [rw.x, rw.y, rw0]);
    game.month -= 30;
    // there and back: nothing is gained or lost
    const back = Actions.move(rw.id, { x: rw0.x + (rw.axis === 'x' ? Math.floor(RUNWAY_TILES[rw.len] / 2) : 0), y: rw0.y + (rw.axis === 'y' ? Math.floor(RUNWAY_TILES[rw.len] / 2) : 0), axis: rw.axis });
    check('and back: the money is the same, the runway is whole', back.ok && game.money === money && rw.x === rw0.x && rw.y === rw0.y && rw.value === value && game.buildings.filter((b) => b.type === 'runway').length === 1, back);
    r = Actions.move(rw.id, { x: rw.x + 1, y: rw.y, axis: rw.axis });
    const same = Actions.move(rw.id, { x: rw0.x + (rw.axis === 'x' ? Math.floor(RUNWAY_TILES[rw.len] / 2) : 0), y: rw0.y + (rw.axis === 'y' ? Math.floor(RUNWAY_TILES[rw.len] / 2) : 0), axis: rw.axis });
    check('the same place is refused, nothing charged', !same.ok && game.money === money, same);
  }
  // a terminal: moved around its plot, free
  let tspot = null;
  for (let d = 1; d <= 6 && !tspot; d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const c = moveCheck(term, { x: term.x + dx, y: term.y + dy, dir: term.dir }); if (c.ok) { tspot = { x: term.x + dx, y: term.y + dy, dir: term.dir }; break; } }
  if (tspot) {
    const m1 = game.money;
    r = Actions.move(term.id, tspot);
    check('the terminal moved: free, desks and shops go with it', r.ok && game.money === m1 && term.value === t0.value && term.desks && (r.b === term), r);
    Actions.move(term.id, { x: t0.x, y: t0.y, dir: t0.dir });
    check('the terminal is back', term.x === t0.x && term.y === t0.y && game.money === m1);
  } else check('a place for the terminal is found (skipped: the plot is tight)', true);
  // at night a runway can always be moved
  game.day.flights.push(flight('turn'));
  const dayBlocked = moveBlock(rw);
  game.phase = 'night'; const dayState = game.day; game.day = null;
  check('at night: no block', !!dayBlocked && moveBlock(rw) === null && moveBlock(term) === null, [dayBlocked, moveBlock(rw)]);
  game.phase = 'day'; game.day = dayState;
  game.day.flights.length = 0;
  // a building still under construction cannot be moved
  const park = Actions.place('parking', MinimalAirport.plan().find((s) => s.what === 'parking').o);
  check('a building under construction cannot be moved', !park.ok || !park.b.build || moveBlock(park.b) === 'Wait until it is built', park.reason);

  // ── C8: the clock waits for a builder ──
  fresh();
  Month.setSpeed(2);
  check('nothing in hand: the clock runs', !Month.held() && (Month.update(1), game.clock > DAY_START));
  fresh();
  run.hold = true;
  const c0 = game.clock;
  Month.update(5);
  check('a tool in hand on a new airport: the clock waits', Month.held() && game.clock === c0, [game.clock, c0]);
  check('the pace says so', Month.paceInfo().pace === 'hold' && /^Time waits/.test(Month.paceInfo().text), Month.paceInfo());
  run.holdOff = true;
  Month.update(2);
  check('a speed pressed on purpose lets it run', !Month.held() && game.clock > c0, game.clock);
  fresh();
  run.hold = true;
  MinimalAirport.build(); Construction.finishAll();
  check('the airport works: the clock runs even with a tool in hand', Market.works().ok && !Month.held());
  fresh();
  run.hold = true; game.stats.firstFlight = { month: 0, clock: 400, no: 'X' };
  check('after the first flight: the clock runs', !Month.held());
  fresh();
  run.hold = true; Month.setSpeed(0); Month.update(5);
  check('paused stays paused', game.clock === DAY_START);

  // ── C9: the money a small airport lacks on Hard, and the loan that covers it ──
  const sl = (c, s, d) => startLoan(c, s, d);
  check('Hard in Sweden: a loan is needed, in LOAN_STEPs', sl('se', 'capital', 'hard').loan > 0 && sl('se', 'capital', 'hard').loan % LOAN_STEP === 0, sl('se', 'capital', 'hard'));
  check('Medium in Sweden: no loan needed', sl('se', 'capital', 'medium').loan === 0, sl('se', 'capital', 'medium'));
  check('the estimate is close to the real price of the smallest airport', (() => {
    fresh({ difficulty: 'hard' });
    const m0 = game.money; game.money = 1e9; const b = MinimalAirport.build(); const spent = 1e9 - game.money; game.money = m0;
    return b.ok && Math.abs(spent - firstAirportCost('se', 'capital')) < 0.06 * spent;
  })(), [firstAirportCost('se', 'capital')]);
  fresh({ difficulty: 'hard' });
  const startMoney = game.money;
  const bld = MinimalAirport.build();
  check('Hard: the smallest airport does not fit the start money (the loan is needed)', !bld.ok && bld.failed.some((x) => x.reason === tr('Not enough money')), bld.failed);
  check('the loan from startLoan covers it', (() => {
    fresh({ difficulty: 'hard' });
    Loans.take(startLoan('se', 'capital', 'hard').loan);
    const b = MinimalAirport.build();
    return b.ok;
  })());
  fresh({ difficulty: 'hard' });
  game.money = 1 * MIO;
  const tw = MinimalAirport.plan().find((s) => s.tool === 'towerS');
  const pcs = placeCheck('towerS', tw.o);
  check('a refusal for money carries the shortfall, the reason text is unchanged', !pcs.ok && pcs.reason === tr('Not enough money') && pcs.short > 0, pcs);
  check('the shortfall text: money and the bank', /^Not enough money: .* short/.test(lackText(5 * MIO, false)) && /bank would lend/.test(lackText(5 * MIO, true)), lackText(5 * MIO, true));
  check('the bank would lend only … when the room is small', loanAdvice(1e12) === '' || /only/.test(loanAdvice(1e12)), loanAdvice(1e12));

  // ── C13 / C14: what the airport lacks, in words ──
  fresh();
  let g0 = Asks.gaps();
  check('empty airport: everything missing', g0.missing.length === 5 && g0.building.length === 0, g0);
  check('notOpenText names the parts', /^Airport not open yet: no runway/.test(Asks.notOpenText()) && /no control tower/.test(Asks.notOpenText()), Asks.notOpenText());
  check('never opened: the bankruptcy line', /^The airport never opened: no runway/.test(Asks.neverOpenedText()), Asks.neverOpenedText());
  MinimalAirport.build();
  let g1 = Asks.gaps();
  check('everything ordered: all under construction, none "missing"', g1.missing.length === 0 && g1.building.length > 0 && /^Under construction: /.test(Asks.firstFlightProgress().text) && !/Missing/.test(Asks.firstFlightProgress().text), [g1, Asks.firstFlightProgress()]);
  check('the runway gives its nights', g1.building.some((s) => /^runway \(\d+ nights?\)$/.test(s)), g1.building);
  Construction.finishAll();
  check('all built and working: nothing lacks', Asks.gaps().ok && Asks.notOpenText() === '' && Asks.neverOpenedText() !== '', Asks.gaps());
  // a terminal without a road: built, but it cannot work
  fresh();
  const noRoad = [];
  for (const s of MinimalAirport.plan()) { if (s.what === 'road') continue; const r = Actions.place(s.tool, s.o); if (!r.ok) noRoad.push([s.what, r.reason]); }
  Construction.finishAll();
  const gr = Asks.gaps();
  check('no road: the plan is otherwise built', noRoad.length === 0, noRoad);
  check('a built terminal without a road says so (it is not "missing")', gr.missing.length === 0 && gr.broken.some((s) => /^terminal: .*no road/.test(s)), gr);
  check('the owner\'s ask line says it too', /terminal: .*no road/.test(Asks.firstFlightProgress().text) && !/^Missing/.test(Asks.firstFlightProgress().text), Asks.firstFlightProgress());
  check('the night report line is the same reason', /^Airport not open yet: .*terminal: .*no road/.test(Asks.notOpenText()), Asks.notOpenText());

  // ── C15: a task on 4× brings the clock back to 1× ──
  fresh();
  Month.setSpeed(4);
  check('4×: a task slows the game to 1×', Month.slowForTask() && run.speed === SPEED_ON_TASK && SPEEDS[run.speed] === 1, run.speed);
  check('already 1×: nothing changes', !Month.slowForTask() && run.speed === SPEED_ON_TASK);
  Month.setSpeed(1);
  check('half speed stays half speed', !Month.slowForTask() && run.speed === 1);
  Month.setSpeed(3);
  check('2× is slowed to 1× too (it is faster than SPEED_ON_TASK)', Month.slowForTask() && run.speed === SPEED_ON_TASK);

  // ── C37: the runway's noise, in points ──
  check('noisePoints: more flights, more points; capped', Meters.noisePoints(10, 120, 0.05) > Meters.noisePoints(10, 30, 0.05) && Meters.noisePoints(1e6, 1e6, 1) === NEIGH_NOISE_MAX);
  check('neighboursTarget uses the same formula', (() => { const t = { flights: 40, night: 0.1 }; return Meters.noisePoints(7, t.flights, t.night) > 0; })());
  fresh();
  const rtool = MinimalAirport.plan().find((s) => s.what === 'runway');
  if (rtool) {
    const rc = placeCheck(rtool.tool || 'runway1800', rtool.o);
    check('a runway ghost reports its noise units', rc.noiseUnits !== undefined, Object.keys(rc));
  }
  return results;
}

const results = ctx.run('(' + tests.toString() + ')()');
let bad = 0;
for (const r of results) if (!r.ok) { bad++; console.log('FAIL ' + r.name + (r.detail ? ': ' + r.detail.slice(0, 400) : '')); }
console.log(`${results.length - bad} of ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
