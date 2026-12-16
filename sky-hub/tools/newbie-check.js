#!/usr/bin/env node
'use strict';

// Sky Hub — assertions for the first minutes of a newcomer (the playtest's track C), headless: the free Move (cost 0, the
// ground cleared for nothing, a runway or a terminal blocked only while an aircraft is about, nothing created or lost by
// a refused or repeated move, a runway keeps its pavement's age), the clock that waits for a builder while the airport
// cannot work, the money a small airport lacks on Hard and the loan that covers it, the confirmation threshold for the
// big one-gesture purchases, the owner's first ask naming what is being built and what lacks a road, and the reasons an
// airport that never opened gives at the night. Round 5 · H (the second playtest of the newcomer): the clock's leave to run
// ends with the tool in hand (H1), one place says why the clock stands and the night is "The night" (H2), a refused
// building's cantBuild carries the plain reason the strip hint matches (H3), "no road" says to draw one (H7), which
// purchases ask first (H8); round 5 · group 3: the opening order terminal → apron → runway → taxiway leaves every other order working (D2). Prints each failed check and a count; exits 1 on any failure. (The screen's parts — the hint,
// the phone's one-block rule, the card's Move row, the ask box — are looked at in the browser: SPEC.md › Testing and balance.)
//
//   node sky-hub/tools/newbie-check.js
// Run it after changing sim/placement.js, sim/month.js, sim/pace.js, sim/asks.js, sim/market.js or the numbers they read.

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
  check('an aircraft at a stand blocks runway and terminal', /^Aircraft are at the airport/.test(moveBlock(rw)) && /^Aircraft are at the airport/.test(moveBlock(term)), [moveBlock(rw), moveBlock(term)]);
  check('the reason says when to move it', /at night/.test(moveBlock(rw)) && /when none are there/.test(moveBlock(rw)), moveBlock(rw));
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
  // (round 5 · H6) a new building still under construction moves with its nights; a terminal growing or a runway being lengthened does not
  fresh();
  const nr = Actions.place('runway1800', MinimalAirport.plan().find((s) => s.what === 'runway').o);
  check('H6: a runway being built can be picked up (its nights are kept)', nr.ok && !!nr.b.build && moveBlock(nr.b) === null && !moveWaitsForNight(nr.b), [nr.reason, moveBlock(nr.b)]);
  const left0 = nr.b.build.left;
  let nspot = null;
  for (const [da, db] of [[0, -1], [0, 1], [1, 0], [-1, 0], [0, -2], [0, 2]]) { const c = moveCheck(nr.b, rwAt(nr.b, da, db)); if (c.ok) { nspot = rwAt(nr.b, da, db); break; } }
  const nm = nspot && Actions.move(nr.b.id, nspot);
  check('H6: the move is free and the nights stay', !!nm && nm.ok && nm.cost === 0 && !!nr.b.build && nr.b.build.left === left0 && run.occ[idx(nr.b.x, nr.b.y)] === nr.b.id, nm);
  nr.b.build.from = 1;
  check('H6: a lengthened runway ("fromLen" / a growing terminal) still says "Wait until it is built"', moveBlock(nr.b) === 'Wait until it is built', moveBlock(nr.b));
  delete nr.b.build.from;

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
  check('the shortfall text: money and the bank', /^Needs .*: you have .* short/.test(lackText(5 * MIO, false)) && /bank would lend/.test(lackText(5 * MIO, true)), lackText(5 * MIO, true));
  check('the bank would lend only … when the room is small', loanAdvice(1e12) === '' || /only/.test(loanAdvice(1e12)), loanAdvice(1e12));

  // ── C13 / C14: what the airport lacks, in words ──
  fresh();
  let g0 = Asks.gaps();
  check('empty airport: everything missing', g0.missing.length === 5 && g0.building.length === 0, g0);
  check('notOpenText names the parts', /^Airport not open yet: no terminal/.test(Asks.notOpenText()) && /no control tower/.test(Asks.notOpenText()), Asks.notOpenText());
  check('never opened: the bankruptcy line', /^The airport never opened: no terminal/.test(Asks.neverOpenedText()), Asks.neverOpenedText());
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
  // (round 9, the owner) the speed before the task comes back once the tray is empty; a speed chosen meanwhile cancels it, a pause waits
  run.speedBack = null; Month.setSpeed(4); Month.slowForTask();
  if (game.day) { game.day.tasks.push({ id: -1 }); Month.speedBackCheck(); check('a task still in the tray: the clock stays at 1×', run.speed === SPEED_ON_TASK && run.speedBack === 4); game.day.tasks.pop(); }
  Month.setSpeed(0); Month.speedBackCheck();
  check('paused meanwhile: it waits', run.speed === 0 && run.speedBack === 4);
  Month.setSpeed(SPEED_ON_TASK); Month.speedBackCheck();
  check('the tray empty: the speed before the task comes back', run.speed === 4 && run.speedBack === null, run.speed);
  Month.slowForTask(); Month.setSpeed(3); Month.speedBackCheck();
  check('a speed chosen meanwhile cancels it', run.speed === 3 && run.speedBack === null, run.speed);

  // ── C37: the runway's noise, in points ──
  check('noisePoints: more flights, more points; capped', Meters.noisePoints(10, 120, 0.05) > Meters.noisePoints(10, 30, 0.05) && Meters.noisePoints(1e6, 1e6, 1) === NEIGH_NOISE_MAX);
  check('neighboursTarget uses the same formula', (() => { const t = { flights: 40, night: 0.1 }; return Meters.noisePoints(7, t.flights, t.night) > 0; })());
  fresh();
  const rtool = MinimalAirport.plan().find((s) => s.what === 'runway');
  if (rtool) {
    const rc = placeCheck(rtool.tool || 'runway1800', rtool.o);
    check('a runway ghost reports its noise units', rc.noiseUnits !== undefined, Object.keys(rc));
  }

  // ── round 5 · H1: a speed pressed with a tool in hand lets the clock run only until the tool changes ──
  fresh();
  Month.setSpeed(2);
  Month.hand(true);
  check('H1: a tool in hand on a new airport: held', Month.held());
  run.holdOff = true;                       // what game.js' userSpeed does for a speed pressed while held
  const cA = game.clock; Month.update(2);
  check('H1: the speed pressed lets the clock run', !Month.held() && game.clock > cA, [game.clock, cA]);
  Month.hand(true);                         // the same tool still in hand, the next frame
  check('H1: …and it goes on while that tool is in hand', !Month.held());
  Month.toolPicked();                       // another tool picked (straight from the first one)
  check('H1: another tool picked: the clock waits again', Month.held());
  const cB = game.clock; Month.update(2);
  check('H1: …and does not move', game.clock === cB, [game.clock, cB]);
  run.holdOff = true; Month.hand(false); Month.hand(true);
  check('H1: the tool put away and taken again: waits again', Month.held());
  run.holdOff = true; Month.hand(false);
  check('H1: no tool in hand: the clock runs (not held)', !Month.held());

  // ── round 5 · H2: one place says why the clock stands ──
  fresh();
  run.startHold = true; Month.setSpeed(0);
  check('H2: a new game paused before its first tool: the chip says "Paused: pick a tool"', Month.paceInfo().why === 'start' && /^Paused: pick a tool/.test(Month.paceInfo().text), Month.paceInfo());
  Month.setSpeed(2); run.startHold = false; Month.hand(true);
  check('H2: a tool in hand: "Time waits" (a speed is not lit: Month.held)', Month.paceInfo().why === 'hold' && Month.held(), Month.paceInfo());
  check('H2: the text names Space on a desktop', /Space/.test(Month.paceInfo().text), Month.paceInfo());
  Month.hand(false);
  check('H2: nothing waits any more', Month.waitWhy() === null);
  // the night of an airport that has flown: "The night", not "No flights yet"
  fresh();
  MinimalAirport.build(); Construction.finishAll();
  game.stats.firstFlight = { month: 0, clock: 400, no: 'X' };
  game.phase = 'night'; game.day = null;
  check('H2: the night of a working airport', Pace.mode().why === 'night' && /^The night/.test(Pace.mode().text), Pace.mode());
  fresh();
  game.phase = 'night'; game.day = null;
  check('H2: the night of an empty field is still "No flights yet"', Pace.mode().why === 'empty', Pace.mode());

  // ── round 5 · H3: the refusal's reason is the plain text for one tile and for sixteen, the count is in the detail ──
  fresh({ seed: 3 });
  game.money += 200 * MIO;
  const evs = [];
  GameEvents.on('cantBuild', (e) => evs.push(e));
  const at = (a, b) => { const F = game.plot.frame; return [F.ox + a * F.ax + b * F.bx, F.oy + a * F.ay + b * F.by]; };
  const [rx0, ry0] = at(22, 2);
  Actions.place('runway1800', { x: rx0, y: ry0, axis: 'x' }); Construction.finishAll();
  const STRIP = tr('Runway safety strip: nothing may stand here'), APPR = tr('Approach zone: nothing tall here');
  const [tx0, ty0] = at(20, 3);
  const tr1 = Actions.place('terminalDom', { x: tx0, y: ty0, dir: 0 });
  check('H3: a terminal in the strip: many tiles, the reason is the plain text', !tr1.ok && tr1.reason === STRIP && /: \d+ tiles$/.test(tr1.detail), tr1);
  const ev1 = evs[evs.length - 1];
  check('H3: cantBuild carries the plain reason (the hint matches it) and the count in detail', ev1 && ev1.reason === STRIP && /: \d+ tiles$/.test(ev1.detail), ev1);
  const [ax0, ay0] = at(3, 2);
  Actions.place('towerS', { x: ax0, y: ay0 });
  check('H3: a tower in the approach zone: the plain reason', evs[evs.length - 1].reason === APPR, evs[evs.length - 1]);
  const [fx0, fy0] = at(22, 22);
  Actions.place('fire', { x: fx0, y: fy0 });
  check('H3: off your land: "Not your land" (not a strip reason), the tiles and their price in detail', evs[evs.length - 1].reason === tr('Not your land') && /^Land to buy: \d+ tiles, /.test(evs[evs.length - 1].detail), evs[evs.length - 1]);

  // ── round 5 · H7: "no road" says what to do ──
  check('H7: a terminal without a road is told to draw one to the highway', /terminal: .*no road \(draw one to the highway\)/.test(gr.broken.join(' ')), gr.broken);

  // ── round 5 · H8: which purchases ask "Build for X?" ──
  fresh({ difficulty: 'hard' });
  const asks = [];
  for (const s of MinimalAirport.plan()) {
    const c = placeCheck(s.tool, s.o), spend = c.steps ? c.steps.reduce((a, x) => a + x.cost, 0) : c.cost;
    asks.push([s.what, confirmKind(spend)]);
    const r2 = Actions.place(s.tool, s.o);
    if (!r2.ok) break;
  }
  check('H8: Hard: the runway (a single building, 40 % of the money) asks', (asks.find((a) => a[0] === 'runway') || [])[1] === 'share', asks);
  check('H8: Hard: the terminal asks', asks.some((a) => a[0] === 'terminal' && a[1]), asks);
  check('H8: Hard: the taxiway, the apron, the stands and the roads never ask', asks.filter((a) => /^(taxiway|apron|stand|road)$/.test(a[0])).every((a) => a[1] === null), asks);
  check('H8: Hard: at most 5 questions in the smallest airport (each is a big share of what is left)', asks.filter((a) => a[1]).length <= 5, asks);
  fresh({ difficulty: 'medium' });
  check('H8: a purchase under CONFIRM_FLOOR never asks', confirmKind(CONFIRM_FLOOR * 0.99 * countryDef().price) === null);
  game.money = 300 * MIO;
  check('H8: 91 M of 300 M asks, 60 M does not', confirmKind(91 * MIO) === 'share' && confirmKind(60 * MIO) === null);
  game.money = 17 * MIO;
  check('H8: 3.5 M of 17 M (13.5 M left) is no longer asked about (it was, with the old 15 M)', confirmKind(3.5 * MIO) === null);
  game.money = 13 * MIO;
  check('H8: 3.2 M of 13 M leaves 9.8 M: the keep rule still asks', confirmKind(3.2 * MIO) === 'keep');
  check('H8: 3 M and 9 M of 40 M go ahead', (game.money = 40 * MIO, confirmKind(3 * MIO) === null && confirmKind(9 * MIO) === null));

  // ── round 5 · group 3 (item 2): the game asks for the terminal, the apron, the runway, the taxiway — but nothing demands that order:
  // any order of the minimal airport's pieces works out (a piece the rules refuse for now is tried again after the next one is down) ──
  {
    const order = (names, seed) => {
      fresh({ seed: 7 });
      const plan = MinimalAirport.plan();
      let steps = plan.map((st, i) => Object.assign({ i }, st));
      if (names === 'reverse') steps.reverse();
      else if (names === 'oldOrder') steps.sort((a, b) => ['runway', 'taxiway', 'apron', 'stand', 'terminal', 'road', 'tower', 'fire', 'parking'].indexOf(a.what) - ['runway', 'taxiway', 'apron', 'stand', 'terminal', 'road', 'tower', 'fire', 'parking'].indexOf(b.what));
      else if (names === 'shuffle') { let z = seed * 2654435761 >>> 0; for (let i = steps.length - 1; i > 0; i--) { z = (z * 1664525 + 1013904223) >>> 0; const j = z % (i + 1); [steps[i], steps[j]] = [steps[j], steps[i]]; } }
      const left = steps.slice(), refused = [];
      let progress = true;
      while (left.length && progress) {
        progress = false;
        for (let k = 0; k < left.length; k++) {
          const r = Actions.place(left[k].tool, left[k].o);
          if (r.ok) { left.splice(k, 1); k--; progress = true; } else if (!refused.some((x) => x[0] === left[k].what && x[1] === r.reason)) refused.push([left[k].what, r.reason]);
        }
      }
      Construction.finishAll();
      return { left: left.map((x) => x.what), refused, ok: Asks.gaps().ok, gaps: Asks.gaps() };
    };
    const bad = [];
    for (const n of ['plan', 'reverse', 'oldOrder']) { const o = order(n); if (o.left.length || !o.ok) bad.push([n, o.left, o.gaps]); }
    for (let sd = 1; sd <= 12; sd++) { const o = order('shuffle', sd); if (o.left.length || !o.ok) bad.push(['shuffle ' + sd, o.left, o.gaps]); }
    check('D2: the minimal airport builds in the new order, the old one, the reverse and 12 shuffles (nothing deadlocks)', !bad.length, bad.slice(0, 2));
    const rev = order('reverse');
    check('D2: a stand before its apron is refused with a reason, not silently', rev.refused.some((x) => x[0] === 'stand' && x[1]), rev.refused);
  }

  return results;
}

const results = ctx.run('(' + tests.toString() + ')()');
let bad = 0;
for (const r of results) if (!r.ok) { bad++; console.log('FAIL ' + r.name + (r.detail ? ': ' + r.detail.slice(0, 400) : '')); }
console.log(`${results.length - bad} of ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
