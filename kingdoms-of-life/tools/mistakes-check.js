#!/usr/bin/env node
'use strict';

// Kingdoms of Life — a child's typical mistakes on Medium, and can the game be won after them (session 8b; the owner:
// "look with a newbie's eyes … what mistakes can be made, especially in building and resources"). For each kingdom and
// each mistake below, on several seeds: the good bot of tools/bot.js plays the chapter, and each morning before its
// turn the mistake is made (`botDayHook`), or the bot is kept from what the child does not do (a function of the game
// replaced for the mistake's days). It prints for each mistake:
//   (a) recoverable? — the good bot's win rate after the mistake against its rate without it (the first row). A
//       mistake after which no seed is won while the plain bot wins is a soft-lock: the game must not allow it, or must
//       warn before it;
//   (b) warned? — what the game said at the moment of the mistake, read from the game itself: a refusal's text (sim/),
//       a warning line of the window the child acts in (ui/, rendered on a stub DOM as tools/newbie-check.js does), the
//       advice line (ui/colony.js ColonyUI.best), the mentor's hint (data/hints.js) queued for it.
// Fails (exit 1) on a soft-lock the game did not refuse or warn about before it.
//
//   node kingdoms-of-life/tools/mistakes-check.js [--seeds N] [--only hireAll] [--kingdom sea] [--log] [--md]
//   --seeds N  seeds a mistake and kingdom (default 6); --md writes the table into docs/balance.md › Mistakes;
//   --nofix    without the Sugar floor of session 8b (sim/colony.js sugarFloor), to see the soft-lock it prevents
//   --ch 2     the mistakes of chapter 2 (session 11g, MISTAKES_CH2: a mixed army stuck at the border, no air-breathers
//              at home, a colony on the Reef, a Meadow without Water, the land colony too late); --md writes its own
//              section (<!-- mistakes ch2 -->)
//   --ch 3     the mistakes of chapter 3 (session 12g, MISTAKES_CH3: no 🐾 ☀ creatures at home before pulse 1, a colony
//              of wet creatures in the Coal Swamp, the Peat Bog that ate all the C, a colony in a fire patch, a colony
//              in the Cold Sea with no ⚗); the four kingdoms (Flora too); --md writes <!-- mistakes ch3 -->
//   --ch 4     the mistakes of chapter 4 (session 13g, MISTAKES_CH4: no town before the end, dry colonies and no drink,
//              land creatures on the salt flat at pulse 1, the lake without ⚗, a land Leader that waits out wet weeks);
//              the five kingdoms (the Reptiles too); --md writes <!-- mistakes ch4 -->
//   --ch 5     the mistakes of chapter 5 (session 14g, MISTAKES_CH5: big creatures and no 🌑 in the garrisons, land
//              settlers on the Lowland before the High Sea, the water Leader only on the Reef Shelf, no Sugar left on the
//              asteroid's day, no drift raft after the High Sea); --md writes <!-- mistakes ch5 -->
//   --ch 6     the mistakes of chapter 6 (session 16g, MISTAKES_CH6: no 🧊 in the capital, no Sugar for warm blood, a
//              settlement in Antarctica before pulse 1, the Prairie before the bridge; six kingdoms); <!-- mistakes ch6 -->
// Run it after changing a price, the start, a refusal, the advice line or the warnings of the town and the cards.

const fs = require('fs'), path = require('path'), vm = require('vm');
const load = require('./sim-load');
const { botGame } = require('./bot');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };

// ── the mistakes: each runs inside the game's context (its globals are the game's: the functions are sent as source).
// `hook()` is called every morning before the bot plays; `setup()` once after newGame (it may replace a game function
// for the mistake's days). They write what the game said into MK.before (before the mistake: a refusal, a warning) and
// MK.after (after it: the advice line, a hint, a refusal met later with its way out).
const MISTAKES = [
  { id: 'none', what: 'no mistake: the good bot as it is', hook: null },
  { id: 'hireAll', what: 'hires every creature on day 1, before the Algae Garden (the Nest card\'s Max)',
    hook() { if (G.day !== 1) return; for (const t of [1, 2]) kidHireMax(capital(), t); MK.after.push(adviceNow()); } },
  { id: 'hireDaily', what: 'hires every creature of every Nest each morning (the Nest cards\' Max), keeps no Sugar',
    hook() { for (let t = 5; t >= 1; t--) if (capital().b['nest' + t]) kidHireMax(capital(), t, G.day > 1 && MK.before.length > 0); } },
  { id: 'buildAll', what: 'spends its Sugar on the dearest building it can each morning for 10 days',
    hook() {
      if (G.day > 10) return;
      if (canAssemble('glucose').ok && !G.bp.assembled.includes('glucose')) assemble('glucose', asmSolve('glucose'));
      const col = capital(), list = Object.keys(BUILDINGS).filter((k) => canBuild(col, k).ok).sort((a, b) => canBuild(col, b).cost.sugar - canBuild(col, a).cost.sugar);
      const k = list[0];
      if (k) { const before = shortSugar(); build(col, k); kidNote(k, before); }
    } },
  { id: 'exchangeFirst', what: 'raises the Colony Centre and builds the Exchange and the Incubator before the Algae Garden',
    setup() { kidBlock('build', (col, k) => k === 'garden' && G.day <= 10 && !(col.b.exchange && col.b.incubator)); },
    hook() { if (G.day > 10) return; for (const k of ['centre', 'exchange', 'incubator']) kidBuild(capital(), k); } },
  { id: 'leaderEarly', what: 'builds the Leader Incubator and hatches a second Leader as soon as it can',
    hook() { const col = capital(); if (col.b.centre >= 2 && !col.b.incubator) kidBuild(col, 'incubator'); if (col.b.incubator && G.leaders.length < LEADERS_MAX) { const r = hireLeader(col); if (!r.ok) MK.before.push('refused: ' + plain(Txt.why(r))); } } },
  { id: 'centreLate', what: 'does not raise the Colony Centre before day 22',
    setup() { kidBlock('build', (col, k) => k === 'centre' && G.day < 22); } },
  { id: 'centreNever', what: 'never raises the Colony Centre',
    setup() { kidBlock('build', (col, k) => k === 'centre'); } },
  { id: 'tradeAway', what: 'trades all its Sugar and Protein for carbon the day the Exchange stands',
    hook() { const col = capital(); if (!col.b.exchange || MK.done) return; MK.done = true; kidTrade(col, 'sugar', 'C'); kidTrade(col, 'protein', 'C'); MK.after.push(adviceNow()); } },
  { id: 'tradeCarbon', what: 'trades all its carbon for nitrogen every day for a week once the Exchange stands',
    hook() { const col = capital(); if (!col.b.exchange) return; MK.from = MK.from || G.day; if (G.day < MK.from + 7) kidTrade(col, 'C', 'N'); } },
  { id: 'noGlucose', what: 'ignores the tutorial: no glucose (so no Algae Garden) for a week',
    setup() { kidBlock('assemble', (id) => id === 'glucose' && G.day < 8); },
    hook() { if (G.day === 2) MK.after.push(adviceNow()); } },
  { id: 'noBlueprints', what: 'never assembles the glycine and DNA link blueprints in the first two weeks',
    setup() { kidBlock('assemble', (id) => (id === 'glycine' || id === 'nucleotide') && G.day < 15); },
    hook() { if (G.day === 6) MK.after.push(adviceNow()); } },
  { id: 'wrongBiome', what: 'swims its army towards the far Deep Sea in the first five days',
    hook() { if (G.day <= 5) kidWalk(27, 11, true); } },
  { id: 'settleShallows', what: 'founds its first settlement in the Warm Shallows (they vanish in the glaciation)',
    hook() {
      if (MK.done || G.day > 10) return;
      const s = objectById('siteShallows');
      if (kidWalk(s.x, s.y) !== 'there') return;
      MK.before.push(siteWarn(s));
      const r = settle(selLeader());
      MK.done = true;
      if (!r.ok) MK.before.push('refused: ' + plain(Txt.why(r)));
    } },
  { id: 'weakSettlement', what: 'leaves only ' + 8 + ' creatures in each settlement (the hunters raid them)', leave: 8,
    hook() { const s = settlements().find((c) => !MK.seen[c.id]); if (s) { MK.seen[s.id] = true; const w = weakWarn(s); if (w) MK.after.push(w); } } },
  { id: 'combatFirst', what: 'spends its DNA on the combat variants first (days 1–20)',
    hook() {
      if (G.day > 20) return;
      for (let t = 1; t <= 3; t++) {
        if (!canEvolve(t, 'combat').ok) continue;
        const w = warnsOf(UI.views.evolve({ tier: t }).html);
        if (w.length) MK.before.push('Evolution: ' + w.join(' / '));
        evolve(t, 'combat');
      }
    } },
  { id: 'noMutation', what: 'never uses the mutation of the week (pays the full price)',
    setup() { isMutation = () => false; } },
  { id: 'instincts', what: 'spends its Sugar on instincts in a battle before the Algae Garden (day 1)',
    hook() { if (G.day === 1) kidInstinctBattle(); } }
];

// session 11g, chapter 2 (`--ch 2`, spec/chapter2.md › 14 "11g"): the mistakes of the two realms and the land. The
// first Leader's army is the water one (tools/bot.js); `opt` is passed to the bot (noAir: it keeps no air-breathers in
// the capital itself).
const MISTAKES_CH2 = [
  { id: 'none', what: 'no mistake: the good bot as it is', hook: null },
  { id: 'mixedStuck', what: 'takes the capital\'s land creatures into the water Leader\'s army and sends it to sea (a mixed army)',
    hook() {
      const l = G.leaders[0], col = capital();
      if (MK.done || l.x !== col.x || l.y !== col.y || !col.garrison.some((s) => canLive(s, ['land']) && !canLive(s, ['water']))) return;
      MK.done = true;
      for (let i = col.garrison.length - 1; i >= 0; i--) if (canLive(col.garrison[i], ['land']) && !canLive(col.garrison[i], ['water'])) moveTroops(col, l, { side: 'garrison', i }, { side: 'army', j: null });
      // (the child taps the sea: the seen water tile nearest to the capital, two tiles away or more)
      let sea = null;
      for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) {
        const d = Math.max(Math.abs(x - col.x), Math.abs(y - col.y));
        if (d >= 2 && isSeen(x, y) && tileRealm(x, y).includes('water') && !neutralAt(x, y) && !objectTile(x, y) && (!sea || d < sea.d)) sea = { x, y, d };
      }
      const r = sea && realmBlock(l, sea.x, sea.y);
      if (!r) { MK.before.push('no refusal'); return; }
      MK.before.push('refused: ' + plain(Txt.why(r)) + ' · button: ' + (r.go ? r.go.kind : 'none'));
      // the child presses the refusal's button (leave the land creatures in the garrison)
      if (r.go && ['leave', 'take', 'give'].includes(r.go.kind)) { const f = realmFix(r.go); MK.after.push('the button: ' + (f.ok ? r.go.kind + ' done' : plain(Txt.why(f)))); }
    } },
  { id: 'noAirHome', what: 'never keeps air-breathers in the capital\'s garrison (they all go with the land Leader)', opt: { noAir: true },
    hook() { if (G.day === 20 || G.day === 40) { const w = warnsOf(UI.views.threat({}).html); MK.after.push('day ' + G.day + ' threat card: ' + (w.join(' / ') || 'no warning')); const sc = survivalCount(); MK.before.push('counter: on land ' + sc.land + ' of ' + sc.needLand); } } },
  { id: 'reefColony', what: 'founds its first settlement on the Great Reef (it dies in pulse 1)',
    hook() {
      if (MK.done || G.day > 12) return;
      const s = objectById('siteReef'), g = guardOf(s);
      if (g) { const e = battleEstimate(G.leaders[0], g); if (e.wins < e.runs) return; G.sel = 0; if (kidWalk(g.x, g.y) === 'blocked' && zoneAt(G.leaders[0].x, G.leaders[0].y) === g) { startBattle(G.leaders[0], g); quickResolve(); } return; }
      G.sel = 0;
      if (kidWalk(s.x, s.y) !== 'there') return;
      MK.before.push(siteWarn(s));
      // (the settle card's slider: every stack that can live there, the Leader keeps one creature of the biggest)
      const l = G.leaders[0], idx = settlerStacks(l), big = idx.reduce((b, i) => (l.army[i].n > l.army[b].n ? i : b), idx[0]);
      const r = settle(l, idx.map((i) => ({ i, n: l.army[i].n - (i === big && idx.length === l.army.length ? 1 : 0) })));
      MK.done = true;
      if (!r.ok) MK.before.push('refused: ' + plain(Txt.why(r)));
    } },
  { id: 'meadowDry', what: 'never builds Roots: the Plant Meadow of a land colony is short of Water',
    setup() { kidBlock('build', (col, k) => k === 'roots'); },
    hook() {
      const c = settlements().find((x) => isLandColony(x) && x.b.meadow && !MK.seen[x.id] && colonyWater(x).n < PROCESSES.landPhotosynthesis.perLevel[x.b.meadow - 1]);
      if (!c) return;
      MK.seen[c.id] = true;
      const w = warnsOf(UI.views.colony({ col: c, card: 'meadow' }).html);
      MK.before.push('Meadow card: ' + (w.join(' / ') || 'no warning'));
    } },
  { id: 'landLate', what: 'founds no land colony before day 35 (the land Leader waits at home)',
    setup() { kidBlock('settle', (l) => { const s = siteAt(l.x, l.y); return s && (condAt(s.x, s.y) || []).includes('land') && G.day < 35; }); },
    hook() { if (G.day === 30) { const w = warnsOf(UI.views.threat({}).html); MK.after.push('day 30 threat card: ' + (w.join(' / ') || 'no warning')); } } }
];

// session 12g, chapter 3 (`--ch 3`, spec/chapter3.md › 14 "12g"): the mistakes of the swamp, the air and the end.
// The settlement a mistake founds is the child's: the bot plays on round it.
// (the child walks its first Leader to a site, beats its guard when the battle estimate is sure, and settles there the
// stacks `pick` chooses, once the Leader has SETTLE_MIN of them and one more; MK.done once it settled or the site is gone)
function kidSettleAt(ids, pick, last) {
  if (MK.done || G.day > last) return;
  const l = G.leaders.find((x) => x.army.filter((s) => pick(l0Site(x, ids), s)).reduce((a, s) => a + s.n, 0) > SETTLE_MIN);
  if (!l) return;
  const s = l0Site(l, ids);
  if (!s) { MK.done = true; return; }
  const g = guardOf(s);
  G.sel = G.leaders.indexOf(l);
  if (g) { const e = battleEstimate(l, g); if (e.wins < e.runs) return; if (kidWalk(g.x, g.y) === 'blocked' && zoneAt(l.x, l.y) === g) { startBattle(l, g); quickResolve(); } return; }
  if (kidWalk(s.x, s.y) !== 'there') return;
  if (!MK.seen.site) { MK.seen.site = true; MK.before.push(siteWarn(s)); }
  const idx = l.army.map((x, i) => i).filter((i) => pick(s, l.army[i]) && canLive(l.army[i], condAt(s.x, s.y)));
  if (!idx.length) return;
  // (the Leader keeps one creature of the biggest stack when it would give them all)
  const big = idx.reduce((b, i) => (l.army[i].n > l.army[b].n ? i : b), idx[0]);
  const r = settle(l, idx.map((i) => ({ i, n: l.army[i].n - (i === big && idx.length === l.army.length ? 1 : 0) })));
  if (r.ok) { MK.done = true; MK.after.push('settled day ' + G.day); }
  else if (!MK.seen.refused) { MK.seen.refused = true; MK.before.push('refused: ' + plain(Txt.why(r))); }
}
// the site of `ids` nearest to the Leader that has no colony yet
function l0Site(l, ids) {
  return ids.map(objectById).filter((s) => s && !colonyAt(s.x, s.y)).sort((a, b) => Math.max(Math.abs(a.x - l.x), Math.abs(a.y - l.y)) - Math.max(Math.abs(b.x - l.x), Math.abs(b.y - l.y)))[0] || null;
}
const MISTAKES_CH3 = [
  { id: 'none', what: 'no mistake: the good bot as it is', hook: null },
  { id: 'noDryHome', what: 'keeps no 🐾 ☀ creatures in the capital before pulse 1 (they all go with the land Leader)', opt: { noAir: true },
    hook() { if (G.day === 15 || G.day === 25) { const w = warnsOf(UI.views.threat({}).html); MK.before.push('day ' + G.day + ' threat card: ' + (w.join(' / ') || 'no warning')); } } },
  { id: 'wetSwamp', what: 'founds a settlement in the Coal Swamp with its wet creatures (they die in pulse 1)',
    hook() { kidSettleAt(['siteSwamp1', 'siteSwamp2'], (s, x) => !!s && canLive(x, condAt(s.x, s.y)) && !canLive(x, condStage(biomeAt(s.x, s.y), 1)), 20); } },
  { id: 'bogAteC', what: 'builds the Peat Bog as soon as it can and never pauses it (it eats the C)', opt: { bogAll: true },
    hook() {
      const col = capital();
      if (MK.done || !col || col.b.peatBog) return;
      const r = canBuild(col, 'peatBog');
      if (!r.ok) return;
      MK.done = true;
      const w = warnsOf(UI.views.colony({ col, card: 'peatBog' }).html);
      MK.before.push('Peat Bog card: ' + (w.join(' / ') || 'no warning'));
      build(col, 'peatBog');
      MK.after.push('built day ' + G.day);
    } },
  { id: 'fireColony', what: 'its first settlement in a swamp or forest is in a fire patch and no Leader keeps a firebreak (O₂ held at 30 % that week; Easy has no fires)', opt: { noFireEscape: true },
    hook() {
      // (a fire comes only above FIRE_RISK_O2: the child's bogs made it — the air is held there until the fire burns,
      // then put back, so the mistake's cost is the fire's, not the oxygen's)
      if (MK.fire) {
        if ((G.fires || 0) > MK.fires) { G.o2 = MK.o2; MK.fire = false; const c = colonyById(MK.col); MK.after.push(c && c.fireUntil > G.day ? 'its plants burnt: no Sugar till day ' + c.fireUntil : 'a firebreak kept it'); }
        else G.o2 = Math.max(G.o2, FIRE_RISK_O2 + 0.5);
        return;
      }
      if (MK.done || !fireOn() || (G.day - 1) % DAYS_PER_WEEK || G.fire || G.day + DAYS_PER_WEEK >= G.catDay) return;
      // (a settlement where fires burn: FIRE_BIOMES, the swamp and the forests)
      const c = settlements().find((x) => !x.capital && FIRE_BIOMES.includes(biomeAt(x.x, x.y))) || null;
      if (!c) return;
      MK.done = true; MK.fire = true; MK.fires = G.fires || 0; MK.o2 = G.o2; MK.col = c.id;
      G.o2 = Math.max(G.o2, FIRE_RISK_O2 + 0.5);
      G.fire = { x: c.x, y: c.y, tiles: fireTiles(c.x, c.y), day: G.day + DAYS_PER_WEEK, warned: G.day };
      const w = warnsOf(AirUI.fireHtml({ warn: fireWarnInfo() }, {}).html);
      MK.before.push('fire week: ' + (w.join(' / ') || 'no warning'));
    } },
  { id: 'noAcidCold', what: 'founds a settlement in the Cold Sea with creatures without ⚗ Acid Resistance (it dies at the end)',
    hook() { kidSettleAt(['siteCold2', 'siteCold1'], (s, x) => !!s && canLive(x, condAt(s.x, s.y)) && !canLive(x, condAfter('coldSea')), 35); } }
];

// session 13g, chapter 4 (`--ch 4`, spec/chapter4.md › 14 "13g"): the mistakes of the doomed capital, the water, the
// Long Rain and the monsoon; five kingdoms (the Reptiles too)
const MISTAKES_CH4 = [
  { id: 'none', what: 'no mistake: the good bot as it is', hook: null },
  { id: 'noTown', what: 'raises no town before the end (no Town Hall: the capital in the rift is its only home)', opt: { noTown: true },
    setup() { kidBlock('build', (col, k) => k === 'townHall'); },
    hook() { if (G.day === 15 || G.day === 35) { const w = warnsOf(UI.views.threat({}).html); MK.before.push('day ' + G.day + ' threat card: ' + (w.join(' / ') || 'no warning')); } } },
  { id: 'dryColony', what: 'its land colonies never get Roots nor the Cycad Garden (their Meadows dry in dry weeks); its Leaders never drink', opt: { noDrink: true },
    setup() { kidBlock('build', (col, k) => k === 'roots' || k === 'meadow' && !col.capital && (col.b.meadow || 0) >= 2); },
    hook() {
      const c = settlements().find((x) => isLandColony(x) && x.b.meadow && !MK.seen[x.id] && colonyWater(x).n < PROCESSES.landPhotosynthesis.perLevel[x.b.meadow - 1]);
      if (!c) return;
      MK.seen[c.id] = true;
      const w = warnsOf(UI.views.colony({ col: c, card: 'meadow' }).html);
      MK.before.push('Meadow card (' + weatherNow() + ' week): ' + (w.join(' / ') || 'no warning'));
    } },
  { id: 'saltFlat', what: 'founds a settlement on the salt flat with its land creatures before the Long Rain (they drown at pulse 1)',
    hook() { kidSettleAt(['siteLake'], (s, x) => !!s && canLive(x, condAt(s.x, s.y)) && !canLive(x, condStage('lakeBasin', 1)), 27); } },
  { id: 'noAcidLake', what: 'founds a settlement in the lake after the Long Rain with creatures without ⚗ Acid Resistance (it dies at the end)',
    hook() { if (G.pulse >= 1) kidSettleAt(['siteLake'], (s, x) => !!s && canLive(x, condAt(s.x, s.y)) && !canLive(x, condAfter('lakeBasin')), 46); } },
  { id: 'wadiWait', what: 'its land Leaders stand still in every wet week (it waits for the wadis to dry instead of going round)',
    setup() {
      kidBlock('moveStep', (l) => {
        if (weatherNow() !== 'wet' || l === G.leaders[0] && armyRealms(l.army).includes('water')) return false;
        if (!MK.seen.wadi) { MK.seen.wadi = true; const ch = weatherChange(); MK.before.push('the weather chip: ' + (ch ? 'dry in ' + ch.left + ' d' : 'no change')); }
        return true;
      });
    } }
];

// session 14g, chapter 5 (`--ch 5`, spec/chapter5.md › 13.8): the mistakes of the dark, the High Sea and the asteroid;
// five kingdoms
const MISTAKES_CH5 = [
  { id: 'none', what: 'no mistake: the good bot as it is', hook: null },
  { id: 'bigGarrison', what: 'fills its garrisons with its biggest creatures and never hires a 🌑 form on purpose (they starve in the dark winter)', opt: { profile: 'bigGarrison' },
    hook() {
      if (G.day === 15 || G.day === 35) { const w = warnsOf(UI.views.threat({}).html); MK.before.push('day ' + G.day + ' threat card: ' + (w.join(' / ') || 'no warning')); }
      // (the card of the biggest creature in the capital's garrison: its 🌑 chip or "needs fresh food")
      if (G.day === 20) { const s = capital().garrison.slice().sort((a, b) => UNITS[b.u].tier - UNITS[a.u].tier)[0]; if (s) MK.before.push('the Nest card of ' + UNITS[s.u].name + ': ' + (darkWhyOf(s) ? 'Lives through the dark winter: ' + DARK_WHY_WORDS[darkWhyOf(s)] + '.' : 'Dies in the dark winter: it needs fresh food.')); }
    } },
  { id: 'lowlandLand', what: 'founds a settlement on the Lowland with its land creatures before the High Sea (they drown at pulse 1)',
    hook() { kidSettleAt(['siteLow'], (s, x) => !!s && canLive(x, condAt(s.x, s.y)) && !canLive(x, condStage('lowland', 1)), 27); } },
  { id: 'shelfOnly', what: 'its water Leader settles only the Reef Shelf (the asteroid falls there)',
    setup() { kidBlock('settle', (l) => armyRealms(l.army).includes('water') && !armyRealms(l.army).includes('land') && biomeAt(l.x, l.y) !== 'shelf5'); },
    hook() { kidSettleAt(['siteR1', 'siteR2'], (s, x) => !!s && canLive(x, condAt(s.x, s.y)), 40); } },
  { id: 'spendAll', what: 'spends all its Sugar on creatures and buildings the day before the asteroid (none is left for the dark week)',
    hook() {
      if (G.day !== pulseDay(1) - 1 || MK.done) return;
      MK.done = true;
      const col = capital(), before = G.stock.sugar;
      for (let t = 5; t >= 1; t--) if (col.b['nest' + t]) kidHireMax(col, t, true);
      for (const k of Object.keys(BUILDINGS)) if (G.stock.sugar > 5) kidBuild(col, k);
      if (col.b.exchange) for (let i = 0; i < 200 && G.stock.sugar >= 2; i++) if (!trade(col, 'sugar', 'protein', 1).ok) break;
      MK.after.push('Sugar ' + Math.round(before) + ' → ' + Math.round(G.stock.sugar) + ' on day ' + G.day);
    } },
  { id: 'noRaft', what: 'never drifts on a raft after the High Sea (the far side only before it)', opt: { noRaft: true },
    hook() { if (G.pulse >= 1 && !MK.seen.p1) { MK.seen.p1 = true; MK.before.push('the High Sea\'s hint: ' + HINTS.pulse1Sea5.text); } } }
];

// session 16g, chapter 6 (`--ch 6`, spec/chapter6.md › 13): the child's common mistakes of the ice age; six kingdoms
const MISTAKES_CH6 = [
  { id: 'none', what: 'no mistake: the good bot as it is', hook: null },
  { id: 'noIceHome', what: 'keeps no creatures that stand 🧊 in the capital (they all go with the Leaders)', opt: { noAir: true },
    hook() { if (G.day === 15 || G.day === 35) { const w = warnsOf(UI.views.threat({}).html); MK.before.push('day ' + G.day + ' threat card: ' + (w.join(' / ') || 'no warning')); } } },
  { id: 'noSugar', what: 'builds no Plant Meadow and keeps no Sugar for the warm creatures\' nights (they go hungry)', opt: { profile: 'hungry' },
    hook() {
      // (what the Sugar card says about tonight's meal — the stock card's line under its table, sim/economy.js dayFlows)
      const h = dayFlows().sugar.hungry || [];
      if (h.length && !MK.seen.hungry) { MK.seen.hungry = true; MK.before.push('day ' + G.day + ' the Sugar card: tonight\'s Sugar will not feed ' + h.map((e) => e.who).join(', ')); }
    } },
  { id: 'antarctica', what: 'founds a settlement in Antarctica before the Great Cooling (it is lost at pulse 1)',
    hook() { kidSettleAt(['siteA1', 'siteA2'], (s, x) => !!s && canLive(x, condAt(s.x, s.y)), pulseDay(0) - 2); } },
  { id: 'prairieEarly', what: 'sends its land Leader to the Prairie in the first weeks, before the sea falls (no way on foot yet)',
    hook() {
      if (G.day < 4 || G.day > 18 || (G.pulse || 0) >= 2) return;
      const l = G.leaders.find((x) => armyRealms(x.army).includes('land') && !armyRealms(x.army).includes('water'));
      if (!l) return;
      G.sel = G.leaders.indexOf(l);
      const s = objectById('siteP1');
      if (!MK.seen.p) { MK.seen.p = true; const r = realmBlock(l, s.x, s.y); MK.before.push(r ? 'refused: ' + plain(Txt.why(r)) : findPath(l, s.x, s.y) ? 'the path goes there' : 'no path: the tap on the Prairie plans no way'); }
      kidWalk(s.x, s.y);
    } }
];

// the child's hands and eyes, defined in the game's context before the run
function kidKit() {
  /* eslint-disable no-global-assign */
  globalThis.MK = { before: [], after: [], seen: {} };
  // the mentor's hints queued (ui/mentor.js say → UI.queue): those that explain a mistake are noted
  // (session 11g2: and the two late warnings of chapter 2)
  // (session 14g: and chapter 5's — the dark, the home short of 🌑 creatures, the asteroid's warning, the colonies the
  // High Sea and the asteroid take)
  // (session 16g: and chapter 6's — the end's 🧊, the home short of 🧊 creatures, the pulses' warnings and risks, the
  // bridge, the hungry warm creatures)
  const EXPLAIN = ['assembleBp', 'centre', 'sugarFloor', 'midCheck', 'firstShortage', 'airHome', 'noLand', 'dark5', 'capital5', 'impactWarn5', 'pulseRisk5', 'impactRisk5',
    'ice6', 'iceHome6', 'coolRisk6', 'seaRisk6', 'bridge6', 'warmHungry', 'warmNight6'];
  UI.queue = (o) => { const id = String(o.id || '').replace(/^hint:/, ''); if (EXPLAIN.includes(id)) MK.after.push('hint ' + id); };
  globalThis.plain = (h) => String(h || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  globalThis.adviceNow = () => 'advice: ' + plain(ColonyUI.best(capital()).text);
  // the warning lines of a window's HTML (class warn), plain
  // (the hall's line about the capital's biome is always there: not about a mistake)
  globalThis.warnsOf = (html) => [...String(html).matchAll(/class="[^"]*\bwarn\b[^"]*"[^>]*>([\s\S]*?)<\/(p|span|div)>/g)].map((m) => plain(m[1])).filter((t) => t && !/Spread out/.test(t));
  globalThis.shortSugar = () => G.stock.sugar;
  // a function of the game replaced: `deny(args…)` true → the child does not do it today (the bot is kept from it)
  globalThis.kidBlock = (name, deny) => {
    const orig = globalThis[name];
    globalThis[name] = function (...a) { if (deny(...a)) return { ok: false, why: 'the child does not do it' }; return orig.apply(this, a); };
  };
  // the Nest card: its slider starts at the most the stock pays for, the child presses Hire
  globalThis.kidHireMax = (col, t, quiet) => {
    const html = quiet ? '' : UI.views.colony({ col, card: 'nest' + t }).html, w = warnsOf(html);
    if (w.length) MK.before.push('Nest ' + t + ' card: ' + w.join(' / '));
    const keepLine = (String(html).match(/Max keeps [^<]*/) || [])[0];
    if (keepLine) MK.before.push('Nest card: ' + keepLine);
    const n = maxHire(col, t);
    if (n > 0) { const r = hire(col, t, n); if (!r.ok) MK.before.push('refused: ' + plain(Txt.why(r))); }
    else { const r = canHire(col, t, 1); if (!r.ok && r.floor) MK.before.push('Nest ' + t + ' refuses: ' + plain(Txt.why(r))); }
  };
  globalThis.kidBuild = (col, k) => {
    const r = canBuild(col, k);
    if (r.ok) { const w = warnsOf(UI.views.colony({ col, card: k }).html); if (w.length) MK.before.push(k + ' card: ' + w.join(' / ')); build(col, k); return true; }
    if (r.why && /Keep|keep/.test(r.why)) MK.before.push('refused ' + k + ': ' + plain(Txt.why(r)));
    return false;
  };
  globalThis.kidNote = (k, sugarBefore) => { if (G.stock.sugar < 5 && sugarBefore >= 5) MK.after.push('after ' + k + ': ' + adviceNow()); };
  // the Exchange: the child presses the biggest "Get … for …" button
  globalThis.kidTrade = (col, give, get) => {
    const card = UI.views.colony({ col, card: 'exchange' });
    const max = maxLots(give, get);
    if (max < 1) return;
    const w = warnsOf(card.html); if (w.length) MK.before.push('Exchange: ' + w.join(' / '));
    const g = (String(card.html).match(/Carbon is what[^<]*/) || [])[0]; if (g) MK.before.push('Exchange: ' + g);
    const c = typeof canTrade === 'function' ? canTrade(col, give, get, max) : null;
    if (c && c.warn) MK.before.push('Exchange warns: ' + plain(Txt.why(c.warn)));
    const r = trade(col, give, get, max);
    if (!r.ok) MK.before.push('refused: ' + plain(Txt.why(r)));
  };
  // walk towards a tile today: a neutral met stops the walk (never fought); `note`: say what the path's toast says
  globalThis.kidWalk = (x, y, note) => {
    const l = selLeader(), t = pathToward(l, x, y);
    if (!t || !planPath(l, t.x, t.y)) return 'noway';
    if (note) {
      const p = findPath(l, t.x, t.y), st = p && p.steps.find((s) => !armyCanLive(l.army, condAt(s.x, s.y)));
      if (st && !MK.toast) { MK.toast = true; MK.before.push('the path\'s toast: some stacks cannot live in the ' + biomeAt(st.x, st.y) + ' (Speed and Defence lower there; the way to the variant)'); }
    }
    for (let i = 0; i < 60; i++) {
      if (l.x === x && l.y === y) return 'there';
      const r = moveStep(l);
      if (!r.ok) return r.tired ? 'tired' : 'noway';
      if (fightZone(l)) return 'blocked';   // (notes 2 · map: a pick-up object beside a group is taken in peace)
      if (!l.plan) return l.x === x && l.y === y ? 'there' : 'stop';
      if (r.stop && !planPath(l, l.plan.x, l.plan.y)) return 'stop';
    }
    return 'tired';
  };
  // a settlement site's card: its warnings
  globalThis.siteWarn = (s) => { const w = warnsOf(UI.views.object({ obj: s }).html); return w.length ? 'site card: ' + w.join(' / ') : 'the site card says nothing'; };
  globalThis.weakWarn = (c) => { const w = warnsOf(UI.views.colony({ col: c }).html); return w.length ? 'settlement: ' + w.join(' / ') : null; };
  // a battle on day 1 against the nearest guard the army beats for sure, with an instinct every round of the player's side
  globalThis.kidInstinctBattle = () => {
    const l = selLeader();
    let best = null, bd = Infinity;
    for (const n of G.neutrals) {
      if (n.hunter || n.boss || !isSeen(n.x, n.y)) continue;
      const e = battleEstimate(l, n); if (e.wins < e.runs) continue;
      const d = Math.max(Math.abs(n.x - l.x), Math.abs(n.y - l.y)); if (d < bd) { bd = d; best = n; }
    }
    if (!best) return;
    for (let i = 0; i < 4 && canFight(l, best).ok === false; i++) { if (kidWalk(best.x, best.y) !== 'blocked' && zoneAt(l.x, l.y) !== best) break; }
    if (!canFight(l, best).ok) return;
    startBattle(l, best);
    const ids = KINGDOMS[G.kingdom].instincts;
    for (let i = 0; i < 400 && G.battle; i++) {
      const B = G.battle, s = stackById(B, B.active);
      if (s && s.side === 'p') for (const id of ids) {
        const c = canInstinct(B, id);
        if (!c.ok) { if (c.missing || /Keep|keep/.test(c.why)) MK.before.push('instinct refused: ' + plain(Txt.why(c))); continue; }
        const tg = instinctTargets(B, id), I = INSTINCTS[id];
        const to = I.teleport ? (() => { for (let h = 0; h < BATTLE_W * BATTLE_H; h++) { const x = hexOf(h); if (hexFree(B, x.c, x.r)) return h; } return undefined; })() : undefined;
        act({ t: 'instinct', id, target: tg[0], to });
        break;
      }
      if (G.battle) autoTurn();
    }
    MK.after.push('sugar after the battle ' + G.stock.sugar + '; ' + adviceNow());
  };
}

// the ui files that make the texts and the windows' HTML, over stubs of the DOM and the drawing (tools/newbie-check.js)
const UI_FILES = ['core/settings.js', 'ui/text.js', 'ui/windows.js', 'ui/mentor.js', 'ui/troops.js', 'ui/cards.js', 'ui/colony.js', 'ui/air.js', 'ui/water.js', 'ui/evolution.js', 'ui/creature.js',
  'ui/blueprints.js', 'ui/assembly.js', 'ui/atlas.js', 'ui/results.js', 'ui/battle.js'];
function withUi() {
  const ctx = load();
  vm.runInContext(`
    var stub = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : stub, apply: () => stub });
    var el = { hidden: true, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, dataset: {},
      querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, appendChild() {}, getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }), children: [] };
    var document = { getElementById: () => el, querySelector: () => null, querySelectorAll: () => [], createElement: () => el, documentElement: {}, addEventListener() {} };
    var window = { devicePixelRatio: 1, innerWidth: 873, innerHeight: 393, addEventListener() {} };
    var performance = { now: () => Date.now() };
    var setTimeout = () => 0, clearTimeout = () => {}, setInterval = () => 0, clearInterval = () => {};
    var Art = stub, Render = stub, Camera = stub, BattleRender = stub, HUD = stub, Play = stub, Start = stub, Icons = stub;
    var isCoarsePointer = false;
  `, ctx);
  for (const f of UI_FILES) vm.runInContext(fs.readFileSync(path.join(load.root, f), 'utf8'), ctx, { filename: f });
  return ctx;
}

// ── one game in a worker ──
if (!isMainThread) {
  const { kingdom, seed, id, difficulty, nofix, chapter } = workerData;
  const M = (chapter === 6 ? MISTAKES_CH6 : chapter === 5 ? MISTAKES_CH5 : chapter === 4 ? MISTAKES_CH4 : chapter === 3 ? MISTAKES_CH3 : chapter === 2 ? MISTAKES_CH2 : MISTAKES).find((m) => m.id === id);
  const ctx = withUi();
  ctx.run(`I18N.set('en'); Settings.set('hints', true); newGame({ kingdom: '${kingdom}', difficulty: '${difficulty}', seed: ${seed}, chapter: ${chapter || 1} }); G.mentor = 'ada';`);
  ctx.run('(' + kidKit.toString() + ')()');
  if (chapter >= 3) ctx.run(kidSettleAt.toString() + '\n' + l0Site.toString());
  // --nofix: the game as before session 8b's Sugar floor (to see what it saves)
  if (nofix) ctx.run('sugarFloor = () => 0;');
  if (M.setup) ctx.run('(' + M.setup.toString().replace(/^setup\(\)/, 'function ()') + ')()');
  // every morning: the mentor's hints of the day (ui/mentor.js Mentor.check), then the mistake
  ctx.run('globalThis.kidHook = ' + (M.hook ? M.hook.toString().replace(/^hook\(\)/, 'function ()') : 'null'));
  ctx.run('globalThis.botDayHook = function () { Mentor.check(); if (kidHook) kidHook(); }');
  let S;
  try { S = ctx.run('(' + botGame.toString() + ')(' + JSON.stringify(Object.assign({ profile: 'good', leave: M.leave || 0 }, M.opt || {})) + ')'); } catch (e) { S = { passed: false, biomes: [], error: String(e.stack || e).split('\n').slice(0, 3).join(' | ') }; }
  const MK = ctx.run('JSON.parse(JSON.stringify({ before: MK.before, after: MK.after }))');
  parentPort.postMessage({ kingdom, seed, id, difficulty, passed: !!S.passed, biomes: S.biomes, settled: S.settled, lostSettl: S.lostSettl, error: S.error, log: S.log, MK, stock: ctx.run('JSON.stringify(G.stock)') });
  return;
}

// ── the table ──
const SEEDS = +arg('--seeds', 6), ONLY = arg('--only', null), ONLY_K = arg('--kingdom', null);
const NOFIX = process.argv.includes('--nofix');
const LOG = process.argv.includes('--log'), MD = process.argv.includes('--md'), STORY = process.argv.includes('--story');
const CH = +arg('--ch', 1);   // session 11g: the chapter (1 to 6)
const KINGDOMS = ['arthropods', 'sea', 'micro'].concat(CH >= 3 ? ['flora'] : [], CH >= 4 ? ['reptiles'] : [], CH >= 6 ? ['warm'] : []).filter((k) => !ONLY_K || k === ONLY_K);
const LIST = (CH === 6 ? MISTAKES_CH6 : CH === 5 ? MISTAKES_CH5 : CH === 4 ? MISTAKES_CH4 : CH === 3 ? MISTAKES_CH3 : CH === 2 ? MISTAKES_CH2 : MISTAKES).filter((m) => m.id === 'none' || !ONLY || ONLY.split(',').includes(m.id));
// Medium: the cost of the mistake; Easy (14 more days, K 2): can the game be won after it at all
const DIFFS = ['medium', 'easy'];

async function main() {
  const t0 = Date.now(), jobs = [];
  for (const difficulty of DIFFS) for (const m of LIST) for (const kingdom of KINGDOMS) for (let seed = 1; seed <= SEEDS; seed++) jobs.push({ kingdom, seed, id: m.id, difficulty, nofix: NOFIX, chapter: CH });
  const res = new Array(jobs.length);
  let next = 0;
  const lane = async () => {
    while (next < jobs.length) {
      const i = next++;
      res[i] = await new Promise((ok, no) => { const w = new Worker(__filename, { workerData: jobs[i] }); w.once('message', ok); w.once('error', no); });
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(jobs.length, require('os').cpus().length - 2)) }, lane));
  const rate = (id, k, d) => { const g = res.filter((r) => r.id === id && r.kingdom === k && r.difficulty === d); return g.filter((r) => r.passed).length / Math.max(1, g.length); };
  const pct = (x) => Math.round(x * 100) + ' %';
  let fails = 0, notes = 0;
  const rows = [];
  for (const m of LIST) {
    const games = res.filter((r) => r.id === m.id);
    const errs = games.filter((r) => r.error);
    for (const e of errs.slice(0, 1)) { fails++; console.log('FAIL ' + m.id + ' ' + e.kingdom + ' seed ' + e.seed + ' threw: ' + e.error); }
    const count = (list) => { const c = {}; for (const s of list) c[s] = (c[s] || 0) + 1; return Object.keys(c).sort((a, b) => c[b] - c[a]); };
    const before = count(games.flatMap((r) => r.MK.before)), after = count(games.flatMap((r) => r.MK.after));
    // (session 11g2: in chapter 2 what the game says after this mistake only comes first, before the hints every game gets)
    if (CH >= 2 && m.id !== 'none') { const plainAfter = res.filter((r) => r.id === 'none').flatMap((r) => r.MK.after); after.sort((a, b) => plainAfter.includes(a) - plainAfter.includes(b)); }
    const cells = KINGDOMS.map((k) => m.id === 'none' ? pct(rate('none', k, 'medium')) + ' / ' + pct(rate('none', k, 'easy'))
      : pct(rate(m.id, k, 'medium')) + ' (' + pct(rate('none', k, 'medium')) + ') / ' + pct(rate(m.id, k, 'easy')));
    // a soft-lock: not even Easy is won after it while it is without; a big loss: Medium below half its rate without it
    const lock = m.id !== 'none' && KINGDOMS.some((k) => rate(m.id, k, 'easy') === 0 && rate('none', k, 'easy') > 0);
    const big = m.id !== 'none' && KINGDOMS.some((k) => rate(m.id, k, 'medium') < rate('none', k, 'medium') / 2);
    const warned = before.length ? before.slice(0, 2).join(' · ') : '—';
    if (lock && !before.length) { fails++; console.log('FAIL ' + m.id + ': a soft-lock (no Easy game won after it) and the game said nothing before it'); }
    else if (big && !before.length && !after.length) { notes++; console.log('NOTE ' + m.id + ': a big loss on Medium and the game says nothing about it'); }
    rows.push({ m, cells, lock, big, warned, after: after.slice(0, 2).join(' · ') || '—' });
    if (LOG) for (const r of games) console.log('  ' + m.id + ' ' + r.kingdom + ' ' + r.difficulty + ' s' + r.seed + ': ' + (r.passed ? 'WIN' : 'loss') + ' [' + r.biomes.join(' ') + '] stock ' + r.stock + ' before: ' + r.MK.before.join(' | ') + ' after: ' + r.MK.after.join(' | ') + (STORY ? '\n    ' + r.log : ''));
  }
  const head = '| mistake | ' + KINGDOMS.join(' | ') + ' | recoverable | the game before it | after it |';
  const lines = [head, '|' + '---|'.repeat(KINGDOMS.length + 4)];
  for (const r of rows) lines.push('| ' + r.m.id + ': ' + r.m.what + ' | ' + r.cells.join(' | ') + ' | ' + (r.m.id === 'none' ? '' : r.lock ? '**no: soft-lock**' : r.big ? 'yes, a big loss on Medium' : 'yes') + ' | ' + r.warned.replace(/\|/g, '/') + ' | ' + r.after.replace(/\|/g, '/') + ' |');
  console.log(lines.join('\n'));
  console.log(SEEDS + ' seeds a cell: the win rate on Medium (in brackets without the mistake) / on Easy; ' + Math.round((Date.now() - t0) / 1000) + ' s');
  if (MD && !ONLY && !ONLY_K && !NOFIX) {
    const out = path.join(load.root, 'docs', 'balance.md');
    const old = fs.readFileSync(out, 'utf8');
    // (session 11g: chapter 2 has its own part, `--ch 2 --md`, after chapter 1's; session 12g: chapter 3 too)
    const tag = CH >= 2 ? 'mistakes ch' + CH : 'mistakes';
    const a = old.indexOf('\n<!-- ' + tag + ' -->'), b = old.indexOf('\n<!-- ' + tag + ' end -->');
    const sec = '\n<!-- ' + tag + ' -->\n\n## Mistakes' + (CH >= 2 ? ' of chapter ' + CH : '') + ': can a child still win after them\n\nWritten by `node kingdoms-of-life/tools/mistakes-check.js ' + (CH >= 2 ? '--ch ' + CH + ' ' : '') + '--md` (' + SEEDS +
      ' seeds a cell): the good bot plays the chapter while the child\'s mistake is made each morning (or the bot is kept from what the child does not do). A cell is the win rate after the mistake on Medium (in brackets without it) / on Easy. Recoverable: no when not even Easy is won after it (a soft-lock); "a big loss" when Medium falls below half. "The game before it" is what the game said at the moment of the mistake (a refusal, a warning line), "after it" the advice line or the mentor\'s hint met later.\n\n' + lines.join('\n') + '\n\n<!-- ' + tag + ' end -->';
    const text = a >= 0 && b >= 0 ? old.slice(0, a) + sec + old.slice(b + ('\n<!-- ' + tag + ' end -->').length) : old.replace(/\n*$/, '\n') + sec + '\n';
    fs.writeFileSync(out, text);
    console.log('wrote ' + out);
  }
  console.log('mistakes-check: ' + rows.length + ' rows' + (notes ? ', ' + notes + ' NOTE' : '') + (fails ? ', ' + fails + ' FAILED' : ', ok'));
  process.exit(fails ? 1 : 0);
}
main();
