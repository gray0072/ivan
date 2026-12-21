#!/usr/bin/env node
'use strict';

// Sky Hub — round 8 and the apron reserve (2026-12-20), headless: the stands on a terminal's apron reserve, the offers held back by full stands and
// the airlines leaving a short terminal.
//
// 1. The reserve of every kind and turn (dir 0–3): RES_ROWS rows as wide as the plot just outside its airside edge, each tile's place along it and its
//    row; a small and a medium size open the middle TERMINALS[kind][size].edge tiles of the first row (4 / 8), a large one its gates (TERMINAL_KINDS
//    gates: two columns on every row), the places 4 / 8 / 12 (international 18).
// 2. The minimal airport: its three stands stand on the open middle and carry flights; a stand at either end of the first row is refused with the size
//    that opens it and its rank ("… grows to medium (rank 3)"), one on the second row with the large size (rank 5); the map's free stand cells
//    (Facing.standCells) are only the open middle; the card's figures (Terminal.edgeInfo: 4 of 12, medium 8).
// 3. A second terminal still built with a stand already on its open part: the stand is placed, but takes no aircraft (not in Stands.list, no flight of a
//    played day parks there, its card's reason "Opens with the terminal"), and the first ask's gaps do not call it "no taxiway"; built, it opens.
// 4. Expand: the medium's part is placeable while it grows and closed until it has grown ("Opens when the terminal has grown"), then open; grown to large,
//    the stands of the first row on the lanes move into the gates (Reserve.arrange), the far rows of a gate take C stands that face the gate's pier
//    and an E stand at a gate's head, a lane and an E stand next to the building are refused, the piers reach the farthest stand of each gate.
// 5. An older save (no `resRule`): its terminal's plot one row deeper and its stands on the row outside it, a fuel farm on the new reserve — loaded,
//    the plot is shallower, the farm is sold for its whole value, the stands moved to the first row and open, game.resReport says so.
// 6. The offers: no crowd with the stands light; the C stands past OFFER_SLOW_LOAD → "Airlines ask half as often", offers only every
//    2 × AIRLINE_OFFER_MONTHS; past OFFER_STOP_LOAD → none (maybeOffer null), holdBack kind 'crowd', "Who comes if…" says "Waiting: the stands are full".
// 7. An unhappy airline in a short terminal moves to an empty one of its kind at night (AIRLINE_MOVES_MONTH), a happy one in a terminal with room stays.
// 8. (2026-12-21) A jet bridge: allowed on a domestic terminal's stand, refused on a low-cost one's with the reason (bridgeBarred), Buy all buys none there.
// Prints each failed check; exits 1 on any failure.
//
//   node sky-hub/tools/edge-check.js          (a few seconds)
// Run it after changing sim/stands.js (edge, list, nose), sim/terminal.js (the reserve), sim/reserve.js, sim/facing.js (standZone), data/terminals.js
// (edge, gates), the offers (Airlines.maybeOffer, crowd, holdBack), Airlines.month's moves or the jet bridge's upgradeCheck.

const { load } = require('./sim-files');

const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };

const ctx = load({ minimal: true });
const J = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
const R = (c) => ctx.run(c);
const START = `I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 7, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll(); game.money += 5000 * MIO;`;

// ── 1. the reserve of every kind and turn ──
console.log('-- 1. the apron reserve --');
R('I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 7, difficulty: "medium" });');
{
  const r = J(`(() => {
    const out = [];
    for (const kind of TERMINAL_KIND_ORDER) for (let dir = 0; dir < 4; dir++) {
      const k = TERMINAL_KINDS[kind].plot, along = dir === 0 || dir === 2;
      const t = { type: 'terminal', kind, dir, x: 20, y: 20, w: along ? k.w : k.h, h: along ? k.h : k.w, size: 2 };
      const L = Terminal.edgeLen(t), tiles = Terminal.resTiles(t);
      const round = tiles.every(([x, y, p, d]) => { const r = Terminal.resAt(t, x, y); return r && r.pos === p && r.d === d; });
      // the first row touches the plot's airside, every tile is outside the plot
      const side = new Set(sideTiles(t, dir).map(([x, y]) => x + ',' + y));
      const first = tiles.filter((q) => q[3] === 0).every(([x, y]) => side.has(x + ',' + y));
      const outside = tiles.every(([x, y]) => x < t.x || x >= t.x + t.w || y < t.y || y >= t.y + t.h);
      const spans = [0, 1].map((s) => Terminal.edgeSpan(t, s)), places = [0, 1, 2].map((s) => Terminal.places(t, s));
      const lanes = []; for (let p = 0; p < L; p++) if (Terminal.lane(t, p)) lanes.push(p);
      out.push({ kind, dir, L, w: k.w, n: tiles.length, round, first, outside, spans, places, lanes });
    }
    return out;
  })()`);
  const PLACES = { dom: [4, 8, 12], intl: [4, 8, 18], lcc: [4, 8, 12] }, LANES = { dom: [0, 3, 4, 7], intl: [0, 3, 6, 9], lcc: [0, 3, 4, 7] };
  for (const e of r) {
    const tag = e.kind + ' dir ' + e.dir;
    check(e.L === e.w && e.n === e.L * 3, tag + ': the reserve is three rows as wide as the plot', e);
    check(e.round && e.first && e.outside, tag + ': each tile has its place and row, the first row just outside the airside, none on the plot', e);
    check(e.spans.every(([a, z], s) => z - a === [4, 8][s] && a === e.L - z), tag + ': small and medium open the middle 4 / 8 of the first row', e.spans);
    check(e.places.join() === PLACES[e.kind].join() && e.lanes.join() === LANES[e.kind].join(), tag + ': the places ' + PLACES[e.kind].join(' / ') + ', the lanes ' + LANES[e.kind].join(','), e);
  }
}

// ── 2. the minimal airport ──
console.log('-- 2. the minimal airport --');
R(START);
{
  const s = J(`(() => {
    const t = game.buildings.find((b) => b.type === 'terminal');
    const at = (p, d) => { const [u, v] = Terminal.resPoint(t, p + 0.5, d + 0.5); return { x: Math.floor(u), y: Math.floor(v) }; };
    const stands = game.buildings.filter((b) => STAND_TYPES[b.type]).map((b) => { const e = Stands.edge(b); return { id: b.id, open: !!(e && e.open), listed: !!Stands.get(b.id) }; });
    const pave = (p, d) => { const q = at(p, d); Actions.tiles('apron', q.x, q.y, q.x, q.y); return q; };
    const ends = [pave(0, 0), pave(7, 0), pave(1, 0), pave(5, 1)].map((q) => placeCheck('standC', q).reason);
    const cells = new Set(Facing.standCells('standC').map(([x, y]) => x + ',' + y));
    const lit = Terminal.resTiles(t).filter(([x, y]) => cells.has(x + ',' + y)).map(([x, y, p, d]) => p + ':' + d);
    return { stands, ends, lit, info: Terminal.edgeInfo(t), works: Market.works().ok };
  })()`);
  check(s.stands.length === 3 && s.stands.every((x) => x.open && x.listed), 'its three stands are on the open middle and work', s.stands);
  check(/grows to medium \(rank 3\)/.test(s.ends[0]) && /grows to medium \(rank 3\)/.test(s.ends[1]) && /grows to medium \(rank 3\)/.test(s.ends[2]), 'a stand at either end of the first row is refused: it opens at medium, rank 3', s.ends);
  check(/grows to large \(rank 5\)/.test(s.ends[3]), 'a stand on the second row is refused: it opens at large, rank 5', s.ends[3]);
  check(s.lit.every((q) => /^[2-5]:0$/.test(q)), 'the free stand cells the map lights are only on the open middle of the first row', s.lit);
  check(s.info.open === 4 && s.info.all === 12 && s.info.next === 8 && s.info.nextSize === 1, 'the card: 4 of 12 places open, medium opens 8', s.info);
  check(s.works, 'the airport works');
}

// ── 3. a second terminal still built, a stand already in front of it ──
console.log('-- 3. a terminal still built --');
{
  R('Cheats.rank(2); Month.skip(); game.offer = null; Cheats.offer(); Actions.answerOffer("accept");');
  const s = J(`(() => {
    const t = game.buildings.find((b) => b.type === 'terminal');
    let t2 = null;
    for (let k = 1; k < 40 && !t2; k++) for (const sgn of [1, -1]) {
      const o = { x: t.x + (t.dir === 1 || t.dir === 3 ? 0 : sgn * (t.w + 1) * k), y: t.y + (t.dir === 1 || t.dir === 3 ? sgn * (t.h + 1) * k : 0), dir: t.dir, buy: true };
      if (placeCheck('terminalDom', o).ok) { const r = Actions.place('terminalDom', o); if (r.ok) { t2 = r.b; break; } }
    }
    if (!t2) return { none: true };
    const side = sideTiles(t2, t2.dir), m = side[Math.floor(side.length / 2)];
    Actions.tiles('apron', m[0], m[1], m[0], m[1]);
    // a taxiway from its stand to the apron of the first terminal is not needed: the test is that it is closed, not that it is joined
    const r = Actions.place('standC', { x: m[0], y: m[1] });
    if (!r.ok) return { refused: r.reason };
    const e = Stands.edge(r.b);
    return { id: r.b.id, t2: t2.id, open: e && e.open, built: e && e.built, why: e && e.why, listed: !!Stands.get(r.b.id), gaps: JSON.stringify(Asks.gaps ? Asks.gaps() : null) };
  })()`);
  check(!s.none && !s.refused, 'a second terminal is placed and a stand on its open part is allowed while it is built', s);
  if (!s.none && !s.refused) {
    check(s.open === false && s.built === true && /Opens with the terminal/.test(s.why), 'the stand is closed until the terminal is built, and its card says so', s);
    check(!s.listed, 'it is not in Stands.list (no aircraft is sent there)');
    check(!/no taxiway/.test(s.gaps), 'the first ask does not call it "no taxiway"', s.gaps);
    const day = J(`(() => { Day.runTo(20 * 60); return game.day.flights.filter((f) => f.stand === ${s.id} || f.standWas === ${s.id}).length; })()`);
    check(day === 0, 'no flight of the played day parks at it', day);
    const after = J(`(() => { Month.skip(); Construction.finishAll(); const b = run.byId.get(${s.id}), e = Stands.edge(b); return { open: e && e.open, contact: !!(Stands.get(${s.id}) && Stands.get(${s.id}).term === ${s.t2}) }; })()`);
    check(after.open, 'built, the terminal opens it', after);
  }
}

// ── 4. Expand ──
console.log('-- 4. a terminal growing --');
{
  const s = J(`(() => {
    Cheats.rank(3);
    const t = game.buildings.find((b) => b.type === 'terminal');
    const at = (p, d) => { const [u, v] = Terminal.resPoint(t, p + 0.5, d + 0.5); return { x: Math.floor(u), y: Math.floor(v) }; };
    const p = at(1, 0);                                                   // medium's place, closed at small
    const before = placeCheck('standC', p).reason;
    const ex = Actions.expand(t.id);
    Actions.tiles('apron', p.x, p.y, p.x, p.y);
    const r = Actions.place('standC', p);
    const e = r.ok ? Stands.edge(r.b) : null;
    const growing = { ok: r.ok, reason: r.reason, open: e && e.open, why: e && e.why, listed: r.ok && !!Stands.get(r.b.id) };
    Construction.finishAll();
    const done = r.ok ? { open: Stands.edge(r.b).open, listed: !!Stands.get(r.b.id) } : null;
    return { before, ex: ex.ok, growing, done, info: Terminal.edgeInfo(t) };
  })()`);
  check(/grows to medium/.test(s.before), 'before Expand the place is refused', s.before);
  check(s.ex && s.growing.ok, 'while it grows to medium a stand may be placed on the medium part', s.growing);
  check(s.growing.open === false && /has grown/.test(s.growing.why) && !s.growing.listed, '… closed until it has grown, with its reason', s.growing);
  check(s.done && s.done.open, 'grown, the stand is open', s.done);
  check(s.info.open === 8 && s.info.next === 12, 'medium: 8 of 12 open, large 12', s.info);
  // grown to large: the first row's stands on the lanes go into the gates
  const L = J(`(() => {
    const t = game.buildings.find((b) => b.type === 'terminal');
    const at = (p, d) => { const [u, v] = Terminal.resPoint(t, p + 0.5, d + 0.5); return { x: Math.floor(u), y: Math.floor(v) }; };
    // the whole reserve paved, a C stand on every free tile of the first row
    for (let p = 0; p < 8; p++) for (let d = 0; d < 3; d++) { const q = at(p, d); Actions.tiles('apron', q.x, q.y, q.x, q.y); }
    for (let p = 0; p < 8; p++) Actions.place('standC', at(p, 0));
    const onLanes = () => game.buildings.filter((b) => STAND_TYPES[b.type] && (() => { const r = Terminal.resAt(t, b.x, b.y); return r && Terminal.lane(t, r.pos); })()).length;
    const lanes0 = onLanes(), n0 = game.buildings.filter((b) => STAND_TYPES[b.type] && Terminal.resAt(t, b.x, b.y)).length;
    Cheats.rank(5);
    const ex = Actions.expand(t.id);
    Construction.finishAll();
    const mine = game.buildings.filter((b) => STAND_TYPES[b.type] && Terminal.resAt(t, b.x, b.y));
    const open = mine.filter((b) => Stands.edge(b).open && Stands.get(b.id) && Stands.get(b.id).contact).length;
    const sideways = mine.every((b) => { const n = Stands.nose(b); return n !== (t.dir + 2) % 4 && n !== t.dir; });
    const lane = placeCheck('standC', at(3, 2)).reason, far = Actions.place('standC', at(5, 2));
    const eFace = placeCheck('standE', (() => { const a = at(1, 0), b = at(2, 1); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) }; })()).reason;
    const piers = Terminal.piers(t);
    return { ex: ex.ok, lanes0, n0, lanesAfter: onLanes(), n: mine.length, open, sideways, lane, far: far.ok, eFace, piers };
  })()`);
  check(L.ex && L.lanes0 === 4 && L.lanesAfter === 0 && L.n === L.n0, 'grown to large, the four stands on the lanes moved into the gates', L);
  check(L.open === L.n && L.sideways, 'every stand is open, contact and faces its gate\'s pier', L);
  check(/lane between the gates/.test(L.lane), 'a stand on a lane is refused', L.lane);
  check(L.far, 'a C stand on a gate\'s far row is allowed', L);
  check(/head of a gate/.test(L.eFace), 'an E stand next to the building of a large terminal is refused: its place is a gate\'s head', L.eFace);
  check(L.piers.length === 2 && L.piers.some((p) => p.len === 3), 'a pier for each gate, as long as its farthest stand', L.piers);
}

// ── 5. an older save ──
console.log('-- 5. an older save --');
R(START);
{
  const s = J(`(() => {
    const t = game.buildings.find((b) => b.type === 'terminal'), F = Facing.plotFace();
    // the round-8 geometry: the plot a row deeper on its airside, the stands on the row just outside it, a fuel farm two rows out (on today's reserve)
    const st = game.buildings.filter((b) => STAND_TYPES[b.type]);
    const out = SIDE_STEP[t.dir];
    for (const b of st) { eachTile(b, (x, y, i) => { run.occ[i] = 0; }); b.x += out[0]; b.y += out[1]; const i = idx(b.x, b.y); game.layer[i] = L_APRON; run.occ[i] = b.id; }
    if (t.dir === 0) { t.y -= 1; t.h += 1; } else if (t.dir === 2) t.h += 1; else if (t.dir === 3) { t.x -= 1; t.w += 1; } else t.w += 1;
    reindex();
    const [fx, fy] = Terminal.resPoint(t, 0.5, 1.5);        // (the row beyond the old stands: after the shrink the reserve's third row)
    const farm = { id: game.nextId++, type: 'busStop', x: Math.floor(fx), y: Math.floor(fy), w: 1, h: 1, dir: 0, value: 7 * MIO, build: null };
    game.buildings.push(farm);
    delete game.resRule;
    const money0 = game.money;
    localStorage.setItem(STORE_KEYS.game, Store.packGame(game)); setGame(Store.loadGame());
    const t2 = game.buildings.find((b) => b.type === 'terminal');
    const stands = game.buildings.filter((b) => STAND_TYPES[b.type]).map((b) => { const e = Stands.edge(b); return { open: !!(e && e.open), d0: !!e && e.cells.every((c) => c.d === 0), listed: !!Stands.get(b.id) }; });
    return { h: t2.dir % 2 ? t2.w : t2.h, sold: !game.buildings.some((b) => b.id === farm.id), paid: game.money - money0, stands, rep: game.resReport, rule: game.resRule };
  })()`);
  check(s.h === 2 && s.rule === 1, 'the plot is two rows deep again', s);
  check(s.sold && s.paid === 7 * 1e6, 'the building on the reserve is sold for its whole value', s);
  check(s.stands.length === 3 && s.stands.every((x) => x.open && x.d0 && x.listed), 'the stands moved to the first row and work', s.stands);
  check(s.rep && s.rep.shallower === 1 && s.rep.moved === 3 && s.rep.sold.length === 1, 'game.resReport says what changed', s.rep);
}

// ── 6. the offers ──
console.log('-- 6. the offers held back by full stands --');
R(START + ' Cheats.rank(3); Month.skip(); game.offer = null; Cheats.offer(); Actions.answerOffer("accept");');
{
  const light = J(`Airlines.crowd()`);
  check(light === null, 'the stands light: no crowd', light);
  const s = J(`(() => {
    const id = Object.keys(game.airlines)[0], al = game.airlines[id];
    const ratio = () => Load.stands('C').ratio;
    // more flights a day until the C stands pass OFFER_SLOW_LOAD, then OFFER_STOP_LOAD
    const at = (lim) => { for (let k = 0; k < 400 && ratio() < lim; k++) { al.flights += 1; run.netVersion++; game.day = null; Day.begin(DAY_START); } return Math.round(ratio() * 100); };
    const slow = at(OFFER_SLOW_LOAD + 0.02), hSlow = Airlines.holdBack(), cSlow = Airlines.crowd();
    game.offer = null; game.offerNext = game.month;
    const earlyOffer = Airlines.maybeOffer();
    game.offer = null; game.offerNext = game.month - AIRLINE_OFFER_MONTHS;
    const lateOffer = Airlines.maybeOffer();
    game.offer = null;
    const stop = at(OFFER_STOP_LOAD + 0.02), hStop = Airlines.holdBack();
    game.offerNext = 0;
    const none = Airlines.maybeOffer();
    const who = Airlines.whoComes().filter((w) => w.wait).map((w) => w.text);
    return { slow, cSlow, hSlow: hSlow && hSlow.text, slowKind: hSlow && hSlow.kind, early: !!earlyOffer, late: !!lateOffer, stop, hStop: hStop && hStop.text, offers: hStop && hStop.offers, none: none === null, who: who.slice(0, 2) };
  })()`);
  check(s.cSlow && s.cSlow.code === 'C' && !s.cSlow.stop, 'past OFFER_SLOW_LOAD: crowd on the C stands, not stopped', s);
  check(s.slowKind === 'crowd' && /half as often/.test(s.hSlow), 'holdBack says the airlines ask half as often', s.hSlow);
  check(!s.early && s.late, 'an offer comes only after 2 × AIRLINE_OFFER_MONTHS', { early: s.early, late: s.late });
  check(s.offers && /No offers from airlines whose aircraft need C stands/.test(s.hStop), 'past OFFER_STOP_LOAD: no offers from the C airlines, with the stands named', s.hStop);
  check(s.none, 'maybeOffer gives no offer', s.none);
  check(s.who.length === 0 || s.who.every((t) => t === 'Waiting: the stands are full'), '"Who comes if…" says the stands are full', s.who);
}

// ── 7. an unhappy airline leaves a short terminal ──
console.log('-- 7. an airline leaves a short terminal --');
R(START + ' Cheats.rank(3); Month.skip(); game.offer = null; Cheats.offer(); Actions.answerOffer("accept"); Construction.finishAll();');
{
  const s = J(`(() => {
    const t = game.buildings.find((b) => b.type === 'terminal');
    let t2 = null;
    for (let k = 1; k < 40 && !t2; k++) for (const sgn of [1, -1]) {
      const o = { x: t.x + (t.dir === 1 || t.dir === 3 ? 0 : sgn * (t.w + 1) * k), y: t.y + (t.dir === 1 || t.dir === 3 ? sgn * (t.h + 1) * k : 0), dir: t.dir, buy: true };
      if (placeCheck('terminalDom', o).ok) { const r = Actions.place('terminalDom', o); if (r.ok) { t2 = r.b; break; } }
    }
    if (!t2) return { none: true };
    Construction.finishAll();
    const id = Object.keys(game.airlines).find((x) => game.airlines[x].term === t.id);
    const al = game.airlines[id];
    al.term = t.id; al.mood = 30;
    const short = () => Market.bottlenecks().some((s) => s.term === t.id);
    for (let k = 0; k < 80 && !short(); k++) { al.flights += 1; game.day = null; Day.begin(DAY_START); }
    const shortBefore = short();
    const was = al.term;
    Airlines.month();
    return { shortBefore, was, now: al.term, t2: t2.id, term2: al.term2 || null };
  })()`);
  if (s.none) check(false, 'room for a second domestic terminal', s);
  else {
    check(s.shortBefore, 'the first terminal is short with the airline\'s flights', s);
    check(s.now === s.t2 || s.term2 === s.t2, 'the unhappy airline moved (or split) to the empty terminal of its kind', s);
  }
}

// ── 8. (2026-12-21) no jet bridge at a low-cost terminal: its stand's bridge is refused with the reason, Buy all offers none; a domestic one's is sold ──
console.log('-- 8. jet bridges by kind --');
R(START + ' Cheats.rank(3);');
{
  const s = J(`(() => {
    const t = game.buildings.find((b) => b.type === 'terminal');
    const dom = Stands.list().find((st) => st.term === t.id);
    const domOk = upgradeCheck(dom.b, 'bridge').ok;
    t.kind = 'lcc'; run.netVersion++;
    const lc = upgradeCheck(dom.b, 'bridge'), plan = Stands.bridgePlan(t.id, Infinity), act = Actions.bridges(t.id, Infinity);
    t.kind = 'dom'; run.netVersion++;
    return { domOk, lcc: lc.ok, reason: lc.reason, plan: plan.n, act: !!act.ok, bridges: game.buildings.filter((b) => b.up && b.up.bridge).length };
  })()`);
  check(s.domOk, 'a stand at a domestic terminal may have a jet bridge', s);
  check(!s.lcc && /low-cost terminal has no jet bridges/.test(s.reason || ''), 'a stand at a low-cost terminal is refused a jet bridge, with the reason', s);
  check(s.plan === 0 && !s.act && s.bridges === 0, 'the terminal card\'s Buy all buys none at a low-cost terminal', s);
}

console.log('\n' + (fails.length ? fails.length + ' FAIL' : 'all ok'));
process.exit(fails.length ? 1 : 0);
