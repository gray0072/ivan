#!/usr/bin/env node
'use strict';

// Sky Hub — playtest round 6 · group 5, headless: buying in bulk and the Development screen's "Best things to do now".
//
// Part 1, bulk buying (sim/terminal.js buyPlan, sim/placement.js upgradePlan, sim/stands.js bridgePlan, sim/actions.js buyDesks / upgradeMany / bridges, sim/lacks.js bought):
//   · the plan of "Buy 10" and "Buy all" sums the price exactly (n × the desk's price) and buying them is the same as buying one by one (money, desks, the building's value);
//   · the terminal's limit caps it ("Buy 1000" buys what is left, says it is the most it can take, and a second try changes nothing);
//   · the money caps it: a partial purchase buys as many as it can pay, says "7 of 10" and what the rest costs, and none is bought (nothing changes, the refusal names the price) when not even one is affordable;
//   · a terminal still being built, a kind a terminal has none of, an upgrade that waits for its rank, a jet bridge at rank 1: nothing is bought, the reason is the rank or the build;
//   · vehicles (a fuel farm's trucks, up to 8): n levels cost n times the price, a refit's price grows with its level exactly as buying them one by one; jet bridges go to the E and F stands first.
//     (2026-12-20) The jet bridges go to every contact stand of the terminal, C stands too, the E and F ones first.
// Part 2, the advice (sim/advice.js): the bot plays Sweden's capital (Medium, seed 1) to month 60 and at months 12, 30 and 60 (`--quick`: 12 and 30) the three recommendations are
// printed and checked: deterministic (twice the same, and the same again in a second game of the same seed), the state unchanged by asking, at most ADVICE_TOP and not empty,
// each affordable now or within ADVICE_SOON_MONTHS of earnings, a 'pays' one really pays back within ADVICE_PAYBACK_MAX (the card's own numbers), a 'rank' one is backed by a real
// bottleneck (a full runway, a full hall, passengers of a kind with no terminal), its tool is open at this rank and its card or terminal exists, a desk purchase can be done in full.
// Round 7 · group B: at rank 2 with no team the first team is advised (the busiest service by hand, "−N tasks a day", the Ops centre at its step 1), once with the owner's
// "Hire your first team" ask (one card for both); after the first team a team only for a service with ADVICE_TEAM_TASKS tasks a day or more.
// The groups of the screen: nothing twice, nothing locked in an open group, a "not worth it" row has its reason, nothing that never pays back is advised.
// Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/advice-check.js          all (about 2.5 minutes: the bot plays 60 months)
//   node sky-hub/tools/advice-check.js --quick  months 12 and 30 only (about a minute)
// Run it after changing sim/advice.js, sim/terminal.js buyPlan, sim/placement.js upgradePlan, sim/stands.js bridgePlan, ADVICE_* / BULK_* in constants.js, sim/invest.js, sim/market.js terminalLoad.

const { load } = require('./sim-files');
const { play } = require('./bot');

const quick = process.argv.includes('--quick');
const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };

// ───────────────────────── part 1: bulk buying ─────────────────────────
function fresh() {
  const ctx = load({ minimal: true });
  ctx.run('I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 7, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll(); game.rank = 9; game.money = 5000 * MIO;');
  // the minimal airport's domestic terminal grown to its large size (the card of a big airport: many desks to buy); its stands off the lanes into
  // the gates, as a growth does (Construction.done)
  ctx.run('(() => { const b = Terminal.list()[0]; b.size = 2; b.build = null; Terminal.ensure(b); Reserve.arrange(b); })()');
  ctx.run('globalThis.__ev = []; for (const k of ["deskBought", "upgraded", "cantBuild"]) GameEvents.on(k, (d) => __ev.push([k, d.bought || 1, d.cost || 0]));');
  return ctx;
}
const J = (ctx, c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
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

{
  const A = fresh();
  const id = J(A, 'Terminal.list()[0].id');
  const st = () => J(A, '(() => { const b = run.byId.get(' + id + '); return { money: game.money, counters: b.desks.counters, lanes: b.desks.lanes, value: b.value }; })()');
  const unit = J(A, 'Math.round(DESK_PRICE.counters * priceMul())');
  const max = J(A, 'Terminal.max(run.byId.get(' + id + ')).counters'), s0 = st(), room = max - s0.counters;
  check(room > 10, 'a large terminal has more than ' + 10 + ' counters left to buy', { max, installed: s0.counters, room });

  const p10 = J(A, 'Terminal.buyPlan(run.byId.get(' + id + '), "counters", 10)');
  check(p10.ok && p10.n === 10 && p10.cost === 10 * unit && p10.stop === null && p10.left === 0, 'Buy 10: the plan sums to 10 × the price', { n: p10.n, cost: p10.cost, unit });
  const pAll = J(A, 'Terminal.buyPlan(run.byId.get(' + id + '), "counters", Infinity)');
  check(pAll.ok && pAll.n === room && pAll.cost === room * unit && pAll.stop === null, 'Buy all: the plan takes everything up to the limit', { n: pAll.n, room });
  check(JSON.stringify(st()) === JSON.stringify(s0), 'a plan changes nothing');

  const r10 = J(A, 'Actions.buyDesks(' + id + ', "counters", 10)');
  const s1 = st();
  check(r10.ok && r10.n === 10 && s0.money - s1.money === 10 * unit && s1.counters === s0.counters + 10 && s1.value - s0.value === 10 * unit, 'Buy 10: ten desks, the money, the value', { r: r10.n, spent: s0.money - s1.money });
  const ev = J(A, '__ev');
  check(ev.length === 1 && ev[0][0] === 'deskBought' && ev[0][1] === 10, 'Buy 10 is one purchase: one event', ev);
  check(/bought 10 for/.test(A.run('Lacks.bought(' + JSON.stringify(r10) + ', "Check-in counters")')), 'the line after Buy 10 says what was bought', A.run('Lacks.bought(' + JSON.stringify(r10) + ', "Check-in counters")'));

  // the same ten, one by one, in another game
  const B = fresh();
  for (let i = 0; i < 10; i++) B.run('Actions.buyDesk(' + id + ', "counters")');
  const sb = J(B, '(() => { const b = run.byId.get(' + id + '); return { money: game.money, counters: b.desks.counters, lanes: b.desks.lanes, value: b.value }; })()');
  check(JSON.stringify(sb) === JSON.stringify(s1), 'Buy 10 equals ten single purchases (money, desks, value)', { bulk: s1, single: sb });

  // the limit
  const rBig = J(A, 'Actions.buyDesks(' + id + ', "counters", 1000)');
  const s2 = st();
  check(rBig.ok && rBig.n === room - 10 && s2.counters === max && rBig.stop === 'max', 'Buy 1000: only what the terminal can still take, stopped by its limit', { n: rBig.n, stop: rBig.stop });
  check(/most it can take/.test(A.run('Lacks.bought(' + JSON.stringify(rBig) + ', "Check-in counters")')), 'the line says it is the most it can take');
  const rNo = J(A, 'Actions.buyDesks(' + id + ', "counters", 5)');
  check(!rNo.ok && JSON.stringify(st()) === JSON.stringify(s2), 'at the limit nothing more is bought and nothing changes', rNo.reason);
  const booth = J(A, 'Terminal.buyPlan(run.byId.get(' + id + '), "booths", Infinity)');
  check(!booth.ok && booth.stop === 'max' && booth.room === 0, 'a domestic terminal has no passport booths to buy', booth.reason);

  // the money: a partial purchase
  const C = fresh();
  C.run('game.money = ' + (7 * unit + 123));
  const rp = J(C, 'Actions.buyDesks(' + id + ', "counters", 10)');
  const sc = J(C, '(() => { const b = run.byId.get(' + id + '); return { money: game.money, counters: b.desks.counters }; })()');
  check(rp.ok && rp.n === 7 && rp.left === 3 && rp.rest === 3 * unit && rp.stop === 'money' && sc.money === 123 && sc.counters === s0.counters + 7, 'Buy 10 with the money for 7: buys 7, 3 left over, the rest costs 3 × the price', { n: rp.n, left: rp.left, rest: rp.rest, money: sc.money });
  const txt = C.run('Lacks.bought(' + JSON.stringify(rp) + ', "Check-in counters")');
  check(/7 of 10/.test(txt) && /3 more cost/.test(txt) && /Out of money/.test(txt), 'the line says "7 of 10", that the money ran out and what 3 more cost', txt);
  // the all-in plan under a short purse equals what the money covers
  const pa = J(C, 'Terminal.buyPlan(run.byId.get(' + id + '), "counters", Infinity)');
  check(pa.n === 0 && pa.stop === 'money', 'Buy all with less than one desk of money buys none', { n: pa.n });
  // none affordable → nothing changes, the refusal names the price
  C.run('game.money = ' + (unit - 1) + '; __ev.length = 0');
  const before = J(C, '(() => { const b = run.byId.get(' + id + '); return { money: game.money, counters: b.desks.counters, value: b.value }; })()');
  const rz = J(C, 'Actions.buyDesks(' + id + ', "counters", 10)');
  const after = J(C, '(() => { const b = run.byId.get(' + id + '); return { money: game.money, counters: b.desks.counters, value: b.value }; })()');
  check(!rz.ok && JSON.stringify(before) === JSON.stringify(after), 'not even one affordable: nothing is bought, nothing changes', rz.reason);
  const tz = C.run('Lacks.text(' + JSON.stringify(rz) + ')');
  check(/Needs/.test(tz) && /short/.test(tz) && rz.reason === 'Not enough money', 'the refusal names the price and what is short; the machine reason stays "Not enough money"', tz);
  check(J(C, '__ev').some((e) => e[0] === 'cantBuild'), 'a refusal emits cantBuild');

  // still being built
  const D = fresh();
  D.run('(() => { const b = run.byId.get(' + id + '); b.build = { left: 2, total: 2 }; })()');
  const pb = J(D, 'Terminal.buyPlan(run.byId.get(' + id + '), "counters", 10)');
  check(!pb.ok && pb.stop === 'build', 'a terminal still being built sells nothing', pb.reason);
}

// the vehicles, the refit and the jet bridges
{
  const A = fresh();
  A.run('globalThis.__fuel = addBuilding({ type: "fuel", x: 2, y: 2, w: 3, h: 2, dir: 0, value: 15 * MIO }).id');
  const fid = J(A, '__fuel'), price = J(A, 'Math.round(BUILDINGS.fuel.upgrades.trucks.price * priceMul())');
  const pl = J(A, 'upgradePlan(run.byId.get(__fuel), "trucks", Infinity)');
  check(pl.ok && pl.n === 8 && pl.cost === 8 * price && pl.room === 8, 'fuel trucks: Buy all = 8 × the price', { n: pl.n, cost: pl.cost, price });
  const m0 = J(A, 'game.money');
  const r3 = J(A, 'Actions.upgradeMany(__fuel, "trucks", 3)');
  check(r3.ok && r3.n === 3 && J(A, 'game.money') === m0 - 3 * price && J(A, 'run.byId.get(__fuel).up.trucks') === 3, 'fuel trucks: Buy 3', { n: r3.n });
  const rr = J(A, 'Actions.upgradeMany(__fuel, "trucks", Infinity)');
  check(rr.ok && rr.n === 5 && J(A, 'run.byId.get(__fuel).up.trucks') === 8 && J(A, 'upgradeCheck(run.byId.get(__fuel), "trucks")').reason === 'Already at the most', 'fuel trucks: Buy all buys the other 5 up to the most', { n: rr.n });
  A.run('game.money = ' + (2 * price + 5) + ';');
  A.run('run.byId.get(__fuel).up.trucks = 0');
  const rpart = J(A, 'Actions.upgradeMany(__fuel, "trucks", 8)');
  check(rpart.ok && rpart.n === 2 && rpart.left === 6 && rpart.stop === 'money' && rpart.rest === 6 * price, 'fuel trucks with money for 2: buys 2, 6 left over', { n: rpart.n, left: rpart.left });

  // the refit: each level dearer, the same sum as one by one
  const E = fresh(), F = fresh(), tid = J(E, 'Terminal.list()[0].id');
  E.run('game.rank = 9; game.money = 5000 * MIO'); F.run('game.rank = 9; game.money = 5000 * MIO');
  const rm = J(E, 'Actions.upgradeMany(' + tid + ', "refit", 2)');
  F.run('Actions.upgrade(' + tid + ', "refit"); Actions.upgrade(' + tid + ', "refit")');
  check(rm.ok && rm.n === 2 && J(E, 'game.money') === J(F, 'game.money') && J(E, 'run.byId.get(' + tid + ').value') === J(F, 'run.byId.get(' + tid + ').value'), 'refit, two levels in a row = two single purchases', { bulk: J(E, 'game.money'), single: J(F, 'game.money') });
  // rank limit: the refit at rank 1 buys nothing
  const G = fresh(), gid = J(G, 'Terminal.list()[0].id');
  G.run('game.rank = 1');
  const mg = J(G, 'game.money');
  const rl = J(G, 'Actions.upgradeMany(' + gid + ', "refit", 2)');
  check(!rl.ok && J(G, 'game.money') === mg && /Locked/.test(rl.reason || ''), 'a refit that waits for its rank buys nothing and says the rank', rl.reason);

  // jet bridges (2026-12-20: the terminal's row buys them for every contact stand, the E and F stands first)
  const H = fresh();
  H.run('game.rank = 2');
  const hid = J(H, 'Terminal.list()[0].id');
  const cOnly = J(H, 'Stands.list().filter((s) => s.contact && s.term === ' + hid + ').length');
  check(cOnly > 0 && J(H, 'Stands.bridgePlan(' + hid + ', Infinity).room') === cOnly, 'jet bridges: C stands only — the terminal offers one for each', { cOnly, plan: J(H, 'Stands.bridgePlan(' + hid + ', Infinity)') });
  // (2026-12-20) an E stand at the head of a gate (placed at rank 9, then back to rank 2)
  const eid = J(H, '(game.rank = 9, ' + HEAD_E('run.byId.get(' + hid + ')') + ')');
  H.run('game.rank = 2');
  const contact = J(H, 'Stands.list().filter((s) => s.contact && s.term === ' + hid + ').length');
  if (typeof eid !== 'number') check(false, 'an E stand at the head of a gate', eid);
  const pb2 = J(H, 'Stands.bridgePlan(' + hid + ', Infinity)');
  check(contact >= 1 && !pb2.ok && pb2.stop === 'no' && /rank/i.test(pb2.reason || ''), 'jet bridges at rank 2 wait for their rank', { contact, reason: pb2.reason });
  H.run('game.rank = 3; (() => { const t = Terminal.list()[0]; t.size = 2; })()');
  const pb3 = J(H, 'Stands.bridgePlan(' + hid + ', Infinity)'), bp = J(H, 'Math.round(BUILDINGS.standC.upgrades.bridge.price * priceMul())');
  check(pb3.ok && pb3.n === contact && pb3.cost === contact * bp, 'jet bridges: Buy all = one per contact stand × the price', { n: pb3.n, contact, cost: pb3.cost });
  const m1 = J(H, 'game.money'), rb = J(H, 'Actions.bridges(' + hid + ', Infinity)');
  check(rb.ok && J(H, 'game.money') === m1 - contact * bp && J(H, 'Stands.list().filter((s) => s.term === ' + hid + ' && s.bridge).length') === contact, 'jet bridges bought on every contact stand', { n: rb.n });
  // E and F first: three contact stands given as C, F, E are planned as E, F, C
  const K = fresh();
  K.run('game.rank = 9');
  const kid = J(K, 'Terminal.list()[0].id');
  K.run('(() => { const real = Stands.list().filter((s) => s.contact && s.term === ' + kid + '); globalThis.__codes = ["C", "F", "E"]; const fake = real.slice(0, 3).map((s, i) => Object.assign({}, s, { code: __codes[i] })); Stands.list = () => fake; })()');
  const order = J(K, 'Stands.bridgePlan(' + kid + ', Infinity).ids.map((id) => Stands.list().find((s) => s.id === id).code)');
  check(order.join('') === 'EFC', 'jet bridges: E first, then F, then C', order);
}

// ───────────────────────── part 2: the advice ─────────────────────────
const MOMENTS = quick ? [12, 30] : [12, 30, 60];
const snaps = {}, firsts = {};
let second = null;

function look(ctx, n) {
  const j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
  const state = () => ctx.run('JSON.stringify([game.money, game.month, game.rank, game.buildings.length, game.offer, game.asks, game.stats.shortHist && game.stats.shortHist.length])');
  const s0 = state();
  const top = j('Advice.top()');
  const again = j('Advice.top()');
  const view = j('(() => { const v = Advice.view(); return { top: v.top, saving: v.saving, g: { pays: v.groups.pays.map((x) => x.e.key), notpay: v.groups.notpay.map((x) => x.e.key), other: v.groups.other.map((x) => x.e.key), notworth: v.groups.notworth.map((x) => ({ k: x.e.key, why: x.why })), locked: v.groups.locked.map((x) => x.list.map((e) => e.key)) } }; })()');
  const out = { month: n, top, again, view, state0: s0, state1: state(), money: j('game.money'), rank: j('game.rank'), earn: j('Loans.earnings()'), hold: j('Advice.candidates().some((r) => r.kind === "rank")'), paysMax: j('ADVICE_SCORE.pays + ADVICE_PAYS_BONUS'), fix: j('ADVICE_SCORE.fix') };
  // the checks that need the sim: each recommendation against the numbers
  out.facts = top.map((r) => {
    const f = { id: r.id, kind: r.kind };
    if (r.kind === 'pays' && r.id.indexOf('pays:') === 0) {
      f.pays = j('(() => { const e = Advice.entries().find((x) => x.key === ' + JSON.stringify(r.id.slice(5)) + '); const inv = e && Advice.invest(e); return inv && inv.now ? { pays: inv.now.pays, months: inv.now.months, need: inv.need } : null; })()');
    }
    if (r.kind === 'pays' && r.id.indexOf('sys:') === 0) f.sys = j('(() => { const p = Systems.payback(' + JSON.stringify(r.id.slice(4)) + '); return p ? { pays: p.now.pays, months: p.now.months } : null; })()');
    if (r.act.type === 'tool') f.tool = j('(() => { const t = TOOL_BY_ID[' + JSON.stringify(r.act.tool) + ']; return t ? { rank: Advice.toolRank(t) } : null; })()');
    if (r.act.type === 'card') f.card = j('run.byId.has(' + r.act.id + ')');
    if (r.act.type === 'buy') f.buy = j('Terminal.buyPlan(run.byId.get(' + r.act.term + '), ' + JSON.stringify(r.act.what) + ', ' + r.act.count + ')');
    if (r.id === 'runway') f.short = j('Invest.short().some((s) => s.res === "runway")');
    if (r.id === 'towerL') f.short = j('Invest.short().some((s) => s.res === "runway")');
    if (r.id.indexOf('kind:') === 0) f.left = j('Market.unservedByKind()[' + JSON.stringify(r.id.slice(5)) + ']');
    if (r.id.indexOf('expand:') === 0 || r.id.indexOf('refit:') === 0) f.hall = j('(() => { const L = Market.terminalLoad(run.byId.get(' + r.id.split(':')[1] + ')); const h = L.rows.find((x) => x.res === "terminal"); if (h && h.state === "bad") return "bad"; /* (round 9 · 10) or the terminal is short at its busiest hour with all of its worst part bought (sim/advice.js 3b) */ if (L.state === "bad" && L.worst && L.worst.res !== "bags") return "bad:" + L.worst.res; return h ? h.state : null; })()');
    return f;
  });
  return out;
}

function judge(s, label) {
  const C = (ok, what, d) => check(ok, label + ': ' + what, d);
  const tops = s.top;
  C(tops.length >= 1, 'the recommendations are not empty', tops.length);
  C(tops.length <= 3, 'at most 3', tops.length);
  C(JSON.stringify(s.top) === JSON.stringify(s.again) && JSON.stringify(s.view.top) === JSON.stringify(s.top), 'asking twice gives the same recommendations in the same order');
  C(s.state0 === s.state1, 'asking changes nothing in the game');
  C(new Set(tops.map((r) => r.subject)).size === tops.length, 'one recommendation per thing');
  // best first; round 7 · Д+Е: the rank's hold-up (kind 'rank') goes first when the money covers it, and is always among them when one is advised
  const rest = tops.filter((r, i) => !(r.kind === 'rank' && (i === 0 || i === tops.length - 1)));
  C(rest.every((r, i) => i === 0 || rest[i - 1].score >= r.score), 'best first (the hold-up apart)');
  C(!s.hold || tops.some((r) => r.kind === 'rank'), 'the rank\'s hold-up is among them', s.hold);
  C(!tops.some((r, i) => i > 0 && r.kind === 'rank' && r.money === 'now' && tops[0].kind !== 'offer' && tops[0].kind !== 'rank'), 'an affordable hold-up is the first', tops.map((r) => r.kind));
  C(!tops.some((r) => r.kind === 'pays' && (r.score > s.paysMax || s.paysMax >= s.fix)), 'a payback never scores above a fix', tops.filter((r) => r.kind === 'pays').map((r) => r.score));
  const soonMonths = 6;
  C(tops.every((r) => r.money === 'now' ? r.price <= s.money + 1 : r.money === 'soon' && r.price > s.money && s.earn > 0 && Math.ceil((r.price - s.money) / s.earn) <= soonMonths), 'each is affordable now or within ' + soonMonths + ' months of earnings', tops.map((r) => [r.id, r.money, Math.round(r.price / 1e6)]));
  C(tops.every((r) => r.kind !== 'pays' || (r.pays !== null && r.pays <= 60)), 'a payback recommendation pays back within 60 months', tops.filter((r) => r.kind === 'pays').map((r) => r.pays));
  s.facts.forEach((f, i) => {
    const r = tops[i];
    if (f.pays) C(f.pays.pays && !f.pays.need && f.pays.months <= 60, 'its own card agrees it pays back: ' + r.id, f.pays);
    if (f.sys) C(f.sys && f.sys.pays, 'the system pays back: ' + r.id, f.sys);
    if (f.tool) C(f.tool && f.tool.rank <= s.rank, 'its tool is open at rank ' + s.rank + ': ' + r.id, f.tool);
    if (f.card !== undefined) C(f.card === true, 'its building exists: ' + r.id);
    if (f.buy) C(f.buy.ok && f.buy.n === r.act.count && f.buy.cost <= s.money, 'the desks it buys can be bought in full: ' + r.id, f.buy);
    if (f.short !== undefined) C(f.short === true, 'a full runway backs it: ' + r.id);
    if (f.left !== undefined) C(f.left >= 600, 'passengers with no terminal back it: ' + r.id, f.left);
    if (f.hall !== undefined) C(/^bad/.test(f.hall || ''), 'a full hall (or a terminal short with its worst part all bought) backs it: ' + r.id, f.hall);
    if (r.kind === 'rank') C(['runway', 'towerL'].indexOf(r.id) >= 0 || r.id.indexOf('kind:') === 0 || r.id.indexOf('expand:') === 0 || r.id.indexOf('refit:') === 0, 'a rank recommendation is one of the holdups: ' + r.id);
  });
  // the groups
  const g = s.view.g, keys = [].concat(g.pays, g.notpay, g.other, g.notworth.map((x) => x.k), ...g.locked);
  C(new Set(keys).size === keys.length, 'no item is listed twice in the folds', keys.length - new Set(keys).size);
  C(g.notworth.every((x) => x.why && x.why.length > 8), 'every "not worth it now" row has its reason', g.notworth.filter((x) => !x.why).map((x) => x.k));
  C(!tops.some((r) => g.notworth.some((x) => 'pays:' + x.k === r.id)), 'nothing in "not worth it now" is advised');
  C(!tops.some((r) => r.id.indexOf('pays:') === 0 && g.notpay.indexOf(r.id.slice(5)) >= 0), 'nothing that is not paying back is advised');
  console.log('     ' + label + ' (month ' + s.month + ', rank ' + s.rank + ', ' + Math.round(s.money / 1e6) + ' M): ' + tops.map((r, i) => (i + 1) + '. ' + r.title + ' [' + r.why + (r.sub ? ' / ' + r.sub : '') + ']').join('  '));
}

function game1(until, hook) {
  return play({ country: 'se', site: 'capital', difficulty: 'medium', profile: 'sensible', seed: 1, months: until, until: 7, limit: 600, json: true, onMonth: hook });
}

console.log('\n-- part 2: the advice, the bot plays Sweden / capital / Medium / seed 1 to month ' + MOMENTS[MOMENTS.length - 1] + ' --');
const t0 = Date.now();
// besides the three moments, the first month each kind of recommendation shows up (desks, expand, a runway, an ask, a system …) is judged as well
const seen = new Set();
game1(MOMENTS[MOMENTS.length - 1], (ctx, line, n) => {
  if (MOMENTS.indexOf(n) >= 0) snaps[n] = look(ctx, n);
  const ids = JSON.parse(ctx.run('JSON.stringify(Advice.top().map((r) => r.id))'));
  for (const id of ids) {
    const key = id.split(':').slice(0, id.indexOf('pays:') === 0 ? 2 : 1).join(':');
    if (seen.has(key)) continue;
    seen.add(key);
    firsts[key] = look(ctx, n);
  }
});
console.log('(' + Math.round((Date.now() - t0) / 1000) + ' s)');
for (const n of MOMENTS) { if (snaps[n]) judge(snaps[n], 'month ' + n); else check(false, 'month ' + n + ' was reached'); }
for (const key of Object.keys(firsts)) judge(firsts[key], 'first "' + key + '" (month ' + firsts[key].month + ')');

// the same game again: the same recommendations (determinism across games)
game1(MOMENTS[0], (ctx, line, n) => { if (n === MOMENTS[0]) second = look(ctx, n); });
check(second && JSON.stringify(second.top) === JSON.stringify(snaps[MOMENTS[0]].top), 'a second game of the same seed gives the same recommendations at month ' + MOMENTS[0]);

// the kinds of recommendation the bot's airport does not need (it keeps its runways, halls and desks ahead of the traffic), on a minimal airport with the bottleneck made up:
// a full runway, a full hall with a queue at the check-in, passengers of a kind with no terminal — the 'rank' and 'fix' recommendations, judged as the others
{
  const base = 'I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 3, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll(); game.rank = 4; game.money = 2000 * MIO; game.stats.firstFlight = true;';
  const synth = (patch) => { const c = load({ minimal: true }); c.run(base); c.run(patch); return c; };
  const load0 = (hall) => 'Market.terminalLoad = (b) => { const rows = [{ res: "counters", label: tr("Check-in"), need: 400, cap: 100, ratio: 4, hour: 8, state: "bad" }, { res: "terminal", label: tr("Hall"), need: 900, cap: 600, ratio: 1.5, hour: 8, state: "' + hall + '" }]; return { rows, worst: rows[0], ratio: 4, state: "bad" }; };';
  const cases = [
    ['a full runway', 'Invest.short = () => [{ res: "runway", term: null, hours: [7, 8, 9], need: 40, have: 30 }]; Runways.roomForAnother = () => "new";', ['runway', 'towerL']],
    ['a full hall and a queue at check-in', load0('bad'), ['desks:', 'expand:']],
    ['passengers of a kind with no terminal', 'Market.unservedByKind = () => ({ dom: 0, intl: 5000, lcc: 0 });', ['kind:intl']]
  ];
  for (const [name, patch, want] of cases) {
    const ctx = synth(patch), sn = look(ctx, 0);
    judge(sn, 'made-up: ' + name);
    const ids = sn.top.map((r) => r.id), cand = J(ctx, 'Advice.candidates().map((r) => r.id)');
    check(want.every((w) => cand.some((id) => id.indexOf(w) === 0)), 'made-up: ' + name + ' gives ' + want.join(' and ') + ' among the candidates', cand);
    check(sn.top.length === 0 || sn.top.every((r) => ['fix', 'rank', 'pays', 'ask', 'offer'].indexOf(r.kind) >= 0), 'made-up: ' + name + ': the kinds are known');
  }
  // a poor airport: the dear 'rank' recommendations are not advised
  const poor = synth('Invest.short = () => [{ res: "runway", term: null, hours: [7, 8, 9], need: 40, have: 30 }]; Runways.roomForAnother = () => "new"; game.money = 1 * MIO;');
  const pt = J(poor, 'Advice.top().map((r) => r.id)');
  check(!pt.some((id) => id === 'runway' || id === 'towerL'), 'a poor airport is not advised to build a runway or a large tower', pt);
}

// (round 7 · group B) the first team: rank 2, no team, the stands busiest by hand
{
  const ctx = load({ minimal: true });
  ctx.run('I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 3, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll(); game.rank = 2; game.money = 50 * MIO; game.stats.firstFlight = true; game.stats.jobs = { stands: 9, turnaround: 6, checkin: 3 };');
  const top = J(ctx, 'Advice.top()'), t = top.find((r) => r.id.indexOf('team:') === 0);
  check(!!t && t.act.type === 'ops' && t.act.dom === 'stands' && t.act.step === 1 && t.kind === 'fix', 'rank 2 with no team: the first team for the busiest service (stands) is advised, the Ops centre at its step 1', top.map((r) => [r.id, r.title, r.why]));
  check(!!t && /9 tasks/.test(t.why) && t.price > 0, 'its line says the tasks a day it takes off the tray and the price', t && [t.why, t.price]);
  ctx.run('game.asks = { open: [{ id: "team", since: 0, moved: 0, best: 0, run: 0 }], done: {}, later: [], endless: 0 };');
  const both = J(ctx, 'Advice.top().map((r) => r.subject)');
  check(both.filter((x) => x === 'team').length === 1, 'with the owner\'s "Hire your first team" open it is still one card', both);
  ctx.run('game.domains.stands = 1; game.stats.jobs = { stands: 9, turnaround: 3, checkin: 2 };');
  const later = J(ctx, 'Advice.candidates().map((r) => r.id)');
  check(!later.some((id) => id.indexOf('team:') === 0), 'after the first team a service with fewer than ADVICE_TEAM_TASKS tasks a day is not advised', later);
  ctx.run('game.stats.jobs = { stands: 9, turnaround: 8, checkin: 2 };');
  const busy = J(ctx, 'Advice.candidates().find((r) => r.id.indexOf("team:") === 0)');
  check(!!busy && busy.act.dom === 'turnaround', '… one with ADVICE_TEAM_TASKS or more is', busy && busy.id);
  ctx.run('game.rank = 1; game.domains.stands = 0;');
  check(!J(ctx, 'Advice.candidates().some((r) => r.id.indexOf("team:") === 0)'), 'at rank 1 no team is advised');
}

// the money rule on a poor airport: nothing is advised that is neither affordable nor soon
{
  const ctx = load({ minimal: true });
  ctx.run('I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 3, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll(); game.rank = 3; game.money = 0; game.stats.firstFlight = true;');
  const top = J(ctx, 'Advice.top()');
  check(top.every((r) => r.money === 'now' && r.price <= 0 || r.money === 'soon'), 'with no money nothing dear is advised', top.map((r) => [r.id, Math.round(r.price / 1e6)]));
}

console.log('\n' + (fails.length ? fails.length + ' FAILED: ' + fails.join('; ') : 'all checks passed'));
process.exit(fails.length ? 1 : 0);
