#!/usr/bin/env node
'use strict';

// Sky Hub — round 7 · М, headless: the Load map mode's figures (sim/load.js Load.of / Load.all), the one home of a building's load.
//
// Part 1: the minimal airport before its first flight — every working terminal, runway, stand code, car park and tower has a load of 0 %, green, with
//   "No flights yet" as its detail (no "0 at 00:00").
// Part 2: the bot plays Sweden's capital (Medium, seed 1) to rank 5; at the first dawn of ranks 3, 4 and 5 (and the last month) it checks that
//   · every building of a kind that has a capacity gets a load (Load.of): each working terminal, runway, car park, fuel farm, baggage hall or sorting system
//     and control tower; on the map (Load.all) each terminal, runway and fuel farm has its label and the car parks, the baggage, the towers and the stands of
//     each code one label each; no other building gets one (the cargo terminal, the bus stop, the railway have no capacity);
//   · every value is a whole number from 0 to LOAD_PCT_MAX (300) %, its state is ok / mid / bad on the scale LOAD_MID / SHORT_SHARE, its detail is a sentence;
//   · a terminal's load is its card's (Market.terminalLoad: the same % and state), and Development's bottleneck rows (Market.blocks) carry the same figure;
//   · the runways and the stands are red exactly when the bottleneck line names them (one analysis, two views);
//   · (final pass: "build another terminal of this kind" while one of the kind stood empty) a terminal no airline flies from says "no airlines" on its label
//     and its card says why (no airline, or no passport booths for the foreign low-cost ones); no card, Development row, advice or tool panel says to build
//     another terminal of a kind while one of that kind has room (Market.terminalRoom); a bottleneck row never says "more booths" (counters, lanes) when
//     every one is bought.
// Prints the loads of each moment and each failed check; exits 1 on any failure.
//
//   node sky-hub/tools/load-check.js        (about 2 minutes: the bot plays to rank 5)
// Run it after changing sim/load.js, sim/market.js (bottlenecks, terminalLoad, moveHours, standHours), the car park's BuildInfo.carPark or the fuel trucks.

const { load } = require('./sim-files');
const { play } = require('./bot');

const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); if (!ok || process.argv.includes('-v')) console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };
const J = (ctx, c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));

// (final pass) what the terminal advice says against the room of each kind → [problems] (runs in the game's context)
function rooms() {
  const out = [], DESK = { counters: tr('more counters'), lanes: tr('more lanes'), booths: tr('more booths') };
  for (const b of Terminal.list()) {
    if (!Construction.working(b)) continue;
    const B = Market.terminalBest(b), L = Load.of(b), room = Market.terminalRoom(b.kind, b);
    if (!Market.airlinesAt(b) && L && !(L.part === tr('no airlines'))) out.push(bTitle(b) + ': no airline, label ' + L.part);
    if (!Market.airlinesAt(b) && B.kind !== 'empty' && B.kind !== 'desks' && B.kind !== 'none') out.push(bTitle(b) + ': no airline, best ' + B.kind);
    if (B.kind === 'another' && room) out.push(bTitle(b) + ': build another while ' + bTitle(room.b) + ' has room');
    if (/build another terminal of its kind/.test(B.why) && room) out.push(bTitle(b) + ': its why says build another');
  }
  for (const r of Market.blocks().rows) {
    const b = r.term && run.byId.get(r.term);
    if (b) for (const k of Object.keys(DESK)) if (r.way.indexOf(DESK[k]) >= 0 && Terminal.installed(b, k) >= Terminal.max(b)[k]) out.push(r.label + ': ' + DESK[k] + ' with every one bought');
  }
  for (const k of ['dom', 'intl', 'lcc']) {
    if (!Market.terminalRoom(k)) continue;
    const t = BUILD_TOOLS.find((x) => x.type === 'terminal' && x.kind === k), name = tr('Build: {name}', { name: Advice.toolName(t) });
    if (Advice.top().some((r) => r.title === name)) out.push('advice: ' + name + ' while one of the kind has room');
    const more = BuildInfo.of('terminal', { kind: k }).more;
    if (more && more.need === true) out.push('tool panel ' + k + ': ' + more.text);
  }
  return out;
}
// what the game says about its loads at this moment (runs in the game's context)
function look() {
  const all = Load.all();
  // each of its own label; the groups once (one figure for the whole airport)
  const OWN = { terminal: 1, runway: 1, fuel: 1 }, GROUP = { parking: 'parks', parkingL: 'parks', bagHall: 'bags', bagSystem: 'bags', towerS: 'tower', towerL: 'tower' };
  const working = game.buildings.filter((b) => (OWN[b.type] || GROUP[b.type]) && Construction.working(b));
  const want = working.filter((b) => OWN[b.type]).map((b) => b.id);
  const groups = {};
  for (const b of working) if (GROUP[b.type]) groups[GROUP[b.type]] = (groups[GROUP[b.type]] || []).concat([b.id]);
  const ofAll = working.filter((b) => !Load.of(b)).map((b) => b.type);
  const codes = STAND_CODES.filter((c) => Stands.list().some((s) => s.code === c));
  const short = Market.bottlenecks().map((s) => s.res);
  const terms = Terminal.list().map((b) => {
    const L = Market.terminalLoad(b), o = Load.of(b);
    return { id: b.id, name: bTitle(b), card: Math.min(LOAD_PCT_MAX, Math.round(L.ratio * 100)), cardState: L.state, any: L.rows.some((r) => r.need > 0), pct: o.pct, state: o.state };
  });
  const rows = Market.blocks().rows.map((r) => ({ term: r.term || null, res: r.label ? null : r.text, pct: r.pct }));
  return {
    month: game.month, rank: game.rank,
    list: all.map((x) => ({ id: x.b.id, type: x.b.type, stand: STAND_TYPES[x.b.type] || null, pct: x.pct, state: x.state, part: x.part, detail: x.detail, ratio: x.ratio })),
    want, groups, ofAll, codes, short, terms, rows,
    runway: Load.runway(), stands: Object.fromEntries(codes.map((c) => [c, Load.stands(c)])),
    mid: LOAD_MID, high: SHORT_SHARE, max: LOAD_PCT_MAX
  };
}

function judge(s, label) {
  const C = (ok, what, d) => check(ok, label + ': ' + what, d);
  const byId = new Map(s.list.filter((x) => !x.stand).map((x) => [x.id, x]));
  C(s.ofAll.length === 0, 'Load.of gives every terminal, runway, car park, fuel farm, baggage hall and tower a load', s.ofAll);
  C(s.want.every((id) => byId.has(id)), 'every terminal, runway and fuel farm has its label', s.want.filter((id) => !byId.has(id)));
  for (const g of Object.keys(s.groups)) C(s.list.filter((x) => s.groups[g].indexOf(x.id) >= 0).length === 1, 'one label for all the ' + g, s.groups[g].length);
  const known = s.want.concat(...Object.values(s.groups));
  C(s.list.filter((x) => !x.stand).every((x) => known.indexOf(x.id) >= 0), 'no other building gets one', s.list.filter((x) => !x.stand && known.indexOf(x.id) < 0).map((x) => x.type));
  const stands = s.list.filter((x) => x.stand).map((x) => x.stand);
  C(JSON.stringify(stands.slice().sort()) === JSON.stringify(s.codes.slice().sort()), 'one label for each stand code', { labels: stands, codes: s.codes });
  C(s.list.every((x) => Number.isInteger(x.pct) && x.pct >= 0 && x.pct <= s.max), 'every load is a whole % from 0 to ' + s.max, s.list.filter((x) => !(x.pct >= 0 && x.pct <= s.max)).map((x) => [x.type, x.pct]));
  // (red needs more than half a passenger at the peak, so a tiny need over a tiny capacity stays amber; a runway with no taxiway is red at 0 %)
  const fits = (x) => (x.type === 'runway' && x.part === 'no taxiway' ? x.state === 'bad' : x.ratio > s.high ? x.state === 'bad' || x.state === 'mid' : x.state === (x.ratio > s.mid ? 'mid' : 'ok'));
  C(s.list.every(fits), 'the states follow the scale (amber from LOAD_MID, red above SHORT_SHARE)', s.list.filter((x) => !fits(x)).map((x) => [x.type, x.pct, x.state]));
  const said = (x) => typeof x.detail === 'string' && x.detail.length > 10 && !/\b00:00\b/.test(x.detail);
  C(s.list.every(said), 'every load has its sentence (and no "at 00:00")', s.list.filter((x) => !said(x)).map((x) => [x.type, x.detail]));
  for (const t of s.terms) C(!t.any || (t.pct === t.card && t.state === t.cardState), 'the terminal card\'s load is the map\'s: ' + t.name, t);
  for (const r of s.rows) if (r.term) { const t = s.terms.find((x) => x.id === r.term); C(t && r.pct === t.pct, 'Development\'s row is the map\'s: ' + (t ? t.name : r.term), { row: r.pct, map: t && t.pct }); }
  C((s.runway.state === 'bad') === (s.short.indexOf('runway') >= 0), 'the runways are red exactly when the bottlenecks name the runway', { load: s.runway.pct, short: s.short });
  for (const c of s.codes) C((s.stands[c].state === 'bad') === (s.short.indexOf('stand' + c) >= 0), 'the ' + c + ' stands are red exactly when the bottlenecks name them', { load: s.stands[c].pct, short: s.short });
  const kinds = {};
  for (const x of s.list) { const k = x.stand ? x.stand + ' stands' : x.type; kinds[k] = (kinds[k] ? kinds[k] + ' ' : '') + x.pct + '%' + (x.state === 'ok' ? '' : '(' + x.state + ')'); }
  console.log('     ' + label + ' (month ' + s.month + ', rank ' + s.rank + '): ' + Object.keys(kinds).map((k) => k + ' ' + kinds[k]).join(' · '));
  return Object.keys(kinds);
}

// ───────── part 1: before the first flight ─────────
console.log('-- part 1: the minimal airport before its first flight --');
{
  const ctx = load({ minimal: true });
  ctx.run('I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 7, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll();');
  const s = J(ctx, '(' + look.toString() + ')()');
  judge(s, 'before the first flight');
  check(s.list.length > 0 && s.list.every((x) => x.type === 'parking' || x.type === 'parkingL' || (x.pct === 0 && x.state === 'ok' && /No flights/.test(x.detail))), 'before the first flight: everything is 0 %, green, "No flights yet"', s.list.map((x) => [x.type, x.pct, x.detail]));
}

// ───────── part 2: the bot's airport ─────────
console.log('\n-- part 2: the bot plays Sweden / capital / Medium / seed 1 to rank 5 --');
const t0 = Date.now(), seenRank = {}, kinds = new Set();
let last = null;
const res = play({ country: 'se', site: 'capital', difficulty: 'medium', profile: 'sensible', seed: 1, months: 150, until: 5, limit: 500, json: true,
  onMonth(ctx, line, n) {
    last = ctx;
    const rank = ctx.run('game.rank');
    if (rank >= 3 && !seenRank[rank]) {
      seenRank[rank] = true; for (const k of judge(J(ctx, '(' + look.toString() + ')()'), 'rank ' + rank + ' first dawn')) kinds.add(k);
      const pr = J(ctx, '(' + rooms.toString() + ')()');
      check(!pr.length, 'rank ' + rank + ': the terminal advice agrees with the room of each kind (empty ones named, no "build another" while one has room)', pr);
    }
  } });
if (last) for (const k of judge(J(last, '(' + look.toString() + ')()'), 'the last month')) kinds.add(k);
console.log('     the bot: ' + res.end + ', ' + Math.round((Date.now() - t0) / 1000) + ' s; kinds with a load: ' + [...kinds].join(', '));
check(seenRank[3] && seenRank[4], 'the bot reached ranks 3 and 4', seenRank);
for (const k of ['terminal', 'runway', 'C stands', 'towerS']) check(kinds.has(k) || (k === 'towerS' && kinds.has('towerL')), 'a ' + k + ' had a load on the way', [...kinds]);

console.log('\n' + (fails.length ? fails.length + ' FAIL' : 'all ok'));
process.exit(fails.length ? 1 : 0);
