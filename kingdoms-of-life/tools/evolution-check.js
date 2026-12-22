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
      const z = zoneAt(l.x, l.y);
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
void g;
console.log(failures ? `evolution-check: ${failures} failure(s)` : 'evolution-check: ok');
process.exit(failures ? 1 : 0);
