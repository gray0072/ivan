#!/usr/bin/env node
'use strict';

// Sky Hub — round 8 · the stands, the terminals and the car parks as the airport grows (the owner: "when all the airlines have come their flights
// are hard to serve, it is unclear how many terminals are needed — more than 10?"; "in the bot's games the car parks always burn at 300 %").
// The bot (tools/bot.js, tools/policy.js) plays one game and every N months (and at each new rank) prints one line of the whole airport and one
// line per terminal:
//   rank, month, airlines, flights a day, passengers a year, the stands (C/E/F, of them contact, remote), the aircraft on the stands at the busiest
//   hour against the stands (%), the terminals by kind and size, the car parks (places, the cars that want a place against what they hold, %),
//   the passengers a day not served by kind;
//   each terminal: kind and size, its load (Market.terminalLoad), airlines, flights a day, its contact stands open / on its edge, the most of its own
//   aircraft on the ground at once (they need a stand somewhere).
//
//   node sky-hub/tools/stands-balance.js                         Sweden, capital, Medium, seed 1, to rank 6, a line every 6 months
//   node sky-hub/tools/stands-balance.js --country es --site coast --every 12 --until 6 --set OFFER_SLOW_LOAD=1.3
//   --profile greedy   the bot accepts every offer (tools/policy.js): the stands and the terminals of a child's game
//   --json   the snapshots as JSON at the end (for a comparison script)

const { play } = require('./bot');

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const overrides = {};
args.forEach((a, i) => { if (a === '--set' && args[i + 1]) { const k = args[i + 1].indexOf('='); overrides[args[i + 1].slice(0, k)] = args[i + 1].slice(k + 1); } });
const o = { country: opt('--country', 'se'), site: opt('--site', 'capital'), difficulty: opt('--difficulty', 'medium'), profile: opt('--profile', 'sensible'),
  seed: +opt('--seed', 1), months: +opt('--months', 160), until: +opt('--until', 6), limit: +opt('--limit', 900), json: true, overrides };
const every = +opt('--every', 6), asJson = args.includes('--json');

// one look at the airport (runs in the game's context)
function look() {
  const fl = Market.flights().filter((f) => f.st !== 'diverted' && f.st !== 'cancelled');
  const st = Stands.list(), peakOf = (arr) => Math.max(0, ...arr.slice(5, 24));
  const sh = Market.standHours(fl), cnt = Stands.counts();
  const edge = (b) => (typeof Terminal.edgeInfo === 'function' ? Terminal.edgeInfo(b) : null);
  const terms = Terminal.list().map((b) => {
    const L = Market.terminalLoad(b), mine = fl.filter((f) => f.term === b.id), msh = Market.standHours(mine), e = edge(b);
    return { name: b.kind + ['S', 'M', 'L'][b.size], id: b.id, build: !!b.build, pct: Math.round(L.ratio * 100), al: Market.airlinesAt(b), fl: mine.length,
      contact: st.filter((s) => s.term === b.id).length, edgeOpen: e ? e.open : null, edgeAll: e ? e.all : null, peakAc: Math.round(peakOf(msh.C) * 10) / 10 };
  });
  const parks = game.buildings.filter((b) => PARKING_PLACES[b.type] && !b.build);
  const park = parks.length ? Load.parking(parks[0]) : null;
  const un = Market.unservedByKind();
  return { m: game.month, rank: game.rank, al: Object.keys(game.airlines).length, fl: fl.length, pax: game.paxYear,
    stands: cnt, contact: st.filter((s) => s.contact).length, remote: st.filter((s) => !s.contact).length,
    peakC: Math.round(peakOf(sh.C) * 10) / 10, capC: Market.standCap('C'), standPct: Math.round(peakOf(sh.C) / Math.max(1, Market.standCap('C')) * 100),
    parks: parks.length, places: Market.places(), parkPct: park ? park.pct : null, parkWant: park ? Math.round(BuildInfo.carPark(parks[0]).want) : null,
    unserved: { dom: Math.round(un.dom), intl: Math.round(un.intl), lcc: Math.round(un.lcc) }, offers: (game.offers || []).length,
    short: Market.bottlenecks().map((s) => s.res + (s.term ? '#' + s.term : '')), terms,
    crowd: typeof Airlines.crowd === 'function' ? Airlines.crowd() : null, hold: (Airlines.holdBack() || {}).kind || null, waiting: typeof Stands.waiting === 'function' ? Stands.waiting().length : 0 };
}

const snaps = [];
let lastRank = 0;
const t0 = Date.now();
const res = play(Object.assign({}, o, {
  onMonth(ctx, line, n) {
    const rank = +ctx.run('game.rank');
    if (n % every && rank === lastRank) return;
    lastRank = rank;
    const s = JSON.parse(ctx.run('JSON.stringify((' + look.toString() + ')())'));
    s.real = line.real;
    snaps.push(s);
    if (asJson) return;
    console.log(`r${s.rank} m${String(s.m).padStart(3)} ${String(Math.round(s.real / 60)).padStart(3)}min  al ${String(s.al).padStart(2)}  fl ${String(s.fl).padStart(3)}/day  pax ${(s.pax / 1e6).toFixed(1)}M  ` +
      `stands C${s.stands.C} E${s.stands.E} F${s.stands.F} (contact ${s.contact}, remote ${s.remote}) peak ${s.peakC}/${s.capC} = ${s.standPct}%  ` +
      `terms ${s.terms.length}  parks ${s.parks} (${s.places} pl, want ${s.parkWant}/day, ${s.parkPct}%)  unserved d${s.unserved.dom} i${s.unserved.intl} l${s.unserved.lcc}  short [${s.short.join(' ')}]` + (s.crowd ? '  CROWD ' + (s.crowd.code || 'rw') + ' ' + s.crowd.pct + '%' : '') + (s.hold ? ' hold ' + s.hold : '') + (s.waiting ? ' waiting ' + s.waiting : ''));
    for (const t of s.terms) console.log(`        ${t.name.padEnd(6)} ${String(t.pct).padStart(3)}%  al ${String(t.al).padStart(2)}  fl ${String(t.fl).padStart(3)}  contact ${t.contact}${t.edgeAll ? ' (open ' + t.edgeOpen + '/' + t.edgeAll + ')' : ''}  peak on ground ${t.peakAc}`);
  }
}));
if (asJson) console.log(JSON.stringify({ o, end: res.end, ranks: res.ranks, real: res.real, snaps }));
else console.log(`end: ${res.end}, ranks (real min): ${Object.keys(res.ranks).map((k) => k + ':' + Math.round(res.ranks[k] / 60)).join(' ')}, wall ${Math.round((Date.now() - t0) / 1000)} s`);
