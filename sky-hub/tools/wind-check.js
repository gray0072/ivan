#!/usr/bin/env node
'use strict';

// Sky Hub — the crosswind figures against the sky they describe (playtest A6, A35). The runway card and the placement ghost say
// "Closed by crosswind about N % of the time" (sim/placement.js crosswindClosed: the wind rose, the strong-wind hours and the
// gales worked out in closed form); this draws the days the game really draws — Runways.makeWind, Weather.make and Weather.dawn
// (the gale's hours made strong), a day for every month of every seed — and counts the hours 05:00–23:00 in which
// Runways.crossSin passes Weather.crossLimit, for a runway on each axis and for runways on both. It exits 1 when the figure of the
// card is more than 2.5 points from the count, on any site tried, and prints the table. Round 4b · I3: the numbers in the ghost's texts for a
// second runway ("Parallel to the first runway … N %" / "On the other axis … M %", sim/placement.js crosswindWarning) are held to the same count.
//
//   node sky-hub/tools/wind-check.js                  the default sites (the windy ones and an ordinary one), 150 seeds each
//   node sky-hub/tools/wind-check.js --seeds 300 --sites no.capital,is.island,es.coast
// Run it after changing the rose, the weather's gales, WIND_STRONG_SHARE, CROSSWIND_SIN or CROSSWIND_SIN_GALE.

const { load } = require('./sim-files');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const SEEDS = +opt('--seeds', 150);
const SITES = opt('--sites', 'no.capital,is.island,is.capital,se.capital,es.coast,no.valley').split(',');
const TOL = 2.5;

const ctx = load();
let bad = 0;
console.log('site            axis  card %  drawn %   | both axes: card %  drawn %');
for (const s of SITES) {
  const [country, site] = s.split('.');
  const out = JSON.parse(ctx.run(`JSON.stringify((() => {
    newGame({ country: '${country}', site: '${site}', seed: 1, difficulty: 'hard' });
    const card = { x: crosswindClosed('x'), y: crosswindClosed('y'), both: crosswindClosed('x', ['x', 'y']) };
    const n = { x: 0, y: 0, both: 0 }; let hours = 0;
    for (let seed = 1; seed <= ${SEEDS}; seed++) {
      game.seed = seed;
      for (let m = 0; m < 12; m++) {
        game.month = m;
        const rnd = seededRandom(hashString('day:' + game.seed + ':' + game.month));
        game.day = { month: m, wind: Runways.makeWind(rnd), flights: [] };
        game.day.wx = Weather.make();
        Weather.dawn();
        for (let h = 5; h < 23; h++) {
          hours++;
          const t = h * 60, lim = Weather.crossLimit(t), strong = game.day.wind.strong[h];
          const sx = Runways.crossSin({ axis: 'x' }) > lim, sy = Runways.crossSin({ axis: 'y' }) > lim;
          if (strong && sx) n.x++;
          if (strong && sy) n.y++;
          if (strong && sx && sy) n.both++;
        }
      }
    }
    // (round 4b · I3) what the ghost of a second runway says: beside the first one / on the other axis
    const text = {}; for (const a of ['x', 'y']) text[a] = { par: crosswindWarning(a, [a]), oth: crosswindWarning(a, [a === 'x' ? 'y' : 'x']) };
    return { card, text, drawn: { x: n.x / hours, y: n.y / hours, both: n.both / hours } };
  })())`));
  const f = (v) => (v * 100).toFixed(1).padStart(6);
  for (const ax of ['x', 'y']) {
    const off = Math.abs(out.card[ax] - out.drawn[ax]) * 100;
    const both = ax === 'x' ? '        ' + f(out.card.both) + f(out.drawn.both) : '';
    console.log(`${s.padEnd(15)} ${ax}    ${f(out.card[ax])} ${f(out.drawn[ax])}${both}${off > TOL ? '   <-- off by ' + off.toFixed(1) : ''}`);
    if (off > TOL) bad++;
  }
  if (Math.abs(out.card.both - out.drawn.both) * 100 > TOL) { bad++; console.log('   both axes off by ' + (Math.abs(out.card.both - out.drawn.both) * 100).toFixed(1)); }
  // the ghost's texts for a second runway: "parallel: stays N %" (N the one axis's figure, drawn) and "two axes: M %" (M the both-axes figure, drawn)
  for (const ax of ['x', 'y']) {
    const { par, oth } = out.text[ax];
    if (!par) continue;                                                // an axis closed less than CROSSWIND_WARN (or a valley): no text
    const np = par.match(/\d+/g).map(Number), no = oth.match(/\d+/g).map(Number);
    const parOk = /^Parallel to the first runway/.test(par) && Math.abs(np[0] - out.drawn[ax] * 100) <= TOL && Math.abs(np[1] - out.drawn.both * 100) <= TOL;
    const othOk = /^On the other axis/.test(oth) && Math.abs(no[0] - out.drawn.both * 100) <= TOL;
    if (!parOk || !othOk) { bad++; console.log(`   ${s} ${ax}: the second-runway texts are off drawn ${(out.drawn[ax] * 100).toFixed(1)} / both ${(out.drawn.both * 100).toFixed(1)}\n     ${par}\n     ${oth}`); }
  }
}
console.log(bad ? `${bad} figure(s) off by more than ${TOL} points` : 'the card figures match the drawn days');
process.exit(bad ? 1 : 0);
