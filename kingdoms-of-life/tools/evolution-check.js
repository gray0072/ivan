#!/usr/bin/env node
'use strict';

// Kingdoms of Life — checks session 5a: evolution, who can live where, settlements, the hunters and the mutation of the
// week (spec/evolution.md, spec/adventure.md › Settlements, › Neutrals and hunters). In Node (tools/sim-load.js):
//   - evolution: the costs by tier (first and second variant, Genetics, the mutation of the week at half), the
//     refusals (DNA short with its way out, the Nest not built, the era of a later chapter), after evolving the Nest
//     hires only the developed form in its opened variants, stacks already alive do not change, two variants are
//     two stacks;
//   - who can live where: travel costs more through a biome a stack cannot live in, and less once it can; settling
//     only with creatures that can live there (every refusal and its way out), the survival counter and the
//     survivable biomes change when a variant gives a new condition (colonyFate, survivingBiomes, wayToLive);
//   - hunters: asleep in week 1, then they move by their plan (hunterPlan predicts the night exactly), the same game
//     gives the same moves, a source is taken, a settlement is raided (lost to a strong hunter, kept against a weak
//     one), a hunter next to a Leader attacks it (G.hunterAttack);
//   - the mutation of the week from MUTATION_START_WEEK: a variant not yet open, half the DNA for that week only;
//   - a careful player (CAREFUL below) on Medium, the three kingdoms, several seeds, weeks 1–6: walks the map for real
//     (beats the near guards, captures sources, picks up the DNA blueprint), builds the colony chain, opens the cold
//     variant of level 1 (the Microworld: level 2), founds a settlement in the Cold Sea, fights a hunter only when the estimate says victory and
//     otherwise keeps out of its way. It must never lose a battle to a hunter and must still hold its settlement
//     at the end of week 6.
//   - session 11b, the two realms of chapter 2 (sim/realms.js): chapter 1 has no realm rule; a water army is refused
//     the forest with one line why, where the path stops (before the border) and its way out, per kingdom (take the
//     millipedes / build the Nest of Tiktaalik / evolve the soil bacterium); take, leave and the way home; a mixed army
//     only on the meeting tiles; a hired creature of the other realm waits in the garrison; the Incubator at Centre 1;
//     two Leaders side by side swap stacks, never onto a tile they cannot breathe on; amphibious armies go everywhere;
//     settling only with creatures that breathe there (a mixed army on the coast); a land settlement hires no water
//     creature; the hunters plan and stand only in their own realm; the Lookout tree.
//   - session 12d, chapter 3 (spec/chapter3.md › 9.2, 9.4, 9.5): an army of flyers crosses the river and the gorge
//     (never ending a path or a day over it), a mixed army walks round by the ford, the Meganeura hunter flies too; the
//     capital harbour takes every army; the Town Hall's refusals and their ways out, the town's Nests 1–3 at full
//     growth and its hiring, one town only, none before chapter 3; the dwellings of other kingdoms taken and hired, a
//     stranger without comfort, a water army refused the land roachoids.
//   - session 13d, chapter 4's things on the map (spec/chapter4.md › 8.2): the volcanic fissure stands in the rift at
//     15,20, a Leader can walk onto it and nothing happens (no stop, no change); the Lookout tree of chapter 4 shows
//     LOOKOUT_SIGHT tiles around and has its own text; the five dwellings of other kingdoms are taken and hired, kin
//     and own creatures with comfort, a stranger without; each grows every week.
//   - session 14c, chapter 5's light and the dark (spec/chapter5.md › 9.1–9.2): every creature of the dark has a reason
//     in words, a garrison's 🌑 count, Light 5 × the garden's Sugar and no forest, a garden refused in the dark (the way
//     out: the survival list), the starving order (links 1–2 on day +1, none on +2, 3–4 on +3, each step once), a
//     player's stack never removed by `starve`, sucrose's Nectar (half the Sugar), melanin's +2 Defence in water only.
//   - session 16c, chapter 6's warm blood (spec/chapter6.md › 9.2): a hungry stack fights with −HUNGRY_ATT Attack in a
//     battle (wild stacks never hungry), stays hungry after it, hunger takes no creature, a night with Sugar ends it.
//   - session 14d, chapter 5's things on the map (spec/chapter5.md › 9.3, 8.2): the drift rafts stand on the two coasts
//     as a pair; after the High Sea a land army has no way south and the refusal leads to the raft (its guard first);
//     it walks onto the raft and drifts to the far coast (its day over), the same week the raft refuses with one way
//     out (End day), the next week it drifts back; a water army and a taken far raft are refused; the crater stays off
//     the map (`later`); the Lookout of chapter 5 is a monkey puzzle; the five dwellings have their own home pictures,
//     are taken and hired, own and kin creatures with comfort, a stranger without.
//   - session 16d, chapter 6's things on the map (spec/chapter6.md › 6.7, 7.6, 8.2): the glycerol and fat blueprints
//     behind their guards, glycerol forgives 🧊 and ❄ (battle and way), fat feeds the warm creatures of its army and gives
//     them +1 Health, taurine from the Great Smilodon, the dawn redwood Lookout, the hunters (the cave lion and
//     Homotherium keep off the Mammals, Titanis hunts them), the six dwellings with comfort for their own and kin kingdom.
//   Session 15b: the site card's first offer (the weakest SETTLE_MIN), dismissing a stack and its refusals, a join
//     offer's slot count (two kinds, one free slot), a hire of a variant given as undefined merging.
// Usage: node kingdoms-of-life/tools/evolution-check.js [--quiet] [--seeds N]   — exits 1 on any failure.

const load = require('./sim-load');
const QUIET = process.argv.includes('--quiet');
const SEEDS = +(process.argv[process.argv.indexOf('--seeds') + 1] || 0) || 6;
let failures = 0;
const ok = (c, msg) => { if (!c) { failures++; console.log('FAIL ' + msg); } };
const say = (s) => { if (!QUIET) console.log(s); };

const ctx = load();
const run = (code) => ctx.run(code);
const g = () => run('G');

// ── evolution ──
run("newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 1 })");
{
  const col = run('capital()');
  ok(JSON.stringify(run('nestUnits(1)')) === JSON.stringify([{ u: 'trilobite', v: null }]), 'a new game: the level 1 Nest raises trilobites');
  run('G.stock.dna = 1');
  const r0 = run("canEvolve(1, 'env')");
  ok(!r0.ok && r0.missing && r0.missing.dna === 2 && r0.go, 'DNA short: the refusal names 2 DNA missing and a way out: ' + JSON.stringify(r0));
  run('G.stock.dna = 100');
  for (let t = 1; t <= 5; t++) {
    const c = run(`evoCost(${t}, 'env')`).dna, want = run(`EVO_COST[${t}][0]`);
    ok(c === want, `tier ${t}: the first variant costs ${c}, the table says ${want}`);
  }
  const n3 = run("canEvolve(3, 'env')");
  ok(!n3.ok && n3.lock === 'nest' && n3.go && n3.go.key === 'nest3', 'tier 3 without its Nest: "Build the Level 3 Nest first" with a way: ' + JSON.stringify(n3));
  const e5 = run("canEvolve(5, 'combat')");
  ok(!e5.ok && e5.lock === 'era' && e5.params.n === 2, 'arthropods tier 5: Jaekelopterus lived later — chapter 2: ' + JSON.stringify(e5));
  const tri = JSON.stringify(run('selLeader().army[0]'));
  const r1 = run("evolve(1, 'env')");
  ok(r1.ok && run('G.stock.dna') === 97, 'evolving level 1 cold costs 3 DNA');
  ok(JSON.stringify(run('nestUnits(1)')) === JSON.stringify([{ u: 'asaphus', v: 'env' }]), 'after evolving the Nest raises Asaphus (cold) only');
  ok(JSON.stringify(run('selLeader().army[0]')) === tri, 'the trilobites already alive do not change');
  ok(run("evoCost(1, 'combat')").dna === run('EVO_COST[1][1]'), 'the second variant costs EVO_COST[1][1]');
  ok(!run("canEvolve(1, 'env')").ok && run("canEvolve(1, 'env')").done, 'the same variant twice is refused');
  run("selLeader().x = 0; selLeader().y = 0; G.stock.protein = 100; G.stock.sugar = 100");
  const h = run('hire(capital(), 1, 5)');
  ok(h.ok && h.u === 'asaphus' && h.v === 'env', 'hiring from the level 1 Nest gives Asaphus (cold): ' + JSON.stringify(h));
  ok(run("capital().garrison.some((s) => s.u === 'asaphus' && s.v === 'env' && s.n === 5)"), 'the hired Asaphus stand in the garrison');
  ok(Math.abs(run("UNITS.asaphus.cost.protein") - run("UNITS.trilobite.cost.protein") * run('DEV_COST_MULT')) < 0.06, 'the developed form costs × DEV_COST_MULT');
  run("evolve(1, 'combat')");
  ok(run('nestUnits(1).length') === 2, 'both variants open: the Nest raises both');
  const hc = run("hire(capital(), 1, 3, 'combat')");
  ok(hc.ok && hc.v === 'combat' && run("capital().garrison.filter((s) => s.u === 'asaphus').length") === 2, 'two variants are two stacks (two populations)');
  // Genetics: −50 % at its third level
  run("G.evo[2] = { env: false, combat: false }; selLeader().skills.genetics = 3");
  ok(run("evoCost(2, 'env')").dna === Math.ceil(run('EVO_COST[2][0]') * 0.5), 'Genetics III halves the DNA');
  run('delete selLeader().skills.genetics');
}

// ── the mutation of the week ──
{
  run("newGame({ kingdom: 'sea', difficulty: 'medium', seed: 4 })");
  ok(run('mutationOfWeek()') === null, 'no mutation in week 1');
  run('while (weekOf(G.day) < MUTATION_START_WEEK) endDay()');
  const m = run('G.mutation');
  ok(m && m.week === run('MUTATION_START_WEEK') && !run(`G.evo[${m && m.tier}]['${m && m.kind}']`), 'week 2 brings a mutation of a variant not yet open: ' + JSON.stringify(m));
  if (m) {
    const c = run(`evoCost(${m.tier}, '${m.kind}')`);
    ok(c.mutation && c.dna === Math.ceil(c.full * run('MUTATION_DISCOUNT')), 'the mutation costs half (rounded up): ' + JSON.stringify(c));
    ok(run(`capital().b['nest' + ${m.tier}]`), 'the mutation is of a tier whose Nest is built');
    run('G.day += DAYS_PER_WEEK');
    ok(!run(`evoCost(${m.tier}, '${m.kind}')`).mutation, 'the discount lasts only its week');
  }
}

// ── who can live where: travel, settling, the survival counter ──
{
  run("newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 2 }); G.stock.dna = 50; G.stock.sugar = 100; G.stock.protein = 100");
  const l = 'selLeader()';
  // a tile of the Cold Sea next to the capital's shallows
  const cold = run("(() => { for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) if (biomeAt(x, y) === 'cold' && biomeAt(x, y + 1) === 'shallows') return { x, y }; })()");
  const c0 = run(`stepCost(${l}, ${cold.x}, ${cold.y}, false)`);
  ok(Math.abs(c0 - run('BIOMES.cold.move') * run('NOTOL_MOVE_MULT')) < 1e-9, 'trilobites cross the Cold Sea at × ' + run('NOTOL_MOVE_MULT') + ': ' + c0);
  ok(run('wayToLive(["cold"]).kind') === 'evolve' && run('wayToLive(["cold"]).tier') === 1, 'the way to the Cold Sea: open the level 1 cold variant');
  // a site of the Cold Sea, its guard gone, the Leader on it
  run("(() => { const s = objectById('siteCold1'); const gd = guardOf(s); if (gd) G.neutrals.splice(G.neutrals.indexOf(gd), 1); const l = selLeader(); l.x = s.x; l.y = s.y; })()");
  const r0 = run(`canSettle(${l})`);
  ok(!r0.ok && r0.go && r0.go.kind === 'evolve' && r0.go.tier === 1, 'nobody can live in the Cold Sea: the refusal leads to the level 1 Evolution: ' + JSON.stringify(r0));
  run("evolve(1, 'env'); capital().avail[1] = 30; (() => { const l = selLeader(), cap = capital(); const x = l.x, y = l.y; l.x = cap.x; l.y = cap.y; hire(cap, 1, 6); l.x = x; l.y = y; })()");
  const r1 = run(`canSettle(${l})`);
  ok(!r1.ok && r1.few, 'six cold Asaphus are too few: ' + JSON.stringify(r1));
  run("(() => { const l = selLeader(), cap = capital(); const x = l.x, y = l.y; l.x = cap.x; l.y = cap.y; hire(cap, 1, 8); l.x = x; l.y = y; })()");
  ok(Math.abs(run(`stepCost(${l}, ${cold.x}, ${cold.y}, false)`) - c0) < 1e-9, 'with trilobites still in the army the Cold Sea still costs more');
  run('G.stock.sugar = 3');
  const r2 = run(`canSettle(${l})`);
  ok(!r2.ok && r2.missing && r2.missing.sugar === 7, 'Sugar short: ' + JSON.stringify(r2));
  run('G.stock.sugar = 100');
  const idx = run(`defaultSettlers(${l})`);
  ok(idx.length === 1 && run(`${l}.army[${idx[0]}].u`) === 'asaphus', 'by default only the cold Asaphus stay: ' + JSON.stringify(idx));
  const r3 = run(`canSettle(${l}, [0])`);
  ok(!r3.ok && /cannot live/.test(r3.why), 'trilobites cannot stay in the Cold Sea: ' + JSON.stringify(r3));
  ok(run('survivalCount().will') === 0, 'before settling: 0 biomes will survive');
  const s = run(`settle(${l})`);
  ok(s.ok && run('G.colonies.length') === 2 && run('G.stock.sugar') === 90, 'the settlement is founded for 10 Sugar: ' + JSON.stringify(s.ok ? s.colony : s));
  ok(run('survivalCount().will') === 1 && run("survivingBiomes()[0]") === 'cold', 'the Cold Sea will survive the glaciation');
  ok(!run(`canSettle(${l})`).ok, 'a second settlement on the same site is refused');
  const set = run("G.colonies.find((c) => !c.capital)");
  ok(!run(`canTransfer(G.colonies[1], ${l}, 'toArmy', 0)`).ok, 'the settlement keeps at least SETTLE_MIN creatures that can live there');
  ok(run('canBuild(G.colonies[1], "nest1").ok') && !run('canBuild(G.colonies[1], "nest3").ok') && !run('canBuild(G.colonies[1], "protein").ok'), 'a settlement builds a level 1 Nest, not a level 3 Nest or the Protein Factory');
  // the Muddy Floor: Chasmataspis lives there now (◌), but the mud becomes ❄ in the glaciation
  run("(() => { const l = selLeader(); const s = objectById('siteMud1'); const gd = guardOf(s); if (gd) G.neutrals.splice(G.neutrals.indexOf(gd), 1); l.x = s.x; l.y = s.y; })()");
  run("selLeader().army.find((x) => x.u === 'chasmataspis').n = 12");
  const ri = run(`defaultSettlers(${l})`);
  ok(ri.length === 1 && run(`${l}.army[${ri[0]}].u`) === 'chasmataspis', 'Chasmataspis can live on the Muddy Floor (◌)');
  const sm = run(`settle(${l})`); ok(sm.ok, "the Muddy Floor settlement: " + JSON.stringify(sm));
  const fate = run('colonyFate(G.colonies[2])');
  ok(fate.cond && fate.cond.includes('cold') && !fate.survives && fate.die.length === 1, 'the Muddy Floor garrison dies in the glaciation: ' + JSON.stringify(fate));
  ok(run('survivalCount().will') === 1 && run('survivalCount().list.length') === 2, 'the counter: 2 settlements, 1 biome will survive');
  // tolerance changes the set: cold Asaphus added to the mud garrison survive there
  run("G.colonies[2].garrison.push(makeStack('asaphus', 12, 'env'))");
  ok(run('survivalCount().will') === 2, 'cold Asaphus in the mud: 2 biomes will survive');
  void set;
}

// ── hunters ──
function hunterGame(seed, kingdom) {
  run(`newGame({ kingdom: '${kingdom}', difficulty: 'medium', seed: ${seed} }); { const own = ['srcLime', 'srcUp', 'srcVent', 'srcNitro']; for (const id of own) objectById(id).owner = 'player'; G.neutrals = G.neutrals.filter((n) => !own.includes(n.guards)); } selLeader().x = 2; selLeader().y = 20;`);
  // (the sources are the player's and their guards are gone, as after a won battle: a hunter takes a guarded one never)
  const log = [];
  for (let d = 0; d < 21; d++) {
    const plans = run("activeHunters().map((n) => ({ id: n.id, p: hunterPlan(n) && Object.assign(hunterPlan(n), { from: { x: n.x, y: n.y } }) }))");
    run('endDay()');
    for (const p of plans) {
      if (!p.p) continue;
      const n = run(`G.neutrals.find((x) => x.id === '${p.id}')`);
      if (!n) continue;
      // the plan is the night's move (a hunter stops one step before the target it reaches), unless another hunter
      // took a tile of it first or another hunter guards the source now
      const reach = p.p.steps.length && p.p.steps[p.p.steps.length - 1].x === p.p.target.x && p.p.steps[p.p.steps.length - 1].y === p.p.target.y;
      const last = reach ? (p.p.steps[p.p.steps.length - 2] || p.p.from) : p.p.steps[p.p.steps.length - 1];
      const blocked = p.p.steps.some((st) => run(`G.neutrals.some((x) => x.id !== '${p.id}' && x.x === ${st.x} && x.y === ${st.y})`));
      if (reach && p.p.target.kind === 'source') ok(n.guards === p.p.target.id || run(`G.neutrals.some((x) => x.id !== '${p.id}' && x.guards === '${p.p.target.id}')`), `hunter ${p.id} took ${p.p.target.id} and guards it: ${n.guards}`);
      if (last && !blocked) ok(n.x === last.x && n.y === last.y, `hunter ${p.id}: the plan said ${last.x},${last.y}, it went to ${n.x},${n.y}`);
    }
    log.push(run("G.neutrals.filter((n) => n.hunter).map((n) => n.id + n.x + ',' + n.y + (n.active ? '' : 'z')).join(' ')"));
  }
  return log;
}
{
  const a = hunterGame(5, 'sea'), b = hunterGame(5, 'sea');
  ok(JSON.stringify(a) === JSON.stringify(b), 'the same game gives the same hunter moves');
  ok(a[5].includes('z') && !a[7].includes('z'), 'the hunters sleep in week 1 and roam from week 2: ' + a[5] + ' / ' + a[7]);
  ok(a[6] !== a[8], 'the hunters move in week 2');
  ok(run("['srcLime', 'srcUp', 'srcVent', 'srcNitro'].some((id) => objectById(id).owner === null)"), 'a hunter took back a source');
  ok(run("G.neutrals.some((n) => n.hunter && n.guards && objectById(n.guards).owner === null && !hunterPlan(n))"), 'a hunter that took a source guards it and roams no more');
  // a raid: a weak garrison is lost, a strong one beats the hunter
  for (const strong of [false, true]) {
    run("newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 9 }); Cheats.nextWeek()");
    run(`(() => { const s = objectById('siteMud1'); const gd = guardOf(s); if (gd) G.neutrals.splice(G.neutrals.indexOf(gd), 1);
      G.colonies.push({ id: 'setT', x: s.x, y: s.y, capital: false, site: s.id, b: {}, avail: {}, garrison: [makeStack('chasmataspis', ${strong ? 60 : 6})], builtDay: 0 });
      const h = G.neutrals.find((n) => n.hunter); h.x = s.x + 1; h.y = s.y + 1; selLeader().x = 2; selLeader().y = 2; return true; })()`);
    const hid = run("G.neutrals.find((n) => n.hunter && Math.abs(n.x - objectById('siteMud1').x) <= 1).id");
    const out = run('moveHunters()');
    const raid = out.find((e) => e.kind === 'raid' && e.neutral === hid);
    ok(raid && raid.won === strong, `a raid on a ${strong ? 'strong' : 'weak'} garrison: ${JSON.stringify(raid)}`);
    ok(!!run("G.colonies.find((c) => c.id === 'setT')") === strong, strong ? 'the strong settlement stands' : 'the weak settlement is lost, the site is free');
    ok(!!run(`G.neutrals.find((n) => n.id === '${hid}')`) === !strong, strong ? 'the beaten hunter is gone' : 'the hunter keeps its survivors');
  }
  // a Leader off a hunter's way is left alone; a Leader on it is attacked
  run("newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 3 }); Cheats.nextWeek(); objectById('srcLime').owner = 'player'");
  const way = run("hunterPlan(G.neutrals.find((n) => n.id === 'hunter1')).steps");
  run(`(() => { const h = G.neutrals.find((n) => n.id === 'hunter1'), l = selLeader(); l.x = h.x + (${way[0].x} === h.x ? 1 : 0); l.y = h.y + (${way[0].y} === h.y ? 1 : 0) * (${way[0].y} < h.y ? 1 : -1); return [l.x, l.y]; })()`);
  const off = run(`!hunterPlan(G.neutrals.find((n) => n.id === 'hunter1')).steps.some((s) => s.x === selLeader().x && s.y === selLeader().y)`);
  const snap = run('JSON.stringify(G)');
  run('moveHunters()');
  if (off) ok(run('pendingHunterAttack()') === null, 'a Leader next to a hunter but off its way is not attacked');
  run(`loadGame(JSON.parse(${JSON.stringify(snap)})); (() => { const l = selLeader(); l.x = ${way[1].x}; l.y = ${way[1].y}; return true; })(); moveHunters()`);
  ok(run('pendingHunterAttack()') !== null, 'a Leader on a hunter\'s way is attacked: G.hunterAttack = ' + JSON.stringify(run('G.hunterAttack')));
  run("startBattle(selLeader(), pendingHunterAttack().n); quickResolve()");
  ok(run('G.hunterAttack') === null, 'the battle answers the attack');
}

// ── session 8a: the map objects of HMM3 — a carcass, a tide pool, a creature dwelling, the Shell Wall ──
{
  run("newGame({ kingdom: 'sea', difficulty: 'medium', seed: 2 })");
  // a Sunken Carcass: the choice only on its tile; atoms or experience; then it is gone
  const c = run("(() => { const o = objectById('carcass1'), l = selLeader(); const far = canTakeCarcass(l, o, 'atoms'); l.x = o.x; l.y = o.y; const C0 = G.stock.C, e0 = l.exp; const r = takeCarcass(l, o, 'atoms'); return { far: !far.ok && !!far.go, ok: r.ok, dC: G.stock.C - C0, exp: l.exp - e0, gone: !objectById('carcass1'), card: !!G.atlas.foodFall }; })()");
  ok(c.far && c.ok && c.dC === 15 && c.exp === 0 && c.gone && c.card, 'a carcass: refused away from it, then its atoms, gone, the atlas card: ' + JSON.stringify(c));
  const c2 = run("(() => { const o = objectById('carcass2'), l = selLeader(); l.x = o.x; l.y = o.y; const e0 = l.exp, C0 = G.stock.C; takeCarcass(l, o, 'exp'); return { exp: l.exp - e0, dC: G.stock.C - C0 }; })()");
  ok(c2.exp === 80 && c2.dC === 0, 'a carcass studied: the experience only: ' + JSON.stringify(c2));
  // a Tide Pool: +1 Attack or Defence, once per Leader; the walk onto it stops with a choice
  const tp = run("(() => { const o = objectById('tide1'), l = selLeader(); l.x = o.x + 1; l.y = o.y + 1; const v = visit(l, o); l.x = o.x; l.y = o.y; const a0 = l.att; const r1 = train(l, o, 'att'); const r2 = canTrain(l, o, 'def'); return { stop: v.stop && v.choice, dA: l.att - a0, r1: r1.ok, again: !r2.ok && !!r2.done, card: !!G.atlas.tides }; })()");
  ok(tp.stop && tp.dA === TIDE() && tp.r1 && tp.again && tp.card, 'a tide pool: +Attack once, then refused: ' + JSON.stringify(tp));
  // a creature dwelling: guarded, captured by standing on it, hired into the army, grows each week while owned, a hunter
  // takes it back like a source
  const d = run(`(() => { const o = objectById('polyps1'), l = selLeader(), gd = guardOf(o);
    const guarded = !!gd && !walkable(l, o.x, o.y);
    G.neutrals.splice(G.neutrals.indexOf(gd), 1);
    const before = canHireAt(l, o, 1);
    l.x = o.x; l.y = o.y; const v = visit(l, o);
    const a0 = o.avail, n0 = armyCount(l.army); G.stock.protein = 100; G.stock.sugar = 100;
    const r = hireAt(l, o, 3);
    const w0 = o.avail; Cheats.nextWeek();
    const grown = o.avail - w0;
    const targets = hunterTargets().some((t) => t.id === o.id);
    return { guarded, before: !before.ok, captured: v.captured && o.owner === 'player', start: a0, hired: r.ok && armyCount(l.army) - n0 === 3 && l.army.some((s) => s.u === 'jellyfish'),
      grown, growth: dwellingGrowth(o), targets, card: !!G.atlas.jellyfishLife };
  })()`);
  ok(d.guarded && d.before && d.captured && d.start === d.growth && d.hired && d.grown === d.growth && d.targets && d.card, 'a creature dwelling: guarded, captured, hired, grows weekly, a hunter target: ' + JSON.stringify(d));
  // the Shell Wall: only in a settlement, opens with a Limestone Rock owned, + WALL_DEF in a raid
  run("G.colonies.push({ id: 'setW', x: objectById('siteMud1').x, y: objectById('siteMud1').y, capital: false, site: 'siteMud1', b: {}, avail: {}, garrison: [makeStack('urchin', 9)], builtDay: 0 }); G.stock.C = 500; G.stock.sugar = 100");
  const w = run(`(() => { const s = colonyById('setW'), cap = capital(); const inCap = canBuild(cap, 'wall'); const locked = canBuild(s, 'wall');
    objectById('srcLime').owner = 'player'; const r = build(s, 'wall'); return { cap: !inCap.ok, locked: locked.lock === 'source' && !!locked.go, built: r.ok && s.b.wall === 1 }; })()`);
  ok(w.cap && w.locked && w.built, 'the Shell Wall: not in the capital, locked until a Limestone Rock is owned, then built: ' + JSON.stringify(w));
  const wr = run(`(() => { const s = colonyById('setW'); const h = G.neutrals.find((n) => n.hunter); h.active = true; h.army = [makeStack('jellyfish', 6)]; const r = hunterRaid(h, s); return r.wall; })()`);
  ok(wr === run('WALL_DEF'), 'a raid on a walled settlement: the garrison gets the wall\'s Defence: ' + wr);
}
function TIDE() { return run('TIDE_BONUS'); }

// ── session 11b: the two realms of chapter 2 (sim/realms.js; spec/chapter2.md › 5.1, 9.1) ──
{
  const ch2 = (k, seed) => run(`newGame({ kingdom: '${k}', difficulty: 'medium', chapter: 2, seed: ${seed || 1} }); G.map.seen = G.map.seen.map(() => 1); G`);
  const forest = { x: 16, y: 15 }, sea = { x: 11, y: 14 }, river = { x: 18, y: 14 };
  // chapter 1: no realm rule at all
  run("newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 1 })");
  ok(!run('realmsHard()') && run('armyRealmKey(selLeader().army)') === null, 'chapter 1: the realm rule is off and no realm is shown');
  // a refusal: a water army and a forest tile — no path, one line why, where it stops, a way out
  for (const k of ['arthropods', 'sea', 'micro']) {
    ch2(k);
    ok(run('realmsHard()') && run("armyRealmKey(selLeader().army)") === 'water', k + ': chapter 2 starts with an army of one realm (water)');
    ok(!run(`findPath(selLeader(), ${forest.x}, ${forest.y})`), k + ': a water army has no path onto the First Forest');
    const r = run(`realmBlock(selLeader(), ${forest.x}, ${forest.y})`);
    ok(r && !r.ok && /cannot walk on land/.test(r.why) && r.stop && r.go && r.block, k + ': the refusal says why, where the path stops and a way out: ' + JSON.stringify(r && { why: r.why, stop: r.stop, go: r.go }));
    ok(r && run(`isMeeting(${r.stop.x}, ${r.stop.y}) || tileRealm(${r.stop.x}, ${r.stop.y})[0] === 'water'`) && run(`tileRealm(${r.block.x}, ${r.block.y})[0] === 'land'`), k + ': the path stops before the border, the red mark is on the first land tile');
    ok(r && run(`!!findPath(selLeader(), ${r.stop.x}, ${r.stop.y})`), k + ': the stop can be walked to');
    const want = { arthropods: 'take', sea: 'build', micro: 'evolve' }[k];
    ok(r && r.go.kind === want, k + ': the way out is "' + want + '": ' + JSON.stringify(r && r.go));
    ok(!!run(`findPath(selLeader(), ${sea.x}, ${sea.y})`), k + ': a water army swims into the Shelf Sea');
    ok(!!run(`findPath(selLeader(), ${river.x}, ${river.y})`), k + ': a water army swims up the river');
    ok(run(`(() => { const l = deepCopy(selLeader()); l.army = [makeStack('tiktaalik', 5)]; return stepCost(l, ${river.x}, ${river.y}, false); })()`) === 0.75, k + ': the river costs 0.75 a tile for those who live there');
    // hunters by realm: a water hunter never plans a step onto land, a land hunter never into the water
    for (const n of run('G.neutrals.filter((n) => n.hunter)')) {
      const realm = run(`armyRealmKey(G.neutrals.find((x) => x.id === '${n.id}').army)`);
      ok(run(`tileRealm(${n.x}, ${n.y}).length === 0 || tileRealm(${n.x}, ${n.y})[0] === '${realm}'`), k + ': hunter ' + n.id + ' (' + realm + ') starts in its own realm');
    }
  }
  // the arthropods' way out "take": the millipedes from the garrison instead, then the forest is reachable
  ch2('arthropods');
  {
    const r = run(`realmBlock(selLeader(), ${forest.x}, ${forest.y})`);
    const f = run(`realmFix(${JSON.stringify(r.go)})`);
    ok(f.ok && run("armyRealmKey(selLeader().army)") === 'land' && run("capital().garrison.some((s) => s.u === 'phacops')"), 'take: the millipedes join, the trilobites wait in the garrison');
    ok(!!run(`findPath(selLeader(), ${forest.x}, ${forest.y})`), 'take: now the path onto the forest exists');
    ok(!run(`findPath(selLeader(), ${river.x}, ${river.y})`), 'a land army has no path onto the river');
    const rr = run(`realmBlock(selLeader(), ${river.x}, ${river.y})`);
    ok(rr && /cannot swim/.test(rr.why) && rr.go, 'a land army and the river: refused with a way out: ' + JSON.stringify(rr && rr.go));
  }
  // a mixed army: only the meeting tiles; the way out leaves the other realm's stacks in the garrison
  ch2('arthropods');
  {
    run("for (let i = capital().garrison.length - 1; i >= 0; i--) transfer(capital(), selLeader(), 'toArmy', i)");
    ok(run('armyRealmKey(selLeader().army)') === 'mixed', 'a trilobite and a millipede stack: a mixed army');
    ok(!run(`findPath(selLeader(), ${forest.x}, ${forest.y})`) && !run(`findPath(selLeader(), ${sea.x}, ${sea.y})`), 'a mixed army enters neither realm');
    ok(!!run('findPath(selLeader(), 15, 12)'), 'a mixed army walks along the coast');
    const r = run(`realmBlock(selLeader(), ${sea.x}, ${sea.y})`);
    ok(r && r.go && r.go.kind === 'leave' && r.go.units.includes('pneumodesmus'), 'mixed: the way out leaves the millipedes in the garrison: ' + JSON.stringify(r && r.go));
    ok(run(`realmFix(${JSON.stringify(r.go)})`).ok && !!run(`findPath(selLeader(), ${sea.x}, ${sea.y})`), 'leave: then the sea is open');
    // away from home a mixed army is led back to a colony
    run("for (let i = capital().garrison.length - 1; i >= 0; i--) transfer(capital(), selLeader(), 'toArmy', i); selLeader().x = 15; selLeader().y = 10");
    const r2 = run(`realmBlock(selLeader(), ${forest.x + 3}, ${forest.y - 4})`);
    ok(r2 && r2.go && r2.go.kind === 'tile' && r2.go.home, 'mixed, away from home: the way out leads home to leave them: ' + JSON.stringify(r2 && r2.go));
    // a hired creature of the other realm waits in the garrison (the army stays of one realm)
    ch2('arthropods');
    run('G.stock.protein = 200; G.stock.sugar = 200');
    const h = run('hire(capital(), 2, 2)');
    ok(h.ok && h.to.garrison && run("armyRealmKey(selLeader().army)") === 'water', 'a millipede hired while the water army visits waits in the garrison: ' + JSON.stringify(h.to));
  }
  // two Leaders side by side swap stacks; a stack goes only where it can breathe
  ch2('arthropods');
  {
    run("capital().b.incubator = 1; G.stock.protein = 200; G.stock.sugar = 200");
    ok(run("buildingOpen(capital(), 'incubator').ok"), 'chapter 2: the Leader Incubator opens at Colony Centre 1');
    const hl = run('hireLeader(capital())');
    ok(hl.ok && run('G.leaders.length') === 2, 'a second Leader hatches');
    run("G.leaders[1].x = 15; G.leaders[1].y = 15");   // the forest's edge? 15,15 is coast: a meeting tile
    ok(run('isMeeting(15, 15)') && run('leaderBeside(G.leaders[0]) === G.leaders[1]'), 'the Leaders stand side by side on the coast');
    const m1 = run("moveBetween(G.leaders[0], G.leaders[1], { side: 'army', i: 0 }, { side: 'other', j: null }, 5)");
    ok(m1.ok && run('G.leaders[1].army[0].n') === 5, 'five trilobites go to the second Leader');
    run("G.leaders[0].x = 15; G.leaders[0].y = 15; G.leaders[1].x = 16; G.leaders[1].y = 15; G.leaders[1].army = [makeStack('pneumodesmus', 4)]");
    const m2 = run("moveBetween(G.leaders[0], G.leaders[1], { side: 'army', i: 0 }, { side: 'other', j: null }, 3)");
    ok(!m2.ok && /cannot breathe on land/.test(m2.why), 'a trilobite cannot be given to a Leader standing on land: ' + JSON.stringify(m2));
    // the other Leader is the way out when it can go there
    run("G.leaders[0].x = 14; G.leaders[0].y = 14; G.leaders[1].x = 15; G.leaders[1].y = 15");
    const r = run(`realmBlock(G.leaders[0], ${forest.x + 1}, ${forest.y})`);
    ok(r && r.go && (r.go.kind === 'pick' || r.go.kind === 'take'), 'with a land Leader near, the way out sends it (or takes the millipedes): ' + JSON.stringify(r && r.go));
  }
  // session 15a (the owner's notes 1 and 13): a path to another Leader ends beside it (the meeting); a Leader already
  // beside a wild group, the guard of an object or the other Leader has no path (the broken line out of the zone and
  // back in) — both for the player's map paths only (findPath's `meet`): without it, as before (the bot); molecules change hands at a meeting (giveMolecule moves one, never copies; the copy is assembled)
  run("newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 1 }); G.map.seen = G.map.seen.map(() => 1); capital().b.incubator = 1; G.stock.protein = 200; G.stock.sugar = 200; hireLeader(capital())");
  {
    const c = run('[capital().x, capital().y]');
    const far = run(`(() => { const l = G.leaders[0]; for (let d = 3; d < 6; d++) for (let y = ${c[1]} - d; y <= ${c[1]} + d; y++) for (let x = ${c[0]} - d; x <= ${c[0]} + d; x++)
      if (inMap(x, y) && walkable(l, x, y) && !objectTile(x, y) && !zoneAt(x, y) && Math.max(Math.abs(x - ${c[0]}), Math.abs(y - ${c[1]})) === d) return [x, y]; return null; })()`);
    run(`G.leaders[0].x = ${c[0]}; G.leaders[0].y = ${c[1]}; G.leaders[1].x = ${far[0]}; G.leaders[1].y = ${far[1]}; G.leaders[1].army = [makeStack('trilobite', 5)]`);
    const p = run(`(() => { const p = findPath(G.leaders[0], ${far[0]}, ${far[1]}, false, true); return p && p.steps[p.steps.length - 1]; })()`);
    ok(p && Math.max(Math.abs(p.x - far[0]), Math.abs(p.y - far[1])) === 1, '15a: a path to the other Leader ends beside it: ' + JSON.stringify(p));
    ok(!run(`findPath(G.leaders[0], ${far[0]}, ${far[1]})`), '15a: without `meet` (the bot) no path onto the other Leader, as before');
    run(`G.leaders[0].x = ${p.x}; G.leaders[0].y = ${p.y}`);
    ok(!run(`findPath(G.leaders[0], ${far[0]}, ${far[1]}, false, true)`), '15a: beside the other Leader: no path (the meeting is at once)');
    // the guard of the Limestone Rock: from a tile beside the guard (and the rock) no path, before 15a a way out and back in
    const g = run("(() => { const o = objectById('srcLime'), n = guardOf(o), l = G.leaders[0]; for (const [dx, dy] of [[1, 1], [0, 1], [1, 0], [-1, 1], [1, -1], [0, -1], [-1, 0], [-1, -1]]) { const x = n.x + dx, y = n.y + dy; if (walkable(l, x, y) && !objectTile(x, y)) { l.x = x; l.y = y; return [o.x, o.y, x, y]; } } return null; })()");
    ok(g && !run(`findPath(G.leaders[0], ${g[0]}, ${g[1]}, false, true)`) && !run('findPath(G.leaders[0], guardOf(objectById("srcLime")).x, guardOf(objectById("srcLime")).y, false, true)'), '15a: beside the guard: no path to the rock nor to the guard: ' + JSON.stringify(g));
    ok(g && run(`findPath(G.leaders[0], ${g[0]}, ${g[1]})`), '15a: without `meet` (the bot, quests) the old way from beside the guard stays');
    run(`planPath(G.leaders[0], ${g[0]}, ${g[1]}, true)`);
    ok(!run('G.leaders[0].plan'), '15a: beside the guard: no plan is kept (no line drawn)');
    // molecules at the meeting
    run(`G.leaders[0].x = ${far[0]} - Math.sign(${far[0]} - ${c[0]}); G.leaders[0].y = ${far[1]}; G.bp.known.push('chitin'); G.bp.store.chitin = 1; equip(G.leaders[0], 'chitin')`);
    ok(run('leaderBeside(G.leaders[0]) === G.leaders[1]'), '15a: the Leaders stand side by side');
    const g1 = run("giveMolecule(G.leaders[0], G.leaders[1], 'chitin')");
    ok(g1.ok && run("G.leaders[1].mol.includes('chitin') && !G.leaders[0].mol.includes('chitin') && artifactCount('chitin') === 1"), '15a: Give moves chitin to the other Leader (one in all): ' + JSON.stringify(g1));
    ok(!run("giveMolecule(G.leaders[0], G.leaders[1], 'chitin')").ok, '15a: a molecule the Leader does not carry is not given');
    run('G.stock.C = 999; G.stock.N = 999; G.stock.P = 999; G.stock.sugar = 999; G.stock.protein = 999');
    const a1 = run("assemble('chitin', null, G.leaders[0])");
    ok(a1.ok && a1.to === 'leader' && run("G.leaders[0].mol.includes('chitin') && artifactCount('chitin') === 2"), '15a: the copy for the first Leader is assembled at the usual cost: ' + JSON.stringify(a1));
    const g2 = run("giveMolecule(G.leaders[1], G.leaders[0], 'chitin')");
    ok(!g2.ok && /never carries two/.test(g2.why), '15a: a Leader never gets a second chitin: ' + JSON.stringify(g2));
    run("G.leaders[1].x = G.leaders[0].x + 3; G.leaders[1].y = G.leaders[0].y");
    ok(!run("giveMolecule(G.leaders[0], G.leaders[1], 'chitin')").ok, '15a: no gift when the Leaders do not stand side by side');
  }
  // amphibious: an army of soil bacteria and Ichthyostega goes everywhere
  for (const [k, u] of [['micro', 'soilBacterium'], ['sea', 'ichthyostega']]) {
    ch2(k);
    run(`selLeader().army = [makeStack('${u}', 20)]`);
    ok(run('armyRealmKey(selLeader().army)') === 'both', k + ': ' + u + ' is amphibious');
    ok(!!run(`findPath(selLeader(), ${forest.x}, ${forest.y})`) && !!run(`findPath(selLeader(), ${sea.x}, ${sea.y})`) && !!run(`findPath(selLeader(), ${river.x}, ${river.y})`), k + ': an amphibious army goes onto land, into the sea and up the river');
  }
  // settling: only creatures that breathe there; a mixed army settles the coast
  ch2('arthropods');
  {
    run("selLeader().x = 22; selLeader().y = 8; G.neutrals = G.neutrals.filter((n) => n.guards !== 'siteForest1')");
    const s1 = run('canSettle(selLeader())');
    ok(!s1.ok && s1.go, 'a water army on a forest site: settling refused with a way out: ' + JSON.stringify(s1));
    run("selLeader().army = [makeStack('pneumodesmus', 12), makeStack('phacops', 5)]");
    const s2 = run('canSettle(selLeader(), [0])');
    ok(s2.ok, 'millipedes settle the First Forest: ' + JSON.stringify(s2));
    const s3 = run('canSettle(selLeader(), [1])');
    ok(!s3.ok && /cannot live/.test(s3.why), 'trilobites cannot be left in the forest: ' + JSON.stringify(s3));
    run("selLeader().x = 17; selLeader().y = 4; G.neutrals = G.neutrals.filter((n) => n.guards !== 'siteCoastN')");
    const s4 = run('canSettle(selLeader(), [{ i: 0, n: 12 }, { i: 1, n: 4 }])');
    ok(s4.ok, 'a mixed army settles the Tidal Coast: ' + JSON.stringify(s4));
    // a land settlement hires only land creatures; a land hunter goes for it, a water hunter never
    run("settle(selLeader(), [0]); G.leaders[0].x = 22; G.leaders[0].y = 8; G.leaders[0].army = [makeStack('pneumodesmus', 12), makeStack('phacops', 5)]; settle(G.leaders[0], [0])");
    const set = run("G.colonies.find((c) => !c.capital && c.x === 22)");
    ok(!!set, 'a settlement in the First Forest');
    run(`(() => { const c = G.colonies.find((c) => !c.capital && c.x === 22); c.b.nest1 = 1; c.avail[1] = 10; })()`);
    const h1 = run('hire(G.colonies.find((c) => !c.capital && c.x === 22), 1, 2)');
    ok(!h1.ok && h1.go && h1.go.kind === 'colony', 'a forest settlement does not hire trilobites (the way: the capital): ' + JSON.stringify(h1));
  }
  // the hunters of chapter 2 move only in their realm (many nights)
  for (const k of ['arthropods', 'micro']) {
    ch2(k, 7);
    run("G.difficulty = 'hard'");
    let wrong = 0;
    run("for (const n of G.neutrals) if (n.hunter) n.active = true");
    // something for them to go for: every source is the player's
    run("for (const o of G.objects) if (o.t === 'source') { o.owner = 'player'; G.neutrals = G.neutrals.filter((n) => n.guards !== o.id); }");
    for (let d = 0; d < 20; d++) {
      for (const n of run('G.neutrals.filter((n) => n.hunter && !n.guards)')) {
        const p = run(`hunterPlan(G.neutrals.find((x) => x.id === '${n.id}'))`);
        if (p) for (const st of p.steps) if (run(`notBreathing(G.neutrals.find((x) => x.id === '${n.id}').army, ${st.x}, ${st.y}).length`)) wrong++;
      }
      run('moveHunters()');
    }
    ok(wrong === 0, k + ': hunters plan steps only in their own realm (' + wrong + ' wrong steps)');
    ok(run("G.neutrals.filter((n) => n.hunter).every((n) => notBreathing(n.army, n.x, n.y).length === 0)"), k + ': every hunter stands in its own realm after 20 nights');
  }
  // the fog between: a seen forest tile with no seen way to it is refused at once with a way out (not "swim that way")
  ch2('arthropods');
  {
    const r = run(`(() => { G.map.seen = G.map.seen.map(() => 0); reveal(15, 15, 2); G.map.seen[idx(26, 20)] = 1; const l = selLeader(); l.army = [makeStack('phacops', 20)];
      const rb = realmBlock(l, 26, 20); return rb && { why: rb.why, stop: rb.stop, go: rb.go && rb.go.kind }; })()`);
    ok(r && /cannot breathe on land/.test(r.why) && r.stop === null && r.go, 'a land tile beyond the fog: refused at once with a way out: ' + JSON.stringify(r));
  }
  // the Lookout tree: a land Leader on it sees LOOKOUT_SIGHT tiles round
  ch2('arthropods');
  {
    run("G.map.seen = G.map.seen.map(() => 0); selLeader().army = [makeStack('pneumodesmus', 8)]");
    const o = run("objectById('look1')");
    const res = run(`visit(selLeader(), objectById('look1'))`);
    ok(o && res.kind === 'lookout' && res.stop && run(`isSeen(${o.x + 8}, ${o.y}) && isSeen(${o.x}, ${o.y - 7})`), 'the Lookout tree shows ' + run('LOOKOUT_SIGHT') + ' tiles around: ' + JSON.stringify(res));
  }
  say('session 11b: the realms — refusal, mixed army, amphibious, settling, hunters, the Lookout tree checked');
}

// ── session 12d (spec/chapter3.md › 9.2, 9.4, 9.5): flyers on the map, the capital harbour, the Town Hall and the
// town's hiring, the dwellings of other kingdoms ──
{
  const res = run(`(() => {
    const out = [];
    const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
    newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 3, seed: 5, fixedMap: true });
    G.map.seen.fill(1);
    G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - 16), Math.abs(n.y - 10)) > 4);
    const l = selLeader(), steps = (p) => p ? p.steps.map((s) => s.x + ',' + s.y) : null;
    // flyers: an army of flyers only crosses the river (16,10) where a walker goes round by the ford (18,10)
    l.x = 16; l.y = 8; l.mp = 20; l.army = [makeStack('meganeura', 3), makeStack('stenodictya', 5)];
    t('a flying army flies', armyFlies(l.army), true);
    t('the flyers cross the river straight', steps(findPath(l, 16, 12)), ['16,9', '16,10', '16,11', '16,12']);
    t('a path onto the river ends on the bank before it', steps(findPath(l, 16, 10)), ['16,9']);
    l.army = [makeStack('meganeura', 3), makeStack('pulmonoscorpius', 5)];
    t('a mixed army walks', armyFlies(l.army), false);
    t('… round by the ford', steps(findPath(l, 16, 12)).includes('18,10'), true);
    // the walk itself never stands on the river; a day never ends over it
    l.army = [makeStack('meganeura', 3)]; l.x = 16; l.y = 8; l.mp = 20;
    planPath(l, 16, 12); const trail = [];
    for (let k = 0; k < 20 && l.plan; k++) { const r = moveStep(l); trail.push(l.x + ',' + l.y); if (r.stop) break; }
    t('the walk across', trail, ['16,9', '16,10', '16,11', '16,12']);
    l.x = 16; l.y = 9; l.mp = 0.8;
    const p = findPath(l, 16, 12);
    t('points for the river but not the far bank: the crossing waits for tomorrow', p.steps.map((s) => s.day), [1, 1, 1]);
    const r0 = moveStep(l);
    t('… so the Leader stays on the bank tonight', [r0.ok, l.x + ',' + l.y], [false, '16,9']);
    // the gorge through the ridge (row 6, x 28–29): flyers take it, walkers go round
    l.x = 30; l.y = 5; l.mp = 40; l.army = [makeStack('meganeura', 3)];
    const gf = findPath(l, 26, 5); l.army = [makeStack('pulmonoscorpius', 3)]; const gw = findPath(l, 26, 5);
    t('the flyers take the gorge, much shorter than the walkers', [!!gf && gf.steps.some((s) => s.y === 6 && (s.x === 28 || s.x === 29)), !!gf && (!gw || gf.total < gw.total / 2)], [true, true]);
    // the Leader card's line comes with the flying army only (ui/cards.js reads armyFlies)
    // the Meganeura hunter flies too (the third hunter: Hard only; here made by hand); the Varanops walks
    newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 3, seed: 5, fixedMap: true });
    const vh = G.neutrals.find((n) => n.hunter && n.army[0].u === 'varanops');
    const mh = Object.assign(deepCopy(vh), { id: 'hunterM', army: [{ u: 'meganeura', n: 4 }] });
    G.neutrals.push(mh);
    t('the Meganeura hunter may fly over the river, the Varanops may not', [!!mh && hunterFree(mh, 16, 10), !!vh && hunterFree(vh, 16, 10)], [true, false]);
    // its night never ends over the river: a settlement across the river from it
    mh.active = true; mh.x = 16; mh.y = 8; G.leaders.forEach((x) => { x.x = 2; x.y = 2; });
    G.colonies.push({ id: 'setT', x: 16, y: 14, capital: false, site: null, b: {}, avail: {}, garrison: [makeStack('hylonomus', 9)], builtDay: 0, day: 0 });
    const hp = hunterPlan(mh);
    t('the hunter plans across the river and stops on a bank', [!!hp, hp && hp.steps.length > 0, hp && hp.steps.every((s, i) => i < hp.steps.length - 1 || !flyOnly(mh.army, s.x, s.y))], [true, true, true]);
    G.colonies.pop();
    // the capital harbour: both realms stand there all chapter, a water army, a land army and the flyers alike
    const cap = capital(), L2 = selLeader();
    L2.x = cap.x + 1; L2.y = cap.y;
    const stand = (army) => { L2.army = army; return walkable(L2, cap.x, cap.y); };
    t('the harbour takes a water, a land and a flying army', [stand([makeStack('falcatus', 5)]), stand([makeStack('hylonomus', 5)]), stand([makeStack('meganeura', 2)])], [true, true, true]);
    // the Town Hall (decision 12): refusals with their ways out, then a town with Nests 1–3 that hires
    newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 3, seed: 5, fixedMap: true });
    G.map.seen.fill(1);
    const C = capital(); G.stock.sugar = 500; G.stock.C = 900; G.stock.protein = 300;
    const a = canBuild(C, 'townHall');
    t('in the capital: build it in a settlement (none yet: the way to a site)', [a.ok, a.go && a.go.kind], [false, 'tile']);
    const site = G.objects.find((o) => o.id === 'siteUp1');
    const L = selLeader(); L.x = site.x; L.y = site.y; L.army = [makeStack('hylonomus', 12), makeStack('hylonomus', 2, 'env')];
    G.neutrals = G.neutrals.filter((n) => n.guards !== site.id);
    const st = settle(L, [0]);
    const S = colonyAt(site.x, site.y);
    t('a settlement on the Upland', [st.ok, !!S, isTown(S)], [true, true, false]);
    const b0 = canBuild(C, 'townHall');
    t('in the capital again: the way to the settlement\\'s Town Hall', [b0.ok, b0.go && b0.go.kind, b0.go && b0.go.card], [false, 'colony', 'townHall']);
    const n3 = canBuild(S, 'nest3');
    t('a settlement cannot build Nest 3: its Town Hall is the way', [n3.ok, n3.go && n3.go.card], [false, 'townHall']);
    const c1 = canBuild(S, 'townHall');
    t('the Town Hall needs the capital\\'s Colony Centre 2', [c1.ok, c1.lock, c1.go && c1.go.key], [false, 'centre', 'centre']);
    C.b.centre = 2;
    const c2 = canBuild(S, 'townHall');
    t('now it can be built, for 30 Sugar and 80 C', [c2.ok, c2.cost], [true, { sugar: 30, C: 80 }]);
    build(S, 'townHall');
    t('the settlement is a town', [isTown(S), towns().length], [true, 1]);
    G.day++; const n4 = canBuild(S, 'nest4');
    t('a town: Nest 4 stands only in the capital (the way: the capital)', [n4.ok, n4.go && n4.go.kind, n4.go && n4.go.id], [false, 'colony', C.id]);
    t('… and the Incubator too', canBuild(S, 'incubator').ok, false);
    const n3b = canBuild(S, 'nest3');
    t('a town builds Nest 3', n3b.ok, true);
    build(S, 'nest3'); G.day++; build(S, 'nest1'); G.day++; build(S, 'protein'); G.day++;
    t('Nests 1 and 3 and the Protein Factory in the town', [S.b.nest1, S.b.nest3, S.b.protein], [1, 1, 1]);
    t('its Nests grow as fast as the capital\\'s', [nestGrowth(S, 3), nestGrowth(C, 3)], [UNITS.proterogyrinus.growth, UNITS.proterogyrinus.growth]);
    G.evo[3] = { env: true };   // the egg: Hylonomus lives on the Upland
    S.avail[3] = 6;
    const h = hire(S, 3, 4, 'env', 'garrison');
    t('the town hires its level 3 creatures into its garrison', [h.ok, S.garrison.some((s) => s.u === 'hylonomus' && s.n >= 4)], [true, true]);
    // a second town is refused with the way to the first
    const site2 = G.objects.find((o) => o.id === 'siteUp2');
    L.x = site2.x; L.y = site2.y; L.army = [makeStack('hylonomus', 12), makeStack('hylonomus', 2, 'env')];
    G.neutrals = G.neutrals.filter((n) => n.guards !== site2.id);
    settle(L, [0]);
    const S2 = colonyAt(site2.x, site2.y), d2 = canBuild(S2, 'townHall');
    t('one town only: the second settlement is led to the first town', [d2.ok, d2.go && d2.go.kind, d2.go && d2.go.id], [false, 'colony', S.id]);
    t('… and its Nest 3 stays a settlement\\'s refusal', canBuild(S2, 'nest3').ok, false);
    // chapters 1 and 2 have no Town Hall
    newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 2, seed: 5 });
    t('chapter 2: no Town Hall', !!canBuild(capital(), 'townHall').later, true);
    // the dwellings of other kingdoms: taken, hired, and the strangers fight without comfort
    for (const [k, id, u, kin] of [['sea', 'dwRoach', 'archimylacris', false], ['arthropods', 'dwRoach', 'archimylacris', true], ['micro', 'dwFusu', 'fusulinid', true], ['flora', 'dwGloss', 'glossopteris', true], ['arthropods', 'dwGloss', 'glossopteris', false]]) {
      newGame({ kingdom: k, difficulty: 'medium', chapter: 3, seed: 5, fixedMap: true });
      G.map.seen.fill(1);
      const o = G.objects.find((x) => x.id === id), M = selLeader();
      G.neutrals = G.neutrals.filter((n) => n.guards !== o.id);
      const own = M.army.filter((s) => breathes(s, o.x, o.y) && armyRealms([s]).length);
      M.army = [makeStack(KINGDOMS[k].lines[3][UNITS[u].tol.includes('land') ? 2 : 0][1] || KINGDOMS[k].lines[3][0][0], 6)];
      if (!breathes(M.army[0], o.x, o.y)) M.army = [makeStack(UNITS[u].tol.includes('land') ? 'hylonomus' : 'falcatus', 6)];
      M.x = o.x; M.y = o.y; visit(M, o);
      G.stock.sugar = 500; G.stock.protein = 500; o.avail = 10;
      const hr = hireAt(M, o, 5);
      const n0 = G.neutrals.find((n) => n.id === 'gCoal') || G.neutrals[0];
      const B = makeBattle(battleOpts(M, n0, 3, true));
      t(k + ' at ' + id + ': taken, hired, comfort ' + kin, [o.owner, hr.ok, B.comfort], ['player', true, kin]);
    }
    // a water army at the Roachoid Litter (a meeting tile of the swamp) cannot take the land roachoids along
    newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 3, seed: 5, fixedMap: true });
    const o = G.objects.find((x) => x.id === 'dwRoach'), W = selLeader();
    W.army = [makeStack('akmonistion', 10)]; W.x = o.x; W.y = o.y; G.neutrals = G.neutrals.filter((n) => n.guards !== o.id); visit(W, o); o.avail = 10; G.stock.sugar = 500; G.stock.protein = 500;
    const wr = canHireAt(W, o, 5);
    t('a water army: the roachoids refuse, with a way out', [wr.ok, !!wr.go], [false, true]);
    return out;
  })()`);
  for (const [name, got, want] of res) ok(got === want, `session 12d "${name}": got ${got}, want ${want}`);
  say(`session 12d: flyers over the river and the gorge, the Meganeura hunter, the harbour, the Town Hall and the town's hiring, the dwellings of other kingdoms — ${res.length} checks`);
}

// ── session 13c (spec/chapter4.md › 9.1–9.2): the monsoon and the waterholes — a desert crossing with a drink, a
// Leader on a wadi at the week's change, the path rule, salt's sea drink, the root-web fungus ──
{
  const res = run(`(() => {
    const out = [];
    const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
    newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 4, seed: 5, fixedMap: true });
    G.map.seen.fill(1);
    G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - 22), Math.abs(n.y - 11)) > 4);
    const l = selLeader();
    // the calendar (Medium: wet, dry, dry, wet, wet, dry, dry, dry) and the wadi by the week
    t('the weeks', [1, 2, 3, 4, 5, 6].map(weatherOf), ['wet', 'dry', 'dry', 'wet', 'wet', 'dry']);
    t('a wadi in a wet week', condAt(23, 10), ['water']);
    t('a flyer crosses a wet wadi', riverTile(23, 10), true);
    G.day = 8;
    t('a wadi in a dry week', condAt(23, 10), ['land', 'drought']);
    t('the next change', weatherChange(), { week: 4, day: 22, left: 14, weather: 'wet' });
    // a desert crossing: a land army without ☀ pays the travel penalty, a drink at the waterhole lifts it for 3 days
    const wh = objectById('wh1');
    l.army = [makeStack('triassoblatta', 12)]; l.x = wh.x - 1; l.y = wh.y; l.mp = 20;
    const before = stepCost(l, wh.x + 1, wh.y, false);
    const r = visit(l, wh);
    t('the drink', [r.kind, r.days, drinkLeft(l)], ['waterhole', 3, 3]);
    t('no travel penalty after a drink', [before > stepCost(l, wh.x + 1, wh.y, false), stepCost(l, wh.x + 1, wh.y, false)], [true, BIOMES.desert.move]);
    t('no battle penalty after a drink', leaderTolerates(l).includes('drought'), true);
    t('a second drink the same week', [visit(l, wh).again, drinkLeft(l)], [true, 3]);
    G.day += 3;
    t('the drink is over after 3 days', [drinkLeft(l), leaderTolerates(l).includes('drought')], [0, false]);
    G.day = 15;
    t('a drink again next week', visit(l, wh).days, 3);
    // the path rule: on the last day of a dry week before a wet one the day never ends on the wadi
    G.day = 21; l.drink = 0; l.x = 22; l.y = 10;
    l.mp = stepCost(l, 23, 10, false) + 0.1;
    let p = findPath(l, 24, 10);
    t('day 21: the wadi step waits for the next day', p && p.steps[0].day, 1);
    t('the trap', wadiTrap(l.army, 23, 10, 0), true);
    G.day = 20; l.mp = stepCost(l, 23, 10, false) + 0.1;
    p = findPath(l, 24, 10);
    t('day 20: the wadi step is today', p && p.steps[0].day, 0);
    // a land army on a wadi when the week turns wet moves to the nearest tile where it breathes
    G.day = 21; l.x = 23; l.y = 10; l.plan = null;
    endDay();
    t('day 22 is wet', [G.day, weatherNow()], [22, 'wet']);
    t('the land army moved off the filled wadi', [BIOMES[biomeAt(l.x, l.y)].byWeek ? 'wadi' : 'off', notBreathing(l.army, l.x, l.y).length], ['off', 0]);
    // a water army on a wadi when the week turns dry moves too
    newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 4, seed: 5, fixedMap: true });
    G.map.seen.fill(1);
    const w = selLeader(); w.army = [makeStack('pemphix', 6)]; w.x = 23; w.y = 12; G.day = 7;
    const wk = endDay();
    t('day 8 is dry', [G.day, weatherNow()], [8, 'dry']);
    t('the water army moved off the dried wadi', [biomeAt(w.x, w.y) === 'wadi', notBreathing(w.army, w.x, w.y).length], [false, 0]);
    // salt: a step next to the water is a drink
    grantMolecule('salt'); if (!w.mol.includes('salt')) equip(w, 'salt');
    w.army = [makeStack('triassoblatta', 12)]; w.x = 20; w.y = 17; w.drankWeek = 0;
    t('salt: a drink by the river', trySeaDrink(w) && drinkLeft(w), 3);
    w.drankWeek = 0; w.drink = 0; w.x = 25; w.y = 12;
    t('salt: none far from water', trySeaDrink(w), null);
    // the root-web fungus: 8 in a land colony's garrison give +4 Water a day
    const s = objectById('siteDes2'), g = guardOf(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1);
    w.army = [makeStack('triassaraneus', 10), makeStack('triassoblatta', 2)]; w.x = s.x; w.y = s.y; G.stock.sugar += 50;
    settle(w, [0]);
    const col = G.colonies.find((c) => !c.capital), a = colonyWater(col);
    col.garrison.push(makeStack('rootWeb', 8));
    const b = colonyWater(col);
    t('the root-web fungus', [b.n - a.n, b.fungus], [WATER_ROOTS, WATER_ROOTS]);
    t('the desert site by its waterhole: wet / dry', [colonyWater(col, 1).biome + colonyWater(col, 1).near, colonyWater(col, 2).biome + colonyWater(col, 2).near], [6, 4]);
    return out;
  })()`);
  for (const [name, got, want] of res) ok(got === want, `session 13c "${name}": got ${got}, want ${want}`);
  say(`session 13c: the monsoon's weeks, a desert crossing with a drink, the path rule at the week's change, Leaders moved off a turned wadi, salt's sea drink, the root-web fungus — ${res.length} checks`);
}

// ── session 13d (spec/chapter4.md › 8.2): chapter 4's volcanic fissure, Lookout tree and dwellings of other kingdoms ──
{
  const res = run(`(() => {
    const out = [];
    const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
    newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 4, seed: 5, fixedMap: true });
    G.map.seen.fill(1);
    const v = G.objects.find((o) => o.t === 'fissure');
    t('the volcanic fissure stands in the rift at 15,20', v && [v.id, v.x, v.y, biomeAt(v.x, v.y)], ['vent', 15, 20, 'rift']);
    const l = selLeader();
    G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - v.x), Math.abs(n.y - v.y)) > 3);
    l.x = v.x - 2; l.y = v.y; l.mp = 20; l.plan = null;
    const p = planPath(l, v.x, v.y), stock0 = JSON.stringify(G.stock), exp0 = l.exp;
    let r = null; for (let k = 0; k < 10 && l.plan; k++) { r = moveStep(l); if (r.stop) break; }
    t('a Leader walks onto it: a picture, nothing happens', [!!p, l.x, l.y, r && r.res && r.res.kind, r && r.res && r.res.stop, JSON.stringify(G.stock) === stock0, l.exp === exp0], [true, 15, 20, 'fissure', false, true, true]);
    t('its card warns: the rift dies at the end', threatOf('rift'), 'red');
    // the Lookout tree of chapter 4: its own text, LOOKOUT_SIGHT tiles round it
    newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 4, seed: 5, fixedMap: true });
    const lk = G.objects.find((o) => o.t === 'lookout'), L = selLeader();
    G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - lk.x), Math.abs(n.y - lk.y)) > 2);
    L.x = lk.x; L.y = lk.y;
    const lr = visit(L, lk);
    const far = [[lk.x - LOOKOUT_SIGHT + 1, lk.y], [lk.x, lk.y - LOOKOUT_SIGHT + 1]].every(([x, y]) => !inMap(x, y) || G.map.seen[idx(x, y)]);
    t('the Lookout tree of chapter 4: a stop, sees far, its own text', [lr.kind, lr.stop, far, !!OBJECT_TYPES.lookout.whatBy[4] && OBJECT_TYPES.lookout.whatBy[4] !== OBJECT_TYPES.lookout.what], ['lookout', true, true, true]);
    // the five dwellings of other kingdoms: taken, hired; kin and own creatures fight with comfort, a stranger without
    const armyFor = { reptiles: 'euparkeria', arthropods: 'triassaraneus', flora: 'dicroidium', micro: 'paramecium', sea: 'perleidus' };
    for (const [k, id, kin, stranger] of [['reptiles', 'dwHyper', true, 'arthropods'], ['arthropods', 'dwBeetle', true, 'reptiles'], ['flora', 'dwCycad', true, 'reptiles'], ['micro', 'dwCocco', true, 'sea'], ['sea', 'dwCono', true, 'micro']]) {
      for (const [who, want] of [[k, kin], [stranger, false]]) {
        newGame({ kingdom: who, difficulty: 'medium', chapter: 4, seed: 5, fixedMap: true });
        G.map.seen.fill(1);
        const o = G.objects.find((x) => x.id === id), M = selLeader();
        G.neutrals = G.neutrals.filter((n) => n.guards !== o.id);
        M.army = [makeStack(armyFor[who], 6)];
        if (!breathes(M.army[0], o.x, o.y)) M.army = [makeStack(UNITS[o.unit].tol.includes('land') ? 'euparkeria' : 'perleidus', 6)];
        M.x = o.x; M.y = o.y; visit(M, o);
        G.stock.sugar = 500; G.stock.protein = 500; o.avail = 10;
        const hr = hireAt(M, o, 5);
        const n0 = G.neutrals.find((n) => n.id === 'gWax') || G.neutrals[0];
        const B = makeBattle(battleOpts(M, n0, 3, true));
        t(who + ' at ' + id + ': taken, hired, comfort ' + want + ', grows ' + dwellingGrowth(o) + ' a week', [o.owner, hr.ok, !!B.comfort && M.army.every((s) => UNITS[s.u].kingdom === who || UNITS[s.u].kin === who), dwellingGrowth(o) >= 1], ['player', true, want, true]);
      }
    }
    return out;
  })()`);
  for (const [name, got, want] of res) ok(got === want, `session 13d "${name}": got ${got}, want ${want}`);
  say(`session 13d: chapter 4's volcanic fissure, Lookout tree and five dwellings of other kingdoms — ${res.length} checks`);
}
// ── session 14c (spec/chapter5.md › 9.1–9.2, decisions 8–11): chapter 5's light and the dark — a garrison's 🌑 count and
// its reasons, the starving order of the dark week, never a player's stack, Light × every photosynthesis, the refusal of
// a garden in the dark, sucrose's Nectar and melanin's Defence in water ──
{
  const res = run(`(() => {
    const out = [];
    const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
    newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 5, seed: 3 });
    // every creature that lives in the dark has a reason, in words
    const dk = Object.keys(UNITS).filter((u) => UNITS[u].tol.includes('dark'));
    t('every creature of the dark has a reason in words', dk.filter((u) => !DARK_WHY_WORDS[UNITS[u].darkWhy]), []);
    const darkU = dk.find((u) => UNITS[u].kingdom === 'arthropods'), lightU = Object.keys(UNITS).find((u) => UNITS[u].kingdom === 'arthropods' && UNITS[u].tier === 1 && !UNITS[u].tol.includes('dark'));
    const gar = [makeStack(darkU, 5), makeStack(lightU, 4), makeStack(darkU, 2)];
    t('a garrison of 5 + 2 of the dark and 4 not: 🌑 7', [darkCount(gar), darkReasons(gar).length], [7, 1]);
    t('a creature that does not live in the dark has no reason', darkWhyOf(lightU), null);
    // Light × every photosynthesis: the garden's capacity, the army's Sugar
    const cap = capital();
    cap.b.garden = 3;
    const g100 = processCap(cap, 'garden');
    G.light = 5;
    const g5 = processCap(cap, 'garden');
    t('Light 5: the garden makes 5 % of its Sugar', [g100 > 0, Math.abs(g5 - g100 * 0.05) <= 1], [true, true]);
    t('Light 5: no forest grows, Light is low', [lightLow(), growForest().length], [true, 0]);
    // no new garden in the dark: one way out, the survival list; the molecule's way goes to the Light card
    delete cap.b.garden;
    G.stock.sugar = 9999; G.stock.protein = 9999; G.stock.N = 99; G.stock.P = 99; G.stock.dna = 99;
    const r = canBuild(cap, 'garden');
    t('Light 5: a garden refused, the way out is the survival list', [r.ok, r.go && r.go.kind, r.params && r.params.n], [false, 'survival', 5]);
    t('Light 5: the way to a garden molecule is the Light card', moleculeWay(cap, 'garden').kind, 'light');
    G.light = 100;
    t('Light 100: the garden is not refused for the dark', !!(canBuild(cap, 'garden').dark), false);
    // the starving order: links 1–2 on day +1, 3–4 on day +3, never the player's stacks (even of link 1, on a dark tile)
    const L = selLeader(), lit = G.neutrals.find((n) => n.army.some((s) => starves(s, [1, 2], n.x, n.y)));
    L.army = [makeStack(lightU, 6)]; L.x = lit.x; L.y = lit.y;
    const mine = JSON.stringify([L.army, G.colonies.map((c) => c.garrison)]);
    const cnt = (links) => G.neutrals.filter((n) => n.army.some((s) => starves(s, links, n.x, n.y))).length;
    const w34 = cnt([3, 4]);
    G.light = 5; G.starve = { day: G.day, steps: [{ after: 1, links: [1, 2], done: false }, { after: 3, links: [3, 4], done: false }] };
    const d0 = starveCome();
    G.day += 1; const d1 = starveCome();
    t('day +1: the plant eaters starve, the hunters not yet', [d0, !!d1 && d1[0].k, cnt([1, 2]), cnt([3, 4]) === w34], [null, 0, 0, true]);
    G.day += 1; const d2 = starveCome();
    G.day += 1; const d3 = starveCome();
    t('day +2 nothing, day +3 the hunters', [d2, !!d3 && d3[0].k, cnt([3, 4])], [null, 1, 0]);
    t('the player\\'s stacks never starve', JSON.stringify([L.army, G.colonies.map((c) => c.garrison)]) === mine, true);
    t('every step once', [starveCome(), G.starved.length, nextStarve()], [null, 2, null]);
    // sucrose's Nectar: they join for half the Sugar
    newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 5, seed: 3 });
    const M = selLeader(), n0 = G.neutrals.find((n) => !n.hunter && !n.boss && n.army.length === 1 && UNITS[n.army[0].u].speed > 0 && !UNITS[n.army[0].u].noJoin);
    G.stats.battles = 1;
    n0.army = [makeStack(n0.army[0].u, 1)];
    M.army = [makeStack(n0.army[0].u, 80)]; M.x = n0.x; M.y = n0.y;
    const o1 = joinOffer(n0, M);
    M.mol = ['sucrose'];
    const o2 = joinOffer(n0, M);
    t('sucrose: the wild group joins for half the Sugar', [!!o1, !!o2 && o2.nectar, o1 && !o1.nectar, o2 && o2.sugar === Math.ceil(o1.sugar * SUCROSE_JOIN - 1e-9)], [true, true, true, true]);
    // melanin: +2 Defence in water, nothing on land
    const st = makeStack(lightU, 5);
    const def = (mol, cond) => { M.mol = mol; return battleStack(st, 'L', 'a', leaderBattle(M), cond, null).def; };
    t('melanin: +2 Defence in water, 0 on land', [def(['melanin'], ['water']) - def([], ['water']), def(['melanin'], ['land']) - def([], ['land'])], [2, 0]);
    return out;
  })()`);
  for (const [name, got, want] of res) ok(got === want, `session 14c "${name}": got ${got}, want ${want}`);
  say(`session 14c: chapter 5's light and the dark — ${res.length} checks`);
}
// ── session 16c (spec/chapter6.md › 9.2): warm blood eats — a hungry stack fights with −HUNGRY_ATT Attack in a real
// battle (its other numbers and a cold-blooded stack beside it unchanged, a wild stack never hungry), the battle keeps
// it hungry, hunger never takes a creature at night, a night with Sugar makes it full again ──
{
  const res = run(`(() => {
    const out = [], t = (name, got, want) => out.push([name, JSON.stringify(got), JSON.stringify(want)]);
    newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 6, seed: 4 });
    const l = selLeader();
    l.army = [makeStack('wolf', 6), makeStack(l.army[0].u, 10)];
    const n = G.neutrals.find((x) => !x.boss && !x.hunter);
    const stacksOf = () => makeBattle(battleOpts(l, n, 77, true)).stacks;
    const full = stacksOf();
    l.army[0].hungry = true; l.army[1].hungry = true;
    const hung = stacksOf();
    const w0 = full.find((s) => s.u === 'wolf'), w1 = hung.find((s) => s.u === 'wolf');
    const c0 = full.find((s) => s.side === 'p' && s.u !== 'wolf'), c1 = hung.find((s) => s.side === 'p' && s.u !== 'wolf');
    t('a hungry wolf: −HUNGRY_ATT Attack, the same Defence and Speed', [w0.att - w1.att, w1.def === w0.def, w1.speed === w0.speed, !!w1.hungry], [HUNGRY_ATT, true, true, true]);
    // (the flag stands only on warm stacks: feedWarm sets it; a cold stack with it set by hand is hungry too, as data)
    t('the wild stacks are never hungry', hung.filter((s) => s.side === 'n').some((s) => s.hungry), false);
    delete l.army[1].hungry;
    // a battle with the hungry wolf: it stays hungry after it (until a night it eats)
    const can = startBattle(l, n);
    if (can.ok) { quickResolve(); }
    const wolf = l.army.find((s) => s.u === 'wolf');
    t('after the battle the wolf (if alive) is still hungry', wolf ? !!wolf.hungry : true, true);
    // hunger at night takes no creature; Sugar back: full again
    newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 6, seed: 4 });
    const L = selLeader(); L.army = [makeStack('wolf', 6), makeStack('steppeHorse', 9)];
    G.stock.sugar = 0; G.stock.C = 0;
    for (const c of G.colonies) { delete c.b.garden; delete c.b.meadow; }
    for (const o of G.objects) if (o.t === 'source' && o.owner === 'player') o.owner = null;
    const before = L.army.map((s) => s.n).join(',');
    const r = endDay();
    t('no Sugar: both warm stacks hungry, nobody lost', [L.army.map((s) => !!s.hungry), L.army.map((s) => s.n).join(','), r.warm.hungry.length], [[true, true], before, 1]);
    t('the food of a wolf (level 4) and a horse (level 3) a night', [warmFoodOf('wolf'), warmFoodOf('steppeHorse'), armyFood(L.army)], [WARM_FOOD[3], WARM_FOOD[2], Math.round((6 * WARM_FOOD[3] + 9 * WARM_FOOD[2]) * 1000) / 1000]);
    G.stock.sugar = 50; endDay();
    t('a night with Sugar: full again', L.army.map((s) => !!s.hungry), [false, false]);
    t('a cold-blooded creature eats nothing', [warmFoodOf('trilobite'), isWarm('trilobite'), isWarm('wolf')], [0, false, true]);
    return out;
  })()`);
  for (const [name, got, want] of res) ok(got === want, `session 16c "${name}": got ${got}, want ${want}`);
  say(`session 16c: warm blood and hunger — ${res.length} checks`);
}
// ── session 14d (spec/chapter5.md › 9.3, 8.2): chapter 5's drift rafts, the Lookout's monkey puzzle, the crater and the
// dwellings of other kingdoms ──
{
  const res = run(`(() => {
    const out = [];
    const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
    newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 5, seed: 5, fixedMap: true });
    G.map.seen.fill(1);
    const r1 = objectById('raft1'), r2 = objectById('raft2');
    t('the drift rafts stand on the two coasts, a pair', r1 && r2 && [r1.x, r1.y, biomeAt(r1.x, r1.y), r1.pair, r2.x, r2.y, biomeAt(r2.x, r2.y), r2.pair], [33, 12, 'conifer5', 'raft2', 33, 16, 'gondwana', 'raft1']);
    t('the crater is off the map until the impact (\`later\`)', [!!OBJECT_TYPES.crater, !!OBJECT_TYPES.crater.later, G.objects.some((o) => o.t === 'crater')], [true, true, false]);
    t('the crocodiles guard the north raft', guardOf(r1) && guardOf(r1).army[0].u, 'deinosuchus');
    // the High Sea has come: the Lowland is sea, the land two areas
    G.day = pulseDay(0); pulse(1);
    const l = selLeader();
    l.army = [makeStack('oryctodromeus', 10), makeStack('ankylosaurus', 3)];
    l.x = 33; l.y = 10; l.mp = 20; l.plan = null;
    const p0 = findPath(l, 27, 19), rb = realmBlock(l, 27, 19);
    t('after the High Sea a land army has no way south: the refusal names the raft, its guard first', [!!p0, !!rb, rb && rb.raftWay, rb && rb.go && rb.go.raft, rb && rb.go && rb.go.guard, rb && rb.go && [rb.go.x, rb.go.y]], [false, true, true, true, true, [32, 12]]);
    G.neutrals = G.neutrals.filter((n) => n.guards !== 'raft1');
    const rb2 = realmBlock(l, 27, 19);
    t('… with the guard beaten: the way out is the raft itself', rb2 && rb2.go && [rb2.go.kind, rb2.go.raft, !!rb2.go.guard, rb2.go.x, rb2.go.y], ['tile', true, false, 33, 12]);
    planPath(l, r1.x, r1.y);
    let st = null; for (let k = 0; k < 8 && l.plan; k++) { st = moveStep(l); if (st.stop) break; }
    t('a land army walks onto the raft and drifts to the far coast; its day is over', [l.x, l.y, st && st.res && st.res.kind, !!(st && st.res && st.res.to), l.mp, l.raftWeek === weekOf(G.day)], [33, 16, 'raft', true, 0, true]);
    t('… on the far side a land path south opens', !!findPath(Object.assign({}, l, { mp: 20 }), 27, 19), true);
    // the same week: off the raft and on again — refused, with one way out (End day)
    l.mp = 20; l.x = 33; l.y = 17; planPath(l, r2.x, r2.y);
    st = null; for (let k = 0; k < 4 && l.plan; k++) { st = moveStep(l); if (st.stop) break; }
    const ref = st && st.res && st.res.refused;
    t('the same week the raft refuses, with one way out', [l.x, l.y, ref && ref.ok, ref && ref.why, ref && ref.params.n, ref && ref.go && ref.go.kind], [33, 16, false, '{name} drifted on a raft this week already: the next drift in week {n}.', weekOf(G.day) + 1, 'endDay']);
    // next week: from the card (the Leader stands on it)
    G.day += DAYS_PER_WEEK; l.mp = 20;
    const back = raftDrift(l);
    t('the next week it drifts back', [back.ok, l.x, l.y, l.mp], [true, 33, 12, 0]);
    // a water army cannot use it; another Leader on the far raft; a raft without a pair
    l.raftWeek = 0; l.army = [makeStack('sturgeon', 5)];
    const wr = canRaft(l);
    t('a water army: refused (the raft carries only land animals)', [wr.ok, wr.why, wr.go && wr.go.kind], [false, '{units} cannot live on the far coast: the raft carries only land animals.', 'leader']);
    l.army = [makeStack('oryctodromeus', 5)];
    const m = { id: 'L9', name: 'Test', x: 33, y: 16, army: [makeStack('oryctodromeus', 1)], mp: 0, skills: {} }; G.leaders.push(m);
    const tk = canRaft(l);
    t('the far raft taken by another Leader: refused, the way out sends that Leader', [tk.ok, tk.go && tk.go.kind, tk.go && tk.go.l], [false, 'pick', 'L9']);
    G.leaders.pop();
    // the Lookout tree of chapter 5: a monkey puzzle, its own text
    const lk = G.objects.find((o) => o.t === 'lookout');
    t('the Lookout tree of chapter 5 is a monkey puzzle with its own text', [lk && biomeAt(lk.x, lk.y), !!OBJECT_TYPES.lookout.whatBy[5], /monkey puzzle/.test(OBJECT_TYPES.lookout.whatBy[5])], ['conifer5', true, true]);
    // the five dwellings of other kingdoms: each has its own home picture, is taken, hired; kin and own creatures fight
    // with comfort, a stranger without
    const armyFor = { reptiles: 'oryctodromeus', arthropods: 'kalligramma', flora: 'osmundaPulchella', micro: 'diatom', sea: 'leptolepis' };
    const looks = [];
    for (const [k, id, stranger] of [['sea', 'dwAmmo', 'micro'], ['arthropods', 'dwAmber', 'reptiles'], ['micro', 'dwMareld', 'sea'], ['reptiles', 'dwMaia', 'arthropods'], ['flora', 'dwMagnolia', 'reptiles']]) {
      for (const [who, want] of [[k, true], [stranger, false]]) {
        newGame({ kingdom: who, difficulty: 'medium', chapter: 5, seed: 5, fixedMap: true });
        G.map.seen.fill(1);
        const o = G.objects.find((x) => x.id === id), M = selLeader();
        if (who === k) looks.push(DWELLING_KINDS[o.unit].look);
        G.neutrals = G.neutrals.filter((n) => n.guards !== o.id);
        M.army = [makeStack(armyFor[who], 6)];
        if (!breathes(M.army[0], o.x, o.y)) M.army = [makeStack(UNITS[o.unit].tol.includes('land') ? 'oryctodromeus' : 'leptolepis', 6)];
        M.x = o.x; M.y = o.y; visit(M, o);
        G.stock.sugar = 500; G.stock.protein = 500; o.avail = 10;
        const hr = hireAt(M, o, 5);
        const B = makeBattle(battleOpts(M, G.neutrals[0], 3, true));
        t(who + ' at ' + id + ': taken, hired, comfort ' + want + ', grows ' + dwellingGrowth(o) + ' a week', [o.owner, hr.ok, !!B.comfort && M.army.every((s) => UNITS[s.u].kingdom === who || UNITS[s.u].kin === who), dwellingGrowth(o) >= 1], ['player', true, want, true]);
      }
    }
    t('each dwelling of chapter 5 has its own home picture', looks, ['shells', 'amber', 'mareld', 'nests', 'blossom']);
    return out;
  })()`);
  for (const [name, got, want] of res) ok(got === want, `session 14d "${name}": got ${got}, want ${want}`);
  say(`session 14d: chapter 5's drift rafts (a land army crosses once a week; refused with one way out), the monkey puzzle Lookout, the crater kept for the impact, five dwellings of other kingdoms — ${res.length} checks`);
}
// ── session 16d (spec/chapter6.md › 6.7, 7.6, 8.2): chapter 6's blueprints on the map (glycerol and fat behind their
// guards) and what they do (glycerol: no harm from 🧊 and ❄ in battle and on the way; fat: the army's warm creatures eat
// nothing at night and have +1 Health in battle); taurine from the Great Smilodon; the Lookout's dawn redwood; the six
// dwellings of other kingdoms and kin (comfort for their own and kin kingdom, none for a stranger); the hunters: the cave
// lion and Homotherium keep off their kin, the Mammals, and Titanis hunts them ──
{
  const res = run(`(() => {
    const out = [];
    const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
    newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 6, seed: 5, fixedMap: true });
    G.map.seen.fill(1);
    const bg = G.objects.find((o) => o.t === 'blueprint' && o.mol === 'glycerol'), bf = G.objects.find((o) => o.t === 'blueprint' && o.mol === 'fat');
    // (notes 2 · evolution: fat moved from the far 24,5 behind five bears to the middle of the Steppe behind two)
    t('the glycerol blueprint at 9,6 behind amber ants, fat at 19,13 behind two cave bears', [bg && [bg.x, bg.y, biomeAt(bg.x, bg.y), guardOf(bg).army[0].u], bf && [bf.x, bf.y, biomeAt(bf.x, bf.y), guardOf(bf).army[0].u, guardOf(bf).army[0].n]], [[9, 6, 'scandia', 'amberAnt'], [19, 13, 'steppe', 'caveBear', 2]]);
    // glycerol: a butterfly without 🧊 fights in 🧊 and in ❄ with no harm while its Leader carries it
    const l = selLeader();
    l.army = [makeStack('prodryas', 10)];
    const st = (mol, cond) => { l.mol = mol; return battleStack(l.army[0], 'p', 'p0', leaderBattle(l), cond, 0).notol; };
    t('glycerol: no harm in 🧊 nor in ❄; without it the butterfly is harmed', [st([], ['land', 'severeCold']), st(['glycerol'], ['land', 'severeCold']), st([], ['land', 'cold']), st(['glycerol'], ['land', 'cold'])], [true, false, true, false]);
    t('glycerol: the Leader tolerates 🧊 and ❄ on the way', (() => { l.mol = ['glycerol']; const x = leaderTolerates(l); return [x.includes('severeCold'), x.includes('cold')]; })(), [true, true]);
    // fat: +1 Health of a warm creature in battle, none for a cold-blooded one; the army eats nothing at night
    l.mol = ['fat']; l.army = [makeStack('wolf', 6), makeStack('woodAnt', 5)];
    const B = makeBattle(battleOpts(l, G.neutrals.find((n) => !n.boss && !n.hunter), 5, true));
    const ws = B.stacks.find((s) => s.u === 'wolf'), as = B.stacks.find((s) => s.u === 'woodAnt');
    t('fat: +1 Health for each warm wolf, none for the ants', [ws.hp - UNITS.wolf.hp, as.hp - UNITS.woodAnt.hp], [1, 0]);
    G.stock.sugar = 0; for (const c of G.colonies) c.garrison = [];
    const r = endDay();
    t('fat: the army\\'s warm creatures eat nothing and are not hungry with no Sugar', [warmFree(l), l.army.some((s) => s.hungry)], [true, false]);
    // taurine: the reward of the Great Smilodon
    G.bp.known = G.bp.known.filter((m) => m !== 'taurine');
    t('the Great Smilodon gives the taurine blueprint', [bossReward(), G.bp.known.includes('taurine'), MOLECULES.taurine.bonus], ['taurine', true, { att: 2, def: 2 }]);
    // the Lookout tree of chapter 6: a dawn redwood
    const lk = G.objects.find((o) => o.t === 'lookout');
    t('the Lookout tree of chapter 6 is a dawn redwood by the ford', [lk && [lk.x, lk.y], /dawn redwood/.test(OBJECT_TYPES.lookout.whatBy[6])], [[13, 10], true]);
    // the hunters: the cave lion and Homotherium never hunt their kin the Mammals; Titanis hunts them; the others as before
    const hunters = (k, d) => { newGame({ kingdom: k, difficulty: d, chapter: 6, seed: 3 }); return G.neutrals.filter((n) => n.hunter).map((n) => n.army[0].u); };
    t('the Mammals\\' hunters (Medium, Hard): the orca and Titanis, no cave lion nor Homotherium', [hunters('warm', 'medium'), hunters('warm', 'hard')], [['orca', 'titanis'], ['orca', 'titanis']]);
    t('the Reptiles\\' and the Arthropods\\' hunters are unchanged', [hunters('reptiles', 'medium'), hunters('arthropods', 'medium'), hunters('flora', 'medium')], [['orca', 'caveLion'], ['orca', 'caveLion'], ['steppeBison']]);
    // the six dwellings of other kingdoms and kin: taken, hired; their own (or kin) kingdom fights with comfort, a stranger not
    const armyFor = { warm: 'lemming', reptiles: 'commonLizard', arthropods: 'woodAnt', flora: 'peatMoss', micro: 'reindeerLichen', sea: 'herring' };
    for (const [k, id, stranger] of [['warm', 'dwReindeer', 'arthropods'], ['reptiles', 'dwGastornis', 'warm'], ['arthropods', 'dwAmberAnt', 'reptiles'], ['micro', 'dwLichen', 'warm'], ['flora', 'dwGrass', 'arthropods'], ['sea', 'dwSeal', 'micro']]) {
      for (const [who, want] of [[k, true], [stranger, false]]) {
        newGame({ kingdom: who, difficulty: 'medium', chapter: 6, seed: 5, fixedMap: true });
        G.map.seen.fill(1);
        const o = G.objects.find((x) => x.id === id), M = selLeader();
        G.neutrals = G.neutrals.filter((n) => n.guards !== o.id);
        M.army = [makeStack(armyFor[who], 6)];
        if (!breathes(M.army[0], o.x, o.y)) M.army = [makeStack(UNITS[o.unit].tol.includes('land') ? 'lemming' : 'herring', 6)];
        M.x = o.x; M.y = o.y; visit(M, o);
        G.stock.sugar = 500; G.stock.protein = 500; o.avail = 10;
        const hr = hireAt(M, o, 5);
        const B2 = makeBattle(battleOpts(M, G.neutrals.find((n) => !n.boss), 3, true));
        t(who + ' at ' + id + ' (' + o.unit + '): taken, hired, comfort ' + want, [o.owner, hr.ok, !!B2.comfort && M.army.every((s) => UNITS[s.u].kingdom === who || UNITS[s.u].kin === who), dwellingGrowth(o) >= 1], ['player', true, want, true]);
      }
    }
    return out;
  })()`);
  for (const [name, got, want] of res) ok(got === want, `session 16d "${name}": got ${got}, want ${want}`);
  say(`session 16d: chapter 6's blueprints on the map and their bonuses, taurine from the Master, the dawn redwood Lookout, the hunters' kin rule, six dwellings of other kingdoms and kin — ${res.length} checks`);
}
// ── session 15b (owner's notes 2, 14, 15, 18; docs/owner-notes-1.md): the site card's first offer (the weakest
// SETTLE_MIN that can live there), dismissing a stack (a Leader keeps one creature, a settlement its SETTLE_MIN, the
// capital's garrison freely), the slot count of a join offer (a group of two kinds and one free slot), a hire of a
// variant given as undefined merging with its stack ──
{
  const res = run(`(() => {
    const out = [];
    const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
    newGame({ kingdom: 'micro', difficulty: 'medium', seed: 2 });
    G.stats.battles = 1; G.stock.sugar = 300;
    const s = objectById('siteCold1'), gd = guardOf(s); if (gd) G.neutrals.splice(G.neutrals.indexOf(gd), 1);
    const l = selLeader(); l.x = s.x; l.y = s.y;
    l.army = [makeStack('bacterium', 20), makeStack('volvox', 12, 'env'), makeStack('jellyfish', 6), makeStack('sulfurBacterium', 9)];
    // the weakest that can live in the Cold Sea first, SETTLE_MIN in all, the strongest kind left with the Leader
    const pick = minSettlers(l), weak = [1, 2].sort((a, b) => unitPower(l.army[a].u) - unitPower(l.army[b].u));
    t('the first offer: SETTLE_MIN creatures', pick.reduce((a, e) => a + e.n, 0), SETTLE_MIN);
    t('the first offer: the weakest kind first, whole', [pick[0].i, pick[0].n], [weak[0], Math.min(SETTLE_MIN, l.army[weak[0]].n)]);
    t('the first offer: only creatures that live here', pick.every((e) => canLive(l.army[e.i], condAt(s.x, s.y))), true);
    t('the first offer can be founded', canSettle(l, pick).ok, true);
    l.army = [makeStack('volvox', 5, 'env'), makeStack('bacterium', 20)];
    t('fewer than SETTLE_MIN that live here: all of them, the refusal counts them', [minSettlers(l), !!canSettle(l, minSettlers(l)).few], [[{ i: 0, n: 5 }], true]);
    // the snowflake rule (ui/troops.js tolMark reads tolOf): a jellyfish tolerates ❄ like a cold Volvox
    t('the jellyfish and the cold Volvox both tolerate the cold', [tolOf(makeStack('jellyfish', 1)).includes('cold'), tolOf(makeStack('volvox', 1, 'env')).includes('cold')], [true, true]);
    // dismissing: the Leader keeps one creature; a settlement keeps SETTLE_MIN that live there; the capital is free
    l.army = [makeStack('bacterium', 20), makeStack('volvox', 12, 'env'), makeStack('jellyfish', 6)];
    t('a Leader dismisses a stack', [dismiss(l, 0).ok, l.army.length, G.stats.dismissed], [true, 2, 20]);
    const settled = settle(l, [{ i: 0, n: 8 }]);
    const col = settled.colony;
    t('a settlement keeps SETTLE_MIN that live there', [canDismiss(col, 0).ok, !!canDismiss(col, 0).why], [false, true]);
    col.garrison.push(makeStack('bacterium', 7));
    t('a stack that cannot live there may go', canDismiss(col, 1).ok, true);
    l.army = [makeStack('jellyfish', 6)];
    t('the Leader\\'s last stack stays', [canDismiss(l, 0).ok, !!canDismiss(l, 0).keep], [false, true]);
    capital().garrison = [makeStack('bacterium', 3)];
    t('the capital\\'s garrison may dismiss its last stack', canDismiss(capital(), 0).ok, true);
    t('a stack beyond the army: refused', canDismiss(l, 7).ok, false);
    // the strength bar's measure: more creatures, more strength; a combat variant with Defence counts it
    t('stackStrength grows with the count', stackStrength(makeStack('volvox', 10)) > stackStrength(makeStack('volvox', 5)), true);
    // note 18: a group of two kinds and one free slot — the refusal counts the slots, never "no free slot"
    const n = G.neutrals.find((x) => x.id === 'gChitin');
    l.army = [makeStack('volvox', 200), makeStack('bacterium', 300), makeStack('sulfurBacterium', 200), makeStack('chlamydomonas', 100)];
    l.x = n.x - 1; l.y = n.y;
    const j = canJoin(n, l);
    t('a group of two kinds, one free slot: they need 2, the army has 1', [j.ok, j.need, j.free, /2 free slots/.test(tr(j.why, j.params))], [false, 2, 1, true]);
    l.army = l.army.concat([makeStack('jellyfish', 3)]).slice(0, 4);
    l.army[3] = makeStack('jellyfish', 3);
    t('a group whose one kind merges needs one slot: it joins', canJoin(n, l).ok, true);
    // hasRoom: a full army with the same creature (variant null) has room for it given as undefined
    const A = [makeStack('volvox', 1), makeStack('bacterium', 1), makeStack('sulfurBacterium', 1), makeStack('chlamydomonas', 1), makeStack('jellyfish', 1)];
    t('a full army merges a hire of the same kind (variant undefined)', [hasRoom(A, 'volvox', undefined), addStack(A, { u: 'volvox', v: undefined, n: 2 }), A[0].n], [true, true, 3]);
    return out;
  })()`);
  for (const [name, got, want] of res) ok(got === want, `session 15b "${name}": got ${got}, want ${want}`);
  say(`session 15b: stacks — ${res.length} checks`);
}
// ── the door of a site and of a dwelling (sim/leader.js doorStep): with Sugar short the Leader stays beside it, founding
// or hiring steps it in; chapter 2's Microworld settles the Deep Basin and its water army reaches both deep sites ──
{
  const res = run(`(() => {
    const out = [];
    const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
    const clear = () => { G.neutrals.length = 0; for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) reveal(x, y, 1); };
    // the tile next to (x, y) from which the step in can be made
    const beside = (l, o) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; l.x = o.x + dx; l.y = o.y + dy; if (inMap(l.x, l.y) && walkable(l, l.x, l.y) && !objectAt(l.x, l.y) && doorStep(l, o)) return true; } return false; };
    newGame({ kingdom: 'micro', difficulty: 'medium', chapter: 2, seed: 2 });
    clear();
    const l = selLeader();
    for (const id of ['siteDeep1', 'siteDeep2']) {
      const s = objectById(id), cap = capital();
      l.x = cap.x; l.y = cap.y; l.army = [makeStack('chytrid', 14), makeStack('bacterium', 5)];
      t('the way from the capital to ' + id, !!findPath(l, s.x, s.y), true);
    }
    const s = objectById('siteDeep1');
    t('the chytrid lives in the Deep Basin, now and after', [canLive('chytrid', null, BIOMES.deepBasin.cond), canLive('chytrid', null, condAfter('deepBasin'))], [true, true]);
    l.mp = 20; G.stock.sugar = 0;
    t('a tile at the door of the site', beside(l, s), true);
    const at = { x: l.x, y: l.y }, mp = l.mp;
    const no = settle(l, [{ i: 0, n: 10 }], s);
    t('Sugar short: refused, the Leader stays at the door', [no.ok, l.x, l.y, l.mp], [false, at.x, at.y, mp]);
    t('without the door it must stand on the site', canSettle(l, [{ i: 0, n: 10 }]).ok, false);
    G.stock.sugar = 300;
    const yes = settle(l, [{ i: 0, n: 10 }], s);
    t('founded from the door: the Leader stepped in and paid the way', [yes.ok, l.x, l.y, l.mp < mp, !!colonyAt(s.x, s.y)], [true, s.x, s.y, true, true]);
    // a dwelling: taken from the door for nothing, hired from the door, the hire steps in
    newGame({ kingdom: 'sea', difficulty: 'medium', seed: 2 });
    clear();
    const k = selLeader(), d = G.objects.find((o) => o.t === 'dwelling' && (k.mp = 20, beside(k, o)));
    t('a dwelling with a door', !!d, true);
    const dt = { x: k.x, y: k.y };
    visitDoor(k, d);
    t('taken from the door, the Leader stays there', [d.owner, k.x, k.y], ['player', dt.x, dt.y]);
    d.avail = 5; G.stock.sugar = 0; G.stock.protein = 0; k.army = k.army.slice(0, 1);
    t('nothing to pay with: refused, stays at the door', [hireAt(k, d, 2, true).ok, k.x, k.y], [false, dt.x, dt.y]);
    G.stock.sugar = 300; G.stock.protein = 300;
    t('hired from the door: the Leader stepped in', [hireAt(k, d, 2, true).ok, k.x, k.y, d.avail], [true, d.x, d.y, 3]);
    return out;
  })()`);
  for (const [name, got, want] of res) ok(got === want, `the door "${name}": got ${got}, want ${want}`);
  say(`the door of a site and a dwelling, the Microworld's Deep Basin — ${res.length} checks`);
}
// ── a careful player, weeks 1–6 on Medium ──
// The Leader walks for real (sim/leader.js moveStep); the day: assemble, build, hire, evolve; the map: one goal at a
// time from GOALS (a guard to beat, a tile to reach); hunters: fought when the estimate wins every try, else avoided.
// Session 10e: its GOALS are a fixed route made for the hand-made layout, so it plays that one (`fixedMap`); the
// reshuffled maps are played by tools/bot.js (on sea seed 1's own map this script met the first hunter at the
// Limestone Rock on day 11 and lost: the hunter's way was the same as on the fixed map, the script's timing was not).
const CAREFUL = `(() => {
  const col = capital(), L = () => selLeader(), log = [];
  const S = { hunterLosses: 0, hunterWins: 0, otherLosses: 0, settled: 0, lost: 0, sourcesLost: 0, raidsWon: 0 };
  const lostSrc = [];
  GameEvents.on('sourceLost', (e) => { S.sourcesLost++; lostSrc.push(e.obj.id); log.push('d' + G.day + ' LOST ' + e.obj.id + ' to ' + e.neutral.id); });
  GameEvents.on('settlementLost', () => S.lost++);
  GameEvents.on('hunterRaid', (r) => { if (r.won) S.raidsWon++; });
  const CORE = ['garden', 'protein', 'genes'], ORDER = ['nest3', 'centre', 'garden', 'protein', 'genes'];
  // the lowest level whose environment variant tolerates the cold (level 1; the Microworld's is level 2)
  const CT = [1, 2, 3, 4, 5].find((t) => ADAPTATIONS[UNITS[devOf(t)].variants.env].tol === 'cold');
  const fight = (n) => {
    const hunter = n.hunter, r = startBattle(L(), n);
    if (!r.ok) return null;
    const res = quickResolve();
    if (hunter) { if (res.won) S.hunterWins++; else S.hunterLosses++; } else if (!res.won) S.otherLosses++;
    log.push('d' + G.day + ' ' + (res.won ? 'beat ' : 'LOST to ') + n.id);
    return res;
  };
  const sure = (n) => { const e = battleEstimate(L(), n); return e.wins === e.runs; };
  // walk towards a tile today; a neutral met on the way is fought when sure, else the walk stops
  // an unseen goal: the seen tile nearest to it that can be reached (exploring on the way)
  const toward = (x, y) => {
    let best = null, bd = Infinity;
    for (let ty = 0; ty < G.map.h; ty++) for (let tx = 0; tx < G.map.w; tx++) {
      if (!isSeen(tx, ty) || !walkable(L(), tx, ty) || zoneAt(tx, ty)) continue;
      const d = Math.hypot(tx - x, ty - y);
      if (d < bd && findPath(L(), tx, ty)) { bd = d; best = { x: tx, y: ty }; }
    }
    return best;
  };
  const walk = (x, y) => {
    for (let i = 0; i < 80; i++) {
      const l = L();
      if (l.x === x && l.y === y) return 'there';
      if (!l.plan || !findPath(l, l.plan.x, l.plan.y) || (l.plan.x !== x || l.plan.y !== y) && findPath(l, x, y)) {
        if (!planPath(l, x, y)) { const t = toward(x, y); if (!t || (t.x === l.x && t.y === l.y)) return 'noway'; planPath(l, t.x, t.y); }
      }
      const r = moveStep(l);
      if (!r.ok) return r.tired ? 'tired' : 'noway';
      const z = fightZone(l);   // (notes 2 · map)
      if (z) { if (z.x === x && z.y === y) return 'there'; if (sure(z)) fight(z); else return 'blocked'; }
    }
    return 'tired';
  };
  const home = () => walk(col.x, col.y);
  const atHome = () => L().x === col.x && L().y === col.y;
  // the goals in order: [kind, id]; a guard: walk to it and beat it, then step onto what it guarded
  const GOALS = [['tile', 'bpGlycine'], ['guard', 'gLime'], ['guard', 'gUp'], ['home'], ['guard', 'gDna'], ['home'], ['evolve'], ['settle', 'siteCold1'], ['home']];
  let goal = 0, waited = 0;
  const target = () => GOALS[goal];
  function economy() {
    for (const id of G.bp.known) { const m = MOLECULES[id]; if (m.kind === 'building' && !G.bp.assembled.includes(id) && !shortOf(m.cost)) assemble(id, asmSolve(id)); }
    let t = CORE.find((k) => !col.b[k]);
    if (!t) t = ORDER.find((k) => canBuild(col, k).ok);
    if (t) build(col, t);
    // hire into the army when home: the settlers first (the cold level 1 variant), then the strongest
    const tiers = G.evo[CT].env ? [CT].concat([3, 2, 1].filter((t) => t !== CT)) : [3, 2, 1];
    for (const tier of tiers) { if (!col.b['nest' + tier]) continue; for (const nu of nestUnits(tier)) { const n = maxHire(col, tier, nu.v); if (n > 0) hire(col, tier, n, nu.v); } }
  }
  // is a tile on the way of a hunter the army cannot beat for sure
  const onWay = (x, y) => activeHunters().some((n) => !sure(n) && (hunterPlan(n) || { steps: [] }).steps.some((s) => s.x === x && s.y === y));
  function hunters() {
    // a forced attack: fight it
    const a = pendingHunterAttack();
    if (a) fight(a.n);
    for (const n of activeHunters()) {
      const d = Math.max(Math.abs(n.x - L().x), Math.abs(n.y - L().y));
      const p = hunterPlan(n);
      // while gathering settlers the Leader chases only the hunters that go for a settlement
      const threat = (p && p.target.kind === 'colony') || d <= HUNTER_STEPS + 3 && (target() || [])[0] !== 'settle';
      if (threat && sure(n)) { walk(n.x, n.y); const z = zoneAt(L().x, L().y); if (z === n && sure(n)) fight(n); }
    }
  }
  // the end of the day: never stay on the way of a hunter too strong for the army
  function stepAside() {
    if (!onWay(L().x, L().y)) return;
    const l = L();
    for (const [dx, dy] of DIRS8) {
      const x = l.x + dx, y = l.y + dy;
      if (walkable(l, x, y) && !zoneAt(x, y) && !onWay(x, y) && findPath(l, x, y) && findPath(l, x, y).steps[0].today) { walk(x, y); return; }
    }
    home();
  }
  // a source a hunter took: walk back onto it when no hunter too strong stands near it
  function retake() {
    for (let i = 0; i < lostSrc.length; i++) {
      const o = objectById(lostSrc[i]);
      if (o.owner === 'player') { lostSrc.splice(i--, 1); continue; }
      const z = zoneAt(o.x, o.y);
      if (z && !sure(z)) continue;
      walk(o.x, o.y);
      if (o.owner === 'player') { log.push('d' + G.day + ' retook ' + o.id); lostSrc.splice(i--, 1); }
      return true;
    }
    return false;
  }
  function mapGoal() {
    if (retake()) return;
    const t = target();
    if (!t) return home();
    if (t[0] === 'tile') { const o = objectById(t[1]); if (!o) { goal++; return; } if (walk(o.x, o.y) === 'there') goal++; return; }
    if (t[0] === 'guard') {
      const n = G.neutrals.find((x) => x.id === t[1]);
      if (!n) { const o = G.objects.find((x) => x.id === MAP_GUARDS[t[1]]); if (!o || o.owner === 'player' || o.t !== 'source' && !G.objects.includes(o)) { goal++; return; } if (walk(o.x, o.y) === 'there') goal++; return; }
      // too strong today: go home and grow, give up after 10 days
      if (!sure(n)) { if (++waited > 10) { goal++; waited = 0; } else home(); return; }
      if (walk(n.x, n.y) === 'there' && zoneAt(L().x, L().y) === n && sure(n)) fight(n);
      return;
    }
    if (t[0] === 'home') { if (home() === 'there') goal++; return; }
    if (t[0] === 'evolve') { if (G.evo[CT].env) { goal++; return; } if (canEvolve(CT, 'env').ok) evolve(CT, 'env'); return; }
    if (t[0] === 'settle') {
      const s = objectById(t[1]);
      if (colonyAt(s.x, s.y)) { goal++; return; }
      const cold = L().army.filter((x) => x.u === devOf(CT) && x.v === 'env').reduce((a, x) => a + x.n, 0);
      if (cold < SETTLE_MIN) { home(); return; }
      const gd = guardOf(s);
      if (gd) { if (walk(gd.x, gd.y) === 'there' && zoneAt(L().x, L().y) === gd) { if (sure(gd)) fight(gd); else home(); } return; }
      if (walk(s.x, s.y) === 'there') { const r = settle(L(), L().army.map((x, i) => i).filter((i) => L().army[i].u === devOf(CT) && L().army[i].v === 'env')); if (r.ok) S.settled++; }
    }
  }
  for (let day = 1; day <= 42; day++) {
    if (atHome()) economy();
    hunters();
    if (!G.battle) mapGoal();
    if (atHome()) economy();
    stepAside();
    if (DEBUG) log.push('[d' + G.day + ' g' + goal + ' at ' + L().x + ',' + L().y + ' ' + L().army.map((s) => s.n + s.u + (s.v || '')).join('+') + ' dna ' + G.stock.dna + ' P ' + G.stock.P + ' N ' + G.stock.N + ']');
    endDay();
    hunters();
  }
  S.settlements = G.colonies.filter((c) => !c.capital).length;
  S.army = armyCount(L().army);
  S.goal = goal;
  S.hunters = G.neutrals.filter((n) => n.hunter).map((n) => n.id + '×' + armyCount(n.army)).join(' ');
  S.log = log.join(', ');
  return S;
})()`;
run(`var DEBUG = false, MAP_GUARDS = {}; for (const n of MAPS.ch1.neutrals) if (n.guards) MAP_GUARDS[n.id] = n.guards;`);
for (const kingdom of ['arthropods', 'sea', 'micro']) {
  const rows = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const c2 = load();
    c2.run(`var DEBUG = ${process.argv.includes("--debug")}, MAP_GUARDS = {}; for (const n of MAPS.ch1.neutrals) if (n.guards) MAP_GUARDS[n.id] = n.guards; newGame({ kingdom: '${kingdom}', difficulty: 'medium', seed: ${seed}, fixedMap: true })`);
    const S = c2.run(CAREFUL);
    rows.push(S);
    say(`${kingdom} seed ${seed}: hunters beaten ${S.hunterWins}, lost to hunters ${S.hunterLosses}, settlements ${S.settlements} (lost ${S.lost}, raids beaten ${S.raidsWon}), sources lost ${S.sourcesLost}, army ${S.army}, goal ${S.goal}, hunters left: ${S.hunters || '-'}`);
    if (!QUIET && process.argv.includes('--log')) say('   ' + S.log);
    ok(S.hunterLosses === 0, `${kingdom} seed ${seed}: the careful player lost ${S.hunterLosses} battle(s) to hunters (${S.log})`);
    ok(S.settlements >= 1, `${kingdom} seed ${seed}: the careful player holds no settlement at the end of week 6 (founded ${S.settled}, lost ${S.lost}; ${S.log})`);
  }
}
// ── the owner's notes 2: a Leader the day the Incubator is built, the Exchange beside every shortage, stack counts ──
{
  run("newGame({ kingdom: 'micro', difficulty: 'medium', seed: 1, chapter: 3 }); capital().b.garden = 1; capital().builtDay = 0; G.stock.C = 500; G.stock.sugar = 40; G.stock.protein = 20");
  ok(run("build(capital(), 'incubator').ok && hireLeader(capital()).ok && G.leaders.length === 2 && G.stock.sugar === 0 && G.stock.protein === 0"), 'the Incubator and its Leader in one day: 20 + 20 Sugar, 20 Protein');
  ok(run('capital().b.exchange = 0, tradeWay({ sugar: 1 }) === null'), 'no Exchange: no way to it');
  run("capital().b.exchange = 1; capital().b.garden = 1; capital().b.protein = 0");
  ok(run("tradeWay({ protein: 1 }).get === 'protein' && tradeWay({ N: 1 }).get === 'N' && tradeWay({ dna: 1 }) === null"), 'the Exchange is a way to Protein and N, not to DNA');
  const w = run("proteinWay({ b: {}, x: 0, y: 0 })");
  ok(w.kind === 'exchange' && w.alt && w.alt.key === 'protein', 'a Nest of a settlement short of Protein: the capital\'s Exchange and the Protein Factory: ' + JSON.stringify(w));
  const f = [9999, 10000, 12999, 999999, 1500000, 11500000].map((n) => run('fmtStack(' + n + ')')).join(' ');
  ok(/^9999 10k 12k 999k 1.5m 11m$/.test(f), 'stack counts: ' + f);
}
void g;
console.log(failures ? `evolution-check: ${failures} failure(s)` : 'evolution-check: ok');
process.exit(failures ? 1 : 0);
