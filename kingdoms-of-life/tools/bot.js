#!/usr/bin/env node
'use strict';

// Kingdoms of Life — a bot plays chapter 1 to its end (tools/sim-load.js, no DOM) for both kingdoms, on every
// difficulty, on many seeds, and prints the balance table (spec/world.md › Result of the chapter, docs/balance.md):
//   - decent: the plan a thinking player follows. The economy of the careful player of tools/evolution-check.js
//     (assembles the building blueprints with asmSolve, builds the chain, hires everything it can pay for, trades
//     at the Exchange), the near guards first (glycine, the DNA link, the Nitrogen and Limestone guards), then one
//     settlement after another: for the next biome that stays and has no life yet it opens the variant that can live
//     there after the catastrophe (❄ cold, ⬇ depth), hires it, walks there (never on a current or a whirlpool; a guard
//     is fought only when battleEstimate is sure and cheap), founds the settlement; while it waits for settlers it takes
//     the Upwelling and the vent; on the
//     Muddy Floor, stagnant now and cold after, it founds it with creatures that live there now and leaves the cold
//     ones in it too. Hunters: a forced attack is fought (quickResolve), a hunter is chased only when the estimate is
//     sure, else the Leader steps off its way for the night. It never fights the Master of the Era.
//   - lazy: the same, but it never evolves (only the creatures the kingdom has at the start settle).
//   - passive: builds, hires and takes the near guards, but never settles and never evolves — it must lose.
// Targets (session 5b): decent wins Easy ~always, Medium on most seeds, Hard sometimes; passive always loses. The
// first two fail the run; the Medium and Hard goals are printed as NOTE lines while missed (docs/balance.md says why).
// Balance is tuned in the data (constants.js, data/maps/ch1.js), never in the rules.
//
//   node kingdoms-of-life/tools/bot.js [--seeds N] [--quick] [--md] [--log] [--only arthropods:medium:decent]
//   --tweak "code" runs before each game (try a balance change without editing the data)
//   --quick  4 seeds (the default is 12); --md writes the table into docs/balance.md (its "The bot" section)
//   exits 1 when a passive player wins or the decent one loses Easy.

const fs = require('fs'), path = require('path');
const load = require('./sim-load');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SEEDS = +arg('--seeds', process.argv.includes('--quick') ? 4 : 12);
const MD = process.argv.includes('--md'), LOG = process.argv.includes('--log');
const ONLY = arg('--only', null);
const TWEAK = arg('--tweak', '');   // code run before each game, to try a balance change: --tweak "SETTLE_SUGAR = 5"

// the bot, run inside the game's context (its globals are the game's): one game from newGame to the result
function botGame(opt) {
  // the Leader whose turn it is (a second one hatches in the Leader Incubator)
  let cur = null;
  const col = capital(), L = () => cur || selLeader(), log = [];
  const S = { won: 0, lost: 0, hunterWins: 0, hunterLosses: 0, settled: 0, lostSettl: 0, firstDna: null, evolved: [] };
  GameEvents.on('settlementLost', (e) => { if (e.why !== 'catastrophe') { S.lostSettl++; log.push('d' + G.day + ' lost ' + e.colony.site); } });
  const lostSrc = [];
  GameEvents.on('sourceLost', (e) => lostSrc.push(e.obj.id));
  const MAP_GUARDS = {};
  for (const n of MAPS.ch1.neutrals) if (n.guards) MAP_GUARDS[n.id] = n.guards;
  // the build plan: [building, level] in order; the bot waits for what it cannot pay for yet (a lock is passed over)
  const CORE = 7;
  const PLAN = [['garden', 1], ['protein', 1], ['genes', 1], ['centre', 2], ['garden', 2], ['exchange', 1], ['protein', 2], ['nest3', 1],
    ['genes', 2], ['centre', 3], ['garden', 3], ['protein', 3], ['nest4', 1], ['genes', 3], ['nest5', 1]];
  const fight = (n) => {
    const hunter = n.hunter, r = startBattle(L(), n);
    if (!r.ok) return null;
    const res = quickResolve();
    if (res.won) { S.won++; if (hunter) S.hunterWins++; } else { S.lost++; if (hunter) S.hunterLosses++; }
    log.push('d' + G.day + ' ' + (res.won ? 'beat ' : 'LOST to ') + n.id);
    return res;
  };
  const sure = (n) => { if (!hasArmy(L())) return false; const e = battleEstimate(L(), n); return e.wins === e.runs; };
  // a fight worth seeking: sure, and cheap (the army keeps most of its strength)
  const cheap = (n) => sure(n) && battleEstimate(L(), n).ratio < 0.6;
  // an unseen goal: the seen tile nearest to it that can be reached (exploring on the way)
  const toward = (x, y) => {
    const list = [];
    for (let ty = 0; ty < G.map.h; ty++) for (let tx = 0; tx < G.map.w; tx++) {
      if (isSeen(tx, ty) && walkable(L(), tx, ty) && !zoneAt(tx, ty)) list.push({ x: tx, y: ty, d: Math.hypot(tx - x, ty - y) });
    }
    list.sort((a, b) => a.d - b.d);
    for (const t of list.slice(0, 40)) if (findPath(L(), t.x, t.y)) return t;
    return null;
  };
  // walk towards a tile today; a neutral met on the way is fought when sure, else the walk stops
  // the bot does not ride the currents and whirlpools (they carry a Leader far away): while it walks they are put
  // aside, so a step over one is a plain step
  const walk = (x, y) => {
    const rides = G.objects.filter((o) => o.t === 'current' || o.t === 'whirlpool');
    G.objects = G.objects.filter((o) => !rides.includes(o));
    try { return walk0(x, y); } finally { G.objects.push(...rides); }
  };
  const walk0 = (x, y) => {
    for (let i = 0; i < 80; i++) {
      const l = L();
      if (l.x === x && l.y === y) return 'there';
      if (!l.plan || !findPath(l, l.plan.x, l.plan.y) || (l.plan.x !== x || l.plan.y !== y) && findPath(l, x, y)) {
        if (!planPath(l, x, y)) { const t = toward(x, y); if (!t || (t.x === l.x && t.y === l.y)) return 'noway'; planPath(l, t.x, t.y); }
      }
      const r = moveStep(l);
      if (!r.ok) return r.tired ? 'tired' : 'noway';
      const z = zoneAt(l.x, l.y);
      if (z) { if (z.x === x && z.y === y) return 'there'; if (sure(z)) fight(z); else return 'blocked'; }
    }
    return 'tired';
  };
  const home = () => walk(col.x, col.y);
  const atHome = () => L().x === col.x && L().y === col.y;

  // ── the plan of settlements ──
  // the sites in the order a player meets them (nearest first); the bot takes the first whose biome has no life yet
  const SITES = ['siteCold1', 'siteDepths1', 'siteSmokers', 'siteMud1', 'siteCold2', 'siteMud2', 'siteDepths2', 'siteEquator1', 'siteEquator2'];
  const stays = (id) => condAfter(biomeAt(objectById(id).x, objectById(id).y)) !== null;
  const condNow = (id) => BIOMES[biomeAt(objectById(id).x, objectById(id).y)].cond;
  const condThen = (id) => condAfter(biomeAt(objectById(id).x, objectById(id).y));
  // the open nest creatures that live in a condition set → [{ tier, u, v }]
  const livers = (cond) => { const out = []; for (let t = 1; t <= 5; t++) if (G.colonies.some((c) => c.b['nest' + t])) for (const x of nestUnits(t)) if (canLive(x.u, x.v, cond)) out.push({ tier: t, u: x.u, v: x.v }); return out; };
  // what a site asks for: the stacks that live there after (keep), the stacks that can found it now (found)
  const needOf = (id) => {
    const now = condNow(id), then = condThen(id);
    const keep = livers(then), found = livers(now);
    const both = keep.filter((k) => canLive(k.u, k.v, now));
    return { now, then, keep: both.length ? both : keep, found: both.length ? both : found, two: !both.length };
  };
  const inArmy = (list) => L().army.filter((s) => list.some((k) => k.u === s.u && k.v === s.v)).reduce((a, s) => a + s.n, 0);
  const covered = () => survivingBiomes();
  const skip = {};
  const want = () => Math.min(chapterData().K[G.difficulty] + 1, biomesAfter().length);
  let target = null;
  const state = {};
  function pickTarget() {
    if (opt.profile === 'passive') return null;
    const have = covered();
    if (have.length >= want()) return null;
    // the easiest site first: near ones before far ones, one step before two (the Muddy Floor), a guard the army
    // beats for sure before one it does not (by how much stronger it is)
    let best = null, bs = Infinity;
    SITES.forEach((id, i) => {
      const o = objectById(id);
      if (!o || !stays(id) || colonyAt(o.x, o.y) || (skip[id] || 0) > G.day) return;
      if (have.includes(biomeAt(o.x, o.y))) return;
      // the other Leader's goal is its own
      if (G.leaders.some((l) => l !== L() && state[l.id] && state[l.id].target && biomeAt(objectById(state[l.id].target).x, objectById(state[l.id].target).y) === biomeAt(o.x, o.y))) return;
      // the bot can reach life there: the variants it needs are open, or it will open them
      const then = condThen(id), now = condNow(id);
      const w1 = wayToLive(then), w0 = wayToLive(now);
      if (!w1 || !w0) return;
      if (opt.profile === 'lazy' && (w1.kind === 'evolve' || w0.kind === 'evolve')) return;
      const gd = guardOf(o), e = gd && hasArmy(L()) ? battleEstimate(L(), gd) : null;
      const score = i * 0.4 + (needOf(id).two ? 1 : 0) + (e && e.wins < e.runs ? 2 + 3 * e.ratio : 0);
      if (score < bs) { bs = score; best = id; }
    });
    return best;
  }
  // open the variants a site needs when the DNA allows (the env variant of the tier whose creature lives there)
  function evolveFor(id) {
    if (opt.profile !== 'decent') return;
    for (const cond of [condThen(id), condNow(id)]) {
      const w = wayToLive(cond);
      if (w && w.kind === 'evolve' && canEvolve(w.tier, w.v).ok) { evolve(w.tier, w.v); S.evolved.push('d' + G.day + ':' + w.tier + w.v); log.push('d' + G.day + ' evolve ' + w.tier + w.v); }
    }
  }

  function economy() {
    for (const id of G.bp.known) { const m = MOLECULES[id]; if (m.kind === 'building' && !G.bp.assembled.includes(id) && !shortOf(m.cost)) assemble(id, asmSolve(id)); }
    // the next settlement, even while the near goals last; a guard too strong for the army: creatures before buildings
    const plan = target || pickTarget();
    const pg = plan && guardOf(objectById(plan)), hard = !!(pg && target && !cheap(pg));
    // the first CORE buildings of the plan (the chain, the Centre, the garden, the Exchange, the factory) come before
    // any creature; the later ones wait for the next settlement's Sugar
    let nextCost = 0, nextC = 0, core = false;
    for (let pi = 0; pi < PLAN.length; pi++) {
      const [k, lvl] = PLAN[pi];
      if ((col.b[k] || 0) >= lvl) continue;
      if (hard && pi >= CORE) break;
      core = pi < CORE;
      const r = canBuild(col, k);
      if (r.ok && (core || !plan || G.stock.sugar - (r.cost.sugar || 0) >= SETTLE_SUGAR)) { build(col, k); continue; }
      if (r.ok) { nextCost = r.cost.sugar || 0; nextC = r.cost.C || 0; break; }
      if (r.missing || r.today) { nextCost = (r.cost || {}).sugar || 0; nextC = (r.cost || {}).C || 0; break; }
    }
    // the Exchange: the carbon the next building does not need goes for what is short (P, N, then the scarcer of
    // Sugar and Protein: a creature costs both); a pile of one of the two goes for the other
    if (col.b.exchange) {
      for (let i = 0; i < 20 && G.stock.protein > 30 && G.stock.protein > G.stock.sugar * 2; i++) if (!trade(col, 'protein', 'sugar', 1).ok) break;
      for (let i = 0; i < 20 && G.stock.sugar > nextCost + SETTLE_SUGAR + 30 && G.stock.sugar > G.stock.protein * 2; i++) if (!trade(col, 'sugar', 'protein', 1).ok) break;
      for (let i = 0; i < 40 && G.stock.C > nextC + 40; i++) {
        const get = G.stock.P < 4 ? 'P' : G.stock.N < 15 ? 'N' : G.stock.sugar <= G.stock.protein * 1.5 ? 'sugar' : 'protein';
        if (!trade(col, 'C', get, 1).ok) break;
      }
    }
    // the variants the biomes without life need are opened as soon as the DNA allows (the next settlement's first,
    // then the others, lowest tier first): the Nests then raise them every week
    if (plan) evolveFor(plan);
    if (opt.profile === 'decent') {
      const ways = biomesAfter().filter((b) => !covered().includes(b)).flatMap((b) => [condAfter(b), BIOMES[b].cond].map(wayToLive))
        .filter((w) => w && w.kind === 'evolve').sort((a, b) => a.tier - b.tier);
      for (const w of ways) if (canEvolve(w.tier, w.v).ok) { evolve(w.tier, w.v); S.evolved.push('d' + G.day + ':' + w.tier + w.v); log.push('d' + G.day + ' evolve ' + w.tier + w.v); }
    }
    // spare DNA (the next settlement's variants are open): the combat variant of the highest Nest, for a stronger army
    const pending = biomesAfter().filter((b) => !covered().includes(b)).some((b) => [condAfter(b), BIOMES[b].cond].some((c) => (wayToLive(c) || {}).kind === 'evolve'));
    if (opt.profile === 'decent' && !pending && G.stock.dna >= 12) {
      for (let t = 5; t >= 1; t--) if (col.b['nest' + t] && canEvolve(t, 'combat').ok) { evolve(t, 'combat'); S.evolved.push('d' + G.day + ':' + t + 'combat'); log.push('d' + G.day + ' evolve ' + t + 'combat'); break; }
    }
    // hire: first what the next settlement lacks (its founders, its keepers, a spare stack on the Muddy Floor), then
    // the strongest; the Sugar to found the settlement stays in the stock
    const need = plan ? needOf(plan) : null;
    const reserve = plan ? SETTLE_SUGAR : 0;
    const hireN = (tier, v, want, keep = reserve + (core ? nextCost : 0)) => {
      const u = nestUnit(tier, v).u, n = Math.min(want, maxHire(col, tier, v), Math.floor((G.stock.sugar - keep + 1e-9) / UNITS[u].cost.sugar));
      if (n > 0) hire(col, tier, n, v);
    };
    if (need) {
      for (const group of need.two ? [need.found, need.keep] : [need.keep]) {
        const k = group[0];
        // creatures for two settlements when the same ones can live in another biome still without life (one trip)
        const more = !!k && group === need.keep && SITES.some((id) => id !== plan && stays(id) && !covered().includes(biomeAt(objectById(id).x, objectById(id).y))
          && !colonyAt(objectById(id).x, objectById(id).y) && biomeAt(objectById(id).x, objectById(id).y) !== biomeAt(objectById(plan).x, objectById(plan).y)
          && canLive(k.u, k.v, condNow(id)) && canLive(k.u, k.v, condThen(id)));
        if (k && col.b['nest' + k.tier]) hireN(k.tier, k.v, (more ? 2 * SETTLE_MIN : SETTLE_MIN) + 4 - inArmy(group));
      }
      // the Leader keeps a stack of its own: one that is not a settler (from the capital's garrison, or hired)
      const isNeed = (x) => [...need.keep, ...need.found].some((k) => k.u === x.u && k.v === x.v);
      const others = () => L().army.filter((x) => !isNeed(x)).length;
      if (!others() && atHome()) { const i = col.garrison.findIndex((x) => !isNeed(x)); if (i >= 0) transfer(col, L(), 'toArmy', i); }
      if (!others()) {
        for (let t = 5; t >= 1; t--) {
          if (!col.b['nest' + t]) continue;
          const nu = nestUnits(t)[0];
          if ([...need.keep, ...need.found].some((k) => k.u === nu.u && k.v === nu.v)) continue;
          if (maxHire(col, t, nu.v) > 0) { hireN(t, nu.v, 1); break; }
        }
      }
    }
    for (let tier = 5; tier >= 1; tier--) {
      if (!col.b['nest' + tier]) continue;
      for (const nu of nestUnits(tier)) hireN(tier, nu.v, Infinity, reserve + (hard ? 0 : nextCost));
    }
    // the capital's garrison: the stacks the target needs go into the army when there is room
    if (atHome()) {
      for (let i = col.garrison.length - 1; i >= 0; i--) {
        const s = col.garrison[i];
        const useful = !need || [...need.keep, ...need.found].some((k) => k.u === s.u && k.v === s.v);
        if (useful && (L().army.length < ARMY_SLOTS - 1 || L().army.some((x) => x.u === s.u && x.v === s.v))) transfer(col, L(), 'toArmy', i);
      }
      // a full army with nothing the target needs: the weakest useless stack waits in the capital
      if (need && L().army.length >= ARMY_SLOTS && col.garrison.some((s) => [...need.keep, ...need.found].some((k) => k.u === s.u && k.v === s.v))) {
        const i = L().army.findIndex((s) => ![...need.keep, ...need.found].some((k) => k.u === s.u && k.v === s.v));
        if (i >= 0 && L().army.length > 1) { transfer(col, L(), 'toGarrison', i); economy(); }
      }
    }
  }
  const onWay = (x, y) => activeHunters().some((n) => !sure(n) && (hunterPlan(n) || { steps: [] }).steps.some((s) => s.x === x && s.y === y));
  function hunters() {
    const a = pendingHunterAttack();
    if (a && a.l === L()) fight(a.n);
    for (const n of activeHunters()) {
      const d = Math.max(Math.abs(n.x - L().x), Math.abs(n.y - L().y));
      const p = hunterPlan(n);
      const threat = (p && p.target.kind === 'colony') ? sure(n) : d <= HUNTER_STEPS + 3 && cheap(n);
      if (threat) { walk(n.x, n.y); const z = zoneAt(L().x, L().y); if (z === n && sure(n)) fight(n); }
    }
  }
  function stepAside() {
    if (!onWay(L().x, L().y)) return;
    const l = L();
    // the nearest tile off the hunters' ways that can be reached today (two rings); else the Leader stays
    for (let r = 1; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = l.x + dx, y = l.y + dy;
      if (!walkable(l, x, y) || zoneAt(x, y) || onWay(x, y)) continue;
      const p = findPath(l, x, y);
      if (p && p.steps.every((st) => st.today)) { walk(x, y); return; }
    }
  }
  // a source a hunter took: walked back onto when near and the hunter on it is beaten for sure; given up after 3 days
  const tries = {};
  function retake() {
    for (let i = 0; i < lostSrc.length; i++) {
      const o = objectById(lostSrc[i]);
      if (!o || o.owner === 'player' || (tries[o.id] || 0) >= 3) { lostSrc.splice(i--, 1); continue; }
      const z = zoneAt(o.x, o.y);
      if (z && !sure(z)) continue;
      if (Math.hypot(o.x - L().x, o.y - L().y) > 8) continue;
      tries[o.id] = (tries[o.id] || 0) + 1;
      walk(o.x, o.y);
      if (o.owner === 'player') lostSrc.splice(i--, 1);
      return true;
    }
    return false;
  }
  // the near goals first: the glycine and DNA link blueprints, then the atom sources (N, C, N + P, C)
  const GOALS = [['tile', 'bpGlycine'], ['guard', 'gDna'], ['guard', 'gNitro'], ['guard', 'gLime'], ['home']];
  // the side goals: done while the Nests raise the next settlers (the Upwelling: N and P; the Vent: C)
  const SIDE = [['guard', 'gUp'], ['tile', 'srcVent']];
  let goal = 0, waited = 0;
  function nearGoal(t) {
    t = t || GOALS[goal];
    const next = () => { if (t === GOALS[goal]) goal++; else SIDE.splice(SIDE.indexOf(t), 1); };
    if (t[0] === 'tile') { const o = objectById(t[1]); if (!o) { next(); return; } if (walk(o.x, o.y) === 'there') next(); return; }
    if (t[0] === 'guard') {
      const n = G.neutrals.find((x) => x.id === t[1]);
      if (!n) { const o = G.objects.find((x) => x.id === MAP_GUARDS[t[1]]); if (!o || o.owner === 'player' || o.t !== 'source' && !G.objects.includes(o)) { next(); return; } if (walk(o.x, o.y) === 'there') next(); return; }
      if (!sure(n)) { if (++waited > 8) { next(); waited = 0; } else home(); return; }
      if (walk(n.x, n.y) === 'there' && zoneAt(L().x, L().y) === n && sure(n)) fight(n);
      return;
    }
    if (t[0] === 'home') { if (home() === 'there') next(); }
  }
  // the next settlement: gather the creatures, walk, beat the guard, found it
  let trying = 0;
  function settleGoal() {
    const id = target, s = objectById(id), need = needOf(id);
    const keepN = inArmy(need.keep), foundN = inArmy(need.found);
    // (the guard's battle may cost settlers: then the Leader goes home for more, and the site waits free)
    const enough = need.keep.length && need.found.length && keepN >= SETTLE_MIN && foundN >= SETTLE_MIN
      && L().army.length > (need.two ? 2 : 1);
    if (!enough) { if (SIDE.length && G.day < G.catDay - 10) nearGoal(SIDE[0]); else home(); return; }
    const gd = guardOf(s);
    if (gd) {
      // a site's guard is fought when the win is cheap (the settlers mostly live), or just sure when time runs out
      const ok = cheap(gd) || sure(gd) && G.catDay - G.day < 10;
      if (!ok) { if (++trying > 4) { skip[id] = G.day + 7; trying = 0; target = null; } home(); return; }
      if (walk(gd.x, gd.y) === 'there' && zoneAt(L().x, L().y) === gd && sure(gd)) fight(gd);
      return;
    }
    if (walk(s.x, s.y) !== 'there') return;
    const idx = L().army.map((x, i) => i).filter((i) => need.found.some((k) => k.u === L().army[i].u && k.v === L().army[i].v));
    if (G.stock.sugar < SETTLE_SUGAR) return;   // waits on the site for the Sugar
    const r = settle(L(), idx);
    if (!r.ok) { log.push('d' + G.day + ' settle refused at ' + id + ': ' + r.why); skip[id] = G.day + 7; target = null; return; }
    S.settled++;
    log.push('d' + G.day + ' settled ' + id);
    // two steps (the mud): the creatures that live there after stay too
    if (need.two) for (let i = L().army.length - 1; i >= 0; i--) if (L().army.length > 1 && need.keep.some((k) => k.u === L().army[i].u && k.v === L().army[i].v)) transfer(r.colony, L(), 'toGarrison', i);
    target = null; trying = 0;
  }

  // stuck (a hunter sits on the way, a goal out of reach): after 4 days in the same place away from home the
  // goal is passed over
  let still = 0, where = '', same = 0, was = '';
  const stuck = () => {
    const k = goal + ':' + target + ':' + L().x + ',' + L().y;
    still = k === where && !atHome() ? still + 1 : 0;
    where = k;
    // the same goal for 8 days while the army is ready (a loop between two ways) counts too
    const g = goal + ':' + target;
    same = g === was && !atHome() ? same + 1 : g === was ? same : 0;
    was = g;
    if (still < 4 && same < 8) return;
    still = 0; same = 0;
    if (goal < GOALS.length) goal++;
    else if (target) { skip[target] = G.day + 5; target = null; }
  };
  // each Leader keeps its own goal, target and counters; they are swapped in for its turn
  function fresh(g) { return { goal: g, waited: 0, target: null, trying: 0, still: 0, where: '', same: 0, was: '' }; }
  function load(l) { const t = state[l.id]; ({ goal, waited, target, trying, still, where, same, was } = t); cur = l; }
  function save(l) { Object.assign(state[l.id], { goal, waited, target, trying, still, where, same, was }); }
  state[G.leaders[0].id] = fresh(0);
  function turn() {
    // the army was lost (or a new Leader has none yet): it goes home and is given one
    if (!hasArmy(L())) { economy(); if (!atHome()) walk0(col.x, col.y); economy(); return; }
    economy();
    hunters();
    if (!G.battle) {
      if (!lostSrc.length || !retake()) {
        if (goal < GOALS.length) nearGoal();
        else {
          if (!target || atHome()) target = pickTarget() || target;
          if (target) settleGoal(); else home();
        }
      }
    }
    economy();
    stepAside();
    stuck();
    // the capital's tile is left free for the other Leader when this one has nothing to do there
    if (atHome() && G.leaders.length > 1 && hasArmy(L())) {
      const other = G.leaders.find((l) => l !== L());
      if (other && Math.max(Math.abs(other.x - col.x), Math.abs(other.y - col.y)) <= 3) {
        for (const [dx, dy] of DIRS8) { const x = col.x + dx, y = col.y + dy; if (walkable(L(), x, y) && !zoneAt(x, y) && findPath(L(), x, y)) { walk0(x, y); break; } }
      }
    }
  }
  const last = G.catDay + 1;
  for (let day = 0; day < last + 2 && !G.result; day++) {
    if (G.stock.dna > 0 && S.firstDna === null) S.firstDna = G.day;
    for (const l of G.leaders.slice()) { load(l); turn(); save(l); }
    cur = null;
    endDay();
    for (const l of G.leaders.slice()) { load(l); hunters(); save(l); }
    cur = null;
  }
  const R = G.result || {};
  return Object.assign(S, { day: G.day, passed: !!R.passed, stars: R.stars || 0, biomes: R.biomes || [], K: R.K, settlements: G.colonies.filter((c) => !c.capital).length,
    log: log.join(', ') });
}

// one game in a worker thread (the games run in parallel on the machine's cores)
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
if (!isMainThread) {
  const { kingdom, difficulty, profile, seed, tweak } = workerData;
  const ctx = load();
  if (tweak) ctx.run(tweak);
  ctx.run(`newGame({ kingdom: '${kingdom}', difficulty: '${difficulty}', seed: ${seed} })`);
  parentPort.postMessage(ctx.run('(' + botGame.toString() + ')(' + JSON.stringify({ profile }) + ')'));
  return;
}

const KINGDOMS = ['arthropods', 'sea'], DIFFS = ['easy', 'medium', 'hard'], PROFILES = ['decent', 'lazy', 'passive'];
const rows = [];
let failures = 0;
const fail = (m) => { failures++; console.log('FAIL ' + m); };
const t0 = Date.now();

async function main() {
  const jobs = [];
  for (const profile of PROFILES) for (const kingdom of KINGDOMS) for (const difficulty of DIFFS) {
    if (ONLY && ONLY !== kingdom + ':' + difficulty + ':' + profile) continue;
    for (let seed = 1; seed <= SEEDS; seed++) jobs.push({ kingdom, difficulty, profile, seed, tweak: TWEAK });
  }
  const results = new Array(jobs.length);
  let next = 0;
  const lane = async () => {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await new Promise((res, rej) => {
        const w = new Worker(__filename, { workerData: jobs[i] });
        w.once('message', res); w.once('error', rej);
      });
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(jobs.length, require('os').cpus().length - 2)) }, lane));
  for (const profile of PROFILES) for (const kingdom of KINGDOMS) for (const difficulty of DIFFS) {
    const games = [];
    jobs.forEach((j, i) => { if (j.profile === profile && j.kingdom === kingdom && j.difficulty === difficulty) games.push(results[i]); });
    if (!games.length) continue;
    if (LOG) games.forEach((S, i) => console.log(`  ${kingdom} ${difficulty} ${profile} seed ${i + 1}: ${S.passed ? 'WIN ' + S.stars + '★' : 'loss'} [${S.biomes.join(' ')}] — ${S.log}`));
    const n = games.length, avg = (f) => games.reduce((a, g) => a + f(g), 0) / n;
    const dna = games.filter((g) => g.firstDna !== null);
    rows.push({
      kingdom, difficulty, profile, n,
      win: games.filter((g) => g.passed).length / n,
      stars: avg((g) => g.stars), biomes: avg((g) => g.biomes.length), K: games[0].K,
      dna: dna.length ? dna.reduce((a, g) => a + g.firstDna, 0) / dna.length : null,
      settled: avg((g) => g.settled), lostSettl: avg((g) => g.lostSettl),
      won: avg((g) => g.won), lost: avg((g) => g.lost), hunterLosses: avg((g) => g.hunterLosses),
      outcome: (() => { const c = {}; for (const g of games) { const k = g.biomes.length ? g.biomes.join('+') : 'none'; c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k, v]) => k + ' ×' + v).join(', '); })()
    });
  }
  report();
}

function report() {
const pct = (x) => Math.round(x * 100) + ' %', f1 = (x) => x === null ? '—' : (Math.round(x * 10) / 10).toString();
const head = '| profile | kingdom | difficulty | win | stars | biomes / K | first DNA day | settled (lost to hunters) | battles won / lost | the catastrophe left life in |';
const lines = [head, '|---|---|---|---|---|---|---|---|---|---|'];
for (const r of rows) lines.push(`| ${r.profile} | ${r.kingdom} | ${r.difficulty} | ${pct(r.win)} | ${f1(r.stars)} | ${f1(r.biomes)} / ${r.K} | ${f1(r.dna)} | ${f1(r.settled)} (${f1(r.lostSettl)}) | ${f1(r.won)} / ${f1(r.lost)} | ${r.outcome} |`);
console.log(lines.join('\n'));
console.log(`${SEEDS} seeds a row, ${Math.round((Date.now() - t0) / 1000)} s`);

// the targets: a failure when a passive player wins or the decent one loses Easy; Medium (most seeds) and Hard
// (sometimes) are the balance goals, printed as notes while they are missed (docs/balance.md)
let notes = 0; const noteLines = [];
for (const r of rows) {
  const tag = `${r.profile} ${r.kingdom} ${r.difficulty}: win ${pct(r.win)}`;
  if (r.profile === 'passive' && r.win > 0) fail(tag + ' — a passive player must lose');
  if (r.profile === 'decent' && r.difficulty === 'easy' && r.win < 0.9) fail(tag + ' — Easy should be won almost always');
  if (r.profile === 'decent' && r.difficulty === 'medium' && r.win < 0.5) { notes++; noteLines.push('Below the goal: ' + tag + ' (the goal: most seeds)'); console.log('NOTE ' + tag + ' — the goal: most seeds'); }
  if (r.profile === 'decent' && r.difficulty === 'hard' && r.win === 0) { notes++; noteLines.push('Below the goal: ' + tag + ' (the goal: sometimes)'); console.log('NOTE ' + tag + ' — the goal: sometimes'); }
}

if (MD && !ONLY) {
  const out = path.join(load.root, 'docs', 'balance.md');
  const old = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  const cut = old.indexOf('\n<!-- bot -->');
  const end = old.indexOf('\n<!-- bot end -->');   // the hand-written notes after it stay
  const text = (cut >= 0 ? old.slice(0, cut) : old.replace(/\n*$/, '')) + '\n<!-- bot -->\n\n## The bot: chapter 1 to its end\n\nWritten by `node kingdoms-of-life/tools/bot.js --md` (' + SEEDS +
    ' seeds a row). decent: the plan of a thinking player (near guards, the chain, then the next biome that stays: open the variant that lives there, hire, settle); lazy: the same without evolving; passive: never settles nor evolves. `biomes / K`: the biomes where life survived, and how many the difficulty needs. Battles are a game\'s average, the last column the two most common outcomes.\n\n' + lines.join('\n') + '\n' + (noteLines.length ? '\n' + noteLines.map(t => '- ' + t).join('\n') + '\n' : '') +
    (end >= 0 ? old.slice(end) : '\n<!-- bot end -->\n');
  fs.writeFileSync(out, text);
  console.log('wrote ' + out);
}
console.log(failures ? `bot: ${failures} failure(s)` : 'bot: ok' + (notes ? ` (${notes} balance goal(s) not reached yet, see NOTE)` : ''));
process.exit(failures ? 1 : 0);
}
main();
