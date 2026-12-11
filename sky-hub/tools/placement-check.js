#!/usr/bin/env node
'use strict';

// Sky Hub — assertions for the sim of session 1, headless: the money and number formats, the calendar, the start
// budgets, every placement rule and its reason (not your land, water, mountains, the town, something already here,
// the runway safety strip, the approach zone, a rank lock, snow countries only, not enough money, stands on the apron,
// the valley's axis), lines in an L and rectangles built as far as the money goes, land and houses bought, the
// warnings of a building's card (not connected to a runway, no road, no apron on the airside), building in nights,
// a terminal's growth at half capacity, a runway lengthened, demolishing and the bulldozer with their refunds, the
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
  check('fmtMoney 4 700', fmtMoney(4700) === '4' + nb + '700', fmtMoney(4700));
  check('fmtMoney 35 k', fmtMoney(35400) === '35' + nb + 'k', fmtMoney(35400));
  check('fmtMoney 120 M', fmtMoney(120e6) === '120' + nb + 'M', fmtMoney(120e6));
  check('fmtMoney 1.5 M', fmtMoney(1.5e6) === '1.5' + nb + 'M', fmtMoney(1.5e6));
  check('fmtMoney 1 500 M', fmtMoney(1500e6) === '1' + nb + '500' + nb + 'M', fmtMoney(1500e6));
  check('fmtMoney negative', fmtMoney(-4700) === '−4' + nb + '700', fmtMoney(-4700));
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
  check('budget hard', game.money === 225 * MIO, game.money);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'easy' });
  check('budget easy', game.money === 450 * MIO, game.money);
  check('name and code', game.name.length > 3 && /^[A-Z]{3}$/.test(game.code), [game.name, game.code]);
  check('suggestCode', suggestCode('Stockholm Norrvik', 'se') === 'NRV' && suggestCode('Heimaey', 'is') === 'HME', [suggestCode('Stockholm Norrvik', 'se'), suggestCode('Heimaey', 'is')]);

  // ── geometry ──
  const lt = lineTiles(0, 0, 5, 2);
  check('lineTiles: an L, the longer side first', lt.length === 8 && lt[5][0] === 5 && lt[5][1] === 0 && lt[7][1] === 2, lt);
  check('rectTiles', rectTiles(3, 3, 1, 2).length === 6);
  check('footprint swaps at dir 1', footprint('terminal', { kind: 'dom', dir: 1 }).w === 3 && footprint('terminal', { kind: 'dom', dir: 1 }).h === 8);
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
  r = Actions.tiles('apron', ...L(m - 1, 5), ...L(m + 2, 6));
  check('apron rectangle', r.ok && r.count === 8 && fired('lineBuilt'), r);
  check('apron cost', r.cost === 8 * 3 * MIO, r.cost);
  r = Actions.place('standC', P(m, 6));
  check('stand on the apron', r.ok && r.b && !r.b.build, r);
  const stand = r.b;
  check('stand warns: not connected', buildingWarnings(stand).includes('Not connected to a runway'), buildingWarnings(stand));
  const face = SIDE_STEP.findIndex(([dx, dy]) => dx === -game.plot.frame.bx && dy === -game.plot.frame.by);
  const tc = (() => { const p = L(m - 3, 7), q = L(m + 4, 9); return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), dir: face }; })();
  r = placeCheck('terminalDom', tc);
  check('terminal ghost warns: no road', r.ok && r.warnings.includes('No road') && r.warnings.includes('Not connected to a runway'), r);
  r = placeCheck('terminalDom', Object.assign({}, tc, { dir: (face + 2) % 4 }));
  check('terminal facing away: no apron on the airside', r.ok && r.warnings.includes('No apron on the airside'), r.warnings);
  r = Actions.place('terminalDom', tc);
  check('terminal placed', r.ok && r.b.build && r.b.build.nights === 2 && r.cost === 60 * MIO, r);
  const term = r.b;
  check('terminal covers its plot', buildingAt(...L(m + 4, 9)) === term && buildingAt(...L(m - 3, 7)) === term);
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
  r = Actions.tiles('taxiway', ...L(m, 3), ...L(m, 4));
  check('taxiway across the strip', r.ok && r.count === 2 && r.cost === 2 * MIO, r);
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

  // moving a building: the old place is free, the fee is MOVE_SHARE of its value, the same place is refused
  {
    const ox = park.x, oy = park.y, fee = Math.round(park.value * MOVE_SHARE);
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
      check('move: paid, the old tile free, the new one taken', r.ok && game.money <= money1 - fee && !buildingAt(ox, oy) && buildingAt(spot.x, spot.y) === park && fired('moved'), r);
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
  r = Actions.place('fire', (() => { const p = L(m + 3, 5), q = L(m + 5, 6); return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), dir: face }; })());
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
  r = placeCheck('buyHouses', { x0: quiet % game.W, y0: Math.floor(quiet / game.W), x1: quiet % game.W, y1: Math.floor(quiet / game.W) });
  check('only houses in the noise', r.reason === 'Only houses in a noise footprint', r.reason);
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
  check('minimal airport', mini.ok && mini.cost <= 230 * MIO, mini);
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
