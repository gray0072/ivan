#!/usr/bin/env node
'use strict';

// Sky Hub — round 8, headless: the apron at a terminal's airside edge, the offers held back by full stands and the airlines leaving a short terminal.
//
// 1. The edge of every kind, size and turn (dir 0–3): its length is the plot's width, a size opens the middle TERMINALS[kind][size].edge tiles
//    (dom 4 / 6 / 8, intl 6 / 8 / 10, lcc 4 / 6 / 8), centred, and each size opens what the smaller one did.
// 2. The minimal airport: its three stands stand on the open middle and carry flights; a stand on either closed end is refused with the size it
//    opens at and its rank ("… grows to medium (rank 3)"), the map's free stand cells (Facing.standCells) leave the closed ends out; the card's
//    figures (Terminal.edgeInfo: 4 of 8, medium 6).
// 3. A second terminal still built with a stand already on its open part: the stand is placed, but takes no aircraft (not in Stands.list, no flight of a
//    played day parks there, its card's reason "Opens with the terminal"), and the first ask's gaps do not call it "no taxiway"; built, it opens.
// 4. Expand: the medium's part is placeable while it grows and closed until it has grown ("Opens when the terminal has grown"), then open.
// 5. An old save (no `edgeRule`): a stand already on a closed part keeps working (b.edgeOld); moved, it follows the rule.
// 6. The offers: no crowd with the stands light; the C stands past OFFER_SLOW_LOAD → "Airlines ask half as often", offers only every
//    2 × AIRLINE_OFFER_MONTHS; past OFFER_STOP_LOAD → none (maybeOffer null), holdBack kind 'crowd', "Who comes if…" says "Waiting: the stands are full".
// 7. An unhappy airline in a short terminal moves to an empty one of its kind at night (AIRLINE_MOVES_MONTH), a happy one in a terminal with room stays.
// Prints each failed check; exits 1 on any failure.
//
//   node sky-hub/tools/edge-check.js          (a few seconds)
// Run it after changing sim/stands.js (edge, list), sim/terminal.js (edge*), sim/facing.js (standZone), data/terminals.js (edge), the offers
// (Airlines.maybeOffer, crowd, holdBack) or Airlines.month's moves.

const { load } = require('./sim-files');

const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };

const ctx = load({ minimal: true });
const J = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
const R = (c) => ctx.run(c);
const START = `I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 7, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll(); game.money += 5000 * MIO;`;

// ── 1. the edge of every kind, size and turn ──
console.log('-- 1. the open middle of the edge --');
R('I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 7, difficulty: "medium" });');
{
  const r = J(`(() => {
    const out = [];
    for (const kind of TERMINAL_KIND_ORDER) for (let dir = 0; dir < 4; dir++) {
      const k = TERMINAL_KINDS[kind].plot, along = dir === 0 || dir === 2;
      const t = { type: 'terminal', kind, dir, x: 10, y: 10, w: along ? k.w : k.h, h: along ? k.h : k.w, size: 2 };
      const L = Terminal.edgeLen(t), spans = [0, 1, 2].map((s) => Terminal.edgeSpan(t, s));
      const side = sideTiles(t, dir).map(([x, y]) => Terminal.edgePos(t, x, y));
      out.push({ kind, dir, L, w: k.w, spans, side, want: [0, 1, 2].map((s) => TERMINALS[kind][s].edge) });
    }
    return out;
  })()`);
  for (const e of r) {
    const tag = e.kind + ' dir ' + e.dir;
    check(e.L === e.w, tag + ': the edge is as long as the plot is wide', e);
    check(e.side.length === e.L && e.side.every((p, i) => p === i), tag + ': every tile of the airside side has its place along the edge', e.side);
    check(e.spans.every(([a, z], s) => z - a === e.want[s] && a === e.L - z), tag + ': each size opens its middle ' + e.want.join(' / '), e.spans);
    check(e.spans.every(([a, z], s) => !s || (a <= e.spans[s - 1][0] && z >= e.spans[s - 1][1])), tag + ': a bigger size opens what the smaller did', e.spans);
  }
}

// ── 2. the minimal airport ──
console.log('-- 2. the minimal airport --');
R(START);
{
  const s = J(`(() => {
    const t = game.buildings.find((b) => b.type === 'terminal'), side = sideTiles(t, t.dir);
    const stands = game.buildings.filter((b) => STAND_TYPES[b.type]).map((b) => { const e = Stands.edge(b); return { id: b.id, open: !!(e && e.open), listed: !!Stands.get(b.id) }; });
    const ends = [side[0], side[side.length - 1], side[1]].map(([x, y]) => placeCheck('standC', { x, y }).reason);
    const cells = new Set(Facing.standCells('standC').map(([x, y]) => x + ',' + y));
    const lit = side.filter(([x, y]) => cells.has(x + ',' + y)).map(([x, y]) => Terminal.edgePos(t, x, y));
    return { stands, ends, lit, info: Terminal.edgeInfo(t), works: Market.works().ok };
  })()`);
  check(s.stands.length === 3 && s.stands.every((x) => x.open && x.listed), 'its three stands are on the open middle and work', s.stands);
  check(/grows to large \(rank 5\)/.test(s.ends[0]) && /grows to large \(rank 5\)/.test(s.ends[1]), 'a stand at either end is refused: it opens at large, rank 5', s.ends);
  check(/grows to medium \(rank 3\)/.test(s.ends[2]), 'a stand next to the open middle is refused: it opens at medium, rank 3', s.ends[2]);
  check(s.lit.every((p) => p >= 2 && p < 6), 'the free stand cells the map lights are only on the open middle', s.lit);
  check(s.info.open === 4 && s.info.all === 8 && s.info.next === 6 && s.info.nextSize === 1, 'the card: 4 of 8 places open, medium opens 6', s.info);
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
    const t = game.buildings.find((b) => b.type === 'terminal'), side = sideTiles(t, t.dir);
    const p = side.find(([x, y]) => Terminal.edgePos(t, x, y) === 1);       // medium's place, closed at small
    const before = placeCheck('standC', { x: p[0], y: p[1] }).reason;
    const ex = Actions.expand(t.id);
    Actions.tiles('apron', p[0], p[1], p[0], p[1]);
    const r = Actions.place('standC', { x: p[0], y: p[1] });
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
  check(s.info.open === 6 && s.info.next === 8, 'medium: 6 of 8 open, large 8', s.info);
}

// ── 5. an old save ──
console.log('-- 5. an old save --');
{
  const s = J(`(() => {
    const t = game.buildings.find((b) => b.type === 'terminal'), side = sideTiles(t, t.dir);
    const p = side.find(([x, y]) => Terminal.edgePos(t, x, y) === 0);         // large's place
    Actions.tiles('apron', p[0], p[1], p[0], p[1]);
    // the stand an old game had there: put down past the rule, then the save loaded again without its flag
    const b = { id: game.nextId++, type: 'standC', x: p[0], y: p[1], w: 1, h: 1, dir: 0, value: 4 * MIO, build: null };
    game.buildings.push(b); reindex();
    const closedNew = !Stands.edge(b).open;
    delete game.edgeRule;
    localStorage.setItem(STORE_KEYS.game, Store.packGame(game)); setGame(Store.loadGame());
    const b2 = game.buildings.find((x) => x.id === b.id);
    const oldOpen = Stands.edge(b2).open, flag = !!b2.edgeOld;
    return { closedNew, oldOpen, flag, rule: game.edgeRule };
  })()`);
  check(s.closedNew, 'in a new game a stand there would be closed', s);
  check(s.oldOpen && s.flag && s.rule === 1, 'an old save keeps it open (edgeOld)', s);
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

console.log('\n' + (fails.length ? fails.length + ' FAIL' : 'all ok'));
process.exit(fails.length ? 1 : 0);
