#!/usr/bin/env node
'use strict';

// Sky Hub — assertions for the flights, runways, wind and market fixes of the late-game playtest (Track A), headless:
//   A1   a runway whose taxiways reach no stand carries no flights (Runways.serves / pick / usable) and its card says so;
//        a flight's landing never picks it, and nothing is left in the hold state because of it
//   A4   Market.queue(): "runway X: N waiting, average delay Y min", the delay line, the taxiway-hold line — and nothing at a calm day
//   A5   Ranks.growth / etaText: a growing airport gets "in about N months, if the growth continues", never "not growing"
//   A36  Meters.lost: ash, wind and gale cost LOST_SKY_K of the usual meter points, fog its full price
//   A38  the hills warning with its numbers, and the runway card's "Movements an hour"
//   A39  Runways.canReach and Asks.feasible: a valley that cannot hold 2 500 m drops the owner's ask for it
//   A40  Actions.extendRunway(id, len, true) buys the land the lengthening needs and lengthens
// (The browser-only parts — the wind rose, the HUD alert, the night report's hint on parallel runways — are not covered here.)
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
  check('A38 the hills warning has tiles, per cent and movements', /8 tiles, about −\d+ % \(\d+ movements an hour\)/.test(hw), hw);
  check('A38 more hills, fewer movements', runwayHillsK(8) < runwayHillsK(2) && runwayHillsK(1000) >= RUNWAY_HILL_MIN);

  // ── A39 / A40: a valley with no room for 2 500 m, and lengthening with land bought ──
  fresh('se', 'valley', 1);
  game.rank = 9;
  check('A39 se.valley seed 1: 2 500 m does not fit', Runways.canReach(1800) && !Runways.canReach(2500) && !Runways.canReach(3300), [Runways.canReach(2500), Runways.canReach(3300)]);
  const ask = ASKS.find((a) => a.goal.kind === 'runwayLen' && a.goal.len === 2500);
  check('A39 the owner\'s ask for 2 500 m is not feasible and does not open', !Asks.feasible(ask) && !Asks.opens(ask), ask && ask.id);
  Asks.state().open.push({ id: ask.id, since: 0 });
  Asks.check();
  check('A39 an open ask that cannot be done is dropped as skipped', !Asks.state().open.some((o) => o.id === ask.id) && Asks.state().done[ask.id] && Asks.state().done[ask.id].impossible, Asks.state());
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

  return results;
}

const out = ctx.run('(' + tests.toString() + ')()');
let bad = 0;
for (const r of out) if (!r.ok) { bad++; console.log('FAIL  ' + r.name + (r.detail ? '  ' + r.detail : '')); }
console.log(`${out.length - bad} of ${out.length} checks passed`);
process.exit(bad ? 1 : 0);
