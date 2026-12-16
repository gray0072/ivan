#!/usr/bin/env node
'use strict';

// Sky Hub — assertions for the flights, runways, wind and market fixes of the late-game playtest (Track A), headless:
//   A1   a runway whose taxiways reach no stand carries no flights (Runways.serves / pick / usable) and its card says so;
//        a flight's landing never picks it, and nothing is left in the hold state because of it
//   A4   Market.queue(): "runway X: N waiting, average delay Y min", the delay line, the taxiway-hold line — and nothing at a calm day
//   A5   Ranks.growth / etaText: a growing airport gets "in about N months, if the growth continues", never "not growing"
//   A36  Meters.lost: ash, wind and gale cost LOST_SKY_K of the usual meter points, fog its full price
//   A38  the hills warning with its numbers, and the runway card's "Take-offs and landings an hour"
//   A39  Runways.canReach and Asks.feasible: a valley that cannot hold 2 500 m drops the owner's ask for it
//   A40  Actions.extendRunway(id, len, true) buys the land the lengthening needs and lengthens
//   Round 4b (track I):
//   I1   Runways.reach / canReach: a runway that cannot be lengthened but fits as a new one (or only after a move) is reachable; only no room at all drops the asks
//   I3   the ghost of a second runway: beside the first ("changes nothing") against the other axis ("with two axes …"); the card of several runways
//   I4   lengthening: the houses in the noise from → to and the Neighbours points; a dear purchase asks "Build for X?"; a built runway's card says its noise
//   I5   a move that turns contact stands remote, or leaves a runway with no taxiway, says so; Runways.serves is false with stands built and none joined
//   I6   a runway with no taxiway to a stand is named in the bottlenecks and the hold-up
//   I7   Ranks.growth reads the year's passengers (paxYearLog), a winter dip does not read as "not growing"
//   I8   the hold-up for a missing terminal says its price, the money and what the bank gives
//   I9   the hold-up for a full runway: land, the other axis, a move — or no room on this map
// (The browser-only parts — the wind rose, the HUD alert, the night report's hint on parallel runways, the card's two-tap question — are not covered here.)
// Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/flights-check.js
// Run it after changing sim/runways.js, sim/flights.js, sim/market.js, sim/meters.js, sim/ranks.js, sim/asks.js or the wind of sim/weather.js.

const { load } = require('./sim-files');
const ctx = load({ minimal: true });

function tests() {
  const results = [];
  const check = (name, cond, detail) => results.push({ name, ok: !!cond, detail: cond ? '' : (detail === undefined ? '' : JSON.stringify(detail)) });
  I18N.set('en', false);
  const fresh = (country, site, seed) => {
    newGame({ country, site, seed: seed || 1, difficulty: 'hard' });
    MinimalAirport.build(); Construction.finishAll();
    game.money = 1e12;
  };

  // ── A1: a runway the taxiways do not join to a stand ──
  fresh('se', 'capital', 1);
  const rw = Runways.list()[0];
  check('A1 the minimal airport: its runway serves a stand', Runways.serves(rw, null) && Runways.serves(rw, Stands.list()[0]));
  game.rank = 9;
  const ax = rw.axis === 'x' ? 'y' : 'x';
  // a second runway on the other axis with no taxiway at all (as the one built across a town: its link joins nothing)
  let fp = null;
  for (let y = 0; y < game.H && !fp; y += 2) for (let x = 0; x < game.W && !fp; x += 2) {
    const c = checkRunway(1800, { axis: ax }, { ignoreLand: true, ignoreMoney: true, ignoreLock: true, start: [x, y] });
    if (c.ok) fp = c.fp;
  }
  check('A1 a spot for the unlinked runway', !!fp);
  const lone = addBuilding({ type: 'runway', x: fp.x, y: fp.y, w: fp.w, h: fp.h, dir: 0, axis: fp.axis, len: 1800, value: 1, since: 0 });
  check('A1 a runway with no way to a stand does not serve', !Runways.serves(lone, null) && Runways.serves(rw, null));
  check('A1 … and is picked for no flight, the linked one is', Runways.pick(600, false, 0, Stands.list()[0]) === rw && Runways.pick(600, true, 0, Stands.list()[0]) === rw);
  check('A1 … and its card says so', buildingWarnings(lone).some((w) => /No taxiway joins it to a stand/.test(w)) && !buildingWarnings(rw).some((w) => /No taxiway joins/.test(w)), buildingWarnings(lone));
  check('A1 … and it adds no capacity', Runways.usable().length === 1 && Runways.usable()[0] === rw);

  // ── A4: the market's queue and delay lines ──
  fresh('se', 'capital', 1);
  game.day = { month: 0, flights: [], st: { offBlock: 0, delaySum: 0, scheduled: 10 } };
  check('A4 a calm day: no queue line', Market.queue().length === 0);
  const rw1 = Runways.list()[0];
  for (let i = 0; i < 5; i++) game.day.flights.push({ st: 'holdShort', rw: rw1.id });
  game.day.st = { offBlock: 10, delaySum: 10 * 41, scheduled: 40 };
  let q = Market.queue();
  check('A4 five aircraft wait at the runway: the line says so, with the delay', q.length === 1 && q[0].res === 'queue' && /5 waiting, average delay 41 min/.test(q[0].text), q);
  check('A4 … and bottlenecks() carries it, with its text', Market.bottlenecks().some((s) => s.res === 'queue' && /waiting/.test(s.text)));
  game.day.flights = [];
  q = Market.queue();
  check('A4 a delay of 41 min with no queue: the delay line', q.length === 1 && q[0].res === 'delay' && /average 41 min/.test(q[0].text), q);
  game.clock = 600;
  for (let i = 0; i < 6; i++) game.day.flights.push({ st: 'hold', holdFrom: 600 - 60 });
  game.day.st = { offBlock: 0, delaySum: 0, scheduled: 40 };
  q = Market.queue();
  check('A4 six aircraft wait on a taxiway: the taxiway line', q.length === 1 && q[0].res === 'taxiHold' && /6 aircraft wait on the taxiway, 60 min/.test(q[0].text), q);

  // ── A5: the rank estimate while the airport grows ──
  fresh('se', 'capital', 1);
  game.rank = 1;
  const nx = Ranks.next(), need = Ranks.need(nx.n);
  game.stats.paxMonths = [];
  for (let m = 0; m < 8; m++) game.stats.paxMonths.push(need / 12 * 0.3 * Math.pow(1.12, m));
  game.paxYear = game.stats.paxMonths.reduce((a, b) => a + b, 0);
  check('A5 the growth of a growing airport is seen', Ranks.growth() !== null && Ranks.growth() >= 1.04, Ranks.growth());
  const t1 = Ranks.etaText();
  check('A5 it reads "in about …, if the growth continues"', /in about .*, if the growth continues/.test(t1) && !/not growing/.test(t1), t1);
  game.stats.paxMonths = [];
  for (let m = 0; m < 8; m++) game.stats.paxMonths.push(need / 12 * 0.3);
  game.paxYear = game.stats.paxMonths.reduce((a, b) => a + b, 0);
  check('A5 a flat airport: "not growing"', Ranks.growth() === null && /not growing/.test(Ranks.etaText()), Ranks.etaText());

  // ── A36: the sky's fault costs a third of the usual points ──
  fresh('se', 'capital', 1);
  const lostBy = (why) => {
    game.meters.passengers = 80; game.day = { flights: [], st: { scheduled: 3 } };
    const al = Object.keys(game.airlines)[0], mood0 = game.airlines[al] ? game.airlines[al].mood : 0;
    Meters.lost({ al, why, cargo: false, biz: false });
    return { pax: 80 - game.meters.passengers, mood: game.airlines[al] ? mood0 - game.airlines[al].mood : 0 };
  };
  const fog = lostBy('fog'), wind = lostBy('wind'), gale = lostBy('gale'), ash = lostBy('ash');
  check('A36 a flight lost to fog costs the full points', fog.pax > 0, fog);
  check('A36 wind, gale and ash cost LOST_SKY_K of them', [wind, gale, ash].every((x) => Math.abs(x.pax - fog.pax * LOST_SKY_K) < 1e-6), [fog, wind, gale, ash]);

  // ── A38: the hills warning ──
  fresh('se', 'capital', 1);
  const hw = hillsWarning(8);
  check('A38 the hills warning has tiles, per cent and movements', /8 tiles, about −\d+ % \(\d+ take-offs and landings an hour\)/.test(hw), hw);
  check('A38 more hills, fewer movements', runwayHillsK(8) < runwayHillsK(2) && runwayHillsK(1000) >= RUNWAY_HILL_MIN);

  // ── A39 / A40: a valley with no room for 2 500 m, and lengthening with land bought ──
  fresh('no', 'valley', 11);
  game.rank = 9;
  check('A39 no.valley seed 11: 2 500 m does not fit', Runways.canReach(1800) && !Runways.canReach(2500) && !Runways.canReach(3300), [Runways.canReach(2500), Runways.canReach(3300)]);
  const ask = ASKS.find((a) => a.goal.kind === 'runwayLen' && a.goal.len === 2500);
  check('A39 the owner\'s ask for 2 500 m is not feasible and does not open', !Asks.feasible(ask) && !Asks.opens(ask), ask && ask.id);
  Asks.state().open.push({ id: ask.id, since: 0 });
  Asks.check();
  // (round 9 · 4: dropped without a mark, so it opens again once the map has room — land bought, filled or levelled)
  check('A39 an open ask that cannot be done is dropped, and opens again only when it can be done', !Asks.state().open.some((o) => o.id === ask.id) && !Asks.state().done[ask.id] && !Asks.opens(ask), Asks.state());
  fresh('se', 'capital', 1);
  game.rank = 9;
  check('A39 an ordinary site: 2 500 m fits and the ask is feasible', Runways.canReach(3300) && Asks.feasible(ask));

  fresh('se', 'capital', 1);
  game.rank = 5;
  const r0 = Runways.list()[0];
  let c = extendCheck(r0, 2500);
  check('A40 without the land: lengthening is refused', !c.ok && c.reason === 'Not your land', c);
  c = extendCheck(r0, 2500, { buyLand: true });
  check('A40 with buyLand: it fits, with tiles and a price', c.ok && c.buy.length > 0 && c.land > 0, c.reason);
  const money0 = game.money;
  const r = Actions.extendRunway(r0.id, 2500, true);
  check('A40 one button buys the land and lengthens', r.ok && r0.len === 2500 && game.money <= money0 - c.land && r.cost >= c.land, r);
  check('A40 … and the land is now owned', c.buy.every(([x, y]) => game.owned[idx(x, y)]));

  // ── I1: "no room" counts a second runway and a move, not only lengthening ──
  fresh('no', 'valley', 6);
  game.rank = 9;
  check('I1 no.valley seed 6: 2 500 m cannot be lengthened to, but a new runway fits: reachable', Runways.reach(2500) === 'new' && Runways.canReach(2500) && !Runways.canReach(3300), [Runways.reach(2500), Runways.reach(3300)]);
  const ask25 = ASKS.find((a) => a.goal.kind === 'runwayLen' && a.goal.len === 2500);
  check('I1 … so the owner\'s ask for 2 500 m stays feasible and opens', Asks.feasible(ask25) && Asks.opens(ask25), ask25 && ask25.id);
  fresh('no', 'valley', 10);
  game.rank = 9;
  check('I1 no.valley seed 10: 3 300 m fits as a new runway', Runways.reach(3300) === 'new', Runways.reach(3300));
  fresh('se', 'valley', 6);
  game.rank = 9;
  check('I1 se.valley seed 6: 3 300 m only if the runway is moved', Runways.reach(3300) === 'move' && Runways.canReach(3300), Runways.reach(3300));
  check('I1 … and the lifted runway is back where it was (the map is untouched)', Runways.list().length === 1 && run.occ[idx(Runways.list()[0].x, Runways.list()[0].y)] === Runways.list()[0].id);
  fresh('no', 'valley', 11);
  game.rank = 9;
  check('I1 no.valley seed 11: no room at all: null', Runways.reach(2500) === null && Runways.reach(3300) === null);
  check('I1 a runway is built: "have", and with no runway nothing is known', Runways.reach(1800) === 'have');

  // ── I3: the ghost of a second runway knows the first ──
  fresh('is', 'capital', 3);
  const axW = crosswindClosed('x') > CROSSWIND_WARN ? 'x' : 'y', axO = axW === 'x' ? 'y' : 'x';
  const par = crosswindWarning(axW, [axW]), oth = crosswindWarning(axW, [axO]);
  check('I3 a runway on the first one\'s axis: "parallel … this changes nothing"', /^Parallel to the first runway: .*this changes nothing/.test(par), par);
  check('I3 on the other axis: what the two axes make', /^On the other axis: with two axes .* about \d+ % of the time \(now about \d+ %\)/.test(oth), oth);
  check('I3 the two texts differ in more than a figure', par.replace(/\d+/g, '#') !== oth.replace(/\d+/g, '#'));
  check('I3 a runway when both axes stand: another does not cut it', /both axes: another runway does not cut it further/.test(crosswindWarning(axW, ['x', 'y'])));
  check('I3 the first runway keeps its old text', /other axis|either axis/.test(crosswindWarning(axW, [])), crosswindWarning(axW, []));
  // (final playtest · 6) se.capital seed 1: y alone 9 % (below CROSSWIND_WARN), beside a runway on x (10 %) the two axes make 6 %: the ghost says so
  fresh('se', 'capital', 1);
  const othQ = crosswindWarning('y', ['x']);
  check('I3 a quiet axis beside a runway on the other one: "On the other axis … about 6 %"', crosswindClosed('y') <= CROSSWIND_WARN && /^On the other axis: .*about 6 % .*\(now about 10 %\)/.test(othQ), othQ);

  // ── I4: lengthening says what the noise does, and a dear one asks first ──
  fresh('no', 'capital', 3);
  game.rank = 6; game.money = 300 * MIO;
  const rwE = Runways.list()[0], cbE = extendCheck(rwE, 2500, { buyLand: true, ignoreMoney: true });
  const noiseE = extendNoiseText(rwE, 2500, cbE.start);
  check('I4 lengthening to 2 500 m: houses in the noise from 0 to N, Neighbours points', cbE.ok && /^Houses in the noise: from 0 to \d+ · Neighbours: about −\d+ points/.test(noiseE), noiseE);
  check('I4 the price (173 M of 300 M) asks "Build for …"', /^Build for .*\(\d+ % of your money\)/.test(spendQuestion(cbE.cost + cbE.land)), spendQuestion(cbE.cost + cbE.land));
  check('I4 a small purchase never asks', spendQuestion(1 * MIO) === '');
  fresh('no', 'capital', 8);
  check('I4 a built runway\'s card says its noise (and the noise is no "warning" that stops it working)', runwayNoiseLines(Runways.list()[0]).some((w) => /^Houses in its noise: about \d+/.test(w)) && runwayNoiseLines(Runways.list()[0]).some((w) => /^Neighbours: about/.test(w)) && !buildingWarnings(Runways.list()[0]).some((w) => /Houses/.test(w)), runwayNoiseLines(Runways.list()[0]));

  // ── I5: what a move silently breaks, and a runway with stands built but none joined ──
  fresh('no', 'capital', 12);
  game.rank = 6;
  const term = Terminal.list()[0];
  let seenLoss = false, lossOk = true;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [-2, 0], [0, -2], [3, 0], [0, 3], [4, 0], [-4, 0], [0, 4], [0, -4]]) {
    const o = { x: term.x + dx, y: term.y + dy, dir: term.dir }, mc = moveCheck(term, o);
    if (!mc.ok) continue;
    const was = Stands.list().filter((s) => s.contact).length, from = { x: term.x, y: term.y, dir: term.dir };
    const told = mc.warnings.some((w) => /^Contact stands that would become remote ones/.test(w));
    const mv = Actions.move(term.id, o);
    const now = Stands.list().filter((s) => s.contact).length;
    if ((now < was) !== told || (mv.moveWarnings.length > 0) !== told) lossOk = false;
    if (told) seenLoss = true;
    Actions.move(term.id, from);
  }
  check('I5 moving a terminal tells when a contact stand becomes remote — and only then', lossOk, null);
  check('I5 … at least one of the tried moves lost a contact stand', seenLoss);
  fresh('se', 'capital', 1);
  game.rank = 6;
  const rwM = Runways.list()[0];
  let far = null;     // a spot far from the taxiways (the land is not the point here: the placement check ignores who owns it)
  for (let y = 0; y < game.H && !far; y += 2) for (let x = 0; x < game.W && !far; x += 2) {
    const cc = checkRunway(1800, { axis: rwM.axis }, { ignoreLand: true, ignoreMoney: true, ignoreLock: true, moving: true, start: [x, y] });
    if (cc.ok && Math.abs(x - rwM.x) + Math.abs(y - rwM.y) > 30) far = cc;
  }
  check('I5 a place far from the taxiways: the move warns that no taxiway would join it to a stand', !!far && moveWarnings(rwM, far).some((w) => /no taxiway would join it to a stand/.test(w)), far && moveWarnings(rwM, far));
  check('I5 a move that stays joined warns of nothing', moveWarnings(rwM, { fp: rwM, zones: runwayZones(rwM.axis, rwM.x, rwM.y, RUNWAY_TILES[rwM.len]) }).length === 0);
  eachTile(rwM, (x, y, i) => { run.occ[i] = 0; });
  rwM.x = far.fp.x; rwM.y = far.fp.y;
  eachTile(rwM, (x, y, i) => { run.occ[i] = rwM.id; });
  run.linksDirty = true; run.zonesDirty = true;
  check('I5 … after it the runway serves nothing (stands are built, none joined) and its card says so', !Runways.serves(rwM, null) && buildingWarnings(rwM).some((w) => /No taxiway joins it to a stand/.test(w)));
  check('I5 … and the start of a game with no stand built still counts every runway', (() => { newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'hard' }); MinimalAirport.build(); Construction.finishAll(); const keep = game.buildings.filter((b) => !/^stand/.test(b.type)); game.buildings.length = 0; keep.forEach((b) => game.buildings.push(b)); run.linksDirty = true; Taxi.sync(); return Runways.serves(Runways.list()[0], null); })());

  // ── I6 / I8 / I9: the hold-up names what holds the growth ──
  fresh('se', 'capital', 1);
  game.rank = 6;
  game.stats.firstFlight = 1;
  const realBn = Market.bottlenecks, realUn = Market.unserved, realRoom = Runways.roomForAnother;
  Market.bottlenecks = () => [{ res: 'runway', term: null, hours: [7, 17], need: 30, have: 24 }];
  check('I9 a full runway, the rank open: build a second one beside it, on the other axis or on land you buy', /build a second one beside the existing ones .*on the other axis, or on land you buy/.test(Ranks.holdup()), Ranks.holdup());
  Runways.roomForAnother = () => 'move';
  check('I9 no place unless a runway is moved: says so', /only if you move one of the runways/.test(Ranks.holdup()), Ranks.holdup());
  Runways.roomForAnother = () => null;
  check('I9 no place at all: "no room for another runway on this map"', /no room for another runway on this map/.test(Ranks.holdup()), Ranks.holdup());
  Runways.roomForAnother = realRoom;
  let fp2 = null;
  const ax2 = Runways.list()[0].axis === 'x' ? 'y' : 'x';
  for (let y = 0; y < game.H && !fp2; y += 2) for (let x = 0; x < game.W && !fp2; x += 2) {
    const cc = checkRunway(1800, { axis: ax2 }, { ignoreLand: true, ignoreMoney: true, ignoreLock: true, start: [x, y] });
    if (cc.ok) fp2 = cc.fp;
  }
  const lone2 = addBuilding({ type: 'runway', x: fp2.x, y: fp2.y, w: fp2.w, h: fp2.h, dir: 0, axis: fp2.axis, len: 1800, value: 1, since: 0 });
  Market.bottlenecks = realBn;
  check('I6 … in Market.bottlenecks', Market.bottlenecks().some((s) => s.res === 'noTaxi' && /has no taxiway to a stand/.test(s.text)), Market.bottlenecks().map((s) => s.res));
  Market.bottlenecks = () => [{ res: 'runway', term: null, hours: [7, 17], need: 30, have: 24 }];
  check('I6 … and the hold-up names it instead of "a fourth runway opens"', /has no taxiway to a stand/.test(Ranks.holdup()) && !/opens at rank/.test(Ranks.holdup()), Ranks.holdup());
  Market.bottlenecks = () => [];
  Actions.demolish(lone2.id);
  Market.unserved = (k) => (k === 'intl' ? 9000 : 0);
  game.money = 1e12;
  check('I8 enough money: the short hold-up text', /^No terminal of the international kind: its passengers have nowhere to fly from, build one$/.test(Ranks.holdup()), Ranks.holdup());
  game.money = 15 * MIO; game.loan = 0;
  check('I8 not enough: price, money and what the bank gives', /Needs 120\s+M: you have 15\s+M, 105\s+M short/.test(Ranks.holdup()) && /bank/.test(Ranks.holdup()), Ranks.holdup());
  Market.bottlenecks = realBn; Market.unserved = realUn;

  // ── I7: the rank estimate reads the year's passengers, not the last three months against the three before ──
  fresh('fi', 'capital', 1);
  game.rank = 3;
  game.stats.paxMonths = [30, 38, 36, 30, 22, 17, 13, 12, 14, 20, 26, 28].map((v) => v * 1000);   // a winter dip at the end, the year still growing
  game.paxYear = game.stats.paxMonths.reduce((a, b) => a + b, 0);
  game.stats.paxYearLog = [260, 268, 276, 284, 292, 300, 308].map((v) => v * 1000);
  check('I7 a growing year\'s sum through a winter dip: growing', Ranks.growth() !== null && Ranks.growth() > 1, Ranks.growth());
  check('I7 … the text never says "not growing"', !/not growing/.test(Ranks.etaText()), Ranks.etaText());
  game.stats.paxYearLog = [300, 300, 300, 300, 300, 300, 300].map((v) => v * 1000);
  check('I7 a year\'s sum that stands still: "not growing"', Ranks.growth() === null && /not growing/.test(Ranks.etaText()), Ranks.etaText());
  game.stats.paxYearLog = [330, 320, 310, 300, 290, 285, 280].map((v) => v * 1000);
  check('I7 a falling year\'s sum: "not growing"', Ranks.growth() === null, Ranks.growth());

  return results;
}

const out = ctx.run('(' + tests.toString() + ')()');
let bad = 0;
for (const r of out) if (!r.ok) { bad++; console.log('FAIL  ' + r.name + (r.detail ? '  ' + r.detail : '')); }
console.log(`${out.length - bad} of ${out.length} checks passed`);
process.exit(bad ? 1 : 0);
