#!/usr/bin/env node
'use strict';

// Sky Hub — prices, reasons and benefits shown (playtest round 6 · group 3), held against the sim:
//   · every tool of the build bar (BUILD_TOOLS) and every building has an English `why` ("why and when to build it"), every terminal kind has one,
//     and BuildInfo.of(type) (sim/buildinfo.js) answers for each of them with the live "what it gives now" lines (a tool that has nothing live to
//     say - the bulldozer - is the one exception) and a `more` answer ("do you need more?") where the building has one;
//   · the cargo terminal is in the Terminals tab of the build bar;
//   · the "missing requirement" helper (sim/lacks.js, Lacks.text) names the price and how much is short for the money refusals of the places that
//     said only "Not enough money" before (expand, desks, upgrades, drills, training, the campaign, a placing with lackText), and names every
//     requirement of an upgrade (lock, the other upgrade first, a contact stand, the money), not only the first one;
//   · the machine reason stays "Not enough money" (the bot and the tools compare it);
//   · Market.terminalLoad / terminalAdvice (the terminal card's load bars) give a ratio per resource, the worst one, a state and a hint;
//   · BuildInfo.carPark (the car park card) gives places, income and costs from the same sim numbers;
//   · (round 7 · Ж) one helper each: Lacks.rank / rankShort / locked / lockRank ("Opens at rank 3 · City", "rank 3"; a lock reason said in the long
//     form, in Russian too), lackText in the words of Lacks.money, fmtMonths (the one duration formatter); the old wordings are gone from sim/ and
//     ui/; People.trainText says what a training changes before the press.
// Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/lacks-check.js
// Run it after changing data/buildings.js (why / gives), sim/lacks.js, sim/buildinfo.js, the checks of sim/placement.js, sim/terminal.js, sim/market.js.

const { load } = require('./sim-files');

const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };

const ctx = load({ minimal: true });
const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
r('I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 7, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll();');

// ── 1. every tool and building has its description fields ──
const tools = j('BUILD_TOOLS.map((t) => ({ id: t.id, tab: t.tab, type: t.type, kind: t.kind || null, len: t.len || null, why: t.why || null }))');
const bWhy = j('Object.keys(BUILDINGS).reduce((o, k) => { o[k] = BUILDINGS[k].why || null; return o; }, {})');
const kWhy = j('Object.keys(TERMINAL_KINDS).reduce((o, k) => { o[k] = TERMINAL_KINDS[k].why || null; return o; }, {})');
const longEnough = (s) => typeof s === 'string' && s.length >= 40;
for (const t of tools) {
  const why = t.why || bWhy[t.type] || (t.type === 'terminal' ? kWhy[t.kind] : null);
  check(longEnough(why), 'why of ' + t.id, why ? undefined : 'missing');
}
for (const k of Object.keys(kWhy)) check(longEnough(kWhy[k]), 'why of terminal kind ' + k);
check(longEnough(bWhy.terminal), 'why of the terminal building');
for (const k of Object.keys(bWhy)) if (k !== 'terminal') check(longEnough(bWhy[k]) || tools.every((t) => t.type !== k), 'building ' + k + ' has a why (or is not a build-bar tool)');

// the live lines: every tool answers, and the ones that have something to say say it
const MUTE = new Set(['bulldoze']);
for (const t of tools) {
  if (MUTE.has(t.type)) continue;
  const opt = JSON.stringify({ kind: t.kind || undefined, len: t.len || undefined });
  let info = null;
  try { info = j('BuildInfo.of(' + JSON.stringify(t.type) + ', ' + opt + ')'); } catch (e) { check(false, 'BuildInfo.of ' + t.id + ' throws', e.message); continue; }
  const live = info && Array.isArray(info.now) && info.now.length > 0;
  check(live, 'what ' + t.id + ' gives now (BuildInfo.of)', live ? info.now[0].slice(0, 60) : 'no lines');
  const blank = (info.now || []).filter((s) => !s || /undefined|NaN|\[object/.test(s));
  check(blank.length === 0, 'no undefined/NaN in the lines of ' + t.id, blank);
  if (info.more) check(typeof info.more.text === 'string' && info.more.text.length > 8 && !/undefined|NaN/.test(info.more.text), 'do-you-need-more of ' + t.id, info.more);
}
// a tool that is built answers "do you need more" (the more-field is not null for the types that have a count)
for (const ty of ['standC', 'parking', 'cargo']) {
  const info = j('BuildInfo.of(' + JSON.stringify(ty) + ')');
  check(info.more && info.more.text, 'a "do you need more" answer for ' + ty + (info.built ? ' (built)' : ' (not built)'));
}

// ── 2. the cargo terminal sits with the terminals ──
const cargo = tools.find((t) => t.type === 'cargo');
check(cargo && cargo.tab === 'terminals', 'the cargo terminal is in the Terminals tab', cargo && cargo.tab);

// ── 3. the helper names the price and what is short ──
const money = r('game.money'), say = (c) => r(c);
r('game.money = 1');
const m = j('Lacks.money(250 * MIO)');
check(m && m.short === 250 * 1e6 - 1 && /Needs/.test(m.text) && /short/.test(m.text), 'Lacks.money gives the price, the money and the shortage', m && m.text);
check(r('Lacks.money(1)') === null || r('Lacks.money(0)') === null, 'Lacks.money is null when the money is there');

const term = j('Terminal.list().map((b) => b.id)')[0];
check(term !== undefined, 'the minimal airport has a terminal');
const textOf = (expr) => r('Lacks.text(' + expr + ')');
const resOf = (expr) => j(expr);

// expand (rank 9, so that the money is the only thing lacking)
r('game.rank = 9');
const ex = resOf('expandCheck(run.byId.get(' + term + '))');
check(!ex.ok && ex.reason === 'Not enough money', 'expandCheck keeps the machine reason "Not enough money"', ex.reason);
check(ex.cost > 0, 'expandCheck carries the price', ex.cost);
let t = textOf('expandCheck(run.byId.get(' + term + '))');
check(/Needs .+\sM/.test(t) && /short/.test(t) && /you have/.test(t), 'the expand button says the price, the money and the shortage', t);

// desks
const buy = resOf('Terminal.buyCheck(run.byId.get(' + term + '), "counters")');
t = textOf('Terminal.buyCheck(run.byId.get(' + term + '), "counters")');
check(!buy.ok && buy.cost > 0 && /Needs/.test(t) && /short/.test(t), 'a desk without money says its price', t);

// the drill and the training
t = textOf('{ ok: false, reason: tr("Not enough money"), cost: DRILL_COST * countryDef().wage }');
check(/Needs/.test(t), 'a drill refusal is priced', t);
const tc = resOf('(() => { const id = Object.keys(People.depts || {})[0]; return People.trainCheck(id); })()');
if (tc && tc.reason === 'Not enough money') check(tc.cost > 0 && /Needs/.test(textOf('(() => { const id = Object.keys(People.depts || {})[0]; return People.trainCheck(id); })()')), 'training without money says its price');

// the campaign (rank-locked early: the lock reason keeps the price off, the money one carries it)
r('game.rank = Math.max(game.rank, CAMPAIGN_RANK)');
const cc = resOf('Calendar.campaignCheck()');
check(!cc.ok && cc.reason === 'Not enough money' && cc.cost > 0, 'campaignCheck carries the price', cc);
t = textOf('Calendar.campaignCheck()');
check(/Needs/.test(t) && /short/.test(t), 'the campaign button says the price', t);

// a stand's jet bridge: all the requirements together
const stand = j('Object.values(run.byId ? Object.fromEntries(run.byId) : {}).filter((b) => b.type === "standC" || b.type === "standE" || b.type === "standF").map((b) => b.id)')[0];
if (stand !== undefined) {
  r('game.rank = 1');
  const up = resOf('upgradeCheck(run.byId.get(' + stand + '), "bridge")');
  check(!up.ok && Array.isArray(up.needs) && up.needs.length >= 1, 'upgradeCheck lists every missing requirement', up.needs);
  check(up.cost > 0, 'upgradeCheck carries the price', up.cost);
  t = textOf('upgradeCheck(run.byId.get(' + stand + '), "bridge")');
  check(/(Needs|costs) .+\sM/.test(t), 'the jet-bridge button says what it costs even when something else is lacking', t);
  if (up.needs.length > 1) check(t.split(' · ').length >= up.needs.length, 'every requirement is in the words', t);
  r('game.rank = 9; game.money = 1');
  const up2 = resOf('upgradeCheck(run.byId.get(' + stand + '), "bridge")');
  if (!up2.ok && up2.reason === 'Not enough money') check(/Needs .+ short/.test(textOf('upgradeCheck(run.byId.get(' + stand + '), "bridge")')), 'the jet bridge without money: price and shortage');
} else check(false, 'the minimal airport has a stand');

// placing: lackText carries the price
r('game.money = 5 * MIO');
t = r('lackText(5 * MIO, false, 80 * MIO)');
check(/short/.test(t) && /80/.test(t), 'lackText names the price', t);
t = r('lackText(5 * MIO, false)');
check(/^Needs 10\D?M: you have 5\D?M, 5\D?M short/.test(t), 'lackText without a price says it in the one wording of Lacks.money (round 7 · Ж)', t);

// a non-money reason still names the price
t = r('Lacks.text({ ok: false, reason: tr("Locked: rank {n}", { n: 4 }), cost: 1500 * MIO }, {})');
check(/^Opens at rank 4 · National/.test(t) && /1\D?500\sM/.test(t), 'a locked item says the rank (Lacks.rank, the long form) and the price', t);
t = r('Lacks.text({ ok: false, reason: tr("Locked: rank {n}", { n: 4 }), cost: 1500 * MIO }, { price: false })');
check(/^Opens at rank 4 · National$/.test(t), 'price:false leaves the price off', t);
check(r('Lacks.text({ ok: true })') === '', 'an ok result has no words');

// ── 4. the terminal's load ──
r('game.money = ' + money);
const tb = 'run.byId.get(' + term + ')';
const L = j('Market.terminalLoad(' + tb + ')');
check(L && Array.isArray(L.rows) && L.rows.length >= 3, 'terminalLoad gives rows per resource', L && L.rows && L.rows.map((x) => x.label));
check(L.rows.every((x) => x.cap > 0 && x.ratio >= 0 && /ok|mid|bad/.test(x.state)), 'every row has a capacity, a ratio and a state');
check(L.worst && L.rows.some((x) => x.res === L.worst.res || x.label === L.worst.label), 'the worst row is named');
check(['ok', 'mid', 'bad'].includes(L.state), 'the terminal has a state', L.state);
const adv = r('Market.terminalAdvice(' + tb + ', Market.terminalLoad(' + tb + '))');
check(typeof adv === 'string' && adv.length > 10 && !/undefined|NaN/.test(adv), 'terminalAdvice gives a plain hint', adv);

// ── 5. the car park card ──
const park = j('Object.values(Object.fromEntries(run.byId)).filter((b) => b.type === "parking" || b.type === "parkingL").map((b) => b.id)')[0];
if (park !== undefined) {
  const cp = j('BuildInfo.carPark(run.byId.get(' + park + '))');
  check(cp.places > 0 && cp.upkeep >= 0 && typeof cp.income === 'number' && typeof cp.net === 'number', 'carPark: places, income, upkeep, net', cp);
  check(Math.abs(cp.net - (cp.income - cp.upkeep - cp.wages)) < 2, 'carPark: net is income less upkeep and wages', cp);
} else console.log('skip car park (the minimal airport has none)');

// ── 6. round 7 · Ж (docs/game-ui.md rule 6): one helper each for "opens at rank N", the money short and the durations ──
check(r('Lacks.rank(3)') === 'Opens at rank 3 · City' && r('Lacks.rankShort(3)') === 'rank 3', 'Lacks.rank / rankShort: the long and the short form', [r('Lacks.rank(3)'), r('Lacks.rankShort(3)')]);
check(r('Lacks.lockRank(Lacks.locked(4))') === 4 && r('Lacks.lockRank("Locked: rank x")') === 0 && r('Lacks.lockRank("Not your land")') === 0, 'Lacks.lockRank reads the rank of a lock reason, nothing else');
r('I18N.set("ru", false)');
check(r('Lacks.lockRank(Lacks.locked(5))') === 5 && /5/.test(r('Lacks.text({ ok: false, reason: Lacks.locked(5) })')) && r('Lacks.text({ ok: false, reason: Lacks.locked(5) })') === r('Lacks.rank(5)'), 'in Russian too: a lock reason is said in the long form', r('Lacks.text({ ok: false, reason: Lacks.locked(5) })'));
r('I18N.set("en", false)');
// no screen or sim file says "rank N" its own way: the wordings the helpers replaced are gone from the code
{
  const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..');
  const old = ['unlocks at rank {n}', 'Unlocks at rank {n}', '(rank {n})', 'Locked until rank {n}', 'from rank {n} ({price})', '{kinds} — from rank {n}', '{tool} opens at rank {n}', 'Needs rank {n} for runway', 'it costs {price}, you have {have}'];
  const hits = [], TR = 't' + "r('";   // (split so tools/i18n-check.js does not read this line as a text)
  for (const d of ['sim', 'ui']) for (const f of fs.readdirSync(path.join(dir, d))) { const s = fs.readFileSync(path.join(dir, d, f), 'utf8'); for (const o of old) if (s.includes(TR + o)) hits.push(d + '/' + f + ': ' + o); }
  check(!hits.length, 'the old "rank N" and money-short wordings are gone from sim/ and ui/', hits);
}
check(r('fmtMonths(27)') === '2 y 3 mo' && r('fmtMonths(0.2, true)') === '1 mo' && r('fmtMonths(PAYBACK_NEVER + 1, true)') === 'never' && r('fmtMonths(150)') === '12 y 6 mo' && r('fmtMonths(11.6)') === '1 y',
  'fmtMonths: one formatter of durations (a payback says never past PAYBACK_NEVER; 11.6 months is 1 y, not "12 mo")', [r('fmtMonths(27)'), r('fmtMonths(0.2, true)'), r('fmtMonths(11.6)')]);
check(r('typeof Invest.monthsText') === 'undefined' && r('typeof Ranks.monthsText') === 'undefined', 'the old formatters are gone (Invest.monthsText, Ranks.monthsText)');
// Train and Hire say their effect before the press
r('game.rank = 5');
const dom = r('Systems.ids().find((k) => DOMAINS[k].tasks.length && !Systems.locked(k, 1))');
if (dom) {
  r('game.money = 1e12; Actions.hireTeam("' + dom + '")');
  const g = j('People.trainGain("' + dom + '")'), t = r('People.trainText("' + dom + '")');
  check(g && g.to === Math.min(100, g.from + r('TRAIN_SKILL')) && g.quicker > 0 && g.morale === r('TRAIN_MORALE') && /^Skill \d+ → \d+: tasks \d+ % quicker, \d+ % fewer mistakes, morale \+\d+$/.test(t), 'Train: the skill, the speed, the mistakes and the morale before the press', t);
} else check(false, 'a service with tasks for the training check');

console.log('\n' + (fails.length ? fails.length + ' check(s) FAILED: ' + fails.join('; ') : 'all checks passed'));
process.exit(fails.length ? 1 : 0);
