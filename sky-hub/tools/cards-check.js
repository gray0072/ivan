#!/usr/bin/env node
'use strict';

// Sky Hub — the cards' one decision and one buy button (playtest round 7 · group Д+Е), held against the sim:
//   · numbers a child reads (core/i18n.js): fmtMoney says "< 1 k" under a thousand and one decimal under ten thousand, fmtCount gives a count exactly under
//     10 000, to the hundred under a million, then "1.5 M" — in English and Russian;
//   · a terminal is called the same everywhere (bTitle, sim/state.js): its kind's name alone when it is the only one, "… #1" / "… #2" when there are two;
//   · the buy row (TerminalCard.buyStep, ui/terminalcard.js — rule 13, round 10): "Buy 1" always first — dim with the price when not even one, dim with the
//     reason when a rank or a requirement stops it —, beside it "Buy all (N)" when the money covers all that is left, else "Buy 10" when it covers ten, else
//     nothing; no row when there is no room — on a made-up plan and on the real Terminal.buyPlan;
//   · the jet bridges' row (Stands.bridgePlan) counts every contact stand, the E and F stands first (2026-12-20), and its "Buy all (N)" (buyStep's o.all)
//     is always there — dim with the whole price against the money when it does not reach;
//   · the terminal card's best action (Market.terminalBest) is one of its kinds with its reason, and buys only what is short;
//   · Development's bottlenecks (Market.blocks): a head, each row with a text and a way out, and no "wait for flights, not for room" line for a kind whose
//     terminal is short;
//   · the tray's short form of a task (Tasks.label(k).short) is at most four words, the whole sentence its `text`.
// Prints each check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/cards-check.js
// Run it after changing core/i18n.js (fmtMoney, fmtCount), sim/state.js (bTitle), ui/terminalcard.js (buyStep), sim/stands.js (bridgePlan), sim/market.js
// (terminalBest, blocks) or sim/tasks.js (label).

const fs = require('fs'), path = require('path'), vm = require('vm');
const { load, root } = require('./sim-files');

const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };

const ctx = load({ minimal: true });
vm.runInContext(fs.readFileSync(path.join(root, 'ui/terminalcard.js'), 'utf8'), ctx, { filename: 'ui/terminalcard.js' });
// the numbers' spaces are no-break spaces in the page: read them as plain ones
const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')').replace(/[\u00a0\u202f]/g, ' '));
// (2026-12-20) a real E stand at the head of a gate of terminal `t` (the two far rows of its two columns, the first gate whose head is free), on fresh
// apron → its id, or the reason it was refused
const HEAD_E = (t) => `(() => { const t = ${t};
  for (const g of TERMINAL_KINDS[t.kind].gates) {
    const cells = [];
    for (const p of [g, g + 1]) for (const d of [1, 2]) { const q = Terminal.resPoint(t, p + 0.5, d + 0.5); cells.push([Math.floor(q[0]), Math.floor(q[1])]); }
    if (cells.some(([x, y]) => run.occ[idx(x, y)])) continue;
    for (const [x, y] of cells) if (game.layer[idx(x, y)] !== L_APRON) Actions.tiles('apron', x, y, x, y);
    const r = Actions.place('standE', { x: Math.min(...cells.map((c) => c[0])), y: Math.min(...cells.map((c) => c[1])) });
    return r.ok ? r.b.id : r.reason;
  }
  return 'no free gate head'; })()`;
r('I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 7, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll();');

// ── 1. numbers ──
const money = j('[0, 400, -400, 1500, 9940, 12345, 2.5e6].map(fmtMoney)');
check(JSON.stringify(money) === JSON.stringify(['0', '< 1 k', '> −1 k', '1.5 k', '9.9 k', '12 k', '2.5 M']), 'fmtMoney: "< 1 k", one decimal under 10 k', money);
const count = j('[7, 1234, 12345, 987654, 1.5e6, 14.7e6].map(fmtCount)');
check(JSON.stringify(count) === JSON.stringify(['7', '1 234', '12 300', '987 700', '1.5 M', '14.7 M']), 'fmtCount: exact under 10 000, to the hundred, then millions', count);
r('I18N.set("ru", false)');
const ru = j('[400, 1500, 2.5e6].map(fmtMoney).concat([12345, 1.5e6].map(fmtCount))');
check(ru[0] === '< 1 тыс.' && ru[1] === '1,5 тыс.' && ru[2] === '2,5 млн' && ru[3] === '12 300' && ru[4] === '1,5 млн', 'the same in Russian (decimal comma, тыс., млн)', ru);
r('I18N.set("en", false)');

// ── 2. one name for a terminal ──
const one = j('Terminal.list().map(bTitle)');
check(one.length === 1 && !/#/.test(one[0]), 'the only terminal of its kind has no number', one);
r('(() => { const t = Terminal.list()[0]; addBuilding({ type: "terminal", kind: t.kind, size: t.size, x: t.x, y: t.y + 40, w: t.w, h: t.h, dir: 0, value: 1 }); Construction.finishAll(); })()');
const two = j('Terminal.list().map(bTitle)');
check(two.length === 2 && /#1$/.test(two[0]) && /#2$/.test(two[1]) && two[0].replace(' #1', '') === two[1].replace(' #2', ''), 'two of a kind: "… #1" and "… #2"', two);
check(j('Market.termLabel(Terminal.list()[1])') === two[1], 'the bottlenecks name it the same (Market.termLabel)');
r('(() => { const b = Terminal.list()[1]; game.buildings.splice(game.buildings.indexOf(b), 1); run.byId.delete(b.id); run.netVersion++; })()');

// ── 3. the buy row: Buy 1 first, the bigger step beside it ──
// a made-up plan: room 20 at 1 M each, the money decides
r(`var fakePlan = (room, unit, stop, reason) => (n) => { const want = n === Infinity ? room : Math.min(n, room), can = stop ? 0 : Math.min(want, Math.floor(game.money / unit));
  return { ok: can > 0, n: can, room, unit, cost: can * unit, rest: (want - can) * unit, stop: stop || (can < want ? 'money' : null), reason: stop ? reason : can ? null : 'Not enough money', needs: stop ? [reason] : null }; };
  var step = (p, o) => { const h = TerminalCard.buyStep(p, (n) => 'x:' + (n === Infinity ? 'all' : n), o); const re = /data-act="([^"]*)"( disabled)?><span>(.*?)<\\/span><small>(.*?)<\\/small>/g, out = []; let m;
    while ((m = re.exec(h))) out.push({ act: m[1], off: !!m[2], label: m[3], small: m[4] });
    return out.length ? Object.assign(out[0], { big: out[1] || null, last: out.length > 1 ? out[out.length - 1] : null, count: out.length }) : null; };`);
// o.all (the jet bridges): "Buy all" stays, dim with the whole price, when the money does not reach it
const atAll = (m, room) => j('(game.money = ' + m + ', step(fakePlan(' + room + ', MIO), { all: true }))');
let sa = atAll('25 * MIO', 20);
check(sa && sa.count === 2 && sa.big.act === 'x:all' && !sa.big.off, 'o.all, money for all: "Buy 1" + "Buy all (20)"', sa);
sa = atAll('12 * MIO', 20);
check(sa && sa.count === 3 && sa.big.act === 'x:' + j('BULK_STEP') && !sa.big.off && sa.last.act === 'x:all' && sa.last.off && /Buy all \(20\)/.test(sa.last.label) && /20 M/.test(sa.last.small) && /8 M short/.test(sa.last.small),
  'o.all, money for ten: "Buy 1" + "Buy 10" + "Buy all (20)" dim, "Needs 20 M: you have 12 M, 8 M short"', sa);
sa = atAll('3 * MIO', 4);
check(sa && sa.count === 2 && !sa.off && sa.big.act === 'x:all' && sa.big.off && /1 M short/.test(sa.big.small), 'o.all, money for three of four: "Buy all (4)" dim, 1 M short', sa);
sa = atAll('0.5 * MIO', 4);
check(sa && sa.count === 2 && sa.off && sa.big.off && /4 M/.test(sa.big.small), 'o.all, no money: both dim, "Buy all" with the whole price', sa);
check(j('(game.money = 99 * MIO, step(fakePlan(20, MIO, "no", "From rank 3"), { all: true }))').count === 1, 'o.all, a requirement stops it: "Buy 1" alone with the reason');
const at = (m, room, stop, reason) => j('(game.money = ' + m + ', step(fakePlan(' + room + ', MIO' + (stop ? ', ' + JSON.stringify(stop) + ', ' + JSON.stringify(reason) : '') + ')))');
let s = at('25 * MIO', 20);
check(s && s.act === 'x:1' && !s.off && s.big && s.big.act === 'x:all' && /Buy all \(20\)/.test(s.big.label), 'money for all: "Buy 1" + "Buy all (20)"', s);
s = at('12 * MIO', 20);
check(s && s.act === 'x:1' && !s.off && s.big && s.big.act === 'x:' + j('BULK_STEP'), 'money for ten: "Buy 1" + "Buy ' + j('BULK_STEP') + '"', s);
s = at('3 * MIO', 20);
check(s && s.act === 'x:1' && !s.off && /Buy 1/.test(s.label) && s.count === 1, 'money for three: "Buy 1" alone', s);
s = at('0.5 * MIO', 20);
check(s && s.act === 'x:1' && s.off && /1 M/.test(s.small) && s.count === 1, 'no money: "Buy 1" dim, with the price', s);
s = at('99 * MIO', 20, 'no', 'From rank 3');
check(s && s.off && /rank 3/.test(s.small) && s.count === 1, 'a requirement stops it: dim, with the reason', s);
check(j('(game.money = 99 * MIO, TerminalCard.buyStep(fakePlan(0, MIO), (n) => "x"))') === '', 'no room: no button');
s = at('25 * MIO', 1);
check(s && s.act === 'x:1' && !s.off && s.count === 1, 'one left: "Buy 1", not "Buy all (1)"', s);
// the real plan of the counters
r('var T0 = Terminal.list()[0]; game.rank = 4; T0.size = 2; Terminal.ensure(T0); Reserve.arrange(T0);');
const real = j('(game.money = 1e12, step((n) => Terminal.buyPlan(T0, "counters", n)))');
const room = j('Terminal.max(T0).counters - T0.desks.counters');
check(room > 1 && real && real.act === 'x:1' && real.big && real.big.act === 'x:all' && real.big.label.indexOf('(' + room + ')') > 0, 'the real counters: money for all → "Buy 1" + "Buy all (' + room + ')"', real);
const poor = j('(game.money = Math.round(DESK_PRICE.counters * priceMul() * 3.5), step((n) => Terminal.buyPlan(T0, "counters", n)))');
check(poor && poor.act === 'x:1' && !poor.off && poor.count === 1, 'the real counters: money for three → "Buy 1" alone', poor);

// ── 4. jet bridges: every contact stand, E and F first ──
const br = j('(game.money = 1e12, (() => { const p = Stands.bridgePlan(T0.id, Infinity); const codes = p.ids.map((id) => Stands.list().find((x) => x.id === id).code); return { room: p.room, codes, c: Stands.list().filter((x) => x.term === T0.id && x.code === "C" && !x.bridge).length }; })())');
check(br.room > 0 && br.room === br.codes.length && br.room === br.c, 'C stands only: the jet bridges\' row takes every C stand', br);
// one E stand at the head of a gate among the C stands: the row counts it too, and puts it first (then it goes again)
const eid = j(HEAD_E('T0'));
const br2 = j('(() => { const p = Stands.bridgePlan(T0.id, Infinity); const out = { e: ' + JSON.stringify(eid) + ', room: p.room, codes: p.ids.map((id) => Stands.list().find((x) => x.id === id).code) }; if (typeof out.e === "number") Actions.demolish(out.e); return out; })()');
check(br2.room === br.room + 1 && br2.codes[0] === 'E' && br2.codes.slice(1).every((c) => c === 'C'), 'one E stand among C stands: the row counts it and takes it first', br2);

// ── 5. the best action and the bottlenecks, through a day of flights ──
r('game.money = 900 * MIO; Month.skip(); if (game.offer) Actions.answerOffer("accept"); Month.skip(); while (game.phase === "day" && game.clock < 20 * 60) Day.runTo(Math.min(20 * 60, game.clock + 30));');
const KINDS = ['none', 'ok', 'desks', 'bags', 'expand', 'refit', 'another'];
for (const b of j('Terminal.list().map((b) => b.id)')) {
  const best = j('Market.terminalBest(run.byId.get(' + b + '))'), load = j('Market.terminalLoad(run.byId.get(' + b + '))');
  check(KINDS.indexOf(best.kind) >= 0 && (best.kind === 'none' || typeof best.why === 'string' && best.why.length > 4), 'terminal ' + b + ': one best action with its reason', best);
  if (best.kind === 'desks') check(load.res && load.res[best.res] && load.res[best.res].ratio >= 1 - 1e-9 || best.res === load.worst, 'terminal ' + b + ': it buys only the desk that is short', { best, worst: load.worst });
}
const B = j('Market.blocks()');
check(typeof B.head === 'string' && /of/.test(B.head) && Array.isArray(B.rows) && Array.isArray(B.wait), 'Market.blocks: a head, rows and wait lines', B.head);
check(B.rows.every((x) => x.text && x.way), 'every bottleneck row has a text and a way out', B.rows);
check(B.rows.every((x) => !x.way || x.text.toLowerCase().indexOf(x.way.toLowerCase()) < 0), 'no way out only repeats its row', B.rows);
const shortKinds = j('Market.summary().short.filter((x) => x.term).map((x) => run.byId.get(x.term).kind)');
const waitWrong = B.wait.filter((w) => /not for room/.test(w) && shortKinds.some((k) => w.indexOf(j('TERMINAL_KINDS[' + JSON.stringify(k) + '].name ? tr(TERMINAL_KINDS[' + JSON.stringify(k) + '].name).toLowerCase() : ""')) === 0));
check(waitWrong.length === 0, 'no "wait for flights, not for room" for a kind whose terminal is short', waitWrong);
check(B.wait.every((w) => !/\d \d\d[1-9]/.test(w.replace(/\d+ \d\d0 passengers/, ''))), 'the waiting counts are rounded to the hundred', B.wait);

// ── 6. the tray's short form ──
const tasks = j('(() => { const out = []; for (const f of game.day ? game.day.flights : []) { for (const kind of ["stand", "turn", "deice", "board", "greet"]) { const L = Tasks.label({ kind, target: f.id, t0: game.clock, due: game.clock + 10 }); out.push({ short: L.short, text: L.text }); } if (out.length >= 10) break; } return out; })()');
check(tasks.length > 0, 'there are flights to label', tasks.length);
check(tasks.every((t) => t.short && t.short.split(/\s+/).length <= 4 && t.text.length > t.short.length), 'a task\'s short form is at most four words, the sentence its tooltip', tasks.filter((t) => !t.short || t.short.split(/\s+/).length > 4).slice(0, 3));

console.log(fails.length ? fails.length + ' FAILED: ' + fails.join('; ') : 'all ' + 'checks passed');
process.exit(fails.length ? 1 : 0);
