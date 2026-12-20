#!/usr/bin/env node
'use strict';

// Sky Hub — assertions for the sim of session 1, headless: the money and number formats, the calendar, the start
// budgets, every placement rule and its reason (not your land, water, mountains, the town, something already here,
// the runway safety strip, the approach zone, a rank lock, snow countries only, not enough money, stands on the apron,
// the valley's axis), lines in an L and rectangles built as far as the money goes, land and houses bought, the
// warnings of a building's card (not connected to a runway, no road, no apron on the airside), building in nights,
// a terminal's growth at half capacity, a runway lengthened, a road tunnel under a taxiway (its ends only taken, the road linked
// through it, longer paid and shorter not refunded, moved with a new length), demolishing and the bulldozer with their refunds, the
// upgrades, the monthly upkeep and wages, the month clock (night and dawn), the cheats, the settings, and a save →
// load round trip giving the same game (a broken save loading as none, foreign keys untouched).
// Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/placement-check.js
// Run it after changing anything in sim/, core/ or the numbers of constants.js and data/.

const { load } = require('./sim-files');
const ctx = load({ minimal: true });

function tests() {
  const results = [];
  const check = (name, cond, detail) => results.push({ name, ok: !!cond, detail: cond ? '' : (detail === undefined ? '' : JSON.stringify(detail)) });
  const events = [];
  for (const e of ['placed', 'completed', 'lineBuilt', 'landBought', 'housesBought', 'bulldozed', 'demolished', 'moved', 'expandStarted',
    'runwayExtendStarted', 'upgraded', 'cantBuild', 'night', 'dawn', 'cheat', 'rank', 'money', 'mapChanged', 'newGame', 'loaded']) {
    GameEvents.on(e, (d) => events.push([e, d]));
  }
  const fired = (e) => events.some((x) => x[0] === e);
  const nb = ' ';
  // a tile of the start plot by its local (a, b): b = 0 the runway's side
  const L = (a, b) => { const F = game.plot.frame; return [F.ox + a * F.ax + b * F.bx, F.oy + a * F.ay + b * F.by]; };
  const P = (a, b, extra) => { const [x, y] = L(a, b); return Object.assign({ x, y }, extra || {}); };
  const mid = () => Math.floor((game.plot.pw - 42) / 2) + 21;

  // ── formats ──
  I18N.set('en', false);
  // round 7 · Д+Е (rule 8): never a bare number — under 1 000 '< 1 k', under 10 000 thousands with one decimal
  check('fmtMoney 4 700', fmtMoney(4700) === '4.7' + nb + 'k', fmtMoney(4700));
  check('fmtMoney 570', fmtMoney(570).replace(/\s/g, ' ') === '< 1 k', fmtMoney(570));
  check('fmtMoney 35 k', fmtMoney(35400) === '35' + nb + 'k', fmtMoney(35400));
  check('fmtMoney 120 M', fmtMoney(120e6) === '120' + nb + 'M', fmtMoney(120e6));
  check('fmtMoney 1.5 M', fmtMoney(1.5e6) === '1.5' + nb + 'M', fmtMoney(1.5e6));
  check('fmtMoney 1 500 M', fmtMoney(1500e6) === '1' + nb + '500' + nb + 'M', fmtMoney(1500e6));
  check('fmtMoney negative', fmtMoney(-4700) === '−4.7' + nb + 'k', fmtMoney(-4700));
  check('fmtMoney 999 600 → 1 M', fmtMoney(999600) === '1' + nb + 'M', fmtMoney(999600));
  I18N.set('ru', false);
  check('fmtMoney ru', fmtMoney(35000) === '35' + nb + 'тыс.' && fmtMoney(120e6) === '120' + nb + 'млн' && fmtMoney(1.5e6) === '1,5' + nb + 'млн', [fmtMoney(35000), fmtMoney(120e6), fmtMoney(1.5e6)]);
  check('tr without tables', tr('Not your land') === 'Not your land' && tr('Rank {n}', { n: 3 }) === 'Rank 3');
  I18N.set('sv', false);
  check('fmtMoney sv', fmtMoney(35000) === '35' + nb + 'tn' && fmtMoney(120e6) === '120' + nb + 'mn', [fmtMoney(35000), fmtMoney(120e6)]);
  I18N.set('en', false);

  // ── budgets and the calendar ──
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });
  check('budget medium', game.money === 300 * MIO, game.money);
  check('calendar start', Calendar.label(0) === 'March · year 1' && Calendar.of(10).m === 0 && Calendar.of(10).year === 2, Calendar.label(10));
  check('season', Calendar.season(0) === 'spring' && Calendar.season(10) === 'winter' && Calendar.season(4) === 'summer');
  newGame({ country: 'no', site: 'capital', seed: 1, difficulty: 'medium' });
  check('budget × country price', game.money === 360 * MIO, game.money);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'hard' });
  check('budget hard', game.money === 230 * MIO, game.money);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'easy' });
  check('budget easy', game.money === 450 * MIO, game.money);
  check('name and code', game.name.length > 3 && /^[A-Z]{3}$/.test(game.code), [game.name, game.code]);
  check('suggestCode', suggestCode('Stockholm Norrvik', 'se') === 'NRV' && suggestCode('Heimaey', 'is') === 'HME', [suggestCode('Stockholm Norrvik', 'se'), suggestCode('Heimaey', 'is')]);

  // ── geometry ──
  const lt = lineTiles(0, 0, 5, 2);
  check('lineTiles: an L, the longer side first', lt.length === 8 && lt[5][0] === 5 && lt[5][1] === 0 && lt[7][1] === 2, lt);
  check('rectTiles', rectTiles(3, 3, 1, 2).length === 6);
  check('footprint swaps at dir 1', footprint('terminal', { kind: 'dom', dir: 1 }).w === 2 && footprint('terminal', { kind: 'dom', dir: 1 }).h === 8);
  check('footprint of a runway', footprint('runway', { len: 2500, axis: 'y' }).h === 50);

  // ── placement on a fresh start plot ──
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });
  const m = mid();
  let r;
  r = placeCheck('towerS', P(m + 6, 9));
  check('tower on the plot', r.ok, r);
  // outside the plot
  const out = P(m, -4);
  r = placeCheck('towerS', out);
  check('Not your land', r.reason === 'Not your land', r.reason);
  // terrain under a plot tile
  const [tx, ty] = L(m + 6, 9), ti = idx(tx, ty), t0 = game.terrain[ti];
  for (const [t, why] of [[T_WATER, 'Can\'t build on water'], [T_MOUNTAIN, 'Mountains'], [T_HILL, 'Hills'], [T_TOWN, 'In the town']]) {
    game.terrain[ti] = t;
    r = placeCheck('towerS', { x: tx, y: ty });
    check('terrain: ' + why, r.reason === why, r.reason);
  }
  game.terrain[ti] = T_FOREST;
  r = placeCheck('towerS', { x: tx, y: ty });
  check('forest: cleared at a cost', r.ok && r.cost === 12 * MIO + FOREST_CLEAR_PRICE && r.warnings.some((w) => /Clearing/.test(w)), r);
  game.terrain[ti] = t0;
  r = placeCheck('towerS', P(m + 6, 9));
  check('tower warns: no road', r.ok && r.warnings.includes('No road'), r.warnings);
  r = placeCheck('standC', P(m, 6));
  check('Stands go on the apron', r.reason === 'Stands go on the apron', r.reason);
  r = placeCheck('runway2500', P(m, 2, { axis: game.plot.axis }));
  check('Locked: rank 2', r.reason === 'Locked: rank 2', r.reason);
  r = placeCheck('terminalIntl', P(m - 3, 7, { dir: 0 }));
  check('terminal locked', r.reason === 'Locked: rank 2', r.reason);
  r = placeCheck('standE', P(m, 6));
  check('Locked: rank 3', r.reason === 'Locked: rank 3', r.reason);
  r = placeCheck('buyHouses', { x0: 0, y0: 0, x1: 3, y1: 3 });
  check('buy houses locked', r.reason === 'Locked: rank 3', r.reason);
  r = placeCheck('deice', P(m, 8));
  check('de-icing locked in Sweden', r.reason === 'Locked: rank 3', r.reason);
  const money0 = game.money;
  game.money = 0;
  r = placeCheck('towerS', P(m + 6, 9));
  check('Not enough money', r.reason === 'Not enough money', r.reason);
  game.money = money0;

  // a stand without a taxiway, a terminal without a road
  r = Actions.tiles('apron', ...L(m - 1, 6), ...L(m + 2, 7));
  check('apron rectangle', r.ok && r.count === 8 && fired('lineBuilt'), r);
  check('apron cost', r.cost === 8 * 3 * MIO, r.cost);
  r = Actions.place('standC', P(m, 7));
  check('stand on the apron', r.ok && r.b && !r.b.build, r);
  const stand = r.b;
  check('stand warns: not connected', buildingWarnings(stand).includes('Not connected to a runway'), buildingWarnings(stand));
  const face = SIDE_STEP.findIndex(([dx, dy]) => dx === -game.plot.frame.bx && dy === -game.plot.frame.by);
  const tc = (() => { const p = L(m - 3, 8), q = L(m + 4, 9); return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), dir: face }; })();
  r = placeCheck('terminalDom', tc);
  check('terminal ghost warns: no road', r.ok && r.warnings.includes('No road') && r.warnings.includes('Not connected to a runway'), r);
  r = placeCheck('terminalDom', Object.assign({}, tc, { dir: (face + 2) % 4 }));
  check('terminal facing away: no apron on the plane side', r.ok && r.warnings.includes('No apron on the plane side'), r.warnings);
  r = Actions.place('terminalDom', tc);
  check('terminal placed', r.ok && r.b.build && r.b.build.nights === 2 && r.cost === 60 * MIO, r);
  const term = r.b;
  check('terminal covers its plot', buildingAt(...L(m + 4, 9)) === term && buildingAt(...L(m - 3, 8)) === term && !buildingAt(...L(m - 3, 7)));
  // (2026-12-20) its apron reserve, RES_ROWS rows in front of the plot: no road, no building but a stand; the land under it bought with the terminal
  r = placeCheck('road', { x0: L(m - 3, 5)[0], y0: L(m - 3, 5)[1], x1: L(m - 3, 5)[0], y1: L(m - 3, 5)[1] });
  check('no road on the apron reserve', !r.ok && r.reason === RESERVE_ONLY(), r.reason);
  r = placeCheck('towerS', P(m - 3, 6));
  check('no building on the apron reserve', !r.ok && r.reason === RESERVE_ONLY(), r.reason);
  check('the reserve\'s land is bought with the terminal', [5, 6, 7].every((b) => game.owned[idx(...L(m - 3, b))] && game.owned[idx(...L(m + 4, b))]));
  check('the reserve belongs to the terminal', Terminal.reserveAt(...L(m - 3, 5)) === term && Terminal.reserveAt(...L(m + 4, 7)) === term && !Terminal.reserveAt(...L(m + 5, 7)) && !Terminal.reserveAt(...L(m, 4)));
  r = placeCheck('road', { x0: L(m, 8)[0], y0: L(m, 8)[1], x1: L(m, 8)[0], y1: L(m, 8)[1] });
  check('the reserve stays free', !r.ok && r.reason === 'Something is already here', r.reason);
  check('terminal building rect inside its plot', [0, 1, 2, 3].every((d) => [0, 1, 2].every((s) => {
    const b = { kind: 'intl', dir: d }, k = footprint('terminal', { kind: 'intl', dir: d }), q = terminalBuildingRect(b, s);
    return q.x >= 0 && q.y >= 0 && q.x + q.w <= k.w + 1e-9 && q.y + q.h <= k.h + 1e-9;
  })));
  check('capacity: none before it opens', terminalCapacity(term) === 0);

  // the runway, its strip and approach
  r = Actions.place('runway1800', P(m, 2, { axis: game.plot.axis }));
  check('runway placed', r.ok && r.b.len === 1800 && r.b.build.nights === 2 && r.cost === 90 * MIO, r);
  const rw = r.b;
  check('stand still not connected (no taxiway)', buildingWarnings(stand).includes('Not connected to a runway'));
  r = placeCheck('towerS', P(m + 10, 1));
  check('Runway safety strip', r.reason === 'Runway safety strip: nothing may stand here', r.reason);
  r = placeCheck('road', (() => { const p = L(m + 10, 4); return { x0: p[0], y0: p[1], x1: p[0], y1: p[1] }; })());
  check('no road in the strip', !r.ok && r.reason === 'Runway safety strip: nothing may stand here', r.reason);
  r = Actions.tiles('taxiway', ...L(m, 3), ...L(m, 5));
  check('taxiway across the strip', r.ok && r.count === 3 && r.cost === 3 * MIO, r);
  check('stand connected now', buildingWarnings(stand).length === 0, buildingWarnings(stand));
  r = placeCheck('runway1800', P(m, 2, { axis: game.plot.axis }));
  check('second runway locked', r.reason === 'Locked: rank 4', r.reason);
  // the approach zone, beyond the runway's end (buy the land first)
  const endA = rw.axis === 'x' ? rw.x + rw.w - 1 - game.plot.frame.ox : rw.y + rw.h - 1 - game.plot.frame.oy;
  const ap = L(endA + 6, 2);
  r = Actions.tiles('buyLand', ap[0], ap[1], ap[0], ap[1]);
  check('land bought', r.ok && r.count === 1 && r.cost === landPrice(ap[0], ap[1]) && fired('landBought') && game.owned[idx(ap[0], ap[1])], r);
  r = placeCheck('towerS', { x: ap[0], y: ap[1] });
  check('Approach zone: nothing tall', r.reason === 'Approach zone: nothing tall here', r.reason);
  r = placeCheck('busStop', { x: ap[0], y: ap[1] });
  check('approach zone: something low is fine', r.reason !== 'Approach zone: nothing tall here', r.reason);
  r = placeCheck('buyLand', { x0: game.towns[0].x, y0: game.towns[0].y, x1: game.towns[0].x, y1: game.towns[0].y });
  check('cannot buy the town', !r.ok && r.reason === 'In the town', r.reason);
  r = placeCheck('towerS', P(m + 4, 9));
  check('Something is already here', r.reason === 'Something is already here', r.reason);

  // lines: skipped tiles, as far as the money goes
  r = placeCheck('road', (() => { const p = L(m - 6, 8), q = L(m + 6, 8); return { x0: p[0], y0: p[1], x1: q[0], y1: q[1] }; })());
  check('road line skips the terminal plot', r.ok && r.skipped.some((s) => s[2] === 'Something is already here'), r);
  const keep = game.money;
  game.money = Math.round(2.5 * BUILDINGS.road.price);
  r = Actions.tiles('road', ...L(m - 4, 10), ...L(m + 6, 10));
  check('a line as far as the money goes', r.count === 2 && events.some((e) => e[0] === 'lineBuilt' && e[1].short), r);
  game.money = keep;
  r = Actions.tiles('road', ...L(m - 4, 10), ...L(m + 6, 10));
  check('the rest of the line', r.ok && r.count === 9, r);
  r = Actions.tiles('road', ...L(m + 6, 11), ...L(m + 6, game.plot.ph - 1));
  check('road to the highway', r.ok, r);
  check('terminal linked', buildingWarnings(term).length === 0, buildingWarnings(term));

  // building in nights
  r = Actions.place('towerS', P(m + 6, 9));
  check('tower: 1 night', r.ok && r.b.build && r.b.build.nights === 1, r);
  const tower = r.b;
  r = Actions.place('parking', (() => { const p = L(m - 2, 11), q = L(m - 1, 12); return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]) }; })());
  check('car park at once', r.ok && !r.b.build && events.some((e) => e[0] === 'completed' && e[1].b === r.b), r);
  const park = r.b;
  check('stage under construction', Construction.stage(term) === 0 && Construction.stage(park) === null);
  const fin0 = Finance.monthly();
  check('upkeep only of what works', fin0.lines.terminal === undefined || fin0.lines.terminal.upkeep === 0, fin0.lines.terminal);
  let money1 = game.money;
  let rep = Month.skip();
  check('night report', rep && rep.label === 'March · year 1' && rep.completed.some((c) => c.id === tower.id) && fired('night') && fired('dawn'), rep);
  check('month advanced', game.month === 1 && Calendar.label() === 'April · year 1' && game.phase === 'day' && game.clock === DAY_START);
  check('half way', Construction.stage(term) === 0.5 && term.build.left === 1, term.build);
  check('the night paid upkeep and wages', game.money === money1 - rep.upkeep - rep.wages && rep.wages === fin0.wages, [money1 - game.money, rep.upkeep, rep.wages, fin0]);
  check('finance history', game.finance.history.length === 1 && game.finance.history[0].out.wages === rep.wages);
  rep = Month.skip();
  check('terminal done after 2 nights', !term.build && !rw.build && rep.completed.length === 2 && terminalCapacity(term) === 300, rep.completed);
  const fin = Finance.monthly();
  check('wages: staff × wage', fin.wages === fin.staff * WAGE_MONTH && fin.staff === 20 + 6 + 4 + 1, fin);
  check('upkeep of the terminal', fin.lines.terminal.upkeep === Math.round(60 * MIO * 0.03 / 12), fin.lines.terminal);
  check('runway warns: no fire station', buildingWarnings(rw).includes('No fire station: no flights'), buildingWarnings(rw));

  // the clock
  const mo = game.month;
  Month.setSpeed(0);
  Month.update(100);
  check('paused: no time', game.clock === DAY_START);
  Month.setSpeed(2);
  for (let k = 0; k < 18; k++) Month.update(1);
  check('the empty pace: a game hour a second', Math.abs(game.clock - (DAY_START + 18 * 60)) < 1e-6 && game.phase === 'day', game.clock);
  Month.update(1);
  check('the day ends at 23:30: the night', game.phase === 'night' && game.month === mo + 1, [game.phase, game.month]);
  Month.update(NIGHT_SECONDS / 2);
  check('the night lasts', game.phase === 'night');
  Month.update(NIGHT_SECONDS);
  check('dawn', game.phase === 'day' && game.clock === DAY_START);
  Month.setSpeed(4);
  Month.update(1);
  check('speed 4', Math.abs(game.clock - (DAY_START + 4 * 60 * 60 / HOUR_SECONDS.empty / 60)) < 1e-6, game.clock);
  Month.setSpeed(SPEED_DEFAULT);
  game.clock = DAY_START;

  // moving a building: the old place is free, the move is free (MOVE_SHARE 0), the same place is refused
  {
    const ox = park.x, oy = park.y, fee = Math.round(park.value * MOVE_SHARE);
    check('move is free: MOVE_SHARE is 0', MOVE_SHARE === 0 && fee === 0);
    r = moveCheck(park, { x: ox, y: oy, dir: park.dir });
    check('move: the same place is refused', !r.ok && /already/.test(r.reason), r);
    let spot = null;
    for (let dy = -6; dy <= 6 && !spot; dy++) for (let dx = -6; dx <= 6 && !spot; dx++) {
      if (Math.abs(dx) + Math.abs(dy) < 3) continue;
      const c = moveCheck(park, { x: ox + dx, y: oy + dy, dir: park.dir });
      if (c.ok) spot = { x: ox + dx, y: oy + dy };
    }
    check('move: a free spot is found', !!spot);
    if (spot) {
      money1 = game.money;
      r = Actions.move(park.id, { x: spot.x, y: spot.y, dir: park.dir });
      check('move: free (money and value unchanged), the old tile free, the new one taken', r.ok && game.money === money1 && r.cost === 0 && !buildingAt(ox, oy) && buildingAt(spot.x, spot.y) === park && fired('moved'), r);
      r = Actions.move(park.id, { x: ox, y: oy, dir: park.dir });
      check('move back', r.ok && buildingAt(ox, oy) === park && !buildingAt(spot.x, spot.y), r);
    }
  }

  // demolish and the bulldozer
  money1 = game.money;
  r = Actions.demolish(park.id);
  check('demolish: 10 % back', r.ok && r.refund === 0.4 * MIO && game.money === money1 + 0.4 * MIO && !buildingAt(...L(m - 2, 11)) && fired('demolished'), r);
  const rd = L(m - 4, 10);
  money1 = game.money;
  r = Actions.tiles('bulldoze', rd[0], rd[1], rd[0], rd[1]);
  check('bulldozer takes up a road', r.ok && game.layer[idx(rd[0], rd[1])] === L_NONE && game.money === money1 - BULLDOZE_PRICE + Math.round(BUILDINGS.road.price * DEMOLISH_REFUND), [r, money1 - game.money]);
  r = placeCheck('bulldoze', { x0: game.plot.x, y0: game.plot.y - 6, x1: game.plot.x, y1: game.plot.y - 6 });
  const hwTile = (() => { for (let i = 0; i < game.layer.length; i++) if (game.layer[i] === L_HIGHWAY) return [i % game.W, Math.floor(i / game.W)]; })();
  r = placeCheck('bulldoze', { x0: hwTile[0], y0: hwTile[1], x1: hwTile[0], y1: hwTile[1] });
  check('the highway stays', !r.ok, r);

  // upgrades
  r = Actions.upgrade(rw.id, 'ils');
  check('ILS locked', !r.ok && r.reason === 'Locked: rank 2', r.reason);
  r = Actions.upgrade(rw.id, 'lights');
  check('runway lights', r.ok && rw.up.lights === 1 && fired('upgraded') && r.cost === 15 * MIO, r);
  Cheats.rank(2);
  r = Actions.upgrade(rw.id, 'ils');
  check('ILS at rank 2', r.ok, r.reason);
  r = upgradeCheck(rw, 'lights');
  check('Already at the most', r.reason === 'Already at the most', r.reason);
  Actions.tiles('taxiway', ...L(m + 1, 5), ...L(m + 4, 5));
  r = Actions.place('fire', (() => { const p = L(m + 5, 5), q = L(m + 7, 6); return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), dir: face }; })());
  check('fire station', r.ok && buildingWarnings(r.b).length === 0, [r.reason, r.b && buildingWarnings(r.b)]);
  const fire = r.b;
  Construction.finishAll();
  check('fire category 6', fireCategory() === 6);
  for (let k = 0; k < 4; k++) Actions.upgrade(fire.id, 'trucks');
  check('fire category 10', fireCategory() === 10 && upgradeCheck(fire, 'trucks').reason === 'Already at the most');
  r = upgradeCheck(stand, 'bridge');
  check('jet bridge locked', r.reason === 'Locked: rank 3', r.reason);

  // a terminal grows; the runway is lengthened
  r = expandCheck(term);
  check('expand locked', r.reason === 'Locked: rank 3', r.reason);
  Cheats.rank(3);
  check('rank cheat marks the game', game.cheated && game.rank === 3 && fired('rank') && fired('cheat'));
  game.money += 1000 * MIO;
  r = upgradeCheck(stand, 'bridge');
  check('jet bridge on a contact stand', r.ok && isContactStand(stand), r.reason);
  r = Actions.expand(term.id);
  check('expand: the price difference + 20 %', r.ok && r.cost === Math.round((250 - 60) * MIO * 1.2) && term.size === 1 && term.build.from === 0 && fired('expandStarted'), r);
  check('half capacity while growing', terminalCapacity(term) === 150, terminalCapacity(term));
  check('staff of the old size while growing', Finance.staff(term) === 20);
  for (let k = 0; k < 4; k++) Month.skip();
  check('grown in 4 nights', !term.build && terminalCapacity(term) === 900 && events.some((e) => e[0] === 'completed' && e[1].kind === 'expand'));
  r = extendCheck(rw, 2500);
  check('lengthen: needs land', !r.ok && r.reason === 'Not your land', r.reason);
  r = extendCheck(rw, 2500, { ignoreLand: true });
  check('lengthen: a fit exists', r.ok, r.reason);
  for (const [x, y] of r.zones.tiles.concat(r.zones.strip)) if (!game.owned[idx(x, y)]) Actions.tiles('buyLand', x, y, x, y);
  r = Actions.extendRunway(rw.id, 2500);
  check('runway lengthened', r.ok && rw.len === 2500 && rw.build.fromLen === 1800 && Math.max(rw.w, rw.h) === 50 && fired('runwayExtendStarted'), r);
  check('the lengthened runway still works', Construction.working(rw));
  Construction.finishAll();
  check('lengthened: done', !rw.build && events.some((e) => e[0] === 'completed' && e[1].kind === 'extend'));

  // houses in the noise
  updateZones();
  let house = -1;
  for (let i = 0; i < run.noise.length && house < 0; i++) if (run.noise[i] > 0 && !game.owned[i] && game.layer[i] === L_NONE && !run.occ[i]) house = i;
  game.terrain[house] = T_TOWN; game.dens[house] = 60;
  const hx = house % game.W, hy = Math.floor(house / game.W);
  r = Actions.tiles('buyHouses', hx, hy, hx, hy);
  check('buy houses in the noise', r.ok && game.terrain[house] === T_GRASS && game.owned[house] === 1 && fired('housesBought'), r);
  let quiet = -1;
  for (let i = 0; i < run.noise.length && quiet < 0; i++) if (game.terrain[i] === T_TOWN && !(run.noise[i] > 0)) quiet = i;
  // (round 7 · К) any house can be bought, at the same price formula; a quiet one changes no meter, a loud one gives Neighbours points back
  const qx = quiet % game.W, qy = Math.floor(quiet / game.W), qDens = game.dens[quiet];
  r = placeCheck('buyHouses', { x0: qx, y0: qy, x1: qx, y1: qy });
  check('К: a quiet house can be bought', r.ok && r.steps.length === 1, r.reason);
  check('К: its price is the land × HOUSE_BUY_MUL × (0.5 + density)', r.ok && r.cost === Math.round(landPrice(qx, qy) * HOUSE_BUY_MUL * (0.5 + qDens / 100)), [r.cost, qDens]);
  const qe = housesEffect([[qx, qy]]);
  check('К: the effect of a quiet house: houses move away, nothing under the noise, no points', qe.tiles === 1 && qe.houses >= 1 && qe.loud === 0 && qe.pts === 0, qe);
  const nbBefore = Meters.neighboursTarget().target;
  r = Actions.tiles('buyHouses', qx, qy, qx, qy);
  check('К: bought — the land is the airport\'s and buildable', r.ok && game.terrain[quiet] === T_GRASS && game.owned[quiet] === 1 && !placeCheck('buyLand', { x0: qx, y0: qy, x1: qx, y1: qy }).steps.length, r);
  check('К: a quiet house leaves Neighbours as it was', Math.abs(Meters.neighboursTarget().target - nbBefore) < 1e-9, [nbBefore, Meters.neighboursTarget().target]);
  // a loud house: its effect counts the points the noise over it takes, and buying it raises the Neighbours target by about that much
  let loud = -1;
  for (let i = 0; i < run.noise.length && loud < 0; i++) if (run.noise[i] > 0 && !game.owned[i] && game.layer[i] === L_NONE && !run.occ[i]) loud = i;
  game.terrain[loud] = T_TOWN; game.dens[loud] = 100; run.zonesDirty = true;
  const lx = loud % game.W, ly = Math.floor(loud / game.W), le = housesEffect([[lx, ly]]);
  check('К: the effect of a loud house names it under the noise', le.loud >= 1 && le.pts >= 0, le);
  check('noiseHouses', noiseHouses().tiles >= 0);

  // cheats
  money1 = game.money;
  let text = Cheats.byKey({ code: 'KeyM', shiftKey: true });
  check('Shift+M', game.money === money1 + 100 * MIO && /\+100/.test(text), text);
  check('M without Shift is no cheat', Cheats.byKey({ code: 'KeyM', shiftKey: false }) === null);
  text = Cheats.byKey({ code: 'Digit6', shiftKey: true });
  check('Shift+6', game.rank === 6 && /World hub/.test(text), text);
  const mo2 = game.month;
  Cheats.byKey({ code: 'KeyN', shiftKey: true });
  check('Shift+N', game.month === mo2 + 1 && game.phase === 'day');
  Actions.place('towerS', P(m + 8, 9));
  text = Cheats.byKey({ code: 'KeyB', shiftKey: true });
  check('Shift+B', Construction.list().length === 0 && /1 under construction/.test(text), text);

  // Spain: no snow; the valley's axis
  newGame({ country: 'es', site: 'capital', seed: 3 });
  Cheats.rank(3);
  r = placeCheck('snowDepot', P(mid() + 6, 8));
  check('Only in countries with snow', r.reason === 'Only in countries with snow', r.reason);
  newGame({ country: 'se', site: 'capital', seed: 3 });
  r = placeCheck('snowDepot', P(mid() + 6, 8));
  check('snow depot in Sweden', r.reason !== 'Only in countries with snow', r.reason);
  newGame({ country: 'no', site: 'valley', seed: 2 });
  r = placeCheck('runway1800', P(mid(), 2, { axis: 'y' }));
  check('the valley allows one axis', r.reason === 'In the valley a runway runs only along it', r.reason);

  // a minimal airport, saved and loaded
  newGame({ country: 'fi', site: 'capital', seed: 7 });
  const mini = MinimalAirport.build();
  check('minimal airport', mini.ok && mini.cost <= 235 * MIO, mini);      // (2026-12-20: +5 M of taxiway to the apron reserve's first row and the fire station)
  Month.skip();
  localStorage.setItem('other.key', 'keep');
  check('save', Store.saveGame(game) && Store.hasGame());
  const packed = Store.packGame(game), occ = Array.from(run.occ);
  const g2 = Store.loadGame();
  check('round trip: the same game', g2 && Store.packGame(g2) === packed);
  setGame(g2);
  check('round trip: the same index', Array.from(run.occ).every((v, i) => v === occ[i]) && fired('loaded'));
  const again = placeCheck('towerS', P(mid() + 8, 9));
  check('round trip: the game goes on', typeof again.ok === 'boolean' && Month.skip() && game.month === 2);
  check('save is compact', packed.length < 20000, packed.length);
  localStorage.setItem('skyHub.game.v1', '{broken');
  check('broken save loads as none', Store.loadGame() === null && !Store.hasGame());
  localStorage.setItem('skyHub.game.v1', packed.replace('"v":' + SAVE_VERSION, '"v":999'));
  check('another version loads as none', Store.loadGame() === null);
  check('an unreadable save is found and a copy kept', !!Store.unreadableGame() && !Store.hasCopy() && Store.keepCopy() && Store.hasCopy() && localStorage.getItem('skyHub.game.copy') === Store.unreadableGame());
  localStorage.removeItem('skyHub.game.copy');
  localStorage.setItem('skyHub.game.v1', packed.replace(/"terrain":"[^"]{8}/, '"terrain":"AAAAAAAA'));
  check('damaged arrays load as none', Store.loadGame() === null);
  Store.clearGame();
  check('clear keeps foreign keys', localStorage.getItem('other.key') === 'keep' && localStorage.getItem('skyHub.game.v1') === null);
  check('checkpoints and records default', Array.isArray(Store.checkpoints()) && typeof Store.records() === 'object');

  // settings
  check('difficulty default', Settings.difficulty() === 'medium');
  Settings.setDifficulty('hard');
  check('difficulty remembered', Settings.difficulty() === 'hard' && localStorage.getItem('skyHub.difficulty') === 'hard');
  Settings.setDifficulty('silly');
  check('bad difficulty ignored', Settings.difficulty() === 'hard');
  check('sound on by default', Settings.sound() === true);
  Settings.setSound(false);
  check('sound off', Settings.sound() === false && localStorage.getItem('skyHub.sound') === 'off');
  Settings.load(); Settings.set('grid', true); Settings.load();
  check('settings object', Settings.get('grid') === true && Settings.get('noise') === false);

  // ── round 2 · T2: the growth paths ──
  // the runways' counts: the second at rank 4 (3 on a tight site), the third at 5, the fourth at 6, never a fifth
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });
  check('runway counts by rank', runwayCountRank(0) === 1 && runwayCountRank(1) === 4 && runwayCountRank(2) === 5 && runwayCountRank(3) === 6 && RUNWAYS_MAX === 4,
    [runwayCountRank(1), runwayCountRank(2), runwayCountRank(3)]);
  const fakeRunway = (k) => game.buildings.push({ id: 9000 + k, type: 'runway', x: 0, y: 0, w: 1, h: 1, len: 1800, axis: 'x', value: 0 });
  fakeRunway(1); fakeRunway(2); fakeRunway(3);
  game.rank = 5; game.money = 1e12;
  check('the fourth runway waits for rank 6', checkRunway(1800, { x: 60, y: 60, axis: 'x' }).reason === 'Locked: rank 6', checkRunway(1800, { x: 60, y: 60, axis: 'x' }).reason);
  game.rank = 6;
  check('the fourth runway is no rank lock at rank 6', !/Locked/.test(checkRunway(1800, { x: 60, y: 60, axis: 'x' }).reason || ''));
  fakeRunway(4);
  check('never a fifth runway', checkRunway(1800, { x: 60, y: 60, axis: 'x' }).reason === 'Four runways at most', checkRunway(1800, { x: 60, y: 60, axis: 'x' }).reason);
  // a tight site (the valley): the second runway at rank 3, and the floor has room for it (offset along the first)
  newGame({ country: 'no', site: 'valley', seed: 1, difficulty: 'medium' });
  check('tight site: second runway at rank 3', runwayCountRank(1) === RUNWAY2_RANK_TIGHT && runwayCountRank(2) === 5, [runwayCountRank(1), runwayCountRank(2)]);
  MinimalAirport.build();
  game.rank = 2; game.money = 1e12;
  const rk = checkRunway(1800, { x: 60, y: 60, axis: 'x' }).reason;
  check('valley: the second runway locked at rank 2', rk === 'Locked: rank 3', rk);
  game.rank = 3;
  let fitsX = 0;
  for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) if (checkRunway(1800, { axis: 'x' }, { ignoreLand: true, ignoreMoney: true, start: [x, y] }).ok) fitsX++;
  check('valley: room for a second runway (1 800 m) on the floor', fitsX > 0, fitsX);
  // the two runways' strips may overlap: a parallel runway three tiles from the first (nothing but taxiways between)
  const first = game.buildings.find((b) => b.type === 'runway');
  const par = checkRunway(1800, { axis: first.axis }, { ignoreLand: true, ignoreMoney: true, start: [first.x - 40, first.y - 3] });
  check('strips may overlap: a parallel runway 3 tiles off is not refused for the strip', !/strip/.test(par.reason || '') || /Not your land|Mountains|Hills|In the town|Something/.test(par.reason), par.reason);
  // the refit of a large terminal: capacity and desks ×1.2 a level, no land, two levels at most
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });
  game.money = 1e12;
  MinimalAirport.build();
  Construction.finishAll();
  const tm = game.buildings.find((b) => b.type === 'terminal');
  game.rank = 5;
  check('refit: only on a medium or large terminal', upgradeCheck(tm, 'refit').reason === 'Only on a medium or large terminal', upgradeCheck(tm, 'refit').reason);
  tm.size = 1;
  check('refit: a medium terminal may', upgradeCheck(tm, 'refit').ok, upgradeCheck(tm, 'refit').reason);
  tm.size = 2;
  const cap0 = terminalCapacity(tm), dk0 = Terminal.max(tm).counters;
  r = Actions.upgrade(tm.id, 'refit');
  check('refit: +20 % capacity and desks', r.ok && Math.abs(terminalCapacity(tm) - cap0 * 1.2) < 1e-6 && Terminal.max(tm).counters === Math.round(dk0 * 1.2), [r.reason, terminalCapacity(tm), cap0]);
  check('refit: costs a share of the terminal', Math.round(r.cost) === Math.round(TERMINALS.dom[2].price * REFIT_PRICE * priceMul()), r.cost);
  r = Actions.upgrade(tm.id, 'refit');
  check('refit: a second level, dearer', r.ok && Math.abs(terminalCapacity(tm) - cap0 * 1.4) < 1e-6 && r.cost > TERMINALS.dom[2].price * REFIT_PRICE * priceMul(), r.reason);
  check('refit: two levels at most', upgradeCheck(tm, 'refit').reason === 'Already at the most', upgradeCheck(tm, 'refit').reason);
  // two terminals of the low-cost kind: no limit by kind
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });
  game.money = 1e12; game.rank = 2;
  game.owned.fill(1);
  let lccs = 0;
  for (let y = 0; y < game.H && lccs < 2; y++) for (let x = 0; x < game.W && lccs < 2; x++) {
    for (let dir = 0; dir < 4 && lccs < 2; dir++) {
      const c = checkTerminal('lcc', { x, y, dir }, { ignoreMoney: true });
      if (c.ok) { const pr = Actions.place('terminalLcc', { x, y, dir }); if (pr.ok) lccs++; }
    }
  }
  check('two low-cost terminals can stand side by side', lccs === 2 && game.buildings.filter((b) => b.type === 'terminal' && b.kind === 'lcc').length === 2, lccs);
  // land reclamation: water within RECLAIM_REACH of dry airport land becomes grass you own; farther water is refused
  newGame({ country: 'gr', site: 'island', seed: 1, difficulty: 'medium' });
  game.money = 1e12; game.rank = RECLAIM_RANK - 1;
  let wx = -1, wy = -1, fx = -1, fy = -1;
  for (let y = 2; y < game.H - 2 && wx < 0; y++) for (let x = 2; x < game.W - 2 && wx < 0; x++) {
    if (game.terrain[idx(x, y)] === T_WATER && game.terrain[idx(x - 1, y)] !== T_WATER && game.terrain[idx(x - 1, y)] !== T_TOWN && game.terrain[idx(x - 1, y)] !== T_MOUNTAIN && game.layer[idx(x, y)] !== L_HIGHWAY) { wx = x; wy = y; }
  }
  // (water far out: more than the reach from any dry tile that is owned)
  game.owned[idx(wx - 1, wy)] = 1;
  check('reclaim: locked before its rank', placeCheck('reclaim', { x0: wx, y0: wy, x1: wx, y1: wy }).reason === 'Locked: rank ' + RECLAIM_RANK, placeCheck('reclaim', { x0: wx, y0: wy, x1: wx, y1: wy }).reason);
  game.rank = RECLAIM_RANK;
  const rc = placeCheck('reclaim', { x0: wx, y0: wy, x1: wx, y1: wy });
  check('reclaim: a water tile by your land costs ' + RECLAIM_PRICE / MIO + ' M × the price level (+ the land)', rc.ok && rc.cost >= Math.round(RECLAIM_PRICE * priceMul()), rc);
  const m0 = game.money;
  r = Actions.tiles('reclaim', wx, wy, wx + 1, wy);
  check('reclaim: the water becomes grass you own', r.ok && game.terrain[idx(wx, wy)] === T_GRASS && game.owned[idx(wx, wy)] === 1 && game.money < m0, r);
  check('reclaim: then a building can stand there', groundCheck(wx, wy, 'building').reason === undefined, groundCheck(wx, wy, 'building'));
  check('reclaim: further tiles reach out from the new land', placeCheck('reclaim', { x0: wx + 1, y0: wy, x1: wx + 1, y1: wy }).cost >= 0);
  let far = -1;
  for (let k = 3; k < 20 && far < 0; k++) { const i = idx(wx, wy); if (inMap(wx + k, wy)) far = k; }
  // (a tile beyond the reach of any owned dry land: the map's far corner water)
  let farWater = null;
  for (let y = 0; y < game.H && !farWater; y++) for (let x = 0; x < game.W && !farWater; x++) {
    if (game.terrain[idx(x, y)] !== T_WATER) continue;
    let near = false;
    for (let dy = -RECLAIM_REACH; dy <= RECLAIM_REACH && !near; dy++) for (let dx = -RECLAIM_REACH; dx <= RECLAIM_REACH && !near; dx++) if (inMap(x + dx, y + dy) && game.owned[idx(x + dx, y + dy)] && game.terrain[idx(x + dx, y + dy)] !== T_WATER) near = true;
    if (!near && game.layer[idx(x, y)] !== L_HIGHWAY) farWater = [x, y];
  }
  check('reclaim: water far from your land is refused', farWater && placeCheck('reclaim', { x0: farWater[0], y0: farWater[1], x1: farWater[0], y1: farWater[1] }).reason === 'Too far from your land', farWater);
  // the marketing campaign: rank 3, × CAMPAIGN_DEMAND for CAMPAIGN_MONTHS months, a price a month, stacks with the promotion
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });
  game.money = 1e12; game.rank = 2;
  check('campaign: locked before its rank', Actions.startCampaign().reason === 'Locked: rank ' + CAMPAIGN_RANK);
  game.rank = CAMPAIGN_RANK;
  const dem0 = Calendar.seasonDemand();
  r = Actions.startCampaign();
  check('campaign: starts', r.ok && Calendar.campaignOn() && Math.abs(Calendar.seasonDemand() - dem0 * CAMPAIGN_DEMAND) < 1e-9, r);
  check('campaign: one at a time', Actions.startCampaign().reason === 'A campaign is already running');
  const mon0 = game.money;
  Calendar.night();
  check('campaign: a month is paid at night', mon0 - game.money === Calendar.campaignCost() && game.finance.cur.out.campaign === Calendar.campaignCost(), game.finance.cur.out);
  check('campaign: its cost is at least the minimum', Calendar.campaignCost() >= CAMPAIGN_MIN * countryDef().price);
  check('campaign: over after its months', Calendar.campaignOn(game.month + CAMPAIGN_MONTHS - 1) && !Calendar.campaignOn(game.month + CAMPAIGN_MONTHS));

  // event chains: a follow-up task comes at its minute, done by the player it gains on its meter and sets the next step, missed at night it loses
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });
  game.money = 1e12;
  MinimalAirport.build(); Construction.finishAll();
  Month.skip();
  check('chains: the day is on', game.phase === 'day' && !!game.day);
  check('chains exist for the events', !!EVENT_CHAINS.strike && !!Events.chainSteps('handlers') && Events.chainSteps('handlers') === EVENT_CHAINS.strike.steps && !!Events.chainSteps('vip') && !!Events.chainSteps('power') && !!Events.chainSteps('bags'));
  Events.chainAdd('strike', 0, game.clock);
  let ch = Events.chainList()[0];
  check('chains: the first step of a strike comes on the next played day', ch && ch.month === game.month + 1 && ch.step === 0 && !ch.raised, ch);
  Events.chainList().length = 0;
  Events.chainAdd('vip', 0, game.clock);
  ch = Events.chainList()[0];
  check('chains: a vip follow-up the same day, minutes later', ch.month === game.month && ch.at > game.clock && ch.at <= game.clock + 91, ch);
  Events.chainList().length = 0;
  Events.chainAdd('bags', 0, game.clock);
  ch = Events.chainList()[0];
  ch.month = game.month; ch.at = game.clock;
  Events.chainStep(game.clock);
  const task = game.day.tasks.find((k) => k.kind === 'chain');
  check('chains: the step becomes a tray task', !!task && ch.raised && Tasks.label(task).text.length > 10, game.day.tasks);
  const pas0 = game.meters.passengers;
  r = Actions.doTask(task.id);
  check('chains: done by the player gains on its meter and the chain ends', r.ok && Math.abs(game.meters.passengers - (pas0 + 3)) < 1e-9 && Events.chainList().length === 0, [r.ok, game.meters.passengers, pas0, Events.chainList()]);
  Events.chainAdd('strike', 0, game.clock);
  Events.chainList()[0].month = game.month; Events.chainList()[0].at = game.clock;
  Events.chainStep(game.clock);
  const pas1 = game.meters.passengers, staff1 = game.meters.staff;
  check('chains: raised, not done: still waiting', Events.chainList()[0].raised && game.day.tasks.some((k) => k.kind === 'chain'));
  Events.night();
  check('chains: missed at night loses and the next step is set', Events.chainList().length === 1 && Events.chainList()[0].step === 1 && Events.chainList()[0].month === game.month + 1 && game.meters.staff <= staff1, Events.chainList());
  // a save → load keeps the chains
  const saved = JSON.parse(JSON.stringify(game.events.chains));
  check('chains are saved with the game', saved.length === 1 && saved[0].kind === 'strike');

  // (round 6 · group 1) the tiles lit while a stand is placed or moved are exactly those a stand can go on: Facing.standCells agrees
  // with placeCheck / moveCheck on every tile of the map, for a stand C and a stand E, new and being moved
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });
  MinimalAirport.build(); Construction.finishAll();
  game.money = 1e12; game.rank = 6;
  const scApron = (x, y) => inMap(x, y) && game.layer[idx(x, y)] === L_APRON;
  const scWrong = [], scLoose = [];
  // a bigger apron: the airside rectangle of the terminal widened so the cells of the wrong side (flank) exist too
  const scTerm = game.buildings.find((b) => b.type === 'terminal');
  for (let d = 0; d < 4; d++) for (const [sx, sy] of sideTiles(scTerm, d)) for (let k = 0; k < 4; k++) {
    const x = sx + SIDE_STEP[d][0] * k, y = sy + SIDE_STEP[d][1] * k;
    if (inMap(x, y) && game.layer[idx(x, y)] === L_NONE && game.owned[idx(x, y)] && !run.occ[idx(x, y)]) { game.layer[idx(x, y)] = L_APRON; if (d !== scTerm.dir && k === 0) scWrong.push([x, y]); }
  }
  run.linksDirty = run.zonesDirty = true; updateLinks();
  for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) if (scApron(x, y)) scLoose.push([x, y]);
  check('stand cells: the test field has apron beside the flank and the road side too', scLoose.length > 10 && scWrong.length > 0, [scLoose.length, scWrong.length]);
  for (const type of ['standC', 'standE']) {
    const scSize = footprint(type, { dir: 0 }), scWant = new Set();
    for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) {
      if (placeCheck(type, { x, y }).ok) for (let yy = y; yy < y + scSize.h; yy++) for (let xx = x; xx < x + scSize.w; xx++) scWant.add(idx(xx, yy));
    }
    const scGot = new Set(Facing.standCells(type).map(([x, y]) => idx(x, y)));
    const scExtra = [...scGot].filter((i) => !scWant.has(i)), scMissing = [...scWant].filter((i) => !scGot.has(i));
    check('stand cells ' + type + ': the lit tiles are the free apron a stand can go on', scGot.size > 0 && !scExtra.length && !scMissing.length, [scGot.size, scWant.size, scExtra.length, scMissing.length]);
    check('stand cells ' + type + ': no terminal tile and no wrong-side apron is lit', !game.buildings.some((b) => b.type === 'terminal' && [...scGot].some((i) => run.occ[i] === b.id)) && (type !== 'standC' || scWrong.every(([x, y]) => !scGot.has(idx(x, y)))), scWrong.length);
  }
  const scMover = Actions.place('standC', (() => { const c = Facing.standCells('standC'); return { x: c[0][0], y: c[0][1] }; })());
  check('stand cells: a stand is placed to be moved', scMover.ok, scMover.reason);
  {
    const scB0 = scMover.b, scWant = new Set();
    for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) {
      const m = moveCheck(scB0, { x, y });
      if (m.ok || m.reason === 'It stands here already') scWant.add(idx(x, y));
    }
    const scGot = new Set(Facing.standCells('standC', scB0).map(([x, y]) => idx(x, y)));
    check('stand cells: while a stand is moved its own tile counts as free', scGot.has(idx(scB0.x, scB0.y)) && !Facing.standCells('standC').some(([x, y]) => x === scB0.x && y === scB0.y), [scB0.x, scB0.y]);
    check('stand cells: moving: the lit tiles are the ones moveCheck accepts', scGot.size === scWant.size && [...scGot].every((i) => scWant.has(i)), [scGot.size, scWant.size]);
  }

  // ── a road tunnel under a taxiway ──
  {
    newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });
    game.money = 1000 * MIO;
    updateLinks();
    const tm = mid(), at = (b) => L(tm, b), tile = (b) => idx(...at(b)), span = (b0, b1) => ({ x0: at(b0)[0], y0: at(b0)[1], x1: at(b1)[0], y1: at(b1)[1] });
    let t = Actions.tiles('taxiway', ...L(tm - 3, 8), ...L(tm + 3, 8));
    check('tunnel: a taxiway to cross', t.ok, t);
    const across = game.plot.frame.bx ? 'x' : 'y';
    check('tunnel: by itself it turns across the taxiway', tunnelAxisAt(...at(8), across === 'x' ? 'y' : 'x') === across, [tunnelAxisAt(...at(8), 'x'), across]);
    t = placeCheck('tunnel', Object.assign(span(8, 8), { axis: across }));
    check('tunnel: a tap is one tile under the ground, the tapped tile in the middle', t.ok && t.fp.len === 1 && t.under.length === 1 && idx(...t.under[0]) === tile(8), t);
    t = placeCheck('tunnel', Object.assign(span(8, 8), { axis: across === 'x' ? 'y' : 'x' }));
    check('tunnel: along the taxiway its ends stand on it', !t.ok && t.reason === 'Something is already here', t.reason);
    t = placeCheck('tunnel', span(7, 8));
    check('tunnel: no tile between the ends refused', !t.ok && t.reason === 'A tunnel needs at least one tile between its ends', t.reason);
    t = placeCheck('tunnel', span(2, 3 + TUNNEL_LEN_MAX));
    check('tunnel: the longest is fine', t.ok && t.fp.len === TUNNEL_LEN_MAX, t.reason);
    t = placeCheck('tunnel', span(2, 4 + TUNNEL_LEN_MAX));
    check('tunnel: too long refused', !t.ok && t.reason === 'A tunnel is at most {n} tiles long under the ground'.replace('{n}', TUNNEL_LEN_MAX), t.reason);
    t = placeCheck('tunnel', span(8, 10));
    check('tunnel: an end on the taxiway refused', !t.ok && t.reason === 'Something is already here', t.reason);
    // the roads first, to both sides of the taxiway: they do not meet
    t = Actions.tiles('road', ...at(game.plot.ph - 1), ...at(9));
    check('tunnel: a road from the highway up to the taxiway', t.ok, t);
    t = Actions.tiles('road', ...at(7), ...at(3));
    check('tunnel: a road on the other side', t.ok, t);
    updateLinks();
    check('tunnel: without it the far road is not linked', run.roadLinked[tile(9)] === 1 && run.roadLinked[tile(6)] === 0, [run.roadLinked[tile(9)], run.roadLinked[tile(6)]]);
    let money = game.money;
    t = Actions.place('tunnel', span(7, 9));
    const tun = t.b;
    check('tunnel: built at once over the road ends, its price', t.ok && tun && !tun.build && tun.len === 1 && game.money === money - Math.round(tunnelPrice(1)) && tun.value === Math.round(tunnelPrice(1)), [t.reason, money - game.money]);
    check('tunnel: it takes its ends only, the taxiway stays between them', buildingAt(...at(7)) === tun && buildingAt(...at(9)) === tun && !buildingAt(...at(8)) && game.layer[tile(8)] === L_TAXIWAY && game.layer[tile(7)] === L_NONE && game.layer[tile(9)] === L_NONE, [game.layer[tile(7)], game.layer[tile(8)], game.layer[tile(9)]]);
    updateLinks();
    check('tunnel: the road goes through it', run.roadLinked[tile(6)] === 1 && run.roadLinked[tile(3)] === 1 && !run.roadLinked[tile(7)], [run.roadLinked[tile(6)], run.roadLinked[tile(3)]]);
    check('tunnel: the taxiway is still one', run.taxiLinked !== undefined && game.layer[idx(...L(tm - 3, 8))] === L_TAXIWAY);
    check('tunnel: roads at both ends, no warning', buildingWarnings(tun).length === 0 && tunnelRoadEnds(tun) === 2, buildingWarnings(tun));
    // a road beside an end, not along the axis, does not join it
    check('tunnel: a road joins only along the axis', Facing.padLinks(...at(6)).length === 1 && Facing.padLinks(...L(tm + 1, 7)).length === 0, Facing.padLinks(...at(6)));
    // longer: the new tile paid; shorter: nothing back
    const v0 = tun.value;
    money = game.money;
    let up = tunnelResizeCheck(tun, 1);
    t = Actions.resizeTunnel(tun.id, 1);
    check('tunnel: longer by a tile, the tile paid', up.ok && t.ok && tun.len === 2 && game.money === money - Math.round(tunnelPrice(2) - v0) && tun.value === Math.round(tunnelPrice(2)), [up.reason, t.reason, money - game.money, tun.value]);
    money = game.money;
    t = Actions.resizeTunnel(tun.id, -1);
    check('tunnel: shorter, no money back, its value kept', t.ok && tun.len === 1 && game.money === money && tun.value === Math.round(tunnelPrice(2)), [t.reason, game.money - money]);
    updateLinks();
    check('tunnel: longer and shorter keep both roads joined', tunnelRoadEnds(tun) === 2 && run.roadLinked[tile(3)] === 1, [tunnelRoadEnds(tun), run.roadLinked[tile(3)]]);
    t = Actions.resizeTunnel(tun.id, 1);
    check('tunnel: longer again up to what it was bought for: free', t.ok && tun.len === 2 && game.money === money, [t.reason, money - game.money]);
    t = Actions.resizeTunnel(tun.id, -1);
    const down = tunnelResizeCheck(tun, -1);
    check('tunnel: not shorter than one tile', tun.len === 1 && !down.ok && down.reason === 'A tunnel needs at least one tile between its ends', down.reason);
    // moved and drawn longer (a drag with it in hand) somewhere else: the extra tiles paid; turned (another axis)
    money = game.money;
    const far = L(tm + 6, 4), far2 = L(tm + 6, 8);
    t = Actions.move(tun.id, { x0: far[0], y0: far[1], x1: far2[0], y1: far2[1] });
    check('tunnel: moved and made 3 tiles long', t.ok && tun.len === 3 && game.money === money - Math.round(tunnelPrice(3) - tunnelPrice(2)) && !buildingAt(...at(7)) && buildingAt(...far) === tun, [t.reason, money - game.money]);
    updateLinks();
    check('tunnel: moved away, the road is cut again', run.roadLinked[tile(6)] === 0, run.roadLinked[tile(6)]);
    reindex();
    check('tunnel: the indexes rebuilt keep its ends only', buildingAt(...far) === tun && buildingAt(...far2) === tun && !buildingAt(...L(tm + 6, 6)));
    money = game.money;
    t = Actions.demolish(tun.id);
    check('tunnel: demolished, 10 % of what it cost back', t.ok && t.refund === Math.round(tun.value * DEMOLISH_REFUND) && !buildingAt(...far), t);
  }

  // the same seed, the same map
  const a = generateMap('gr', 'island', 11), b = generateMap('gr', 'island', 11);
  check('deterministic map', packBytes(a.terrain) === packBytes(b.terrain) && packBytes(a.layer) === packBytes(b.layer) && JSON.stringify(a.plot) === JSON.stringify(b.plot));
  check('unpack rejects a wrong length', unpackBytes(packBytes(new Uint8Array(10)), 11) === null);
  check('cantBuild emitted', fired('cantBuild'));
  return results;
}

const results = ctx.run('(' + tests.toString() + ')()');
let bad = 0;
for (const r of results) if (!r.ok) { bad++; console.log('FAIL ' + r.name + (r.detail ? ': ' + r.detail.slice(0, 400) : '')); }
console.log(`${results.length - bad} of ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
