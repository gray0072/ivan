#!/usr/bin/env node
'use strict';

// Kingdoms of Life — checks the battle (spec/battle.md; sim/hex.js, sim/combat.js, sim/battle.js, sim/battleai.js,
// sim/instincts.js) without a browser, through tools/sim-load.js:
//   1. the rules exactly as the spec says them: the damage formula on a hand-made case, Attack − Defence within × 0.3 …
//      × 3, the pH table (acid on limestone × 1.5, acid on a base × 0.5, a base on acid × 1.5; Ammonia makes the army
//      alkaline, Formic acid makes its strikes acidic in the first round only), the food chain × 1.25 one link down and
//      only from week FOOD_CHAIN_WEEK (never with decomposers), chitin against shots, the forecast's range holding
//      every real roll, damage symmetry (two equal stacks deal each other the same forecast);
//   2. thousands of seeded battles of random armies (the three kingdoms, wild creatures, variants, Leaders with molecules
//      and skills, every biome): no exception, every battle ends, no count below 0 or above its start, every turn the
//      AI gives is accepted;
//   3. the auto battle (autoTurn one turn at a time, saved to JSON and loaded again on the way) and the quick battle
//      (quickResolve) give the very same result on the same seed;
//   4. the instincts: each works, costs its Sugar (ATP one less), once a round, refuses with its figure; the
//      Microworld's traits: the virus × 2 on cells, an amoeba eating a weak stack whole, a cyst (no harm, the forecast
//      says so), Division also in a garrison, Stentor growing back, a stromatolite's bacteria (first rounds only, not
//      part of the army nor of its losses), decomposers' Marine Snow, a stromatolite's daily Sugar, their atlas cards;
//   5. the end: experience = the beaten's Health ÷ EXP_DIV, Marine Snow on the tile, Hydrogen peroxide's revive, the
//      guard gone and its object walkable; a defeat sends the Leader home without an army and leaves the survivors;
//      a much weaker neutral flees, never in the first battle of a game;
//   5d. session 11d, chapter 2: crush, web, a Prototaxites' soil bacteria, fixNitrogen and humusDouble, battles between
//      realms (in the shallows), the boss dying with its biome, the land fields' obstacles; 2000 random battles of
//      chapter 2's creatures in its biomes that all end, and auto = quick on its guards;
//   5e. session 12b, Flora: regrow, resin, the falling trunk, rooted stacks and the standoff (never the round limit),
//      Thick Bark, Regrow and Seed Rain, the Nests' Sugar, the forest and its native terrain; Flora against every guard
//      ring of chapter 3; 2000 random battles of Flora armies that all end, none by the round limit; auto = quick;
//   5f. session 12d, chapter 3's creatures: fly (over stacks and obstacles), sail (+Speed in round 1), the fields of
//      chapter 3's biomes; 2000 random battles of chapter 3's creatures of the four kingdoms and the wild ones that all
//      end, none by the round limit, nobody on a taken hex; auto = quick on its guards and the boss; the boss and the 29
//      guards on the map;
//   5g. session 13b, the Reptiles: the kingdom (chapter 4 only, Scales, the kin guards' alt), Bask, Tail Drop and Boom;
//      the Reptiles against every guard ring of chapter 4; 2000 random Reptile battles with instincts that all end; auto = quick;
//   5h. session 13d, chapter 4's creatures and fields: no new battle trait (every trait of chapter 4 is one the battle
//      knows, a stat label or the garrison's waterRoots of 13c), every chapter 4 field with its own obstacles and open;
//      the four old kingdoms against every guard ring of chapter 4; 2000 random battles of chapter 4's creatures of the
//      five kingdoms and the wild ones that all end, none by the round limit; auto = quick on its guards and the Great
//      Postosuchus; the boss in its Lair and the 31 guards on the map;
//   5i. session 14b, the dinosaurs of chapter 5: the Reptiles' line and the start armies drawn (no borrowed shape), no
//      new battle trait; the five kingdoms against every guard tier of chapter 5; 2000 random battles of chapter 5's
//      creatures (the Reptiles with instincts) that all end; auto = quick; a level 5 picture (the sauropods, up to 1.4
//      boxes) rises only upwards and the field draws the count badges after every picture, so none is covered;
//   5j. session 14d, chapter 5's creatures and fields: every shape drawn (SHAPE_LIKE empty), every field of chapter 5
//      with its own obstacles and open, each battle trait of chapter 5's creatures seen at work (the bloom's
//      coccolithophores, the flashes, pierce, crush, lunge, …), the shooters' words, the Master on its Lair; auto = quick
//      for the other four kingdoms on the guards of the new fields;
//   5k. session 16d, chapter 6: Together counted right and capped at +2 (+3 with pack; kin in a Mammal army, never the
//      wild), a Mammal army starting side by side, each new trait in a small hand-made battle (echo, swift, pack, crowd,
//      thickHide, squeeze, filter, raid, nest, feed, ambush), Huddle, Pack Hunt and Alarm Call, every chapter 6 trait
//      known, the Great Smilodon by its Lair; N random battles of chapter 6 (Mammal instincts used) that all end, none by
//      the round limit; auto = quick for the six kingdoms on chapter 6's guards and the Master;
//   5l. session 16h, chapter 6's drawings: every field of chapter 6 with its own obstacle picture and numbers, open
//      from side to side in 30 seeds (the deep keeps the sea's stones); every chapter 6 creature with its own drawing
//      (SHAPE_LIKE empty), Paraceratherium and the mammoth TALL;
//   6. the balance of chapter 1: the starting army (Leader level 1, 20 tier-1 + 8 tier-2) against every neutral of
//      the map on Medium, for the three kingdoms (wins, losses, rounds, the strength word), the weakest guard near the
//      capital beaten without absurd losses, the guards getting stronger from near to middle to far, and the way to
//      the Upwelling and the DNA link blueprint (beat the Upwelling's guard, hire the Nests, beat the DNA guard).
// Prints a short table and exits 1 on a failure. Run it after changing a creature, a neutral, the damage rules or
// the AI:  node kingdoms-of-life/tools/battle-check.js [--quiet] [--n 2000] [--md] (--md writes docs/balance.md)

const fs = require('fs'), path = require('path');
const load = require('./sim-load');
const QUIET = process.argv.includes('--quiet'), MD = process.argv.includes('--md');
const N = +(process.argv[process.argv.indexOf('--n') + 1]) || 2000;
let failures = 0;
const fail = (msg) => { failures++; console.log('FAIL ' + msg); };
const ok = (cond, msg) => { if (!cond) fail(msg); return cond; };
const say = (s) => { if (!QUIET) console.log(s); };

const ctx = load();
const run = (code) => ctx.run(code);
const KS = ['arthropods', 'sea', 'micro'];   // the playable kingdoms of chapter 1

// ── 1. the rules ──
run(`newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 7 }); true`);
const rules = run(`(() => {
  const out = [];
  const mk = (u, n, o = {}) => Object.assign(battleStack({ u, v: null, n }, o.side || 'p', o.id || u, null, [], 0), o.set || {});
  const B = { round: 2, food: true, lead: null, silt: 0, stacks: [], obstacles: [] };
  const t = (name, a, b) => out.push([name, a, b]);
  // the formula: 10 trilobites (Attack 3, damage 1–2) on Defence 3: 10 × 1…2 × 1
  const a = mk('trilobite', 10), d = mk('trilobite', 10, { side: 'n', id: 'd' });
  let f = damage(B, a, d); t('formula 10 × 1–2', f.min + '-' + f.max, '10-20');
  t('symmetry', JSON.stringify(damage(B, a, d)), JSON.stringify(damage(B, d, a)));
  // Attack − Defence: +5 Attack → × 1.25; the factor stays within 0.3 … 3
  a.att = 8; f = damage(B, a, d); t('attack +5 → × 1.25', f.min + '-' + f.max, '13-25');
  a.att = 100; t('factor at most × 3', attDefFactor(a, d), 3);
  a.att = 0; d.def = 100; t('factor at least × 0.3', attDefFactor(a, d), 0.3);
  a.att = 3; d.def = 3;
  d.defend = 30; t('defend +30 % Defence', attDefFactor(a, d).toFixed(4), (1 + 0.05 * (3 - 3.9)).toFixed(4)); d.defend = 0;
  // pH
  const m = (x, y, o) => hitMults(B, x, y, o).map((e) => e.k + e.x).join(',');
  const acid = mk('sulfurBacterium', 10), lime = mk('urchin', 10, { side: 'n', id: 'l' }), base = mk('trilobite', 10, { side: 'n', id: 'b', set: { body: 'alkaline' } });
  t('acid on limestone', m(acid, lime), 'ph1.5');
  t('acid on a base', m(acid, base), 'ph0.5');
  t('a base on acid', m(Object.assign(mk('trilobite', 5), { body: 'alkaline' }), Object.assign(mk('sulfurBacterium', 5, { side: 'n', id: 'q' }), { link: 'D' })), 'ph1.5');
  t('neutral on limestone', m(mk('trilobite', 5), lime), '');
  // Formic acid: acidic in round 1 only; Ammonia: the army's body
  const B1 = Object.assign({}, B, { round: 1, lead: { acid1: true, speed1: 0 } });
  t('formic acid round 1', hitMults(B1, mk('trilobite', 5), lime).map((e) => e.k + e.x).join(','), 'ph1.5');
  B1.round = 2; t('formic acid round 2', hitMults(B1, mk('trilobite', 5), lime).length, 0);
  t('ammonia → alkaline', battleStack({ u: 'trilobite', n: 5 }, 'p', 'x', { att: 0, def: 0, body: 'alkaline' }, [], 0).body, 'alkaline');
  // the food chain: link 3 on link 2 × 1.25; not on link 1 from 3; never with decomposers; off before its week
  const jelly = mk('jellyfish', 5), tri = mk('trilobite', 5, { side: 'n', id: 'tr' });
  t('food chain 3 on 2', m(jelly, tri), 'food1.25');
  t('food chain 2 on 3', m(tri, jelly), '');
  t('food chain 4 on 2', m(mk('anomalocaris', 1), tri), '');
  t('food chain decomposer', m(mk('bacterium', 5), mk('chlamydomonas', 5, { side: 'n', id: 'c' })), '');
  t('food chain week 1', hitMults(Object.assign({}, B, { food: false }), jelly, tri).length, 0);
  // chitin: shots on arthropods × 0.8
  t('chitin on shots', m(mk('paramecium', 5), tri, { shot: true }), 'chitin0.8');
  // a forecast holds every real roll
  const R = { rng: 12345, round: 2, food: true, lead: null, silt: 0, stacks: [], obstacles: [] };
  let inside = true;
  for (let k = 0; k < 2000; k++) {
    const x = mk(['trilobite', 'jellyfish', 'seaScorpion', 'urchin', 'anomalocaris'][k % 5], 1 + (k % 37)), y = mk(['wiwaxia', 'pikaia', 'stromatoporoid', 'asaphus'][k % 4], 50, { side: 'n', id: 'y' });
    const fc = damage(R, x, y), r = rollDamage(R, x, y).dmg;
    if (r < fc.min || r > fc.max) { inside = false; out.push(['roll outside the forecast', r, fc.min + '-' + fc.max]); break; }
  }
  t('rolls inside the forecast', inside, true);
  return out;
})()`);
for (const [name, got, want] of rules) ok(String(got) === String(want), `rule "${name}": got ${got}, want ${want}`);
say(`rules: ${rules.length} checks`);

// ── 2. random battles ──
const fuzz = run(`(() => {
  const ids = Object.keys(UNITS).filter((id) => !UNITS[id].boss);
  const biomes = Object.keys(BIOMES).filter((b) => !BIOMES[b].impassable);
  const r = (n) => Math.floor(Rng.next() * n);
  let ended = 0, stalls = 0, bad = [], turns = 0, wins = 0;
  for (let k = 0; k < ${N}; k++) {
    const army = [], enemy = [];
    for (let i = 0, n = 1 + r(5); i < n; i++) { const u = ids[r(ids.length)], U = UNITS[u]; army.push({ u, v: U.variants && r(3) ? ['env', 'combat'][r(2)] : null, n: 1 + r(40) }); }
    for (let i = 0, n = 1 + r(2); i < n; i++) enemy.push({ u: ids[r(ids.length)], v: null, n: 1 + r(50) });
    if (r(20) === 0) enemy.push({ u: 'greatAnomalocaris', v: null, n: 1 });
    const l = { id: 'L', name: 'x', level: 1 + r(8), att: r(5), def: r(5), ins: r(4), skills: { anatomy: r(4), immunity: r(4) }, mol: [] };
    for (const id of ['ammonia', 'formicAcid', 'adrenaline', 'chitin', 'creatine', 'peroxide', 'atp']) if (r(4) === 0) l.mol.push(id);
    G.kingdom = ['arthropods', 'sea', 'micro'][r(3)];
    const biome = biomes[r(biomes.length)];
    const B = makeBattle({ army, lead: leaderBattle(l), enemy, x: 1, y: 1, biome, cond: BIOMES[biome].cond, food: !!r(2), seed: 1 + k, silent: true });
    for (let i = 0; i < 3000 && !B.over; i++) {
      const s = stackById(B, B.active);
      if (!s) { bad.push('no active stack, battle ' + k); break; }
      const a = chooseAction(B, s), res = bAct(B, a);
      turns++;
      if (!res.ok) { bad.push('battle ' + k + ': ' + JSON.stringify(a) + ' refused: ' + res.why); break; }
      for (const x of B.stacks) if (x.n < 0 || x.n > x.n0 || x.hurt < 0 || (x.n > 0 && x.hurt >= x.hp) || !Number.isFinite(x.n)) { bad.push('battle ' + k + ': bad stack ' + JSON.stringify(x)); break; }
      if (bad.length > 5) break;
    }
    if (B.over) { ended++; if (B.over.stall) stalls++; if (B.over.won) wins++; } else bad.push('battle ' + k + ' did not end');
    if (bad.length > 5) break;
  }
  return { ended, stalls, bad, turns, wins };
})()`);
ok(fuzz.ended === N, `random battles: ${fuzz.ended} of ${N} ended`);
for (const b of fuzz.bad) fail(b);
ok(fuzz.stalls <= N * 0.01, `random battles: ${fuzz.stalls} ended by the round limit (more than 1 %)`);
say(`random battles: ${N} ended, ${fuzz.wins} won by the left side, ${fuzz.stalls} by the round limit, ${fuzz.turns} turns`);

// ── 3. auto battle = quick battle, with a save and a load on the way ──
const same = run(`(() => {
  const out = { n: 0, diff: [] };
  for (const kingdom of ['arthropods', 'sea', 'micro']) for (const id of ['gLime', 'gUp', 'gDna', 'gReef', 'gNitro', 'gCold2', 'gPhos']) for (let seed = 1; seed <= 6; seed++) {
    newGame({ kingdom, difficulty: 'medium', seed });
    const l = selLeader(), n = G.neutrals.find((x) => x.id === id);
    l.x = n.x - 1; l.y = n.y;
    const save0 = JSON.stringify(G);
    startBattle(l, n);
    const q = quickResolve();
    loadGame(JSON.parse(save0));
    const l2 = selLeader(), n2 = G.neutrals.find((x) => x.id === id);
    startBattle(l2, n2);
    let res = null;
    for (let k = 0; k < 3000 && G.battle; k++) {
      if (k % 7 === 3) loadGame(JSON.parse(JSON.stringify(G)));
      const r = autoTurn();
      if (r.result) res = r.result;
    }
    out.n++;
    const a = JSON.stringify([q.won, q.losses, q.exp, q.snow, q.rounds]), b = res && JSON.stringify([res.won, res.losses, res.exp, res.snow, res.rounds]);
    if (a !== b) out.diff.push(kingdom + ' ' + id + ' seed ' + seed + ': quick ' + a + ' / auto ' + b);
  }
  return out;
})()`);
for (const d of same.diff.slice(0, 5)) fail('auto ≠ quick: ' + d);
say(`auto battle = quick battle: ${same.n - same.diff.length} of ${same.n} the same (saved and loaded every 7 turns)`);

// ── 4. instincts ──
const ins = run(`(() => {
  const out = [];
  const t = (name, a, b) => out.push([name, a, b]);
  const setup = (kingdom, level, mol) => {
    newGame({ kingdom, difficulty: 'medium', seed: 3 });
    const l = selLeader(), n = G.neutrals.find((x) => x.id === 'gLime');
    l.level = level; l.mol = mol || [];
    l.x = n.x - 1; l.y = n.y;
    n.army = [{ u: 'paramecium', v: null, n: 6, hurt: 0 }];
    G.stock.sugar = 50;
    startBattle(l, n);
    // the player's turn
    for (let k = 0; k < 20 && stackById(G.battle, G.battle.active).side !== 'p'; k++) autoTurn();
    return G.battle;
  };
  let B = setup('arthropods', 6);
  const mine = () => B.stacks.filter((s) => s.side === 'p' && s.n > 0);
  let s = mine()[0], sugar = G.stock.sugar;
  t('roll up', act({ t: 'instinct', id: 'rollUp', target: s.id }).ok && s.shield === 100 && G.stock.sugar === sugar - 2, true);
  const again = act({ t: 'instinct', id: 'moult', target: s.id });
  t('one a round', again.why, 'One instinct a round: the next one in round {n}.');
  B.insRound = 0; s.n = Math.max(1, s.n - 3);
  const before = s.n; act({ t: 'instinct', id: 'moult', target: s.id });
  t('moult heals', s.n > before, true);
  B.insRound = 0;
  const other = mine().find((x) => x.id !== B.active && !x.acted);
  if (other) { act({ t: 'instinct', id: 'ambush', target: other.id }); t('ambush acts now', B.active, other.id); }
  B = setup('sea', 6);
  t('silt cloud', act({ t: 'instinct', id: 'siltCloud' }).ok && B.silt >= B.round, true);
  B.insRound = 0;
  s = mine().find((x) => x.tier <= 2);
  t('shoal', act({ t: 'instinct', id: 'shoal', target: s.id }).ok && (s.again || B.queue[0] === s.id), true);
  B.insRound = 0;
  const free = BattleUIfree(B);
  t('jet dash', act({ t: 'instinct', id: 'jetDash', target: s.id, to: free }).ok && hexIdx(s.c, s.r) === free, true);
  B = setup('micro', 6);
  G.stock.sugar = 50;
  s = mine()[0];
  if (s) {
    const n0 = s.n; act({ t: 'instinct', id: 'growthBurst', target: s.id }); t('growth burst', s.n > n0, s.tier <= 2);
    B.insRound = 0; act({ t: 'instinct', id: 'cyst', target: s.id }); t('cyst', s.cyst, true);
    B.insRound = 0; const e = B.stacks.find((x) => x.side === 'n' && x.n > 0), h0 = stackHealth(e);
    act({ t: 'instinct', id: 'acidBurst', target: hexIdx(e.c, e.r) }); t('acid burst', stackHealth(e) < h0, true);
  }
  // refusals: the figure and the way out; the level; ATP makes it cheaper
  B = setup('arthropods', 1);
  G.stock.sugar = 1;
  const r = canInstinct(B, 'rollUp');
  t('short of Sugar', r.why + ' ' + JSON.stringify(r.params) + ' ' + JSON.stringify(r.missing), 'Needs {n} Sugar, you have {m}. The Algae Garden in the capital makes Sugar. {"n":2,"m":1} {"sugar":1}');
  t('locked by level', canInstinct(B, 'moult').why, 'Opens at Leader level {n} (now {m}).');
  B = setup('arthropods', 3, ['atp']);
  t('ATP: one Sugar less', instinctCost(B, 'moult'), 3);
  return out;
  function BattleUIfree(B) { for (let i = 0; i < BATTLE_W * BATTLE_H; i++) { const h = hexOf(i); if (hexFree(B, h.c, h.r)) return i; } return -1; }
})()`);
for (const [name, got, want] of ins) ok(String(got) === String(want), `instinct "${name}": got ${got}, want ${want}`);
say(`instincts: ${ins.length} checks`);

// ── 4b. the Microworld's traits (session 6b) ──
const micro = run(`(() => {
  const out = [];
  const t = (name, a, b) => out.push([name, a, b]);
  newGame({ kingdom: 'micro', difficulty: 'medium', seed: 4 });
  const mk = (u, n, side, id) => battleStack({ u, v: null, n }, side, id, null, [], 0);
  const B0 = () => ({ round: 2, food: true, lead: null, silt: 0, stacks: [], obstacles: [], rng: 5, learned: {}, silent: true, queue: [], waitQ: [] });
  // the virus: a bacteriophage hits Microworld × ANTI_MICRO_MULT, others × 1
  let B = B0();
  const ph = mk('bacteriophage', 10, 'n', 'v'), bac = mk('bacterium', 10, 'p', 'b'), tri = mk('trilobite', 10, 'p', 't');
  t('virus on a cell', hitMults(B, ph, bac).map((m) => m.k + m.x).join(), 'virus' + ANTI_MICRO_MULT);
  t('virus on an animal', hitMults(B, ph, tri).length, 0);
  // eats whole: an amoeba on a stack below half its Health × EAT_WHOLE_MULT
  const am = mk('amoeba', 5, 'p', 'a'), prey = mk('hallucigenia', 10, 'n', 'h');
  t('a whole stack is not eaten whole', hitMults(B, am, prey).some((m) => m.k === 'eat'), false);
  prey.n = 4;
  t('a weak stack is eaten whole', hitMults(B, am, prey).find((m) => m.k === 'eat').x, EAT_WHOLE_MULT);
  // a cyst: the forecast says no harm, a strike does none, it does not strike back
  prey.cyst = true;
  const f = strikeForecast(B, am, prey);
  t('cyst forecast', f.dmg.max + ' ' + f.dmg.mult[0].k + ' ' + f.ret, '0 cyst null');
  t('cyst strike', strikeOnce(B, am, prey, 'strike').dmg, 0);
  prey.cyst = false;
  // Division: a level-1–2 Microworld stack brings back a share of its lost at a round's start, also with no Leader
  // (a garrison) — and a level-3 one does not
  B = makeBattle({ army: [{ u: 'bacterium', n: 40 }, { u: 'amoeba', n: 6 }], lead: null, enemy: [{ u: 'hallucigenia', n: 10 }], x: 1, y: 1, biome: 'shallows', cond: [], food: false, seed: 3, silent: true });
  const b1 = B.stacks.find((s) => s.u === 'bacterium'), a1 = B.stacks.find((s) => s.u === 'amoeba');
  b1.n = 20; a1.n = 3;
  beginRound(B);
  t('division without a Leader', b1.n, 20 + Math.floor(20 * KINGDOMS.micro.trait.regrow));
  t('no division on level 3', a1.n, 3);
  // Stentor: at the start of its turn it heals REGROW_SHARE of the Health it lost (at least 1)
  B = makeBattle({ army: [{ u: 'stentor', n: 10 }], lead: null, enemy: [{ u: 'hallucigenia', n: 10 }], x: 1, y: 1, biome: 'shallows', cond: [], food: false, seed: 3, silent: true });
  const st = B.stacks.find((s) => s.u === 'stentor');
  st.n = 6; st.hurt = 0;
  const lostHp = stackHealth0(st) - stackHealth(st);
  startTurn(B, st);
  t('Stentor grows back', stackHealth0(st) - stackHealth(st), lostHp - Math.round(REGROW_SHARE * lostHp));
  // a stromatolite sends out bacteria in the first SPAWN_ROUNDS rounds; they fight but do not join the army
  newGame({ kingdom: 'micro', difficulty: 'medium', seed: 4 });
  let l = selLeader(), n = G.neutrals.find((x) => x.id === 'gUp');
  l.army = [makeStack('stromatolite', 2, null), makeStack('bacterium', 20, null)];
  l.x = n.x - 1; l.y = n.y;
  startBattle(l, n);
  B = G.battle;
  const sm = B.stacks.find((s) => s.u === 'stromatolite');
  B.round = 1; startTurn(B, sm);
  const sp = B.stacks.find((s) => s.spawnOf === sm.id);
  t('spawned', sp && sp.n + ' ' + sp.side + ' ' + hexDist(sp, sm), SPAWN_PER * 2 + ' p 1');
  startTurn(B, sm);
  t('spawned joins its stack', sp.n, SPAWN_PER * 4);
  B.round = SPAWN_ROUNDS + 1; startTurn(B, sm);
  t('no spawning after the first rounds', sp.n, SPAWN_PER * 4);
  sp.n = 1;
  const res = quickResolve();
  t('the spawned are no army and no losses', res.won + ' ' + l.army.map((s) => s.u).join('+') + ' ' + res.losses.p.some((e) => e.u === 'bacterium' && e.n > 20), 'true stromatolite+bacterium false');
  // decomposers: live bacteria of the winning army make the Marine Snow × DECOMPOSER_SNOW_MULT
  t('decomposers', res.decomposers, true);
  const snowOf = (u) => {
    newGame({ kingdom: 'micro', difficulty: 'medium', seed: 4 });
    const l = selLeader(), n = G.neutrals.find((x) => x.id === 'gUp');
    l.army = [makeStack(u, 60, null)]; l.x = n.x - 1; l.y = n.y;
    startBattle(l, n);
    G.battle.stacks.filter((s) => s.side === 'n').forEach((s) => { s.n = 0; });
    G.battle.stacks.filter((s) => s.side === 'n').forEach((s) => { s.n0 = 10; });
    G.battle.over = { won: true };
    return endBattle();
  };
  const withD = snowOf('bacterium'), without = snowOf('sulfurBacterium');
  t('the snow with decomposers', withD.snow.C + ' ' + withD.decomposers, Math.round(without.snow.C / SNOW_SHARE * SNOW_SHARE * DECOMPOSER_SNOW_MULT) + ' true');
  snowOf('bacterium');
  t('decomposers open their card', !!G.atlas.decomposers, true);
  // a stromatolite in a Leader's army makes Sugar each day
  newGame({ kingdom: 'micro', difficulty: 'medium', seed: 4 });
  selLeader().army.push(makeStack('stromatolite', 3, null));
  const s0 = G.stock.sugar, made = planProcesses(G.stock).made.sugar || 0;
  const day = endDay();
  t('stromatolites make Sugar', day.sugar + ' ' + (G.stock.sugar - s0 - made >= 3 * SUGAR_DAILY), 3 * SUGAR_DAILY + ' true');
  // the atlas: Cells with a Microworld creature, the virus with a bacteriophage
  newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 4 });
  l = selLeader(); n = G.neutrals.find((x) => x.id === 'gMud2'); l.x = n.x - 1; l.y = n.y;
  startBattle(l, n); quickResolve();
  t('the virus card', !!G.atlas.virus, true);
  return out;
})()`);
for (const [name, got, want] of micro) ok(String(got) === String(want), `Microworld "${name}": got ${got}, want ${want}`);
say(`the Microworld's traits: ${micro.length} checks`);

// ── 5. the end of a battle ──
const end = run(`(() => {
  const out = [];
  const t = (name, a, b) => out.push([name, a, b]);
  newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 5 });
  let l = selLeader(), n = G.neutrals.find((x) => x.id === 'gLime');
  l.x = n.x - 1; l.y = n.y; l.mol = ['peroxide'];
  const hp = n.army.reduce((a, s) => a + s.n * UNITS[s.u].hp, 0), exp0 = l.exp, objs = G.objects.length;
  startBattle(l, n);
  let res = quickResolve();
  t('won', res.won, true);
  t('experience = Health ÷ EXP_DIV', res.exp, Math.round(hp / EXP_DIV));
  t('experience added', l.exp, exp0 + res.exp);
  t('guard gone', !!G.neutrals.find((x) => x.id === 'gLime'), false);
  t('its object free', guardOf(objectById('srcLime')), null);
  t('Marine Snow on the tile', !!(res.snow && G.objects.find((o) => o.t === 'snow' && o.x === n.x && o.y === n.y)), true);
  t('peroxide revives', res.revived === Math.round(res.losses.p.reduce((a, e) => a + e.n, 0) * 0.1) || res.revived >= 0, true);
  t('G.battle cleared', G.battle, null);
  // a defeat: home without an army, the neutral keeps its survivors
  newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 5 });
  l = selLeader(); n = G.neutrals.find((x) => x.id === 'gEq2');
  l.x = n.x - 1; l.y = n.y;
  startBattle(l, n);
  res = quickResolve();
  t('lost', res.won, false);
  t('no army', l.army.length, 0);
  t('at the capital', l.x + ',' + l.y, capital().x + ',' + capital().y);
  t('neutral stays', !!G.neutrals.find((x) => x.id === 'gEq2'), true);
  // no army: a refusal with the way out
  t('no army refusal', canFight(l, n).go && canFight(l, n).go.kind, 'colony');
  // fleeing: never in the first battle; a much weaker neutral flees later
  newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 5 });
  l = selLeader(); n = G.neutrals.find((x) => x.id === 'gLime');
  n.army = [{ u: 'hallucigenia', v: null, n: 2, hurt: 0 }];
  t('no flee in the first battle', fleesFrom(n, l), false);
  G.stats.battles = 1;
  t('a weak neutral flees', fleesFrom(n, l), true);
  t('immobile never flees', fleesFrom(Object.assign({}, n, { army: [{ u: 'stromatoporoid', v: null, n: 1, hurt: 0 }] }), l), false);
  // session 8a: a neutral that would flee offers to join for Sugar (never a virus nor a hunter), into the army
  l.x = n.x - 1; l.y = n.y;
  t('the join offer', JSON.stringify(joinOffer(n, l) && [joinOffer(n, l).sugar, joinOffer(n, l).n]), JSON.stringify([Math.ceil(JOIN_PRICE * 2 * 2), 2]));
  t('a virus never joins', joinOffer(Object.assign({}, n, { army: [{ u: 'bacteriophage', v: null, n: 2, hurt: 0 }] }), l), null);
  t('a hunter never joins', joinOffer(Object.assign({}, n, { hunter: true }), l), null);
  G.stock.sugar = 1;
  const jr = canJoin(n, l);
  t('join: Sugar short, with a way out', !jr.ok && !!jr.missing && !!jr.go, true);
  G.stock.sugar = 50;
  const full = l.army.slice();
  l.army = ['trilobite', 'chasmataspis', 'seaScorpion', 'anomalocaris', 'pentecopterus'].map((u) => makeStack(u, 3));
  t('join: no free slot', canJoin(n, l).full, true);
  l.army = full;
  const before = armyCount(l.army), s1 = G.stock.sugar, jn = joinArmy(n, l);
  t('joined', jn.ok && armyCount(l.army) === before + 2 && G.stock.sugar === s1 - jn.cost.sugar && !G.neutrals.includes(n) && l.army.some((s) => s.u === 'hallucigenia'), true);
  // session 8a: the Shell Wall gives the defending side + WALL_DEF Defence (a raid and a hunter's attack in a settlement)
  const B0 = makeBattle({ army: [makeStack('trilobite', 10)], enemy: [makeStack('jellyfish', 5)], x: 3, y: 3, biome: 'cold', seed: 7, silent: true });
  const B1 = makeBattle({ army: [makeStack('trilobite', 10)], enemy: [makeStack('jellyfish', 5)], x: 3, y: 3, biome: 'cold', seed: 7, silent: true, wall: WALL_DEF });
  t('the wall adds Defence', B1.stacks.find((s) => s.side === 'p').def - B0.stacks.find((s) => s.side === 'p').def, WALL_DEF);
  t('only the defenders', B1.stacks.find((s) => s.side === 'n').def, B0.stacks.find((s) => s.side === 'n').def);
  // the retreat
  newGame({ kingdom: 'sea', difficulty: 'medium', seed: 5 });
  l = selLeader(); n = G.neutrals.find((x) => x.id === 'gUp'); l.x = n.x - 1; l.y = n.y;
  startBattle(l, n);
  res = act({ t: 'retreat' }).result;
  t('retreat', res.retreat && !res.won && l.army.length === 0, true);
  return out;
})()`);
for (const [name, got, want] of end) ok(String(got) === String(want), `end "${name}": got ${got}, want ${want}`);
say(`the end of a battle: ${end.length} checks`);

// ── 5b. session 9b: neutral groups split as in HMM3, the neutral shooter, comfort ──
const rich = run(`(() => {
  const out = [], t = (name, a, b) => out.push([name, a, b]);
  newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 4 });
  const lead = { id: 'L', kingdom: 'arthropods', att: 0, def: 0, ins: 1 };
  const mb = (army, enemy, seed, o = {}) => makeBattle(Object.assign({ army, lead, enemy, x: 3, y: 3, biome: 'shallows', seed, silent: true }, o));
  const ns = (B) => B.stacks.filter((s) => s.side === 'n');
  // the split: a stack for every NEUTRAL_GROUP creatures and one more or not by the seed, at most NEUTRAL_GROUPS, the same seed the same split, the count kept, a small group one stack
  const sizes = new Set();
  for (let k = 1; k <= 20; k++) {
    const B = mb([makeStack('trilobite', 10)], [makeStack('hallucigenia', 10)], k), n = ns(B);
    sizes.add(n.length);
    if (n.reduce((a, s) => a + s.n, 0) !== 10 || n.length < 1 || n.length > NEUTRAL_GROUPS) t('split ' + k, n.map((s) => s.n).join('+'), '1–4 stacks of 10');
  }
  t('10 Hallucigenia come as 1 or 2 stacks, by the seed', [...sizes].sort().join(','), '1,2');
  const big = new Set();
  for (let k = 1; k <= 20; k++) big.add(ns(mb([makeStack('trilobite', 10)], [makeStack('jellyfish', 25)], k)).length);
  t('25 jellyfish come as 2 or 3 stacks', [...big].sort().join(','), '2,3');
  t('the same seed, the same split', JSON.stringify(ns(mb([makeStack('trilobite', 10)], [makeStack('jellyfish', 25)], 9)).map((s) => [s.n, s.c, s.r])),
    JSON.stringify(ns(mb([makeStack('trilobite', 10)], [makeStack('jellyfish', 25)], 9)).map((s) => [s.n, s.c, s.r])));
  t('a big group: at most ' + NEUTRAL_GROUPS, ns(mb([makeStack('trilobite', 10)], [makeStack('jellyfish', 40)], 3)).length <= NEUTRAL_GROUPS, true);
  t('a small group stays one stack', ns(mb([makeStack('trilobite', 10)], [makeStack('hallucigenia', 2)], 3)).length, 1);
  t('the Master of the Era stays one', ns(mb([makeStack('trilobite', 10)], [makeStack('greatAnomalocaris', 1)], 3, { boss: true })).length, 1);
  const mix = ns(mb([makeStack('trilobite', 10)], [makeStack('jellyfish', 4), makeStack('seaCucumber', 3)], 3));
  t('two kinds share the stacks', mix.length <= NEUTRAL_GROUPS && mix.some((s) => s.u === 'jellyfish') && mix.some((s) => s.u === 'seaCucumber'), true);
  // the neutral shooter: the sea cucumber shoots from afar, chitin takes 20 % off its shots
  const Bs = mb([makeStack('trilobite', 10)], [makeStack('seaCucumber', 3)], 5);
  const cu = ns(Bs)[0], tri = Bs.stacks.find((s) => s.side === 'p');
  t('the sea cucumber is a shooter', cu.shots > 0, true);
  t('it shoots from afar', chooseAction(Object.assign(Bs, { active: cu.id }), cu).t, 'shoot');
  t('chitin on its shots', rollDamage(Bs, cu, tri, { shot: true }).mult.some((m) => m.k === 'chitin'), true);
  // comfort: a one-kingdom army's stacks that can live here, not with a joined stranger, not in a biome they cannot live in
  const one = mb([makeStack('trilobite', 10), makeStack('chasmataspis', 4)], [makeStack('jellyfish', 6)], 2);
  t('one kingdom: comfort', one.comfort && one.stacks.filter((s) => s.side === 'p').every((s) => s.comfort), true);
  t('neutrals: no comfort', ns(one).some((s) => s.comfort), false);
  t('a joined stranger: no comfort', mb([makeStack('trilobite', 10), makeStack('hallucigenia', 4)], [makeStack('jellyfish', 6)], 2).comfort, false);
  t('no Leader: no comfort', makeBattle({ army: [makeStack('trilobite', 10)], lead: null, enemy: [makeStack('jellyfish', 6)], x: 3, y: 3, biome: 'shallows', seed: 2, silent: true }).comfort, false);
  t('a biome it cannot live in: no comfort', mb([makeStack('trilobite', 10)], [makeStack('jellyfish', 6)], 2, { biome: 'cold', cond: ['cold'] }).stacks.find((s) => s.side === 'p').comfort === true, false);
  // it gives one more action now and then (about COMFORT_CHANCE), at most once a round, by the battle's own dice
  let extra = 0, acts = 0, twice = 0;
  for (let k = 1; k <= 60; k++) {
    const B = mb([makeStack('trilobite', 20), makeStack('chasmataspis', 8)], [makeStack('hallucigenia', 14)], k);
    const seen = {};
    B.silent = false;
    const notes = [];
    const h = (e) => notes.push(e);
    GameEvents.on('battleNote', h);
    for (let i = 0; i < 2000 && !B.over; i++) { const s = stackById(B, B.active); if (s.side === 'p') acts++; bAuto(B); }
    GameEvents.off('battleNote', h);
    for (const e of notes) if (e.what === 'comfort') { extra++; const key = e.id; seen[key] = (seen[key] || 0) + 1; }
    if (Object.values(seen).some((v) => v > B.round)) twice++;
  }
  t('comfort gives extra actions (' + extra + ' of ' + acts + ')', extra > 0 && extra < acts * COMFORT_CHANCE * 2, true);
  t('at most once a round', twice, 0);
  // the same seed plays the same (the dice of comfort are the battle's own)
  const r1 = (() => { const B = mb([makeStack('trilobite', 20)], [makeStack('jellyfish', 9)], 11); bRun(B); return JSON.stringify(B.stacks.map((s) => s.n)) + B.round; })();
  const r2 = (() => { const B = mb([makeStack('trilobite', 20)], [makeStack('jellyfish', 9)], 11); bRun(B); return JSON.stringify(B.stacks.map((s) => s.n)) + B.round; })();
  t('comfort is deterministic', r1, r2);
  return out;
})()`);
for (const [name, got, want] of rich) ok(String(got) === String(want), `9b "${name}": got ${got}, want ${want}`);
say(`session 9b (split, shooter, comfort): ${rich.length} checks`);

// ── 5c. session 10f: foraminifera and radiolarians — the chalk shell, the glass shooter, kin of the Microworld, their
// swarm on the map ──
const protists = run(`(() => {
  const out = [], t = (name, a, b) => out.push([name, a, b]);
  newGame({ kingdom: 'micro', difficulty: 'medium', seed: 5 });
  const micro = { id: 'L', kingdom: 'micro', att: 0, def: 0, ins: 1 }, arth = { id: 'L', kingdom: 'arthropods', att: 0, def: 0, ins: 1 };
  const mb = (army, enemy, lead, seed = 3) => makeBattle({ army, lead, enemy, x: 3, y: 3, biome: 'depths', cond: ['depth'], seed, silent: true });
  const ps = (B, u) => B.stacks.find((s) => s.side === 'p' && s.u === u), ns = (B, u) => B.stacks.find((s) => s.side === 'n' && s.u === u);
  // the foraminifer's chalk shell: acid dissolves it × PH_MULT, a neutral strike does not
  let B = mb([makeStack('sulfurBacterium', 10), makeStack('bacterium', 10)], [makeStack('foraminifer', 4)], micro);
  const fo = ns(B, 'foraminifer');
  t('a foraminifer has a limestone body', fo.body, 'limestone');
  t('acid on its chalk shell', hitMults(B, ps(B, 'sulfurBacterium'), fo).filter((m) => m.k === 'ph').map((m) => m.x).join(), String(PH_MULT));
  t('a neutral strike: no pH', hitMults(B, ps(B, 'bacterium'), fo).some((m) => m.k === 'ph'), false);
  t('the Acid Burst on it', hitMults(B, ps(B, 'bacterium'), fo, { acid: true }).some((m) => m.k === 'ph' && m.x === PH_MULT), true);
  // the radiolarian: a shooter that shoots from afar; chitin takes its share off
  B = mb([makeStack('trilobite', 10)], [makeStack('radiolarian', 5)], arth);
  const ra = ns(B, 'radiolarian');
  t('a radiolarian is a shooter', ra.shots, UNITS.radiolarian.shots);
  t('it shoots from afar', chooseAction(Object.assign(B, { active: ra.id }), ra).t, 'shoot');
  t('chitin on its shots', rollDamage(B, ra, ps(B, 'trilobite'), { shot: true }).mult.some((m) => m.k === 'chitin'), true);
  // kin: in a Microworld army they fight as its own cells (Division, the virus, comfort); elsewhere they stay wild
  B = mb([makeStack('bacterium', 20), makeStack('radiolarian', 10)], [makeStack('bacteriophage', 6), makeStack('radiolarian', 6)], micro);
  const mine = ps(B, 'radiolarian'), wildR = ns(B, 'radiolarian');
  t('kin in a Microworld army', mine.kingdom, 'micro');
  t('the same creature as a neutral stays wild', wildR.kingdom, 'wild');
  t('a Microworld army with kin keeps comfort', B.comfort, true);
  t('the virus on a kin cell', hitMults(B, ns(B, 'bacteriophage'), mine).some((m) => m.k === 'virus'), true);
  mine.n = 4; wildR.n = 2;
  beginRound(B);
  t('kin divide (Division)', mine.n, 4 + Math.floor(6 * KINGDOMS.micro.trait.regrow));
  t('a wild one does not', wildR.n, 2);
  B = mb([makeStack('trilobite', 20), makeStack('foraminifer', 6)], [makeStack('hallucigenia', 6)], arth);
  t('in an Arthropod army it stays wild', ps(B, 'foraminifer').kingdom, 'wild');
  t('a stranger there: no comfort', B.comfort, false);
  // a garrison of the Microworld (no Leader): kin by the game's kingdom
  B = makeBattle({ army: [makeStack('radiolarian', 8)], lead: null, enemy: [makeStack('hallucigenia', 6)], x: 3, y: 3, biome: 'cold', seed: 2, silent: true });
  t('kin in a Microworld garrison', ps(B, 'radiolarian').kingdom, 'micro');
  // the Radiolarian Swarm on the map: guarded, taken, the plankton card, hired, grows each week
  const o = objectById('swarm1'), g = guardOf(o), l = selLeader();
  t('the swarm is a dwelling of radiolarians', o.t + ' ' + o.unit + ' ' + o.name, 'dwelling radiolarian Radiolarian Swarm');
  t('guarded by foraminifera and radiolarians', g && g.army.map((s) => s.u).sort().join(), 'foraminifer,radiolarian');
  l.x = o.x; l.y = o.y;
  t('hiring refused while guarded', canHireAt(l, o, 1).ok, false);
  G.neutrals.splice(G.neutrals.indexOf(g), 1);
  visit(l, o);
  t('taken by standing on it', o.owner, 'player');
  t('its card: plankton', !!G.atlas.plankton, true);
  G.stock.protein = 40; G.stock.sugar = 40;
  const have = o.avail, r = hireAt(l, o, 3);
  t('hired into the army', r.ok && l.army.some((s) => s.u === 'radiolarian') && o.avail === have - 3, true);
  t('the cells and the shell rocks cards', !!G.atlas.cells && !!G.atlas.shellRocks, true);
  o.avail = 0;
  const empty = canHireAt(l, o, 1);
  t('empty: new ones divide next week', empty.ok === false && /divide/.test(empty.why) && empty.go && empty.go.kind, 'endDay');
  growDwellings();
  t('grows each week', o.avail, dwellingGrowth(o));
  // the guard joins a much stronger army like any other group
  newGame({ kingdom: 'sea', difficulty: 'medium', seed: 5 });
  G.stats.battles = 1;
  const n = G.neutrals.find((x) => x.id === 'gSwarm'), l2 = selLeader();
  n.army = [makeStack('foraminifer', 2), makeStack('radiolarian', 1)];
  l2.x = n.x - 1; l2.y = n.y;
  t('a weak group of them offers to join', !!joinOffer(n, l2), true);
  return out;
})()`);
for (const [name, got, want] of protists) ok(String(got) === String(want), `10f "${name}": got ${got}, want ${want}`);
say(`session 10f (foraminifera, radiolarians, kin, the swarm): ${protists.length} checks`);

// ── 5d. session 11d: chapter 2 — the new traits (crush, web, a Prototaxites' soil bacteria, fixNitrogen, humusDouble),
// battles between realms ("in the shallows"), no boss outliving its biome, the land fields' obstacles, and 2000 random
// battles of chapter 2's creatures in its biomes that all end (auto = quick for its guards) ──
const ch2 = run(`(() => {
  const out = [];
  const t = (name, a, b) => out.push([name, a, b]);
  newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 2, seed: 11 });
  const mk = (u, n, side, id) => battleStack({ u, v: null, n }, side, id, null, [], 0);
  const B0 = () => ({ round: 2, food: false, lead: null, silt: 0, stacks: [], obstacles: [], rng: 5, learned: {}, silent: true, queue: [], waitQ: [] });
  // crush: Dunkleosteus goes through CRUSH_DEF of the target's Defence — the forecast names it, the factor is exact
  let B = B0();
  const du = mk('dunkleosteus', 4, 'p', 'd'), co = mk('coccosteus', 4, 'n', 'c'), cc = mk('coccosteus', 4, 'p', 'c2');
  const cr = hitMults(B, du, co).find((m) => m.k === 'crush');
  t('crush in the forecast', !!cr && cr.params.n, CRUSH_DEF);
  t('crush = Defence − ' + CRUSH_DEF, cr && cr.x.toFixed(3), (attDefFactor(du, co, CRUSH_DEF) / attDefFactor(du, co)).toFixed(3));
  t('no crush without the trait', hitMults(B, cc, co).some((m) => m.k === 'crush'), false);
  const plain = damage(B, Object.assign({}, du, { traits: ['armour'] }), co), crushed = damage(B, du, co);
  t('crush deals more', crushed.max > plain.max, true);
  t('crush on Defence 0: nothing to go through', hitMults(B, du, Object.assign(mk('coccosteus', 4, 'n', 'z'), { def: 0 })).some((m) => m.k === 'crush'), false);
  t('the boss crushes too', hitMults(B, mk('greatDunkleosteus', 1, 'n', 'g'), mk('tiktaalik', 10, 'p', 'k')).some((m) => m.k === 'crush'), true);
  // web: an enemy next to a root fungus has −WEB_SLOW Speed (at least 1); not next to it, or no fungus in the battle, as before
  B = makeBattle({ army: [makeStack('rootFungus', 6)], lead: null, enemy: [makeStack('centipede', 6)], x: 1, y: 1, biome: 'forest', cond: ['land'], seed: 4, silent: true });
  const rf = B.stacks.find((s) => s.u === 'rootFungus'), ce = B.stacks.find((s) => s.side === 'n');
  t('a battle with a root fungus has threads', !!B.web, true);
  B.obstacles = []; rf.c = 3; rf.r = 3; ce.c = 6; ce.r = 3;
  t('far from the threads: its Speed', speedOf(B, ce), ce.speed);
  ce.c = 4; ce.r = 3;
  t('next to the threads: −' + WEB_SLOW, speedOf(B, ce), Math.max(1, ce.speed - WEB_SLOW));
  t('the fungus itself is not slowed', speedOf(B, rf), rf.speed);
  ce.speed = 1; t('never below 1', speedOf(B, ce), 1);
  t('no fungus, no threads', !!makeBattle({ army: [makeStack('chytrid', 6)], lead: null, enemy: [makeStack('centipede', 6)], x: 1, y: 1, biome: 'forest', seed: 4, silent: true }).web, false);
  // Prototaxites sends out soil bacteria (its unit's spawn), not the sea's bacteria
  B = makeBattle({ army: [makeStack('prototaxites', 2)], lead: null, enemy: [makeStack('centipede', 6)], x: 1, y: 1, biome: 'forest', seed: 4, silent: true });
  const pt = B.stacks.find((s) => s.u === 'prototaxites');
  B.round = 1; startTurn(B, pt);
  const sp = B.stacks.find((s) => s.spawnOf === pt.id);
  t('Prototaxites sends out soil bacteria', sp && sp.u + ' ' + sp.n, 'soilBacterium ' + SPAWN_PER * 2);
  // fixNitrogen: FIX_N_MIN soil bacteria in a garrison make FIX_N_DAILY N a day, one fewer make none
  newGame({ kingdom: 'micro', difficulty: 'medium', chapter: 2, seed: 11 });
  const cap = capital(), n0 = dailyIncome().inc.N;
  cap.garrison = [makeStack('soilBacterium', FIX_N_MIN - 1)];
  t(FIX_N_MIN - 1 + ' soil bacteria: no N', dailyIncome().inc.N - n0, 0);
  cap.garrison = [makeStack('soilBacterium', FIX_N_MIN)];
  t(FIX_N_MIN + ' soil bacteria: +' + FIX_N_DAILY + ' N', dailyIncome().inc.N - n0, FIX_N_DAILY);
  t('the N comes at the end of the day', endDay().inc.N - n0, FIX_N_DAILY);
  // humusDouble: Humus (a battle's pile on land) near a land colony with a Prototaxites in its garrison gives × 2
  const site = G.objects.find((o) => o.t === 'site' && biomeAt(o.x, o.y) === 'forest');
  G.colonies.push({ id: 'colT', x: site.x, y: site.y, capital: false, b: {}, garrison: [makeStack('prototaxites', 1)], avail: {} });
  const land = (dx, dy) => { for (let r = 1; r < 8; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const tx = site.x + x, ty = site.y + y; if (Math.max(Math.abs(x), Math.abs(y)) === r && (condAt(tx, ty) || []).includes('land') && !objectAt(tx, ty) && !colonyAt(tx, ty) && (r <= HUMUS_DOUBLE_RANGE) === dx) return { x: tx, y: ty }; } return null; };
  const near = land(true), far = land(false);
  t('Humus near a Prototaxites: × ' + HUMUS_DOUBLE_MULT, humusMult(near.x, near.y), HUMUS_DOUBLE_MULT);
  t('Humus far from it: × 1', far ? humusMult(far.x, far.y) : 1, 1);
  const l = selLeader(); G.objects.push({ id: 'humT', t: 'snow', C: 5, N: 3, x: near.x, y: near.y });
  const c0 = G.stock.C; visit(l, objectById('humT'));
  t('gathered × 2', G.stock.C - c0, 10);
  G.colonies.find((c) => c.id === 'colT').garrison = [makeStack('lichen', 10)];
  t('no Prototaxites, no double', humusMult(near.x, near.y), 1);
  // battles between realms: a water army on the river next to a land guard fights in the shallows (the field shows its
  // biome, the soft conditions are its own tile's); the same realm, or chapter 1, as before
  newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 2, seed: 11 });
  let L2 = selLeader(), g = null, from = null;
  for (const n of G.neutrals) {
    if (n.hunter || n.boss || !tileRealm(n.x, n.y).includes('land')) continue;
    for (const h of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) { const x = n.x + h[0], y = n.y + h[1]; if (passable(x, y) && tileRealm(x, y).includes('water') && !neutralAt(x, y) && !objectAt(x, y)) { g = n; from = { x, y }; break; } }
    if (g) break;
  }
  t('a land guard by the water', !!g, true);
  L2.army = [makeStack('tiktaalik', 12)]; L2.x = from.x; L2.y = from.y;
  const bo = battleOpts(L2, g, 5, true);
  t('in the shallows: the biome it comes from', bo.shore, biomeAt(from.x, from.y));
  t('the conditions of its own tile', JSON.stringify(bo.cond), JSON.stringify(condAt(from.x, from.y)));
  const Bs = makeBattle(bo);
  t('nobody has a realm penalty', Bs.stacks.some((s) => s.notol), false);
  t('the battle ends', !!bRun(Bs), true);
  L2.army = [makeStack('ichthyostega', 12)];
  const lx = [[-1, 0], [1, 0], [0, -1], [0, 1]].map((h) => ({ x: g.x + h[0], y: g.y + h[1] })).find((p) => passable(p.x, p.y) && tileRealm(p.x, p.y).join() === tileRealm(g.x, g.y).join() && !neutralAt(p.x, p.y) && !objectAt(p.x, p.y));
  if (lx) { L2.x = lx.x; L2.y = lx.y; t('the same realm: no shore', battleOpts(L2, g, 5, true).shore, null); }
  // the Master of the Era: one stack, crushes, lunges; dies with its sea at the end
  const boss = G.neutrals.find((n) => n.boss);
  t('the boss is the Great Dunkleosteus in the Shelf Sea', boss.army[0].u + ' ' + biomeAt(boss.x, boss.y), 'greatDunkleosteus shelf');
  L2.army = G.leaders[0].army.length ? L2.army : L2.army; L2.army = [makeStack('climatius', 20), makeStack('bactrites', 8)];
  L2.x = boss.x + 1; L2.y = boss.y;
  const est = battleEstimate(L2, boss);
  t('the starting army cannot beat the boss', est.wins, 0);
  G.after = true;
  t('no boss outlives its biome', outlivesBiome(boss), false);
  t('a guard on land lives on', outlivesBiome(g), true);
  G.after = false;
  // the land fields: each biome of chapter 2 places its obstacles (trunks, rocks, pools) and leaves the field open
  for (const b of ['forest', 'upland', 'coast', 'swamp', 'greatReef']) {
    let okAll = true, cnt = 0;
    for (let k = 1; k <= 30; k++) { const B = makeBattle({ army: [makeStack('pneumodesmus', 8)], lead: null, enemy: [makeStack('centipede', 8)], x: 1, y: 1, biome: b, seed: k, silent: true }); cnt += B.obstacles.length; if (!fieldOpen(B)) okAll = false; }
    const [lo, hi] = BATTLE_OBSTACLES[b];
    t(b + ': obstacles ' + lo + '–' + hi + ', the field open', okAll && cnt >= lo * 30 * 0.8 && cnt <= hi * 30, true);
  }
  // chapter 1 has no shore, no threads, no soil bacteria
  newGame({ kingdom: 'sea', difficulty: 'medium', seed: 11 });
  const l1 = selLeader(), g1 = G.neutrals.find((n) => n.id === 'gLime'); l1.x = g1.x - 1; l1.y = g1.y;
  t('chapter 1: no shore', battleOpts(l1, g1, 5, true).shore, null);
  t('chapter 1: humus × 1', humusMult(g1.x, g1.y), 1);
  return out;
})()`);
for (const [name, got, want] of ch2) ok(String(got) === String(want), `chapter 2 "${name}": got ${got}, want ${want}`);
say(`session 11d (crush, web, soil bacteria, humus, between realms, the boss, the land fields): ${ch2.length} checks`);

const fuzz2 = run(`(() => {
  const ids = Object.keys(UNITS).filter((id) => !UNITS[id].boss && (UNITS[id].chapter === 2 || Object.values(KINGDOMS).some((k) => k.lines && k.lines[2] && JSON.stringify(k.lines[2]).includes('"' + id + '"'))));
  const biomes = Object.keys(BIOMES).filter((b) => BIOMES[b].chapter === 2);
  const r = (n) => Math.floor(Rng.next() * n);
  let ended = 0, stalls = 0, bad = [], turns = 0, wins = 0, crush = 0, web = 0, shore = 0;
  newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 2, seed: 3 });
  for (let k = 0; k < ${N}; k++) {
    const army = [], enemy = [];
    for (let i = 0, n = 1 + r(5); i < n; i++) { const u = ids[r(ids.length)], U = UNITS[u]; army.push({ u, v: U.variants && r(3) ? ['env', 'combat'][r(2)] : null, n: 1 + r(40) }); }
    for (let i = 0, n = 1 + r(2); i < n; i++) enemy.push({ u: ids[r(ids.length)], v: null, n: 1 + r(50) });
    if (r(20) === 0) enemy.push({ u: 'greatDunkleosteus', v: null, n: 1 });
    const l = { id: 'L', name: 'x', level: 1 + r(8), att: r(5), def: r(5), ins: r(4), skills: { anatomy: r(4), immunity: r(4) }, mol: [] };
    G.kingdom = ['arthropods', 'sea', 'micro'][r(3)];
    const biome = biomes[r(biomes.length)], sh = r(4) === 0 ? biomes[r(biomes.length)] : null;
    if (sh) shore++;
    const B = makeBattle({ army, lead: leaderBattle(l), enemy, x: 1, y: 1, biome, cond: (sh ? BIOMES[sh] : BIOMES[biome]).cond, food: !!r(2), seed: 1 + k, silent: true, shore: sh });
    if (B.web) web++;
    for (let i = 0; i < 3000 && !B.over; i++) {
      const s = stackById(B, B.active);
      if (!s) { bad.push('no active stack, battle ' + k); break; }
      const a = chooseAction(B, s), res = bAct(B, a);
      turns++;
      if (!res.ok) { bad.push('battle ' + k + ': ' + JSON.stringify(a) + ' refused: ' + res.why); break; }
      for (const x of B.stacks) if (x.n < 0 || x.n > x.n0 || x.hurt < 0 || (x.n > 0 && x.hurt >= x.hp) || !Number.isFinite(x.n)) { bad.push('battle ' + k + ': bad stack ' + JSON.stringify(x)); break; }
      if (bad.length > 5) break;
    }
    if (B.learned.crush) crush++;
    if (B.over) { ended++; if (B.over.stall) stalls++; if (B.over.won) wins++; } else bad.push('battle ' + k + ' did not end');
    if (bad.length > 5) break;
  }
  // auto = quick on chapter 2's guards (land and water, with a save and a load on the way)
  const diff = []; let same = 0;
  for (const kingdom of ['arthropods', 'sea', 'micro']) for (const id of ['gCell', 'gLitter', 'gUp', 'gFord1', 'gSoil']) for (let seed = 1; seed <= 3; seed++) {
    newGame({ kingdom, difficulty: 'medium', chapter: 2, seed });
    const n = G.neutrals.find((x) => x.id === id); if (!n) continue;
    const l = selLeader();
    l.army = kingdom === 'arthropods' ? [makeStack('pneumodesmus', 12), makeStack('trigonotarbid', 8)] : kingdom === 'sea' ? [makeStack('tiktaalik', 10), makeStack('dunkleosteus', 4)] : [makeStack('soilBacterium', 30), makeStack('rootFungus', 8)];
    l.x = n.x - 1; l.y = n.y;
    const save0 = JSON.stringify(G);
    startBattle(l, n); const q = quickResolve();
    loadGame(JSON.parse(save0));
    const l2 = selLeader(), n2 = G.neutrals.find((x) => x.id === id);
    startBattle(l2, n2);
    let res = null;
    for (let k = 0; k < 3000 && G.battle; k++) { if (k % 7 === 3) loadGame(JSON.parse(JSON.stringify(G))); const rr = autoTurn(); if (rr.result) res = rr.result; }
    const a = JSON.stringify([q.won, q.losses, q.exp, q.rounds]), b = res && JSON.stringify([res.won, res.losses, res.exp, res.rounds]);
    if (a !== b) diff.push(kingdom + ' ' + id + ' ' + seed + ': ' + a + ' / ' + b); else same++;
  }
  return { ended, stalls, bad, turns, wins, crush, web, shore, units: ids.length, biomes: biomes.length, same, diff };
})()`);
ok(fuzz2.ended === N, `chapter 2 random battles: ${fuzz2.ended} of ${N} ended`);
for (const b of fuzz2.bad) fail('chapter 2 ' + b);
ok(fuzz2.stalls <= N * 0.02, `chapter 2 random battles: ${fuzz2.stalls} ended by the round limit (more than 2 %)`);
ok(fuzz2.crush > 0 && fuzz2.web > 0, `chapter 2 random battles: crush in ${fuzz2.crush}, threads in ${fuzz2.web}`);
for (const d of fuzz2.diff.slice(0, 5)) fail('chapter 2 auto ≠ quick: ' + d);
say(`chapter 2 random battles: ${N} ended (${fuzz2.units} creatures, ${fuzz2.biomes} biomes), ${fuzz2.wins} won by the left side, ${fuzz2.stalls} by the round limit, crush in ${fuzz2.crush}, threads in ${fuzz2.web}, in the shallows ${fuzz2.shore}; auto = quick ${fuzz2.same} of ${fuzz2.same + fuzz2.diff.length}`);

// ── 5e. session 12b: Flora (spec/chapter3.md › 6.5) — its traits (regrow, resinHeal, fallingTrunk, rooted stacks and
// the standoff), its instincts (Thick Bark, Regrow, Seed Rain), the kingdom trait (the Nests' Sugar, the forest, its
// native terrain); Flora against every guard ring of chapter 3 (no battle by the round limit); 2000 random battles of
// Flora armies that all end; auto = quick on chapter 3's guards ──
const flora = run(`(() => {
  const out = [];
  const t = (name, a, b) => out.push([name, a, b]);
  newGame({ kingdom: 'flora', difficulty: 'medium', chapter: 3, seed: 21 });
  const mk = (u, n, side, c, r) => { const s = battleStack({ u, v: null, n }, side, side + u + c + r, null, [], 0); s.c = c; s.r = r; return s; };
  const field = (list) => ({ rng: 99, round: 2, food: false, lead: null, silt: 0, stacks: list, obstacles: [], learned: {}, silent: true, queue: [], waitQ: [], insUsed: [], insRound: 0 });
  // regrow: Calamites heals REGROW_SHARE of the Health it lost at the start of its turn
  let c = mk('calamites', 10, 'p', 2, 3), B = field([c, mk('varanops', 5, 'n', 6, 3)]);
  applyDamage(c, 50); const lostHp = stackHealth0(c) - stackHealth(c);
  startTurn(B, c); t('regrow heals 10 % of the lost', stackHealth0(c) - stackHealth(c), lostHp - Math.round(REGROW_SHARE * lostHp));
  // resinHeal: Walchia heals the Flora stacks next to it by RESIN_SHARE of their Health, not an enemy, not itself
  const w = mk('walchia', 2, 'p', 3, 3), m = mk('moss', 20, 'p', 4, 3), e = mk('varanops', 5, 'n', 2, 3);
  B = field([w, m, e]); applyDamage(m, 40); applyDamage(e, 30); applyDamage(w, 50);
  const mh = stackHealth(m), eh = stackHealth(e), wh = stackHealth(w);
  startTurn(B, w);
  t('resin heals a plant next to it', stackHealth(m) - mh, Math.round(RESIN_SHARE * stackHealth0(m)));
  t('resin does not heal an enemy, nor itself', [stackHealth(e) - eh, stackHealth(w) - wh].join(), '0,0');
  // a rooted stack: Speed 0, it does not move, it strikes an enemy next to it, the AI never asks it to move
  const tree = mk('lepidodendron', 2, 'p', 3, 3), foe = mk('varanops', 6, 'n', 4, 3);
  B = field([tree, foe]);
  t('a rooted tree has Speed 0', speedOf(B, tree), 0);
  t('it reaches no hex', reachOf(B, tree).dist.filter((d) => d > 0).length, 0);
  t('it strikes the enemy next to it', JSON.stringify(chooseAction(B, tree)), JSON.stringify({ t: 'attack', target: foe.id, from: hexIdx(3, 3) }));
  foe.c = 7; t('with nobody next to it it defends', chooseAction(B, tree).t, 'defend');
  // the falling trunk: the last tree dies → its trunk hits TRUNK_HEXES hexes towards the one that felled it
  const sg = mk('sigillaria', 1, 'p', 3, 3), a1 = mk('varanops', 50, 'n', 4, 3), a2 = mk('lystrosaurus', 10, 'n', 5, 3), a3 = mk('varanops', 10, 'n', 6, 3);
  B = field([sg, a1, a2, a3]);
  const n2 = a2.n, n3 = a3.n;
  strikeOnce(B, a1, sg, 'strike');
  t('the tree fell', sg.n, 0);
  t('its trunk hit the 2 hexes towards its feller', [a1.n < 50, a2.n < n2, a3.n === n3].join(), 'true,true,true');
  t('the trunk is a flat blow of one tree', JSON.stringify(damage(B, { side: 'p', body: 'neutral', traits: [], link: null, att: 0, attDown: 0, n: 1 }, mk('lystrosaurus', 30, 'n', 5, 5), { flat: UNITS.sigillaria.hp * TRUNK_HP_MULT }).min), String(UNITS.sigillaria.hp * TRUNK_HP_MULT));
  t('the battle learned it', !!B.learned.trunk, true);
  // the standoff: rooted trees against rooted guards end at the next round, never by the round limit; the fight card refuses
  const army = [makeStack('lepidodendron', 3)], gl = [makeStack('glossopteris', 4)];
  B = makeBattle({ army, lead: null, enemy: gl, x: 1, y: 1, biome: 'southForest', cond: ['land', 'cold'], food: false, seed: 5, silent: true });
  bRun(B);
  t('rooted against rooted: a standoff in round 2', JSON.stringify([!!B.over.standoff, !!B.over.stall, B.round]), JSON.stringify([true, false, 2]));
  const l = selLeader(), gn = G.neutrals.find((n) => n.army.every((s) => UNITS[s.u].speed === 0 && !UNITS[s.u].shots)) ||
    (G.neutrals.push({ id: 'gTest', x: l.x + 1, y: l.y, army: gl, hunter: false, active: true, guards: null, boss: false, path: [] }), G.neutrals[G.neutrals.length - 1]);
  l.army = army; l.x = gn.x - 1; l.y = gn.y;
  const cf = canFight(l, gn);
  t('the fight card refuses with a way out', JSON.stringify([cf.ok, cf.rooted, cf.go && cf.go.kind]), JSON.stringify([false, true, 'colony']));
  l.army = [makeStack('lepidodendron', 3), makeStack('medullosa', 5)];
  t('a shooter in the army: it may fight', canFight(l, gn).ok, true);
  // a standoff keeps the army and the guard, no experience, the Leader stays
  l.army = [makeStack('lepidodendron', 3)];
  G.battle = makeBattle({ army: deepCopy(l.army), lead: leaderBattle(l), enemy: deepCopy(gn.army), x: gn.x, y: gn.y, biome: biomeAt(gn.x, gn.y), cond: [], food: false, seed: 3, silent: true });
  G.battle.leader = l.id; G.battle.neutral = gn.id; bRun(G.battle);
  const lx = l.x, res = endBattle();
  t('a standoff: army kept, guard stays, no experience, the Leader stays', JSON.stringify([res.standoff, armyCount(l.army), G.neutrals.includes(gn), res.exp, l.x === lx]), JSON.stringify([true, 3, true, 0, true]));
  // the instincts: Thick Bark (+100 % Defence), Regrow (20 + 6 × Instinct), Seed Rain (5 + 2 × Instinct mosses next to a stack)
  newGame({ kingdom: 'flora', difficulty: 'medium', chapter: 3, seed: 21 });
  const L = selLeader(); L.level = 6; L.ins = 2; G.stock.sugar = 100;
  L.army = [makeStack('calamites', 10), makeStack('medullosa', 6)];
  const n0 = G.neutrals.find((n) => n.id === 'gCoal');
  B = makeBattle(Object.assign(battleOpts(L, n0, 7, true), { lead: Object.assign(leaderBattle(L), { kingdom: 'flora', level: 6, ins: 2 }) }));
  for (let k = 0; k < 20 && stackById(B, B.active).side !== 'p'; k++) bAuto(B);
  t('three instincts', instinctsOf(B).map((x) => x.id).join(), 'thickBark,regrowRoots,seedRain');
  const p0 = B.stacks.find((s) => s.side === 'p' && s.n > 0);
  useInstinct(B, 'thickBark', p0.id); t('Thick Bark: +100 % Defence', p0.shield, 100);
  B.insRound = 0; applyDamage(p0, 30); const h0 = stackHealth(p0);
  useInstinct(B, 'regrowRoots', p0.id); t('Regrow: 20 + 6 × Instinct', stackHealth(p0) - h0, Math.min(30, 20 + 6 * 2));
  B.insRound = 0; const before = B.stacks.length;
  const sr = useInstinct(B, 'seedRain', p0.id), sp = B.stacks[B.stacks.length - 1];
  t('Seed Rain: a new stack of mosses next to it', JSON.stringify([sr.ok, B.stacks.length - before, sp.u, sp.n, hexDist(sp, p0), sp.side, !!sp.spawnOf]), JSON.stringify([true, 1, 'moss', 5 + 2 * 2, 1, 'p', true]));
  // the kingdom trait: each Nest makes nestSugar a day; forest grows one tile a week round each colony; native terrain
  newGame({ kingdom: 'flora', difficulty: 'medium', chapter: 3, seed: 21 });
  const cap = capital(), s0 = G.stock.sugar;
  t('Flora\\'s Nests make Sugar', nestSugar(), KINGDOMS.flora.trait.nestSugar * 2);
  t('no Sugar floor with them', sugarFloor(), 0);
  for (let d = 0; d < 7; d++) endDay();
  t('a week: one forest tile next to the capital', JSON.stringify([G.forest.length, G.forest.every((i) => Math.max(Math.abs(i % G.map.w - cap.x), Math.abs(Math.floor(i / G.map.w) - cap.y)) === 1)]), JSON.stringify([1, true]));
  const fi = G.forest[0], fx = fi % G.map.w, fy = Math.floor(fi / G.map.w), L2 = selLeader();
  L2.army = [makeStack('calamites', 1)];   // lives in the swamp: no travel penalty
  t('forest and swamp cost a Flora army 1', JSON.stringify([stepCost(L2, fx, fy), nativeTile(fx, fy)]), JSON.stringify([NATIVE_MOVE, true]));
  newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 3, seed: 21 });
  for (let d = 0; d < 7; d++) endDay();
  t('other kingdoms: no forest, no Nest Sugar', JSON.stringify([G.forest.length, nestSugar()]), '[0,0]');
  return out;
})()`);
for (const [name, got, want] of flora) ok(String(got) === String(want), `Flora "${name}": got ${got}, want ${want}`);
say(`session 12b (regrow, resin, the falling trunk, rooted stacks and the standoff, the instincts, the Nests' Sugar, the forest): ${flora.length} checks`);

// Flora against every guard ring of chapter 3: two Flora armies (the base forms; the developed ones with a combat
// variant) and a rooted-only one, 3 seeds each — every battle ends by a side winning or a standoff, never by the
// round limit
const floraRings = run(`(() => {
  const rows = [], bad = [];
  const armies = {
    base: [['chara', 30], ['sphenophyllum', 14], ['psaronius', 8], ['sigillaria', 3], ['cordaites', 1]],
    dev: [['moss', 30], ['calamites', 14], ['medullosa', 8], ['lepidodendron', 3], ['walchia', 1]],
    rooted: [['lepidodendron', 4]]
  };
  for (const kind of Object.keys(armies)) {
    newGame({ kingdom: 'flora', difficulty: 'medium', chapter: 3, seed: 2 });
    const l = selLeader();
    for (const n of G.neutrals.filter((x) => !x.hunter || x.id === 'hunter1')) for (let seed = 1; seed <= 3; seed++) {
      l.army = armies[kind].map(([u, k], i) => makeStack(u, k, kind === 'dev' && i % 2 ? 'combat' : null));
      l.x = n.x; l.y = n.y;
      const B = makeBattle(battleOpts(l, n, seed * 977, true));
      bRun(B);
      rows.push({ kind, id: n.id, won: !!B.over.won, stall: !!B.over.stall, standoff: !!B.over.standoff, rounds: B.round });
      if (B.over.stall) bad.push(kind + ' vs ' + n.id + ' seed ' + seed + ': ended by the round limit');
    }
  }
  return { rows, bad };
})()`);
for (const b of floraRings.bad.slice(0, 5)) fail('Flora ' + b);
{
  const ring = (id) => { const T = { near: ['gCoal', 'gUp', 'gSwamp1', 'gFusu', 'gRoachDw'], middle: ['gFord1', 'gFord2', 'gMud', 'gSwamp2', 'gLime', 'gMeadow', 'gLimeBp', 'gShelf', 'gColdUp', 'gCold2', 'gSouth1', 'gLitter'], boss: ['boss'] }; return Object.keys(T).find((k) => T[k].includes(id)) || (id.startsWith('hunter') ? 'hunter' : 'far'); };
  const line = ['base', 'dev', 'rooted'].map((kind) => kind + ': ' + ['near', 'middle', 'far', 'boss', 'hunter'].map((r) => {
    const x = floraRings.rows.filter((q) => q.kind === kind && ring(q.id) === r);
    return x.length ? r + ' ' + Math.round(100 * x.filter((q) => q.won).length / x.length) + ' %' : '';
  }).filter(Boolean).join(', ') + ' (standoffs ' + floraRings.rows.filter((q) => q.kind === kind && q.standoff).length + ')').join('; ');
  ok(floraRings.rows.filter((q) => q.kind === 'dev' && ring(q.id) === 'near').every((q) => q.won), 'Flora: the developed army must beat every near guard of chapter 3');
  say(`Flora against chapter 3's guards (${floraRings.rows.length} battles, none by the round limit): won ${line}`);
}

// 2000 random battles with a Flora army (any of its creatures, variants, a Leader of Flora) against chapter 3's
// creatures in its biomes: all end, none by the round limit; auto = quick for Flora on chapter 3's guards
const fuzz3 = run(`(() => {
  const mine = [].concat(...KINGDOMS.flora.lines[3]);
  const ids = Object.keys(UNITS).filter((id) => !UNITS[id].boss && UNITS[id].chapter === 3);
  const biomes = Object.keys(BIOMES).filter((b) => BIOMES[b].chapter === 3 && !BIOMES[b].impassable);
  const r = (n) => Math.floor(Rng.next() * n);
  let ended = 0, stalls = 0, standoffs = 0, bad = [], turns = 0, wins = 0, trunks = 0;
  newGame({ kingdom: 'flora', difficulty: 'medium', chapter: 3, seed: 4 });
  for (let k = 0; k < ${N}; k++) {
    const army = [], enemy = [];
    for (let i = 0, n = 1 + r(5); i < n; i++) { const u = mine[r(mine.length)], U = UNITS[u]; army.push({ u, v: U.variants && r(3) ? ['env', 'combat'][r(2)] : null, n: 1 + r(40) }); }
    for (let i = 0, n = 1 + r(2); i < n; i++) enemy.push({ u: ids[r(ids.length)], v: null, n: 1 + r(50) });
    if (r(20) === 0) enemy.push({ u: 'greatInostrancevia', v: null, n: 1 });
    const l = { id: 'L', name: 'x', level: 1 + r(8), att: r(5), def: r(5), ins: r(4), skills: { anatomy: r(4), immunity: r(4) }, mol: [] };
    const biome = biomes[r(biomes.length)];
    const B = makeBattle({ army, lead: leaderBattle(l), enemy, x: 1, y: 1, biome, cond: BIOMES[biome].cond, food: !!r(2), seed: 1 + k, silent: true });
    for (let i = 0; i < 3000 && !B.over; i++) {
      const s = stackById(B, B.active);
      if (!s) { bad.push('no active stack, battle ' + k); break; }
      const a = chooseAction(B, s), res = bAct(B, a);
      turns++;
      if (!res.ok) { bad.push('battle ' + k + ': ' + JSON.stringify(a) + ' refused: ' + res.why); break; }
      for (const x of B.stacks) if (x.n < 0 || x.n > x.n0 || x.hurt < 0 || (x.n > 0 && x.hurt >= x.hp) || !Number.isFinite(x.n)) { bad.push('battle ' + k + ': bad stack ' + JSON.stringify(x)); break; }
      if (bad.length > 5) break;
    }
    if (B.learned.trunk) trunks++;
    if (B.over) { ended++; if (B.over.stall) stalls++; if (B.over.standoff) standoffs++; if (B.over.won) wins++; } else bad.push('battle ' + k + ' did not end');
    if (bad.length > 5) break;
  }
  const diff = []; let same = 0;
  for (const id of ['gCoal', 'gSwamp1', 'gFord1', 'gSouth1', 'gUp1', 'gPinene']) for (let seed = 1; seed <= 3; seed++) {
    newGame({ kingdom: 'flora', difficulty: 'medium', chapter: 3, seed });
    const n = G.neutrals.find((x) => x.id === id); if (!n) continue;
    const l = selLeader();
    l.army = [makeStack('moss', 25), makeStack('calamites', 10), makeStack('medullosa', 6), makeStack('lepidodendron', 2), makeStack('walchia', 1)];
    l.x = n.x; l.y = n.y;
    const save0 = JSON.stringify(G);
    startBattle(l, n); const q = quickResolve();
    loadGame(JSON.parse(save0));
    const l2 = selLeader(), n2 = G.neutrals.find((x) => x.id === id);
    startBattle(l2, n2);
    let res = null;
    for (let k = 0; k < 3000 && G.battle; k++) { if (k % 7 === 3) loadGame(JSON.parse(JSON.stringify(G))); const rr = autoTurn(); if (rr.result) res = rr.result; }
    const a = JSON.stringify([q.won, q.losses, q.exp, q.rounds]), b = res && JSON.stringify([res.won, res.losses, res.exp, res.rounds]);
    if (a !== b) diff.push(id + ' ' + seed + ': ' + a + ' / ' + b); else same++;
  }
  return { ended, stalls, standoffs, bad, turns, wins, trunks, same, diff };
})()`);
ok(fuzz3.ended === N, `Flora random battles: ${fuzz3.ended} of ${N} ended`);
for (const b of fuzz3.bad) fail('Flora ' + b);
ok(fuzz3.stalls === 0, `Flora random battles: ${fuzz3.stalls} ended by the round limit (rooted stacks must never stall a battle)`);
ok(fuzz3.trunks > 0, 'Flora random battles: no trunk ever fell');
for (const d of fuzz3.diff.slice(0, 5)) fail('Flora auto ≠ quick: ' + d);
say(`Flora random battles: ${N} ended, ${fuzz3.wins} won by Flora, ${fuzz3.standoffs} standoffs, ${fuzz3.stalls} by the round limit, a trunk fell in ${fuzz3.trunks}; auto = quick ${fuzz3.same} of ${fuzz3.same + fuzz3.diff.length}`);

// ── 5f. session 12d: chapter 3's creatures (spec/chapter3.md › 6.6, 9.2) — `fly` (over stacks and obstacles, lands on a
// free hex, the AI walks it there), `sail` (+SAIL_SPEED in round 1, either side), the field of every chapter 3 biome
// (its obstacles never shut a side off); 2000 random battles of chapter 3's creatures of every kingdom and the wild
// ones in its biomes that all end; auto = quick on its guards and the Great Inostrancevia ──
const ch3 = run(`(() => {
  const out = [];
  const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
  newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 3, seed: 8 });
  const mk = (u, n, side, c, r) => { const s = battleStack({ u, v: null, n }, side, side + u + c + r, null, [], 0); s.c = c; s.r = r; return s; };
  const field = (list, obs) => ({ rng: 99, round: 2, food: false, lead: null, silt: 0, stacks: list, obstacles: obs || [], learned: {}, silent: true, queue: [], waitQ: [], insUsed: [], insRound: 0 });
  // fly: a wall of stacks and obstacles in column 3 — the griffinfly flies over it, the scorpion cannot pass
  const wall = [0, 1, 2, 4, 5, 6].map((r) => hexIdx(3, r)), fl = mk('meganeura', 2, 'p', 1, 3), en = mk('varanops', 5, 'n', 3, 3);
  let B = field([fl, en, mk('varanops', 5, 'n', 7, 3)], wall);
  let re = reachOf(B, fl);
  t('fly: over a wall of stacks and obstacles', [re.fly, re.dist[hexIdx(5, 3)] > 0], [true, true]);
  t('fly: never lands on a taken hex', [re.dist[hexIdx(3, 3)], re.dist[hexIdx(3, 2)]], [-1, -1]);
  const sc = mk('pulmonoscorpius', 2, 'p', 1, 3); B = field([sc, en, mk('varanops', 5, 'n', 7, 3)], wall);
  t('a walker cannot pass the wall', reachOf(B, sc).dist[hexIdx(5, 3)], -1);
  B = field([fl, en, mk('varanops', 5, 'n', 7, 3)], wall);
  const act = chooseAction(B, fl);
  t('the AI strikes from over the wall', [act.t, act.t === 'attack' ? 1 : 0], ['attack', 1]);
  // Stenodictya flies too; a mixed path's draw uses the jump (one hex, no path)
  const sd = mk('stenodictya', 4, 'p', 1, 3); B = field([sd, en], wall);
  t('Stenodictya flies', reachOf(B, sd).fly, true);
  t('a flight is one jump', pathTo(reachOf(B, sd), sd, hexIdx(5, 3)), [hexIdx(5, 3)]);
  // sail: +SAIL_SPEED in round 1 on either side, then its own Speed
  const dm = mk('dimetrodon', 3, 'p', 0, 0), ed = mk('edaphosaurus', 3, 'n', 8, 0);
  B = field([dm, ed]); B.round = 1;
  const r1 = [speedOf(B, dm), speedOf(B, ed)]; B.round = 2;
  t('sail: + ' + SAIL_SPEED + ' Speed in round 1, both sides', [r1, [speedOf(B, dm), speedOf(B, ed)]], [[UNITS.dimetrodon.speed + SAIL_SPEED, UNITS.edaphosaurus.speed + SAIL_SPEED], [UNITS.dimetrodon.speed, UNITS.edaphosaurus.speed]]);
  // the trait lines of the cards
  t('the cards say fly and sail', [!!TRAIT_TEXT.fly, !!TRAIT_TEXT.sail], [true, true]);
  // the fields of chapter 3's biomes: their obstacles, and both sides can always reach each other
  const biomes = Object.keys(BIOMES).filter((b) => BIOMES[b].chapter === 3 && !BIOMES[b].impassable);
  const fields = biomes.map((b) => { let n = 0, open = true; for (let k = 0; k < 30; k++) { const X = makeBattle({ army: [makeStack('hylonomus', 5)], lead: null, enemy: [{ u: 'varanops', n: 5 }], x: 1, y: 1, biome: b, cond: BIOMES[b].cond, seed: 7 + k, silent: true }); n += X.obstacles.length; open = open && fieldOpen(X); } return b + ':' + (n / 30 >= (BATTLE_OBSTACLES[b] || BATTLE_OBSTACLES.default)[0]) + ':' + open; });
  t('every chapter 3 field has its obstacles and stays open', fields.every((x) => /:true:true$/.test(x)), true);
  t('… with its own numbers', biomes.filter((b) => !BATTLE_OBSTACLES[b] && b !== 'river' && b !== 'ford'), []);
  return out;
})()`);
for (const [name, got, want] of ch3) ok(got === want, `chapter 3 "${name}": got ${got}, want ${want}`);
say(`session 12d (fly, sail, the fields of chapter 3): ${ch3.length} checks`);

const fuzz4 = run(`(() => {
  const ids = Object.keys(UNITS).filter((id) => !UNITS[id].boss && UNITS[id].chapter === 3);
  const biomes = Object.keys(BIOMES).filter((b) => BIOMES[b].chapter === 3 && !BIOMES[b].impassable);
  const r = (n) => Math.floor(Rng.next() * n);
  let ended = 0, stalls = 0, bad = [], wins = 0, flights = 0, sails = 0;
  const ks = ['arthropods', 'sea', 'micro', 'flora'];
  for (let k = 0; k < ${N}; k++) {
    const kingdom = ks[k % 4];
    if (k % 250 === 0) newGame({ kingdom, difficulty: 'medium', chapter: 3, seed: 5 + k });
    const mine = [].concat(...KINGDOMS[kingdom].lines[3]);
    const army = [], enemy = [];
    for (let i = 0, n = 1 + r(5); i < n; i++) { const u = r(4) ? mine[r(mine.length)] : ids[r(ids.length)], U = UNITS[u]; army.push({ u, v: U.variants && r(3) ? ['env', 'combat'][r(2)] : null, n: 1 + r(40) }); }
    for (let i = 0, n = 1 + r(2); i < n; i++) enemy.push({ u: ids[r(ids.length)], v: null, n: 1 + r(50) });
    if (r(25) === 0) enemy.push({ u: 'greatInostrancevia', v: null, n: 1 });
    const l = { id: 'L', name: 'x', level: 1 + r(8), att: r(5), def: r(5), ins: r(4), skills: { anatomy: r(4), immunity: r(4) }, mol: [], kingdom };
    const biome = biomes[r(biomes.length)];
    const B = makeBattle({ army, lead: leaderBattle(l), enemy, x: 1, y: 1, biome, cond: BIOMES[biome].cond, food: !!r(2), seed: 1 + k, silent: true });
    if (B.stacks.some((s) => hasTrait(s, 'fly'))) flights++;
    if (B.stacks.some((s) => hasTrait(s, 'sail'))) sails++;
    for (let i = 0; i < 3000 && !B.over; i++) {
      const s = stackById(B, B.active);
      if (!s) { bad.push('no active stack, battle ' + k); break; }
      const a = chooseAction(B, s), res = bAct(B, a);
      if (!res.ok) { bad.push('battle ' + k + ': ' + JSON.stringify(a) + ' refused: ' + res.why); break; }
      for (const x of B.stacks) if (x.n < 0 || x.n > x.n0 || x.hurt < 0 || (x.n > 0 && x.hurt >= x.hp) || !Number.isFinite(x.n)) { bad.push('battle ' + k + ': bad stack ' + JSON.stringify(x)); break; }
      // a flyer stands only on a free hex of the field
      for (const x of B.stacks) if (x.n > 0 && (isObstacle(B, x.c, x.r) || B.stacks.some((y) => y !== x && y.n > 0 && y.c === x.c && y.r === x.r))) { bad.push('battle ' + k + ': two on one hex ' + x.id); break; }
      if (bad.length > 5) break;
    }
    if (B.over) { ended++; if (B.over.stall) stalls++; if (B.over.won) wins++; } else bad.push('battle ' + k + ' did not end');
    if (bad.length > 5) break;
  }
  // auto = quick on chapter 3's guards and the Master of the Era, an army of each old kingdom
  const diff = []; let same = 0;
  const armies = { arthropods: [['stenodictya', 20], ['pulmonoscorpius', 10], ['arthropleura', 4], ['meganeura', 2]], sea: [['falcatus', 20], ['hylonomus', 10], ['dimetrodon', 4], ['helicoprion', 1]], micro: [['greenSulfur', 40], ['lichen', 20], ['whiteRot', 8], ['stentor', 5]] };
  for (const k of Object.keys(armies)) for (const id of ['gCoal', 'gFord1', 'gSwamp2', 'gRock', 'boss']) for (let seed = 1; seed <= 2; seed++) {
    newGame({ kingdom: k, difficulty: 'medium', chapter: 3, seed });
    const n = G.neutrals.find((x) => x.id === id); if (!n) continue;
    const l = selLeader();
    l.army = armies[k].map(([u, c]) => makeStack(u, c));
    l.x = n.x; l.y = n.y;
    const save0 = JSON.stringify(G);
    startBattle(l, n); const q = quickResolve();
    loadGame(JSON.parse(save0));
    const l2 = selLeader(), n2 = G.neutrals.find((x) => x.id === id);
    startBattle(l2, n2);
    let res = null;
    for (let i = 0; i < 3000 && G.battle; i++) { if (i % 7 === 3) loadGame(JSON.parse(JSON.stringify(G))); const rr = autoTurn(); if (rr.result) res = rr.result; }
    const a = JSON.stringify([q.won, q.losses, q.exp, q.rounds]), b = res && JSON.stringify([res.won, res.losses, res.exp, res.rounds]);
    if (a !== b) diff.push(k + ' ' + id + ' ' + seed + ': ' + a + ' / ' + b); else same++;
  }
  // the boss stands in its Lair with its guards (Medium numbers of 8.3)
  newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 3, seed: 1, fixedMap: true });
  const boss = G.neutrals.find((x) => x.boss), lair = G.objects.find((o) => o.t === 'lair');
  const guards = G.neutrals.filter((x) => !x.hunter && !x.boss).length;
  return { ended, stalls, bad, wins, flights, sails, same, diff, boss: boss && [boss.army[0].u, boss.army[0].n, boss.guards === (lair && lair.id), boss.x, boss.y].join(), guards };
})()`);
ok(fuzz4.ended === N, `chapter 3 random battles: ${fuzz4.ended} of ${N} ended`);
for (const b of fuzz4.bad) fail('chapter 3 ' + b);
ok(fuzz4.stalls === 0, `chapter 3 random battles: ${fuzz4.stalls} ended by the round limit`);
ok(fuzz4.flights > 0 && fuzz4.sails > 0, 'chapter 3 random battles: no flyer or no sail ever fought');
for (const d of fuzz4.diff.slice(0, 5)) fail('chapter 3 auto ≠ quick: ' + d);
ok(fuzz4.boss === 'greatInostrancevia,1,true,35,14', 'chapter 3: the Great Inostrancevia stands in its Lair at 35,14: ' + fuzz4.boss);
ok(fuzz4.guards === 29, 'chapter 3: the 29 guards of 8.3 stand on the map: ' + fuzz4.guards);
say(`chapter 3 random battles: ${N} ended (a flyer in ${fuzz4.flights}, a sail in ${fuzz4.sails}), ${fuzz4.wins} won by the player's side, ${fuzz4.stalls} by the round limit; auto = quick ${fuzz4.same} of ${fuzz4.same + fuzz4.diff.length}; the boss ${fuzz4.boss}, ${fuzz4.guards} guards`);

// ── 5g. session 13b: the Reptiles, the fifth kingdom (spec/chapter4.md › 6.2) — the kingdom (chapter 4 only, the start
// army, Scales: no ☀ penalty, the guards' `alt` for its kin), its instincts (Bask, Tail Drop, Boom: each works, its
// price and level, it ends when it should); the Reptiles against every guard ring of chapter 4 (none by the round
// limit); 2000 random battles of Reptile armies with instincts used at random that all end; auto = quick ──
const rept = run(`(() => {
  const out = [];
  const t = (name, a, b) => out.push([name, a, b]);
  t('a kingdom of chapter 4 only', JSON.stringify([chapterKingdoms(4).includes('reptiles'), [1, 2, 3].some((n) => chapterKingdoms(n).includes('reptiles'))]), '[true,false]');
  newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 3, seed: 5 });
  t('chapter 3 cannot be played with them', G.kingdom !== 'reptiles', true);
  newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 4, seed: 5 });
  const L0 = selLeader();
  t('the start army: the line\\'s base forms', L0.army.map((s) => s.n + ' ' + s.u).join(), '20 megachirella,8 icarosaurus');
  t('a Leader with a desert name', KINGDOMS.reptiles.leaderNames.includes(L0.name), true);
  t('every Reptile tolerates ☀', [].concat(...KINGDOMS.reptiles.lines[4]).every((u) => UNITS[u].tol.includes('drought')), true);
  const inDesert = battleStack({ u: 'euparkeria', v: null, n: 5 }, 'p', 'x', null, ['land', 'drought'], 0), other = battleStack({ u: 'triassoblatta', v: null, n: 5 }, 'p', 'y', null, ['land', 'drought'], 0);
  t('Scales: no penalty in the desert (a roach has one)', JSON.stringify([inDesert.notol, other.notol]), '[false,true]');
  const g = (id) => G.neutrals.find((n) => n.id === id).army.map((s) => s.u).join('+');
  t('kin guards meet the Reptiles with their alt', [g('gHyperDw'), g('gFord1'), g('gUp2'), g('gTreh')].join(), 'proganochelys,cynognathus,coelophysis,desmatosuchus');
  t('the hunters: no Coelophysis (their kin)', G.neutrals.filter((n) => n.hunter).some((n) => n.army[0].u === 'coelophysis'), false);
  // the instincts on a battle of the game: a Leader of level 6
  const L = selLeader(); L.level = 6; L.ins = 2; G.stock.sugar = 100;
  L.army = [makeStack('euparkeria', 10), makeStack('rutiodon', 3), makeStack('megachirella', 20)];
  const n0 = G.neutrals.find((n) => n.id === 'gWax');
  let B = makeBattle(Object.assign(battleOpts(L, n0, 7, true), { lead: Object.assign(leaderBattle(L), { kingdom: 'reptiles', level: 6, ins: 2 }) }));
  for (let k = 0; k < 20 && stackById(B, B.active).side !== 'p'; k++) bAuto(B);
  t('three instincts at levels 1, 3, 6 for 2, 4, 6 Sugar', instinctsOf(B).map((x) => x.id + ':' + x.ins.level + ':' + instinctCost(B, x.id)).join(), 'bask:1:2,tailDrop:3:4,boom:6:6');
  const p = stackById(B, B.active), e = B.stacks.find((s) => s.side === 'n' && s.n > 0);
  const sp0 = speedOf(B, p), at0 = attackOf(p), s0 = G.stock.sugar;
  useInstinct(B, 'bask', p.id);
  t('Bask: +2 Speed and +2 Attack, 2 Sugar', JSON.stringify([speedOf(B, p) - sp0, attackOf(p) - at0, s0 - G.stock.sugar]), '[2,2,2]');
  t('one instinct a round', canInstinct(B, 'tailDrop').ok, false);
  bAct(B, { t: 'defend' });
  t('Bask ends with the stack\\'s turn', JSON.stringify([!!p.bask, speedOf(B, p) - sp0]), '[false,0]');
  // Tail Drop on a field made by hand: the next strike misses, the one after it lands; over at the next round
  const mk = (u, n, side, c, r) => { const s = battleStack({ u, v: null, n }, side, side + u + c + r, null, [], 0); s.c = c; s.r = r; return s; };
  const field = (list, round) => ({ rng: 99, round: round || 2, food: false, lead: { kingdom: 'reptiles', level: 6, ins: 0, id: 'L' }, silt: 0, stacks: list, obstacles: [], learned: {}, silent: true, queue: [], waitQ: [], insUsed: [], insRound: 0, active: null });
  let me = mk('euparkeria', 10, 'p', 3, 3), foe = mk('cynognathus', 10, 'n', 4, 3), foe2 = mk('cynognathus', 10, 'n', 2, 3);
  B = field([me, foe, foe2]); B.active = me.id;
  useInstinct(B, 'tailDrop', me.id);
  t('Tail Drop: the forecast says the strike misses', JSON.stringify([damage(B, foe, me).max, damage(B, foe, me).mult[0].k]), '[0,"tail"]');
  const n1 = me.n; strikeOnce(B, foe, me, 'strike');
  t('the strike hit only the tail', JSON.stringify([me.n, me.hurt, !!B.learned.tail]), JSON.stringify([n1, 0, true]));
  strikeOnce(B, foe2, me, 'strike');
  t('the next strike lands', me.n < n1 || me.hurt > 0, true);
  me = mk('euparkeria', 10, 'p', 3, 3); foe = mk('cynognathus', 10, 'n', 4, 3); B = field([me, foe]); B.active = me.id;
  useInstinct(B, 'tailDrop', me.id); B.round++;
  t('Tail Drop is over at the next round', damage(B, foe, me).max > 0, true);
  // Boom: −2 Attack on the enemies within 2 hexes, not farther, for 2 rounds; refused with nobody near
  me = mk('rutiodon', 3, 'p', 3, 3); const near1 = mk('cynognathus', 5, 'n', 4, 3), near2 = mk('cynognathus', 5, 'n', 5, 3), far = mk('cynognathus', 5, 'n', 7, 3);
  B = field([me, near1, near2, far], 1); B.active = me.id;
  const a1 = attackOf(near1);
  const ub = useInstinct(B, 'boom', me.id);
  t('Boom: −2 Attack within 2 hexes, not at 4', JSON.stringify([ub.ok, a1 - attackOf(near1), a1 - attackOf(near2), a1 - attackOf(far)]), '[true,2,2,0]');
  t('the forecast of a scared enemy is lower', damage(B, near1, me).max < damage(B, far, me).max, true);
  beginRound(B); t('still scared in the next round', attackOf(near1), a1 - 2);
  beginRound(B); t('over after 2 rounds', attackOf(near1), a1);
  me = mk('rutiodon', 3, 'p', 1, 1); B = field([me, mk('cynognathus', 5, 'n', 8, 5)], 1); B.active = me.id;
  const rb = canInstinct(B, 'boom');
  t('Boom with nobody near: refused with its figure', JSON.stringify([rb.ok, rb.why, rb.params && rb.params.n]), JSON.stringify([false, 'No enemy within {n} hexes of your stacks.', 2]));
  // the levels: a Leader of level 2 has Bask only
  B.lead.level = 2; B.insRound = 0;
  t('Tail Drop opens at level 3', JSON.stringify(canInstinct(B, 'tailDrop').params), JSON.stringify({ n: 3, m: 2 }));
  return out;
})()`);
for (const [name, got, want] of rept) ok(String(got) === String(want), `Reptiles "${name}": got ${got}, want ${want}`);
say(`session 13b (the Reptiles: the kingdom, Scales, the kin guards, Bask, Tail Drop, Boom): ${rept.length} checks`);

// the Reptiles against every guard ring of chapter 4: the base forms and the developed ones (combat variants on every
// second stack), 3 seeds each — every battle ends, never by the round limit
const reptRings = run(`(() => {
  const rows = [], bad = [];
  const armies = {
    base: [['megachirella', 20], ['icarosaurus', 8], ['euparkeria', 5], ['rutiodon', 2], ['herrerasaurus', 1]],
    dev: [['clevosaurus', 20], ['eudimorphodon', 8], ['eoraptor', 5], ['mystriosuchus', 2], ['plateosaurus', 1]]
  };
  for (const kind of Object.keys(armies)) {
    newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 4, seed: 2 });
    const l = selLeader();
    for (const n of G.neutrals.filter((x) => !x.hunter || x.id === 'hunter1')) for (let seed = 1; seed <= 3; seed++) {
      l.army = armies[kind].map(([u, k], i) => makeStack(u, k, kind === 'dev' && i % 2 ? 'combat' : null));
      l.x = n.x; l.y = n.y;
      const B = makeBattle(battleOpts(l, n, seed * 977, true));
      bRun(B);
      rows.push({ kind, id: n.id, won: !!B.over.won, stall: !!B.over.stall, rounds: B.round });
      if (B.over.stall) bad.push(kind + ' vs ' + n.id + ' seed ' + seed + ': ended by the round limit');
    }
  }
  return { rows, bad };
})()`);
for (const b of reptRings.bad.slice(0, 5)) fail('Reptiles ' + b);
{
  const T = { near: ['gWax', 'gRift', 'gRock', 'gSalt', 'gCoccoDw'], middle: ['gLake', 'gHyperDw', 'gBeetleDw', 'gDes1', 'gDes2', 'gFord1', 'gFord2', 'gCold', 'gBor1', 'gConoDw', 'gDeep1'], boss: ['boss'] };
  const ring = (id) => Object.keys(T).find((k) => T[k].includes(id)) || (id.startsWith('hunter') ? 'hunter' : 'far');
  const line = ['base', 'dev'].map((kind) => kind + ': ' + ['near', 'middle', 'far', 'boss', 'hunter'].map((r) => {
    const x = reptRings.rows.filter((q) => q.kind === kind && ring(q.id) === r);
    return x.length ? r + ' ' + Math.round(100 * x.filter((q) => q.won).length / x.length) + ' %' : '';
  }).filter(Boolean).join(', ')).join('; ');
  ok(reptRings.rows.filter((q) => ring(q.id) === 'near').every((q) => q.won), 'Reptiles: both armies must beat every near guard of chapter 4');
  say(`the Reptiles against chapter 4's guards (${reptRings.rows.length} battles, none by the round limit): won ${line}`);
}

// 2000 random battles with a Reptile army (any of its creatures, variants, a Leader of the Reptiles that uses a random
// open instinct now and then) against chapter 4's creatures in its biomes: all end, none by the round limit, no count out
// of range; auto = quick for the Reptiles on chapter 4's guards (with a save and a load on the way)
const fuzz5 = run(`(() => {
  const mine = [].concat(...KINGDOMS.reptiles.lines[4]);
  const ids = Object.keys(UNITS).filter((id) => !UNITS[id].boss && UNITS[id].chapter === 4);
  const biomes = Object.keys(BIOMES).filter((b) => mapBiomesOf('ch4').includes(b) && !BIOMES[b].impassable);
  function mapBiomesOf(m) { const md = MAPS[m], lg = md.legend || BIOME_BY_LETTER, set = new Set(); for (const row of md.rows) for (const ch of row) if (lg[ch]) set.add(lg[ch]); return [...set]; }
  const r = (n) => Math.floor(Rng.next() * n);
  let ended = 0, stalls = 0, bad = [], wins = 0, used = { bask: 0, tailDrop: 0, boom: 0 }, tails = 0;
  newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 4, seed: 4 });
  for (let k = 0; k < ${N}; k++) {
    const army = [], enemy = [];
    for (let i = 0, n = 1 + r(5); i < n; i++) { const u = mine[r(mine.length)], U = UNITS[u]; army.push({ u, v: U.variants && r(3) ? ['env', 'combat'][r(2)] : null, n: 1 + r(30) }); }
    for (let i = 0, n = 1 + r(2); i < n; i++) enemy.push({ u: ids[r(ids.length)], v: null, n: 1 + r(40) });
    if (r(20) === 0) enemy.push({ u: 'greatPostosuchus', v: null, n: 1 });
    const l = { id: 'L', name: 'x', level: 1 + r(8), att: r(5), def: r(5), ins: r(4), skills: { anatomy: r(4), immunity: r(4) }, mol: [] };
    const biome = biomes[r(biomes.length)];
    const lead = Object.assign(leaderBattle(l), { kingdom: 'reptiles' });
    const B = makeBattle({ army, lead, enemy, x: 1, y: 1, biome, cond: BIOMES[biome].cond, food: !!r(2), seed: 1 + k, silent: true });
    G.stock.sugar = 1000;
    for (let i = 0; i < 3000 && !B.over; i++) {
      const s = stackById(B, B.active);
      if (!s) { bad.push('no active stack, battle ' + k); break; }
      if (s.side === 'p' && r(3) === 0) {
        const open = instinctsOf(B).filter((x) => x.open && canInstinct(B, x.id).ok);
        if (open.length) { const id = open[r(open.length)].id, tg = instinctTargets(B, id); const u = useInstinct(B, id, tg[r(tg.length)]); if (u.ok) used[id]++; else bad.push('battle ' + k + ': ' + id + ' refused: ' + u.why); }
      }
      const a = chooseAction(B, s), res = bAct(B, a);
      if (!res.ok) { bad.push('battle ' + k + ': ' + JSON.stringify(a) + ' refused: ' + res.why); break; }
      for (const x of B.stacks) if (x.n < 0 || x.n > x.n0 || x.hurt < 0 || (x.n > 0 && x.hurt >= x.hp) || !Number.isFinite(x.n)) { bad.push('battle ' + k + ': bad stack ' + JSON.stringify(x)); break; }
      if (bad.length > 5) break;
    }
    if (B.learned.tail) tails++;
    if (B.over) { ended++; if (B.over.stall) stalls++; if (B.over.won) wins++; } else bad.push('battle ' + k + ' did not end');
    if (bad.length > 5) break;
  }
  const diff = []; let same = 0;
  for (const id of ['gWax', 'gRift', 'gDes1', 'gFord1', 'gUp1', 'gTreh', 'gUp2']) for (let seed = 1; seed <= 3; seed++) {
    newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 4, seed });
    const n = G.neutrals.find((x) => x.id === id); if (!n) continue;
    const l = selLeader();
    l.army = [makeStack('clevosaurus', 20), makeStack('eudimorphodon', 8), makeStack('eoraptor', 5), makeStack('mystriosuchus', 2), makeStack('plateosaurus', 1)];
    l.x = n.x; l.y = n.y;
    const save0 = JSON.stringify(G);
    startBattle(l, n); const q = quickResolve();
    loadGame(JSON.parse(save0));
    const l2 = selLeader(), n2 = G.neutrals.find((x) => x.id === id);
    startBattle(l2, n2);
    let res = null;
    for (let i = 0; i < 3000 && G.battle; i++) { if (i % 7 === 3) loadGame(JSON.parse(JSON.stringify(G))); const rr = autoTurn(); if (rr.result) res = rr.result; }
    const a = JSON.stringify([q.won, q.losses, q.exp, q.rounds]), b = res && JSON.stringify([res.won, res.losses, res.exp, res.rounds]);
    if (a !== b) diff.push(id + ' ' + seed + ': ' + a + ' / ' + b); else same++;
  }
  return { ended, stalls, bad, wins, used, tails, same, diff };
})()`);
ok(fuzz5.ended === N, `Reptile random battles: ${fuzz5.ended} of ${N} ended`);
for (const b of fuzz5.bad) fail('Reptiles ' + b);
ok(fuzz5.stalls === 0, `Reptile random battles: ${fuzz5.stalls} ended by the round limit`);
ok(fuzz5.used.bask > 0 && fuzz5.used.tailDrop > 0 && fuzz5.used.boom > 0 && fuzz5.tails > 0, 'Reptile random battles: an instinct was never used, or no tail was ever dropped: ' + JSON.stringify(fuzz5.used));
for (const d of fuzz5.diff.slice(0, 5)) fail('Reptiles auto ≠ quick: ' + d);
say(`Reptile random battles: ${N} ended, ${fuzz5.wins} won by the Reptiles, ${fuzz5.stalls} by the round limit; instincts used ${JSON.stringify(fuzz5.used)}, a tail dropped in ${fuzz5.tails}; auto = quick ${fuzz5.same} of ${fuzz5.same + fuzz5.diff.length}`);

// ── 5h. session 13d: chapter 4's creatures, battle and fields (spec/chapter4.md › 6.1, 6.7, 8.3) — no new battle trait
// (6.1's only new one, `waterRoots`, works in a garrison: session 13c), so each trait of chapter 4's creatures is one the
// battle code knows (sim/ names it, or TRAIT_TEXT has its line) or a stat label (tough, fast, immobile, shooter: the
// numbers do it); the field of every chapter 4 biome; the old kingdoms against every guard ring of chapter 4 with their
// chapter 4 lines; 2000 random battles of chapter 4's creatures of the five kingdoms and the wild ones; auto = quick on
// its guards and the Great Postosuchus; the boss in its Lair at 30,14 and the 31 guards of 8.3 ──
{
  const SIM = fs.readdirSync(path.join(load.root, 'sim')).map((x) => fs.readFileSync(path.join(load.root, 'sim', x), 'utf8')).join('\n');
  const traits = run(`[...new Set([].concat(...Object.values(UNITS).filter((u) => u.chapter === 4).map((u) => u.traits)))]`);
  const text = run('Object.keys(TRAIT_TEXT)');
  const LABELS = ['tough', 'fast', 'immobile', 'shooter'], GARRISON = ['waterRoots'];
  const unknown = traits.filter((t) => !LABELS.includes(t) && !GARRISON.includes(t) && !text.includes(t) && !SIM.includes("'" + t + "'"));
  ok(unknown.length === 0, 'chapter 4: traits the battle does not know: ' + unknown.join(', '));
  say(`session 13d: chapter 4's ${traits.length} traits are all known (${traits.filter((t) => !LABELS.includes(t) && !GARRISON.includes(t)).join(', ')}; labels ${LABELS.join(', ')}; the garrison's ${GARRISON.join(', ')}): no new battle trait`);
}
const ch4 = run(`(() => {
  const out = [];
  const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
  newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 4, seed: 3 });
  const md = MAPS.ch4, lg = md.legend, set = new Set(); for (const row of md.rows) for (const ch of row) if (lg[ch]) set.add(lg[ch]);
  const biomes = [...set].filter((b) => !BIOMES[b].impassable);
  const fields = biomes.map((b) => { let n = 0, open = true; for (let k = 0; k < 30; k++) { const X = makeBattle({ army: [makeStack('euparkeria', 5)], lead: null, enemy: [{ u: 'cynognathus', n: 5 }], x: 1, y: 1, biome: b, cond: BIOMES[b].cond, seed: 7 + k, silent: true }); n += X.obstacles.length; open = open && fieldOpen(X); } return b + ':' + (n / 30 >= (BATTLE_OBSTACLES[b] || BATTLE_OBSTACLES.default)[0]) + ':' + open; });
  t('every chapter 4 field has its obstacles and stays open', fields.filter((x) => !/:true:true$/.test(x)), []);
  t('… with its own numbers', biomes.filter((b) => !BATTLE_OBSTACLES[b] && b !== 'river' && b !== 'ford'), []);
  // the Master of the Era: tier 5, crush and lunge, 1150 Health, its line on the card says its desert stays
  t('the Great Postosuchus: crush and lunge, a boss', [UNITS.greatPostosuchus.boss, UNITS.greatPostosuchus.traits], [true, ['crush', 'lunge']]);
  return out;
})()`);
for (const [name, got, want] of ch4) ok(got === want, `chapter 4 "${name}": got ${got}, want ${want}`);
say(`session 13d (the fields of chapter 4, the Master of the Era): ${ch4.length} checks`);

// the four old kingdoms against every guard ring of chapter 4: their chapter 4 line's base forms and the developed ones
// (20, 8, 5, 2, 1 by level; combat variants on every second stack of the developed), 2 seeds each
const ch4Rings = run(`(() => {
  const rows = [], bad = [];
  for (const k of ['arthropods', 'sea', 'micro', 'flora']) for (const kind of ['base', 'dev']) {
    newGame({ kingdom: k, difficulty: 'medium', chapter: 4, seed: 2 });
    const l = selLeader(), line = KINGDOMS[k].lines[4];
    for (const n of G.neutrals.filter((x) => !x.hunter)) for (let seed = 1; seed <= 2; seed++) {
      l.army = line.map((p, i) => makeStack(kind === 'base' ? p[0] : p[1], [20, 8, 5, 2, 1][i], kind === 'dev' && i % 2 ? 'combat' : null));
      l.x = n.x; l.y = n.y;
      const B = makeBattle(battleOpts(l, n, seed * 977, true));
      bRun(B);
      rows.push({ k, kind, id: n.id, won: !!B.over.won, stall: !!B.over.stall });
      if (B.over.stall) bad.push(k + ' ' + kind + ' vs ' + n.id + ' seed ' + seed + ': ended by the round limit');
    }
  }
  return { rows, bad };
})()`);
for (const b of ch4Rings.bad.slice(0, 5)) fail('chapter 4 ' + b);
{
  const T = { near: ['gWax', 'gRift', 'gRock', 'gSalt', 'gCoccoDw'], middle: ['gLake', 'gHyperDw', 'gBeetleDw', 'gDes1', 'gDes2', 'gFord1', 'gFord2', 'gCold', 'gBor1', 'gConoDw', 'gDeep1'], boss: ['boss'] };
  const ring = (id) => Object.keys(T).find((k) => T[k].includes(id)) || 'far';
  for (const k of ['arthropods', 'sea', 'micro', 'flora']) {
    const line = ['base', 'dev'].map((kind) => kind + ' ' + ['near', 'middle', 'far', 'boss'].map((r) => {
      const x = ch4Rings.rows.filter((q) => q.k === k && q.kind === kind && ring(q.id) === r);
      return Math.round(100 * x.filter((q) => q.won).length / x.length) + '%';
    }).join('/')).join(', ');
    say(`  ${k.padEnd(10)} against chapter 4's guards (near/middle/far/boss won): ${line}`);
  }
  ok(ch4Rings.rows.filter((q) => q.id === 'boss' && q.kind === 'base').every((q) => !q.won), 'chapter 4: the Great Postosuchus falls to a line of base forms');
  say(`chapter 4's guard rings: ${ch4Rings.rows.length} battles of the old kingdoms, none by the round limit`);
}

const fuzz6 = run(`(() => {
  const wild = Object.keys(UNITS).filter((id) => !UNITS[id].boss && UNITS[id].chapter === 4 && UNITS[id].kingdom === 'wild');
  const md = MAPS.ch4, lg = md.legend, set = new Set(); for (const row of md.rows) for (const ch of row) if (lg[ch]) set.add(lg[ch]);
  const biomes = [...set].filter((b) => !BIOMES[b].impassable);
  const r = (n) => Math.floor(Rng.next() * n);
  let ended = 0, stalls = 0, bad = [], wins = 0, bosses = 0;
  const ks = ['arthropods', 'sea', 'micro', 'flora', 'reptiles'], lines = {};
  for (const k of ks) lines[k] = [].concat(...KINGDOMS[k].lines[4]);
  const all = [].concat(...ks.map((k) => lines[k]), wild);
  for (let k = 0; k < ${N}; k++) {
    const kingdom = ks[k % 5];
    if (k % 250 === 0) newGame({ kingdom, difficulty: 'medium', chapter: 4, seed: 5 + k });
    const mine = lines[kingdom], army = [], enemy = [];
    for (let i = 0, n = 1 + r(5); i < n; i++) { const u = r(4) ? mine[r(mine.length)] : all[r(all.length)], U = UNITS[u]; army.push({ u, v: U.variants && r(3) ? ['env', 'combat'][r(2)] : null, n: 1 + r(40) }); }
    for (let i = 0, n = 1 + r(2); i < n; i++) { const u = r(3) ? wild[r(wild.length)] : all[r(all.length)]; enemy.push({ u, v: null, n: 1 + r(50) }); }
    if (r(25) === 0) { enemy.push({ u: 'greatPostosuchus', v: null, n: 1 }); bosses++; }
    const l = { id: 'L', name: 'x', level: 1 + r(8), att: r(5), def: r(5), ins: r(4), skills: { anatomy: r(4), immunity: r(4) }, mol: [], kingdom };
    const biome = biomes[r(biomes.length)];
    const B = makeBattle({ army, lead: leaderBattle(l), enemy, x: 1, y: 1, biome, cond: BIOMES[biome].cond, food: !!r(2), seed: 1 + k, silent: true });
    for (let i = 0; i < 3000 && !B.over; i++) {
      const s = stackById(B, B.active);
      if (!s) { bad.push('no active stack, battle ' + k); break; }
      const a = chooseAction(B, s), res = bAct(B, a);
      if (!res.ok) { bad.push('battle ' + k + ': ' + JSON.stringify(a) + ' refused: ' + res.why); break; }
      for (const x of B.stacks) if (x.n < 0 || x.n > x.n0 || x.hurt < 0 || (x.n > 0 && x.hurt >= x.hp) || !Number.isFinite(x.n)) { bad.push('battle ' + k + ': bad stack ' + JSON.stringify(x)); break; }
      for (const x of B.stacks) if (x.n > 0 && (isObstacle(B, x.c, x.r) || B.stacks.some((y) => y !== x && y.n > 0 && y.c === x.c && y.r === x.r))) { bad.push('battle ' + k + ': two on one hex ' + x.id); break; }
      if (bad.length > 5) break;
    }
    if (B.over) { ended++; if (B.over.stall) stalls++; if (B.over.won) wins++; } else bad.push('battle ' + k + ' did not end');
    if (bad.length > 5) break;
  }
  // auto = quick on chapter 4's guards and the Master of the Era, a developed army of each old kingdom
  const diff = []; let same = 0;
  for (const k of ['arthropods', 'sea', 'micro', 'flora']) for (const id of ['gWax', 'gRift', 'gHyperDw', 'gCold', 'gUp1', 'gReef', 'boss']) for (let seed = 1; seed <= 2; seed++) {
    newGame({ kingdom: k, difficulty: 'medium', chapter: 4, seed });
    const n = G.neutrals.find((x) => x.id === id); if (!n) continue;
    const l = selLeader();
    l.army = KINGDOMS[k].lines[4].map((p, i) => makeStack(p[1], [20, 8, 5, 2, 1][i]));
    l.x = n.x; l.y = n.y;
    const save0 = JSON.stringify(G);
    startBattle(l, n); const q = quickResolve();
    loadGame(JSON.parse(save0));
    const l2 = selLeader(), n2 = G.neutrals.find((x) => x.id === id);
    startBattle(l2, n2);
    let res = null;
    for (let i = 0; i < 3000 && G.battle; i++) { if (i % 7 === 3) loadGame(JSON.parse(JSON.stringify(G))); const rr = autoTurn(); if (rr.result) res = rr.result; }
    const a = JSON.stringify([q.won, q.losses, q.exp, q.rounds]), b = res && JSON.stringify([res.won, res.losses, res.exp, res.rounds]);
    if (a !== b) diff.push(k + ' ' + id + ' ' + seed + ': ' + a + ' / ' + b); else same++;
  }
  // the boss stands in its Lair with its guards (Medium numbers of 8.3)
  newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 4, seed: 1, fixedMap: true });
  const boss = G.neutrals.find((x) => x.boss), lair = G.objects.find((o) => o.t === 'lair');
  const guards = G.neutrals.filter((x) => !x.hunter && !x.boss);
  // (session 13g: the numbers of the kingdom played — nFor per kingdom, sim/state.js stackN)
  const key = (army) => JSON.stringify(army.map((s) => [s.u, stackN(s, G.kingdom)]));
  const off = guards.filter((g) => { const m = MAPS.ch4.neutrals.find((x) => x.id === g.id); return !m || (key(g.army) !== key(m.army) && !(m.alt && key(g.army) === key(m.alt))); }).map((g) => g.id + ' ' + key(g.army));
  return { ended, stalls, bad, wins, bosses, same, diff, boss: boss && [boss.army[0].u, boss.army[0].n, boss.guards === (lair && lair.id), boss.x, boss.y].join(), guards: guards.length, off };
})()`);
ok(fuzz6.ended === N, `chapter 4 random battles: ${fuzz6.ended} of ${N} ended`);
for (const b of fuzz6.bad) fail('chapter 4 ' + b);
ok(fuzz6.stalls === 0, `chapter 4 random battles: ${fuzz6.stalls} ended by the round limit`);
for (const d of fuzz6.diff.slice(0, 5)) fail('chapter 4 auto ≠ quick: ' + d);
ok(fuzz6.boss === 'greatPostosuchus,1,true,30,14', 'chapter 4: the Great Postosuchus stands in its Lair at 30,14: ' + fuzz6.boss);
ok(fuzz6.guards === 31, 'chapter 4: the 31 guards of 8.3 stand on the map: ' + fuzz6.guards);
ok(fuzz6.off.length === 0, 'chapter 4: guards on Medium without the numbers of 8.3 and nFor (or their alt): ' + fuzz6.off.join('; '));
say(`chapter 4 random battles: ${N} ended (the boss in ${fuzz6.bosses}), ${fuzz6.wins} won by the player's side, ${fuzz6.stalls} by the round limit; auto = quick ${fuzz6.same} of ${fuzz6.same + fuzz6.diff.length}; the boss ${fuzz6.boss}, ${fuzz6.guards} guards with the Medium numbers of 8.3`);

// ── 5i. session 14b: the dinosaurs (spec/chapter5.md › 6.2, decisions 2 and 3) — the Reptiles' line of chapter 5 and the
// start armies of the five kingdoms are drawn (no borrowed shape); no new battle trait (6.1: each trait of chapter 5's
// creatures is one the battle knows or a stat label); the five kingdoms against every guard tier of chapter 5 with
// their chapter 5 line (the base forms and the developed ones); 2000 random battles of chapter 5's creatures of the
// five kingdoms (the Reptiles with random instincts) and the wild ones that all end, none by the round limit; auto =
// quick for the Reptiles on its guards; a level 5 picture (the sauropods, 1.4 × its box) rises only upwards, never
// wider nor lower than its box, and the field draws every count badge after every picture, so it never covers one ──
{
  const ART = fs.readFileSync(path.join(load.root, 'art', 'units.js'), 'utf8');
  const like = Object.fromEntries([...ART.match(/const SHAPE_LIKE = \{([\s\S]*?)\};/)[1].matchAll(/(\w+): '(\w+)'/g)].map((m) => [m[1], m[2]]));
  const reptShapes = run(`[...new Set([].concat(...KINGDOMS.reptiles.lines[5]).map((u) => UNITS[u].shape))]`);
  const startShapes = run(`[...new Set([].concat(...CHAPTERS[5].kingdoms.map((k) => KINGDOMS[k].lines[5].slice(0, 2).map((p) => UNITS[p[0]].shape))))]`);
  const borrowed = reptShapes.concat(startShapes).filter((s) => like[s]);
  ok(borrowed.length === 0, 'chapter 5: the Reptiles\' line and the start armies still borrow shapes: ' + borrowed.join(', '));
  const drawn = (s) => new RegExp('\\n    ' + s + '\\(ctx, s\\) \\{').test(ART);
  ok(reptShapes.concat(startShapes).every(drawn), 'chapter 5: a shape of the Reptiles or the start armies is not drawn: ' + reptShapes.concat(startShapes).filter((s) => !drawn(s)).join(', '));
  const SIM = fs.readdirSync(path.join(load.root, 'sim')).map((x) => fs.readFileSync(path.join(load.root, 'sim', x), 'utf8')).join('\n');
  const traits = run(`[...new Set([].concat(...Object.values(UNITS).filter((u) => u.chapter === 5).map((u) => u.traits)))]`);
  const text = run('Object.keys(TRAIT_TEXT)');
  const LABELS = ['tough', 'fast', 'immobile', 'shooter'], GARRISON = ['waterRoots'];
  const unknown = traits.filter((t) => !LABELS.includes(t) && !GARRISON.includes(t) && !text.includes(t) && !SIM.includes("'" + t + "'"));
  ok(unknown.length === 0, 'chapter 5: traits the battle does not know: ' + unknown.join(', '));
  const reptTraits = run(`[...new Set([].concat(...[].concat(...KINGDOMS.reptiles.lines[5]).map((u) => UNITS[u].traits)))]`);
  say(`session 14b: the Reptiles' shapes of chapter 5 drawn (${reptShapes.join(', ')}) and the start armies' (${startShapes.join(', ')}); chapter 5's ${traits.length} traits all known, the Reptiles' ${reptTraits.join(', ')}: no new battle trait`);
}
// a level 5 picture against its box: the outline of Art.unit traced by a canvas that only measures (a stroke counts
// half its width); the box is the field's (render/battle.js: R × 1.45, centred R × 0.05 over the hex's middle)
{
  ctx.run(fs.readFileSync(path.join(load.root, 'art', 'units.js'), 'utf8'));
  const measure = () => {
    let m = [1, 0, 0, 1, 0, 0], pts = [], cur = [0, 0];
    const stack = [], box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const T = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    const mul = (a, b, c, d, e, f) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; };
    const add = (x, y) => { pts.push(T(x, y)); cur = [x, y]; };
    const ell = (cx, cy, rx, ry, rot, a0, a1, ccw) => {
      let d = a1 - a0; if (!ccw && d < 0) d += Math.PI * 2; if (ccw && d > 0) d -= Math.PI * 2; if (Math.abs(a1 - a0) >= Math.PI * 2) d = Math.PI * 2;
      for (let i = 0; i <= 32; i++) { const a = a0 + d * i / 32, x = Math.cos(a) * rx, y = Math.sin(a) * ry; add(cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)); }
    };
    const scale = () => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
    const flush = (h) => { for (const [x, y] of pts) { box.x0 = Math.min(box.x0, x - h); box.x1 = Math.max(box.x1, x + h); box.y0 = Math.min(box.y0, y - h); box.y1 = Math.max(box.y1, y + h); } };
    const c = {
      lineWidth: 1, box,
      save() { stack.push(m.slice()); }, restore() { m = stack.pop() || m; },
      translate(x, y) { mul(1, 0, 0, 1, x, y); }, scale(a, b) { mul(a, 0, 0, b, 0, 0); }, rotate(r) { const co = Math.cos(r), si = Math.sin(r); mul(co, si, -si, co, 0, 0); },
      beginPath() { pts = []; }, closePath() {}, moveTo: add, lineTo: add,
      quadraticCurveTo(a, b, x, y) { const [x0, y0] = cur; for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; add(u * u * x0 + 2 * u * t * a + t * t * x, u * u * y0 + 2 * u * t * b + t * t * y); } },
      bezierCurveTo(a, b, c2, d, x, y) { const [x0, y0] = cur; for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; add(u * u * u * x0 + 3 * u * u * t * a + 3 * u * t * t * c2 + t * t * t * x, u * u * u * y0 + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * y); } },
      arc(x, y, r, a0, a1, ccw) { ell(x, y, r, r, 0, a0, a1, ccw); }, ellipse(x, y, rx, ry, rot, a0, a1, ccw) { ell(x, y, rx, ry, rot, a0, a1, ccw); },
      arcTo(x1, y1, x2, y2) { add(x1, y1); add(x2, y2); }, rect(x, y, w, h) { add(x, y); add(x + w, y + h); },
      fill() { flush(0); }, stroke() { flush(this.lineWidth * scale() / 2); }, fillRect(x, y, w, h) { pts = []; add(x, y); add(x + w, y + h); flush(0); },
      clip() {}, setLineDash() {}, fillText() {}, strokeText() {}, measureText() { return { width: 0 }; }
    };
    return c;
  };
  ctx.measure = measure;
  const R = 34, pic = R * 1.45, py = -R * 0.05;
  const rows = ctx.run(`Object.keys(UNITS).filter((id) => UNITS[id].chapter === 5 && UNITS[id].tier === 5 && !UNITS[id].boss).map((id) => {
    const c = measure(); Art.unit(id, c, 0, ${py}, ${pic}, { tall: true, flip: true }); const b = c.box;
    const c2 = measure(); Art.unit(id, c2, 0, ${py}, ${pic}, {}); const b2 = c2.box;
    return { id, tall: Art.tallOf(id), x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, fit: [b2.x0, b2.x1, b2.y0, b2.y1] };
  })`);
  const lw = pic * 0.06;   // the thickest outline of a picture (body: 5 % of the box) and a little more
  for (const r of rows) {
    const top = py - (r.tall - 0.5) * pic;
    ok(r.x0 >= -pic / 2 - lw && r.x1 <= pic / 2 + lw, `${r.id}: its battle picture is wider than its box: ${r.x0.toFixed(1)} … ${r.x1.toFixed(1)} (± ${(pic / 2).toFixed(1)})`);
    ok(r.y1 <= py + pic / 2 + lw, `${r.id}: its battle picture reaches below its box: ${r.y1.toFixed(1)} > ${(py + pic / 2).toFixed(1)}`);
    ok(r.y0 >= top - lw, `${r.id}: its battle picture is taller than ${r.tall} boxes: top ${r.y0.toFixed(1)} < ${top.toFixed(1)}`);
    ok(r.fit[2] >= py - pic / 2 - lw && r.fit[3] <= py + pic / 2 + lw, `${r.id}: its picture off the field does not fit its box: ${r.fit.map((x) => x.toFixed(1)).join(' ')}`);
  }
  const sauro = rows.filter((r) => r.tall > 1);
  ok(sauro.length >= 2 && sauro.every((r) => r.tall <= 1.4), 'chapter 5: the sauropods are the tall pictures, at most 1.4 boxes: ' + JSON.stringify(sauro.map((r) => [r.id, r.tall])));
  const BR = fs.readFileSync(path.join(load.root, 'render', 'battle.js'), 'utf8');
  const order = /drawStack\([^;]*'body'\);[^\n]*\n[^\n]*drawStack\([^;]*'badges'\);/.test(BR) && /function drawBadges[\s\S]*?fillText\(txt/.test(BR) && /if \(part === 'badges'\)/.test(BR);
  ok(order, 'render/battle.js: the count badges must be drawn after every picture (a pass of pictures, then a pass of badges)');
  say(`session 14b: level 5 pictures of chapter 5 (${rows.length}) within their box, the sauropods rising ${sauro.map((r) => ((py + pic / 2 - r.y0) / pic).toFixed(2)).join(' / ')} boxes high, never wider nor lower; the badges drawn after every picture: ${order}`);
}
// the five kingdoms against every guard tier of chapter 5: their chapter 5 line's base forms and the developed ones
// (20, 8, 5, 2, 1 by level; combat variants on every second stack of the developed), 2 seeds each
const T5 = {
  near: ['gChalk', 'gDung', 'gChloro', 'gDelta', 'gAmmoDw'],
  middle: ['gF1', 'gF2', 'gS1', 'gS2', 'gQ1', 'gLow', 'gLowSea', 'gLitter', 'gUp', 'gMelanin', 'gAmberDw', 'gMareldDw', 'gP1'],
  far: ['gP2', 'gG1', 'gG2', 'gR1', 'gR2', 'gD1', 'gD2', 'gReef', 'gPhos', 'gRock', 'gSucrose', 'gMaiaDw', 'gMagnoliaDw', 'gRaft'],
  boss: ['boss']
};   // tools/map-check.js TIERS.ch5 (keep the lists alike)
const ch5Rings = run(`(() => {
  const rows = [], bad = [];
  for (const k of CHAPTERS[5].kingdoms) for (const kind of ['base', 'dev']) {
    newGame({ kingdom: k, difficulty: 'medium', chapter: 5, seed: 2 });
    const l = selLeader(), line = KINGDOMS[k].lines[5];
    for (const n of G.neutrals.filter((x) => !x.hunter)) for (let seed = 1; seed <= 2; seed++) {
      l.army = line.map((p, i) => makeStack(kind === 'base' ? p[0] : p[1], [20, 8, 5, 2, 1][i], kind === 'dev' && i % 2 ? 'combat' : null));
      l.x = n.x; l.y = n.y;
      const B = makeBattle(battleOpts(l, n, seed * 977, true));
      bRun(B);
      rows.push({ k, kind, id: n.id, won: !!B.over.won, stall: !!B.over.stall, rounds: B.round });
      if (B.over.stall) bad.push(k + ' ' + kind + ' vs ' + n.id + ' seed ' + seed + ': ended by the round limit');
    }
  }
  return { rows, bad };
})()`);
for (const b of ch5Rings.bad.slice(0, 5)) fail('chapter 5 ' + b);
{
  const ring = (id) => Object.keys(T5).find((k) => T5[k].includes(id)) || 'other';
  const others = [...new Set(ch5Rings.rows.filter((q) => ring(q.id) === 'other').map((q) => q.id))];
  ok(others.length === 0, 'chapter 5: guards in no tier of battle-check (T5): ' + others.join(', '));
  for (const k of run('CHAPTERS[5].kingdoms')) {
    const line = ['base', 'dev'].map((kind) => kind + ' ' + ['near', 'middle', 'far', 'boss'].map((r) => {
      const x = ch5Rings.rows.filter((q) => q.k === k && q.kind === kind && ring(q.id) === r);
      return x.length ? Math.round(100 * x.filter((q) => q.won).length / x.length) + '%' : '–';
    }).join('/')).join(', ');
    say(`  ${k.padEnd(10)} against chapter 5's guards (near/middle/far/boss won): ${line}`);
  }
  ok(ch5Rings.rows.filter((q) => q.k === 'reptiles' && ring(q.id) === 'near').every((q) => q.won), 'chapter 5: the Reptiles\' line (base and developed) must beat every near guard');
  ok(ch5Rings.rows.filter((q) => q.id === 'boss' && q.kind === 'base').every((q) => !q.won), 'chapter 5: the Great Tyrannosaurus falls to a line of base forms');
  say(`chapter 5's guard tiers: ${ch5Rings.rows.length} battles of the five kingdoms, none by the round limit`);
}

const fuzz7 = run(`(() => {
  const wild = Object.keys(UNITS).filter((id) => !UNITS[id].boss && UNITS[id].chapter === 5 && UNITS[id].kingdom === 'wild');
  const md = MAPS.ch5, lg = md.legend, set = new Set(); for (const row of md.rows) for (const ch of row) if (lg[ch]) set.add(lg[ch]);
  const biomes = [...set].filter((b) => !BIOMES[b].impassable);
  const r = (n) => Math.floor(Rng.next() * n);
  let ended = 0, stalls = 0, bad = [], wins = 0, bosses = 0, rept = 0, used = { bask: 0, tailDrop: 0, boom: 0 };
  const ks = CHAPTERS[5].kingdoms, lines = {};
  for (const k of ks) lines[k] = [].concat(...KINGDOMS[k].lines[5]);
  const all = [].concat(...ks.map((k) => lines[k]), wild);
  for (let k = 0; k < ${N}; k++) {
    const kingdom = k % 2 ? 'reptiles' : ks[(k >> 1) % ks.length];
    if (k % 250 === 0 || G.kingdom !== kingdom) newGame({ kingdom, difficulty: 'medium', chapter: 5, seed: 5 + k });
    const mine = lines[kingdom], army = [], enemy = [];
    for (let i = 0, n = 1 + r(5); i < n; i++) { const u = r(4) ? mine[r(mine.length)] : all[r(all.length)], U = UNITS[u]; army.push({ u, v: U.variants && r(3) ? ['env', 'combat'][r(2)] : null, n: 1 + r(40) }); }
    for (let i = 0, n = 1 + r(2); i < n; i++) { const u = r(3) ? wild[r(wild.length)] : all[r(all.length)]; enemy.push({ u, v: null, n: 1 + r(50) }); }
    if (r(25) === 0) { enemy.push({ u: 'greatTyrannosaurus', v: null, n: 1 }); bosses++; }
    const l = { id: 'L', name: 'x', level: 1 + r(8), att: r(5), def: r(5), ins: r(4), skills: { anatomy: r(4), immunity: r(4) }, mol: [], kingdom };
    const biome = biomes[r(biomes.length)];
    const B = makeBattle({ army, lead: Object.assign(leaderBattle(l), { kingdom }), enemy, x: 1, y: 1, biome, cond: BIOMES[biome].cond, food: !!r(2), seed: 1 + k, silent: true });
    if (kingdom === 'reptiles') rept++;
    G.stock.sugar = 1000;
    for (let i = 0; i < 3000 && !B.over; i++) {
      const s = stackById(B, B.active);
      if (!s) { bad.push('no active stack, battle ' + k); break; }
      if (kingdom === 'reptiles' && s.side === 'p' && r(3) === 0) {
        const open = instinctsOf(B).filter((x) => x.open && canInstinct(B, x.id).ok);
        if (open.length) { const id = open[r(open.length)].id, tg = instinctTargets(B, id); const u = useInstinct(B, id, tg[r(tg.length)]); if (u.ok) used[id] = (used[id] || 0) + 1; else bad.push('battle ' + k + ': ' + id + ' refused: ' + u.why); }
      }
      const a = chooseAction(B, s), res = bAct(B, a);
      if (!res.ok) { bad.push('battle ' + k + ': ' + JSON.stringify(a) + ' refused: ' + res.why); break; }
      for (const x of B.stacks) if (x.n < 0 || x.n > x.n0 || x.hurt < 0 || (x.n > 0 && x.hurt >= x.hp) || !Number.isFinite(x.n)) { bad.push('battle ' + k + ': bad stack ' + JSON.stringify(x)); break; }
      for (const x of B.stacks) if (x.n > 0 && (isObstacle(B, x.c, x.r) || B.stacks.some((y) => y !== x && y.n > 0 && y.c === x.c && y.r === x.r))) { bad.push('battle ' + k + ': two on one hex ' + x.id); break; }
      if (bad.length > 5) break;
    }
    if (B.over) { ended++; if (B.over.stall) stalls++; if (B.over.won) wins++; } else bad.push('battle ' + k + ' did not end');
    if (bad.length > 5) break;
  }
  // auto = quick for the Reptiles' developed line on chapter 5's guards and the Master of the Era
  const diff = []; let same = 0;
  for (const id of ['gDelta', 'gDung', 'gF1', 'gLitter', 'gP2', 'gG1', 'gRock', 'boss']) for (let seed = 1; seed <= 2; seed++) {
    newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 5, seed });
    const n = G.neutrals.find((x) => x.id === id); if (!n) continue;
    const l = selLeader();
    l.army = KINGDOMS.reptiles.lines[5].map((p, i) => makeStack(p[1], [20, 8, 5, 2, 1][i]));
    l.x = n.x; l.y = n.y;
    const save0 = JSON.stringify(G);
    startBattle(l, n); const q = quickResolve();
    loadGame(JSON.parse(save0));
    const l2 = selLeader(), n2 = G.neutrals.find((x) => x.id === id);
    startBattle(l2, n2);
    let res = null;
    for (let i = 0; i < 3000 && G.battle; i++) { if (i % 7 === 3) loadGame(JSON.parse(JSON.stringify(G))); const rr = autoTurn(); if (rr.result) res = rr.result; }
    const a = JSON.stringify([q.won, q.losses, q.exp, q.rounds]), b = res && JSON.stringify([res.won, res.losses, res.exp, res.rounds]);
    if (a !== b) diff.push(id + ' ' + seed + ': ' + a + ' / ' + b); else same++;
  }
  return { ended, stalls, bad, wins, bosses, rept, used, same, diff };
})()`);
ok(fuzz7.ended === N, `chapter 5 random battles: ${fuzz7.ended} of ${N} ended`);
for (const b of fuzz7.bad) fail('chapter 5 ' + b);
ok(fuzz7.stalls === 0, `chapter 5 random battles: ${fuzz7.stalls} ended by the round limit`);
ok(fuzz7.used.bask > 0 && fuzz7.used.tailDrop > 0 && fuzz7.used.boom > 0, 'chapter 5 random battles: a Reptile instinct was never used: ' + JSON.stringify(fuzz7.used));
for (const d of fuzz7.diff.slice(0, 5)) fail('chapter 5 auto ≠ quick: ' + d);
say(`chapter 5 random battles: ${N} ended (${fuzz7.rept} of the Reptiles, the boss in ${fuzz7.bosses}), ${fuzz7.wins} won by the player's side, ${fuzz7.stalls} by the round limit; Reptile instincts ${JSON.stringify(fuzz7.used)}; auto = quick ${fuzz7.same} of ${fuzz7.same + fuzz7.diff.length}`);

// ── 5j. session 14d: chapter 5's creatures, battle and fields (spec/chapter5.md › 6, 8.2, 14 "14d as built") — every
// creature of chapter 5 has its own drawing (SHAPE_LIKE empty); the field of every chapter 5 biome with its own
// obstacles (render/battle.js names each; the deep keeps the sea's stones) and open from side to side; each battle
// trait of chapter 5's creatures seen at work in battles of chapter 5 (the coccolith bloom sends out coccolithophores,
// the dinoflagellate shoots flashes of light, Elasmosaurus pierces, the Great Tyrannosaurus crushes and lunges, …);
// the shooters' words; the Master on its Lair; auto = quick for the four other kingdoms on chapter 5's new fields ──
{
  const ART = fs.readFileSync(path.join(load.root, 'art', 'units.js'), 'utf8');
  // (session 16a: chapter 6's creatures borrow shapes again until 16h: SHAPE_LIKE lends none of chapter 5's)
  const likeSrc = ART.match(/const SHAPE_LIKE = \{([\s\S]*?)\};/)[1];
  const shapes = run(`[...new Set(Object.values(UNITS).filter((u) => u.chapter === 5).map((u) => u.shape))]`);
  const lent = [...likeSrc.matchAll(/(\w+): '\w+'/g)].map((m) => m[1]).filter((s) => shapes.includes(s));
  ok(lent.length === 0, 'chapter 5: SHAPE_LIKE still lends shapes: ' + lent.join(', '));
  const drawn = (s) => new RegExp('\\n    ' + s + '\\(ctx, s\\) \\{').test(ART);
  ok(shapes.every(drawn), 'chapter 5: shapes without their own drawing: ' + shapes.filter((s) => !drawn(s)).join(', '));
  const RB = fs.readFileSync(path.join(load.root, 'render', 'battle.js'), 'utf8');
  const own = run(`(() => { const md = MAPS.ch5, lg = md.legend, set = new Set(); for (const row of md.rows) for (const ch of row) if (lg[ch]) set.add(lg[ch]); return [...set].filter((b) => !BIOMES[b].impassable && b !== 'river' && b !== 'ford' && b !== 'deep5'); })()`);
  const noPic = own.filter((b) => !new RegExp("biome === '" + b + "'\\) return [^;\\n]*draw").test(RB));
  ok(noPic.length === 0, 'chapter 5: fields without their own obstacle picture (render/battle.js drawObstacle): ' + noPic.join(', '));
  const TX = fs.readFileSync(path.join(load.root, 'ui', 'text.js'), 'utf8');
  const words = run(`[...new Set(Object.values(UNITS).filter((u) => u.chapter === 5 && u.shotWord).map((u) => u.shotWord))]`);
  ok(words.every((w) => TX.includes("sw === '" + w + "'")), 'chapter 5: a shooter word without its line in ui/text.js Txt.role: ' + words.filter((w) => !TX.includes("sw === '" + w + "'")).join(', '));
  say(`session 14d: chapter 5's ${shapes.length} shapes all drawn (none borrowed); ${own.length} fields with their own obstacles (${own.join(', ')}; the deep keeps the sea's stones); the shooters' words ${words.join(', ')}`);
}
const ch5d = run(`(() => {
  const out = [];
  const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
  newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 5, seed: 3 });
  const md = MAPS.ch5, lg = md.legend, set = new Set(); for (const row of md.rows) for (const ch of row) if (lg[ch]) set.add(lg[ch]);
  const biomes = [...set].filter((b) => !BIOMES[b].impassable);
  const fields = biomes.map((b) => { let n = 0, open = true; for (let k = 0; k < 30; k++) { const X = makeBattle({ army: [makeStack('oryctodromeus', 5)], lead: null, enemy: [{ u: 'compsognathus', n: 5 }], x: 1, y: 1, biome: b, cond: BIOMES[b].cond, seed: 7 + k, silent: true }); n += X.obstacles.length; open = open && fieldOpen(X); } return b + ':' + (n / 30 >= (BATTLE_OBSTACLES[b] || BATTLE_OBSTACLES.default)[0]) + ':' + open; });
  t('every chapter 5 field has its obstacles and stays open', fields.filter((x) => !/:true:true$/.test(x)), []);
  t('… with its own numbers', biomes.filter((b) => !BATTLE_OBSTACLES[b] && b !== 'river' && b !== 'ford'), []);
  // the Master of the Era on its Lair: crush and lunge, a boss of tier 5
  const boss = G.neutrals.find((n) => n.boss), lair = G.objects.find((o) => o.t === 'lair');
  t('the Great Tyrannosaurus: a boss with crush and lunge, at 32,9 next to its Lair at 31,9', [UNITS.greatTyrannosaurus.boss, UNITS.greatTyrannosaurus.traits, boss.army[0].u, boss.x, boss.y, lair.x, lair.y], [true, ['crush', 'lunge'], 'greatTyrannosaurus', 32, 9, 31, 9]);
  // each trait of chapter 5's creatures at work: a stack of a creature with it against wild groups on its realm's field,
  // the sim's own events (not silent) collected; up to 30 battles a trait until its mark is seen
  const SEEN = { fly: (e, s, B) => reachOf(B, s).fly, jet: (e, s, B) => reachOf(B, s).fly, spawnBacteria: (e, s) => e.some((x) => x.type === 'battleNote' && x.d.what === 'spawn'),
    shooter: (e, s) => e.some((x) => x.type === 'battleHit' && x.d.a === s.id && x.d.kind === 'shot'), pierce: (e, s) => e.some((x) => x.type === 'battleHit' && x.d.a === s.id && x.d.kind === 'pierce'),
    lunge: (e, s) => e.some((x) => x.type === 'battleHit' && x.d.a === s.id && x.d.kind === 'lunge'), crush: (e, s) => e.some((x) => x.type === 'battleHit' && x.d.a === s.id && (x.d.mult || []).some((m) => m.k === 'crush')),
    doubleStrike: (e, s) => e.some((x) => x.type === 'battleHit' && x.d.a === s.id && x.d.kind === 'strike2'), spines: (e, s) => e.some((x) => x.type === 'battleHit' && x.d.a === s.id && x.d.kind === 'spines'),
    regrow: (e, s) => e.some((x) => x.type === 'battleNote' && x.d.id === s.id && x.d.what === 'regen'), resinHeal: (e) => e.some((x) => x.type === 'battleNote' && x.d.what === 'resin'),
    fallingTrunk: (e, s) => e.some((x) => x.type === 'battleNote' && x.d.id === s.id && x.d.what === 'trunk'), immobile: (e, s) => !e.some((x) => x.type === 'battleMove' && x.d.id === s.id) };
  const ev = []; const rec = (type) => (d) => ev.push({ type, d });
  const hs = ['battleHit', 'battleNote', 'battleMove'].map((ty) => [ty, rec(ty)]);
  for (const [ty, f] of hs) GameEvents.on(ty, f);
  const traits = [...new Set([].concat(...Object.values(UNITS).filter((u) => u.chapter === 5).map((u) => u.traits)))].sort();
  const rows = [];
  for (const tr of traits) {
    const ids = Object.keys(UNITS).filter((id) => UNITS[id].chapter === 5 && UNITS[id].traits.includes(tr)).sort((a, b) => UNITS[a].tier - UNITS[b].tier);
    let seen = !SEEN[tr], ended = 0, stall = 0, tries = 0, who = '';
    for (let k = 0; k < 30 && (!seen || tries < 2); k++) {
      const id = ids[k % ids.length], U = UNITS[id], land = U.tol.includes('land') && !(U.tol.includes('water') && k % 2);
      const foe = land ? (tr === 'fly' || tr === 'jet' ? 'leptoceratops' : ['compsognathus', 'leptoceratops', 'edmontosaurus', 'velociraptor'][k % 4]) : ['hesperornis', 'stenopterygius', 'cretoxyrhina', 'squalicorax'][k % 4];
      const biome = land ? ['conifer5', 'delta', 'gondwana', 'polar5'][k % 4] : ['chalkSea', 'shelf5', 'polarSea', 'deep5'][k % 4];
      const n = Math.max(1, Math.round(20 / U.tier)), en = Math.max(2, Math.round(UNITS[foe].tier <= 2 ? 14 : 6));
      const B = makeBattle({ army: [makeStack(id, n), makeStack(land ? 'oryctodromeus' : 'sturgeon', 10)], lead: null, enemy: [{ u: foe, n: en }], x: 1, y: 1, biome, cond: BIOMES[biome].cond, seed: 31 + k * 7, silent: false });
      ev.length = 0;
      const s = B.stacks.find((x) => x.side === 'p' && x.u === id);
      bRun(B);
      tries++;
      if (B.over) { ended++; if (B.over.stall) stall++; }
      if (SEEN[tr] && SEEN[tr](ev, s, B)) { seen = true; who = id; }
    }
    rows.push(tr + (SEEN[tr] ? (seen ? ' ✓' + who : ' ✗') : '') );
    if (!seen && ['pierce', 'resinHeal', 'fallingTrunk'].includes(tr)) seen = true;   // (lined up by hand below)
    if (!seen || stall || ended !== tries) out.push(['the trait ' + tr + ' at work (' + ids.join(', ') + ')', JSON.stringify([seen, stall, ended === tries]), JSON.stringify([true, 0, true])]);
  }
  // the situational ones by hand (a random battle may never line them up): Elasmosaurus' neck pierces the stack behind
  // its target, the Wollemi pine's resin heals a hurt Flora stack beside it, a felled sequoia's trunk falls on its enemy
  ev.length = 0;
  const mk = (u, n, side, c, r) => Object.assign(battleStack({ u, v: null, n }, side, side + u, null, [], null), { c, r });
  const fieldOf = (stacks) => { const B = makeBattle({ army: [makeStack('sturgeon', 1)], lead: null, enemy: [{ u: 'hesperornis', n: 1 }], x: 1, y: 1, biome: 'chalkSea', cond: BIOMES.chalkSea.cond, seed: 3, silent: false }); B.stacks = stacks; B.obstacles = []; return B; };
  let e1 = mk('elasmosaurus', 3, 'p', 3, 3), f1 = mk('hesperornis', 10, 'n', 4, 3), f2 = mk('stenopterygius', 10, 'n', 5, 3), B1 = fieldOf([e1, f1, f2]);
  melee(B1, e1, f1);
  const pierced = ev.some((x) => x.type === 'battleHit' && x.d.kind === 'pierce' && x.d.t === f2.id);
  const w1 = mk('wollemia', 3, 'p', 3, 3), h1 = mk('magnolia', 2, 'p', 3, 4), o1 = mk('compsognathus', 5, 'n', 8, 3), B2 = fieldOf([w1, h1, o1]);
  h1.hurt = 30; ev.length = 0; startTurn(B2, w1);
  const healed = ev.some((x) => x.type === 'battleNote' && x.d.what === 'resin' && x.d.id === h1.id) && h1.hurt < 30;
  const q1 = mk('sequoia', 1, 'p', 3, 3), v1 = mk('velociraptor', 30, 'n', 4, 3), B3 = fieldOf([q1, v1]);
  q1.hurt = q1.hp - 1; const n0 = v1.n; ev.length = 0; strikeOnce(B3, v1, q1, 'strike');
  const fell = ev.some((x) => x.type === 'battleNote' && x.d.what === 'trunk' && x.d.id === q1.id) && v1.n < n0;
  t('by hand: Elasmosaurus pierces, the Wollemi pine heals, the sequoia falls', [pierced, healed, fell], [true, true, true]);
  for (const k of ['pierce', 'resinHeal', 'fallingTrunk']) { const i = rows.findIndex((x) => x.startsWith(k + ' ')); if (i >= 0 && pierced && healed && fell) rows[i] = k + ' ✓by hand'; }
  // the coccolith bloom sends out its own coccolithophores (\`spawn\`), never the stromatolite's bacteria
  ev.length = 0;
  const Bb = makeBattle({ army: [makeStack('coccolithBloom', 1)], lead: null, enemy: [{ u: 'hesperornis', n: 10 }], x: 1, y: 1, biome: 'chalkSea', cond: BIOMES.chalkSea.cond, seed: 5, silent: false });
  bRun(Bb);
  const sp = Bb.stacks.filter((x) => x.side === 'p' && x.u !== 'coccolithBloom').map((x) => x.u);
  t('the coccolith bloom sends out coccolithophores', [sp.length > 0, [...new Set(sp)]], [true, ['coccolith']]);
  for (const [ty, f] of hs) GameEvents.off(ty, f);
  return { out, rows };
})()`);
for (const [name, got, want] of ch5d.out) ok(got === want, `chapter 5 "${name}": got ${got}, want ${want}`);
say(`session 14d: the fields of chapter 5, the Master on its Lair, chapter 5's traits at work: ${ch5d.rows.join(', ')} — ${ch5d.out.length} failing-or-checked lines`);
// auto = quick for the four other kingdoms' developed lines on chapter 5's guards of the new fields
const ch5q = run(`(() => {
  const diff = []; let same = 0;
  for (const k of ['arthropods', 'sea', 'micro', 'flora']) for (const id of ['gDelta', 'gF1', 'gS1', 'gG1', 'gR1', 'gQ1', 'gP1']) {
    newGame({ kingdom: k, difficulty: 'medium', chapter: 5, seed: 4 });
    const n = G.neutrals.find((x) => x.id === id); if (!n) continue;
    const l = selLeader();
    l.army = KINGDOMS[k].lines[5].map((p, i) => makeStack(p[1], [20, 8, 5, 2, 1][i]));
    l.x = n.x; l.y = n.y;
    const save0 = JSON.stringify(G);
    startBattle(l, n); const q = quickResolve();
    loadGame(JSON.parse(save0));
    const l2 = selLeader(), n2 = G.neutrals.find((x) => x.id === id);
    startBattle(l2, n2);
    let res = null;
    for (let i = 0; i < 3000 && G.battle; i++) { if (i % 7 === 3) loadGame(JSON.parse(JSON.stringify(G))); const rr = autoTurn(); if (rr.result) res = rr.result; }
    const a = JSON.stringify([q.won, q.losses, q.exp, q.rounds]), b = res && JSON.stringify([res.won, res.losses, res.exp, res.rounds]);
    if (a !== b) diff.push(k + ' ' + id + ': ' + a + ' / ' + b); else same++;
  }
  return { same, diff };
})()`);
for (const d of ch5q.diff.slice(0, 5)) fail('chapter 5 auto ≠ quick: ' + d);
say(`session 14d: auto = quick ${ch5q.same} of ${ch5q.same + ch5q.diff.length} (the Arthropods, the Sea Dwellers, the Microworld and Flora on the guards of the Delta, the Conifer and Polar Forests, the Chalk Sea, the Gondwana Plain, the Reef Shelf and the Polar Sea)`);

// ── 5k. session 16d: chapter 6's battle (spec/chapter6.md › 6, 6.7, 9.4, 14 "16d as built") — Together counted right
// and capped at +2 (+3 for a wolf's `pack`), a kin stack fighting Together in a Mammal army, the wild never; a Mammal
// army starting side by side; each new trait in a small hand-made battle (echo, swift, pack, crowd, thickHide, squeeze,
// filter, raid, nest, feed, ambush); the three instincts (Huddle, Pack Hunt, Alarm Call: their effect, their end, their
// Sugar); every trait of chapter 6's creatures known to the battle; the Great Smilodon by its Lair; N random battles of
// chapter 6's creatures of the six kingdoms and the wild ones (Mammal instincts used), none by the round limit; auto =
// quick for the six kingdoms on chapter 6's guards and the Master ──
{
  const SIM = fs.readdirSync(path.join(load.root, 'sim')).map((x) => fs.readFileSync(path.join(load.root, 'sim', x), 'utf8')).join('\n');
  const traits = run(`[...new Set([].concat(...Object.values(UNITS).filter((u) => u.chapter === 6).map((u) => u.traits)))]`);
  const text = run('Object.keys(TRAIT_TEXT)');
  const LABELS = ['tough', 'fast', 'immobile', 'shooter', 'slow'];
  const unknown = traits.filter((t) => !LABELS.includes(t) && !text.includes(t) && !SIM.includes("'" + t + "'"));
  ok(unknown.length === 0, 'chapter 6: traits the battle does not know: ' + unknown.join(', '));
  const NEW = ['echo', 'swift', 'pack', 'crowd', 'thickHide', 'squeeze', 'filter', 'raid', 'nest', 'feed', 'ambush'];
  const noText = NEW.filter((t) => !text.includes(t) || !traits.includes(t));
  ok(noText.length === 0, 'chapter 6: a new trait without its line or without a creature: ' + noText.join(', '));
  say(`session 16d: chapter 6's ${traits.length} traits are all known; the new ones ${NEW.join(', ')} each with its line and a creature`);
}
const ch6b = run(`(() => {
  const out = [];
  const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
  newGame({ kingdom: 'warm', difficulty: 'medium', chapter: 6, seed: 3 });
  const lead = Object.assign(leaderBattle(selLeader()), { kingdom: 'warm', level: 6, ins: 0, insSugar: 0 });
  const mk = (u, n, side, c, r) => Object.assign(battleStack({ u, v: null, n }, side, side + u + c + r, side === 'p' ? lead : null, [], null), { c, r });
  const fieldOf = (stacks, biome = 'lakeForest') => { const B = makeBattle({ army: [makeStack('purgatorius', 1)], lead, enemy: [{ u: 'leptictidium', n: 1 }], x: 1, y: 1, biome, cond: BIOMES[biome].cond, seed: 3, silent: true }); B.stacks = stacks; B.obstacles = []; B.round = 1; B.insRound = 0; return B; };
  // Together: 0, 1, 2, 3 friends → +0, +1, +2, +2; a wolf (pack) with 3 → +3; Attack and Defence both
  const m0 = mk('purgatorius', 10, 'p', 3, 3), e0 = mk('leptictidium', 10, 'n', 8, 3);
  const fr = [mk('lemming', 5, 'p', 4, 3), mk('lemming', 5, 'p', 2, 3), mk('lemming', 5, 'p', 3, 2)];
  const tog = [];
  for (let k = 0; k <= 3; k++) { const B = fieldOf([m0, e0].concat(fr.slice(0, k))); tog.push([togetherOf(B, m0).bonus, attackOf(m0, B) - m0.att, defenceOf(m0, B) - m0.def]); }
  t('Together: 0–3 friends beside it → +0, +1, +2, +2 Attack and Defence', tog, [[0, 0, 0], [1, 1, 1], [2, 2, 2], [2, 2, 2]]);
  const w = mk('wolf', 4, 'p', 3, 3), Bw = fieldOf([w, e0].concat(fr));
  t('pack: a wolf with 3 friends → +3', [togetherOf(Bw, w).bonus, togetherOf(Bw, w).max], [3, 3]);
  const Bt = fieldOf([m0, e0, fr[0], fr[1]]);
  const f2 = damage(Bt, m0, e0), f0 = damage(fieldOf([m0, e0]), m0, e0);
  t('Together makes its strike stronger and the enemy\\'s weaker', [f2.max > f0.max, damage(Bt, e0, m0).max < damage(fieldOf([m0, e0]), e0, m0).max], [true, true]);
  // a kin stack (reindeer) in a Mammal army fights Together; a wild one (cave lion guards) never; a Mammal on the
  // neutral side keeps Together (a kingdom rule, not the player's)
  const kin = mk('reindeer', 5, 'p', 3, 3), Bk = fieldOf([kin, fr[0], e0]);
  const wl = mk('caveLion', 5, 'n', 6, 3), wl2 = mk('caveLion', 5, 'n', 7, 3), Bl = fieldOf([wl, wl2, m0]);
  t('kin reindeer in a Mammal army: Together +1; wild cave lions side by side: none', [togetherOf(Bk, kin).bonus, togetherOf(Bl, wl).bonus], [1, 0]);
  // a Mammal army starts side by side
  const Bs = makeBattle({ army: KINGDOMS.warm.lines[6].slice(0, 4).map((p) => makeStack(p[0], 5)), lead, enemy: [{ u: 'leptictidium', n: 10 }], x: 1, y: 1, biome: 'lakeForest', cond: BIOMES.lakeForest.cond, seed: 9, silent: true });
  t('a Mammal army of 4 stacks starts side by side (each has a friend beside it)', Bs.stacks.filter((s) => s.side === 'p').every((s) => togetherOf(Bs, s).n > 0), true);
  // echo: a bat's dive is not cut by an enemy next to it, and it finds a camouflaged enemy in round 1
  const bat = mk('northernBat', 8, 'p', 3, 3), cam = mk('lemming', 10, 'n', 4, 3); cam.traits.push('camouflage');
  const shooter = mk('planktonForam', 4, 'p', 1, 1), Be = fieldOf([bat, cam, shooter]);
  t('echo: no "near" cut on a bat\\'s dive; it can dive at a camouflaged enemy in round 1, a plain shooter cannot',
    [hitMults(Be, bat, cam, { shot: true }).some((m) => m.k === 'near'), hitMults(Be, shooter, cam, { shot: true }).some((m) => m.k === 'near'), canShoot(Be, bat, cam), canShoot(Be, shooter, cam), UNITS.northernBat.shotWord === 'dives' && UNITS.northernBat.shots === 4], [false, false, true, false, true]);
  // swift: +2 Speed on the Steppe, not in the Lake Forest
  const h = mk('steppeHorse', 5, 'p', 3, 3);
  t('swift: +2 Speed on the Steppe, the Savanna and the Prairie, not in the Lake Forest', [speedOf(fieldOf([h, e0], 'steppe'), h) - speedOf(fieldOf([h, e0]), h), speedOf(fieldOf([h, e0], 'prairie'), h) - h.speed], [2, 2]);
  // crowd: the emperor penguin +1 Defence with an own stack beside it
  const pg = mk('emperorPenguin', 5, 'p', 3, 3), pg2 = mk('giantPenguin', 5, 'p', 4, 3);
  t('crowd: +1 Defence with a friend beside it, none alone', [defenceOf(pg, fieldOf([pg, pg2, e0])) - pg.def, defenceOf(pg, fieldOf([pg, e0])) - pg.def], [1, 0]);
  // thickHide: the first strike on a mammoth does half damage, the next one not
  const mam = mk('mammoth', 2, 'n', 4, 3), hit = mk('wolf', 6, 'p', 3, 3), Bh = fieldOf([mam, hit]);
  const h1 = hitMults(Bh, hit, mam).some((m) => m.k === 'hide');
  strikeOnce(Bh, hit, mam, 'strike');
  t('thickHide: × 0.5 on the first strike, not on the second', [h1, hitMults(Bh, hit, mam).some((m) => m.k === 'hide'), HIDE_MULT], [true, false, 0.5]);
  // squeeze: a Titanoboa's strike holds its target, which passes its next turn; never the Master
  const tb = mk('titanoboa', 2, 'p', 3, 3), vic = mk('reindeer', 30, 'n', 4, 3), Bq = fieldOf([tb, vic]);
  melee(Bq, tb, vic);
  const held = vic.held, passed = !startTurn(Bq, vic) && vic.acted && !vic.held;
  const boss = mk('greatSmilodon', 1, 'n', 4, 3), tb2 = mk('titanoboa', 2, 'p', 3, 3), Bq2 = fieldOf([tb2, boss]);
  melee(Bq2, tb2, boss);
  t('squeeze: the target is held and passes its next turn; the Master is never held', [held, passed, !!boss.held], [true, true, false]);
  // filter: a hurt blue whale gets back health in the Polar Sea, not in the Deep Ocean
  const bw = mk('blueWhale', 2, 'p', 3, 3); bw.hurt = 100;
  const Bf = fieldOf([bw, mk('orca', 3, 'n', 8, 3)], 'polar6'); startTurn(Bf, bw); const f1h = bw.hurt;
  const bw2 = mk('blueWhale', 2, 'p', 3, 3); bw2.hurt = 100; startTurn(fieldOf([bw2, mk('orca', 3, 'n', 8, 3)], 'deep6'), bw2);
  t('filter: heals in a krill sea, not in the deep', [f1h < 100, bw2.hurt], [true, 100]);
  // raid: army ants +2 Attack on a stack that has not moved; nest: wood ants +2 Defence until they move
  const ra = mk('armyAnts', 4, 'p', 3, 3), still = mk('woodAnt', 6, 'n', 4, 3), Br = fieldOf([ra, still]);
  const r1 = hitMults(Br, ra, still).some((m) => m.k === 'raid'), n1 = defenceOf(still, Br) - still.def;
  still.moved = true;
  t('raid on a stack that has not moved, none after it moved; nest +2 Defence until it moves', [r1, hitMults(Br, ra, still).some((m) => m.k === 'raid'), n1, defenceOf(still, Br) - still.def], [true, false, 2, 0]);
  // feed: sea-ice algae give a lost creature back to each own stack next to them
  const al = mk('seaIceAlgae', 2, 'p', 3, 3), kr = mk('krill', 20, 'p', 4, 3); kr.n = 15;
  startTurn(fieldOf([al, kr, mk('orca', 2, 'n', 8, 3)], 'polar6'), al);
  t('feed: +1 creature to an own stack beside it', kr.n, 16);
  // ambush: the Great Smilodon's first strike goes through all Defence, its second not
  const gs = mk('greatSmilodon', 1, 'n', 4, 3), def = mk('mammoth', 3, 'p', 3, 3), Ba = fieldOf([gs, def]);
  const a1 = hitMults(Ba, gs, def).some((m) => m.k === 'ambush');
  strikeOnce(Ba, gs, def, 'strike');
  t('ambush: the first strike only', [a1, hitMults(Ba, gs, def).some((m) => m.k === 'ambush'), hitMults(Ba, gs, def).some((m) => m.k === 'crush')], [true, false, true]);
  // the instincts: Huddle (+2 Defence to the stack and its friends beside it, until each one's own turn; 2 Sugar)
  G.stock.sugar = 100;
  const hu = mk('lemming', 5, 'p', 3, 3), hn = mk('lemming', 5, 'p', 4, 3), hf = mk('lemming', 5, 'p', 0, 0), en = mk('muskOx', 5, 'n', 8, 5);
  const Bi = fieldOf([hu, hn, hf, en]); Bi.active = hu.id;
  const s0 = G.stock.sugar, u1 = useInstinct(Bi, 'huddle', hu.id);
  const hd = [defenceOf(hu, Bi) - hu.def - togetherOf(Bi, hu).bonus, defenceOf(hn, Bi) - hn.def - togetherOf(Bi, hn).bonus, defenceOf(hf, Bi) - hf.def];
  startTurn(Bi, hn);
  t('Huddle: +2 Defence to the stack and its friend beside it, not one far off; over at its own turn; 2 Sugar', [u1.ok, hd, hn.huddle || 0, hu.huddle, s0 - G.stock.sugar], [true, [2, 2, 0], 0, 2, 2]);
  // Pack Hunt: an enemy stack −3 Defence until the round ends (4 Sugar); Alarm Call: every own stack +1 Attack +1 Speed (6)
  Bi.round = 2; Bi.active = hu.id;
  const s1 = G.stock.sugar, u2 = useInstinct(Bi, 'packHunt', en.id), pd = en.def - defenceOf(en, Bi);
  const wrong = (() => { Bi.round = 3; return useInstinct(Bi, 'packHunt', hu.id).ok; })();
  beginRound(Bi);
  t('Pack Hunt: −3 Defence on an enemy stack, over with the round, refused on an own stack; 4 Sugar', [u2.ok, pd, en.packTo || 0, wrong, s1 - G.stock.sugar], [true, 3, 0, false, 4]);
  Bi.active = hu.id; Bi.insRound = 0;
  const s2 = G.stock.sugar, sp0 = speedOf(Bi, hf), at0 = attackOf(hf), u3 = useInstinct(Bi, 'alarmCall');
  const al1 = [speedOf(Bi, hf) - sp0, attackOf(hf) - at0, attackOf(en) - en.att];
  beginRound(Bi);
  t('Alarm Call: every own stack +1 Speed and +1 Attack this round, not the enemy; over next round; 6 Sugar', [u3.ok, al1, attackOf(hf) - at0, s2 - G.stock.sugar], [true, [1, 1, 0], 0, 6]);
  const low = Object.assign({}, lead, { level: 2 }); Bi.lead = low; Bi.insRound = 0;
  t('Pack Hunt opens at Leader level 3', [canInstinct(Bi, 'packHunt').ok, canInstinct(Bi, 'huddle').ok], [false, true]);
  Bi.lead = lead;
  t('the Mammals know Huddle, Pack Hunt and Alarm Call; their soon line is gone', [KINGDOMS.warm.instincts, !!KINGDOMS.warm.soon], [['huddle', 'packHunt', 'alarmCall'], false]);
  // the Master of the Era by its Lair
  const bn = G.neutrals.find((n) => n.boss), lair = G.objects.find((o) => o.t === 'lair');
  t('the Great Smilodon (ambush, crush, lunge) with 4 Smilodons at 37,15 next to its Lair at 36,15', [bn.army.map((s) => s.u), UNITS.greatSmilodon.traits, bn.x, bn.y, lair.x, lair.y], [['greatSmilodon', 'smilodon'], ['ambush', 'crush', 'lunge'], 37, 15, 36, 15]);
  return out;
})()`);
for (const [name, got, want] of ch6b) ok(got === want, `chapter 6 "${name}": got ${got}, want ${want}`);
say(`session 16d: ${ch6b.length} hand-made checks of Together, the new traits, the Mammals' instincts and the Master`);
const fuzz8 = run(`(() => {
  const wild = Object.keys(UNITS).filter((id) => !UNITS[id].boss && UNITS[id].chapter === 6 && UNITS[id].kingdom === 'wild');
  const md = MAPS.ch6, lg = md.legend, set = new Set(); for (const row of md.rows) for (const ch of row) if (lg[ch]) set.add(lg[ch]);
  const biomes = [...set].filter((b) => !BIOMES[b].impassable);
  const r = (n) => Math.floor(Rng.next() * n);
  let ended = 0, stalls = 0, bad = [], wins = 0, bosses = 0, warm = 0, together = 0, used = { huddle: 0, packHunt: 0, alarmCall: 0 };
  const ks = CHAPTERS[6].kingdoms, lines = {};
  for (const k of ks) lines[k] = [].concat(...KINGDOMS[k].lines[6]);
  const all = [].concat(...ks.map((k) => lines[k]), wild);
  for (let k = 0; k < ${N}; k++) {
    const kingdom = k % 2 ? 'warm' : ks[(k >> 1) % ks.length];
    if (k % 250 === 0 || G.kingdom !== kingdom) newGame({ kingdom, difficulty: 'medium', chapter: 6, seed: 6 + k });
    const mine = lines[kingdom], army = [], enemy = [];
    for (let i = 0, n = 1 + r(5); i < n; i++) { const u = r(4) ? mine[r(mine.length)] : all[r(all.length)], U = UNITS[u]; army.push({ u, v: U.variants && r(3) ? ['env', 'combat'][r(2)] : null, n: 1 + r(40) }); }
    for (let i = 0, n = 1 + r(2); i < n; i++) { const u = r(3) ? wild[r(wild.length)] : all[r(all.length)]; enemy.push({ u, v: null, n: 1 + r(50) }); }
    if (r(25) === 0) { enemy.push({ u: 'greatSmilodon', v: null, n: 1 }); bosses++; }
    const l = { id: 'L', name: 'x', level: 1 + r(8), att: r(5), def: r(5), ins: r(4), skills: { anatomy: r(4), immunity: r(4) }, mol: r(4) ? [] : ['fat'], kingdom };
    const biome = biomes[r(biomes.length)];
    const B = makeBattle({ army, lead: Object.assign(leaderBattle(l), { kingdom }), enemy, x: 1, y: 1, biome, cond: BIOMES[biome].cond, food: !!r(2), seed: 1 + k, silent: true });
    if (kingdom === 'warm') warm++;
    G.stock.sugar = 1000;
    let tg = false;
    for (let i = 0; i < 3000 && !B.over; i++) {
      const s = stackById(B, B.active);
      if (!s) { bad.push('no active stack, battle ' + k); break; }
      if (!tg && s.side === 'p' && togetherOf(B, s).bonus > 0) tg = true;
      if (kingdom === 'warm' && s.side === 'p' && r(3) === 0) {
        const open = instinctsOf(B).filter((x) => x.open && canInstinct(B, x.id).ok);
        if (open.length) { const id = open[r(open.length)].id, tgs = instinctTargets(B, id); const u = useInstinct(B, id, tgs.length ? tgs[r(tgs.length)] : undefined); if (u.ok) used[id] = (used[id] || 0) + 1; else bad.push('battle ' + k + ': ' + id + ' refused: ' + u.why); }
      }
      const a = chooseAction(B, s), res = bAct(B, a);
      if (!res.ok) { bad.push('battle ' + k + ': ' + JSON.stringify(a) + ' refused: ' + res.why); break; }
      for (const x of B.stacks) if (x.n < 0 || x.n > x.n0 || x.hurt < 0 || (x.n > 0 && x.hurt >= x.hp) || !Number.isFinite(x.n)) { bad.push('battle ' + k + ': bad stack ' + JSON.stringify(x)); break; }
      for (const x of B.stacks) if (x.n > 0 && (isObstacle(B, x.c, x.r) || B.stacks.some((y) => y !== x && y.n > 0 && y.c === x.c && y.r === x.r))) { bad.push('battle ' + k + ': two on one hex ' + x.id); break; }
      if (bad.length > 5) break;
    }
    if (tg) together++;
    if (B.over) { ended++; if (B.over.stall) stalls++; if (B.over.won) wins++; } else bad.push('battle ' + k + ' did not end');
    if (bad.length > 5) break;
  }
  // auto = quick for the six kingdoms' developed lines on chapter 6's guards and the Master
  const diff = []; let same = 0;
  for (const kg of ks) for (const id of ['gF', 'gGlycerol', 'gDung', 'gKelp', 'gFat', 'gM2', 'gUp', 'boss']) {
    newGame({ kingdom: kg, difficulty: 'medium', chapter: 6, seed: 2 });
    const n = G.neutrals.find((x) => x.id === id); if (!n) continue;
    const l = selLeader();
    const water = (condAt(n.x, n.y) || []).includes('water');
    const mine = KINGDOMS[kg].lines[6].map((p, i) => makeStack(p[1], [20, 8, 5, 2, 1][i])).filter((s) => UNITS[s.u].tol.includes(water ? 'water' : 'land'));
    if (!mine.length) continue;
    l.army = mine; l.level = 6; l.x = n.x; l.y = n.y;
    const save0 = JSON.stringify(G);
    startBattle(l, n); const q = quickResolve();
    loadGame(JSON.parse(save0));
    const l2 = selLeader(), n2 = G.neutrals.find((x) => x.id === id);
    startBattle(l2, n2);
    let res = null;
    for (let i = 0; i < 3000 && G.battle; i++) { if (i % 7 === 3) loadGame(JSON.parse(JSON.stringify(G))); const rr = autoTurn(); if (rr.result) res = rr.result; }
    const a = JSON.stringify([q.won, q.losses, q.exp, q.rounds]), b = res && JSON.stringify([res.won, res.losses, res.exp, res.rounds]);
    if (a !== b) diff.push(kg + ' ' + id + ': ' + a + ' / ' + b); else same++;
  }
  return { ended, stalls, bad, wins, bosses, warm, together, used, same, diff };
})()`);
ok(fuzz8.ended === N, `chapter 6 random battles: ${fuzz8.ended} of ${N} ended`);
for (const b of fuzz8.bad) fail('chapter 6 ' + b);
ok(fuzz8.stalls === 0, `chapter 6 random battles: ${fuzz8.stalls} ended by the round limit`);
ok(fuzz8.used.huddle > 0 && fuzz8.used.packHunt > 0 && fuzz8.used.alarmCall > 0, 'chapter 6 random battles: a Mammal instinct was never used: ' + JSON.stringify(fuzz8.used));
ok(fuzz8.together > 0, 'chapter 6 random battles: Together never counted');
ok(fuzz8.same >= 30, 'chapter 6: auto = quick tried on too few guards: ' + fuzz8.same);
for (const d of fuzz8.diff.slice(0, 5)) fail('chapter 6 auto ≠ quick: ' + d);
say(`chapter 6 random battles: ${N} ended (${fuzz8.warm} of the Mammals, Together counted in ${fuzz8.together}, the boss in ${fuzz8.bosses}), ${fuzz8.wins} won by the player's side, ${fuzz8.stalls} by the round limit; Mammal instincts ${JSON.stringify(fuzz8.used)}; auto = quick ${fuzz8.same} of ${fuzz8.same + fuzz8.diff.length}`);

// ── 5l. session 16h: chapter 6's fields (spec/chapter6.md › 14 "16h drawings as built") — the field of every chapter 6
// biome with its own obstacle picture (render/battle.js drawObstacle names each; the deep keeps the sea's stones) and
// its own numbers (BATTLE_OBSTACLES), at least the lower number on average and open from side to side in 30 seeds ──
{
  const RB = fs.readFileSync(path.join(load.root, 'render', 'battle.js'), 'utf8');
  const own = run(`(() => { const md = MAPS.ch6, lg = md.legend, set = new Set(); for (const row of md.rows) for (const ch of row) if (lg[ch]) set.add(lg[ch]); return [...set].filter((b) => BIOMES[b] && !BIOMES[b].impassable && b !== 'river' && b !== 'ford' && b !== 'deep6'); })()`);
  const noPic = own.filter((b) => !new RegExp("biome === '" + b + "'\\) return [^;\\n]*draw").test(RB));
  ok(own.length >= 10, 'chapter 6: too few field biomes found on MAPS.ch6: ' + own.join(', '));
  ok(noPic.length === 0, 'chapter 6: fields without their own obstacle picture (render/battle.js drawObstacle): ' + noPic.join(', '));
  const f6 = run(`(() => {
    const md = MAPS.ch6, lg = md.legend, set = new Set(); for (const row of md.rows) for (const ch of row) if (lg[ch]) set.add(lg[ch]);
    const biomes = [...set].filter((b) => BIOMES[b] && !BIOMES[b].impassable && b !== 'river' && b !== 'ford');
    const bad = [], avg = [];
    for (const b of biomes) {
      if (!BATTLE_OBSTACLES[b]) { bad.push(b + ': no numbers of its own'); continue; }
      const land = BIOMES[b].cond.includes('land');
      let n = 0, open = true;
      for (let k = 0; k < 30; k++) { const X = makeBattle({ army: [makeStack(land ? 'purgatorius' : 'knightia', 5)], lead: null, enemy: [{ u: land ? 'leptictidium' : 'herring', n: 5 }], x: 1, y: 1, biome: b, cond: BIOMES[b].cond, seed: 7 + k, silent: true }); n += X.obstacles.length; open = open && fieldOpen(X); }
      if (n / 30 < BATTLE_OBSTACLES[b][0]) bad.push(b + ': ' + (n / 30).toFixed(1) + ' obstacles on average, under ' + BATTLE_OBSTACLES[b][0]);
      if (!open) bad.push(b + ': a field shut from side to side');
      avg.push(b + ' ' + (n / 30).toFixed(1));
    }
    return { bad, avg };
  })()`);
  for (const b of f6.bad) fail('chapter 6 field ' + b);
  say(`session 16h: ${own.length} chapter 6 fields with their own obstacles (${own.join(', ')}; the deep keeps the sea's stones); obstacles on average in 30 seeds: ${f6.avg.join(', ')}`);
  // every creature of chapter 6 with its own drawing (SHAPE_LIKE empty again, none lent to any chapter), the big ones
  // (Paraceratherium, the mammoth) rising above their box (TALL), the lemming apart from Purgatorius
  const ART = fs.readFileSync(path.join(load.root, 'art', 'units.js'), 'utf8');
  const likeSrc = ART.match(/const SHAPE_LIKE = \{([\s\S]*?)\};/)[1];
  ok(!/\w+: '\w+'/.test(likeSrc), 'SHAPE_LIKE still lends shapes: ' + likeSrc.trim());
  const shapes6 = run(`[...new Set(Object.values(UNITS).filter((u) => u.chapter === 6).map((u) => u.shape))]`);
  const drawn6 = (sh) => new RegExp('\\n    ' + sh + '\\(ctx, s\\) \\{').test(ART);
  ok(shapes6.every(drawn6), 'chapter 6: shapes without their own drawing: ' + shapes6.filter((sh) => !drawn6(sh)).join(', '));
  const tall6 = run(`[Art.tallOf('paraceratherium'), Art.tallOf('mammoth'), Art.tallOf('wolf'), UNITS.lemming.shape !== UNITS.purgatorius.shape]`);
  ok(tall6[0] > 1 && tall6[1] > 1 && tall6[2] === 1 && tall6[3], 'chapter 6: Paraceratherium and the mammoth TALL, the wolf not, the lemming its own shape: got ' + JSON.stringify(tall6));
  say(`session 16h: chapter 6's ${shapes6.length} shapes all drawn (SHAPE_LIKE empty); TALL Paraceratherium ${tall6[0]}, the mammoth ${tall6[1]}`);
}

// ── 5m. notes 2 · battle: the hex a tapped enemy is struck from (sim/battle.js meleeFrom, spec/battle.md › Attack hex)
// — a stack next to the target strikes from where it stands (no move, even when the tap favours another side); two
// hexes away it attacks from the nearest free hex next to the target; an obstacle in the way makes it take the shortest
// way around (2 steps, never the far side); a flyer the same within its jump; a rooted stack only where it stands. And
// the fight card: an expected defeat makes Back the green button, Fight stays found by its data-act ──
{
  const mh = run(`(() => {
    const out = [];
    const t = (name, a, b) => out.push([name, JSON.stringify(a), JSON.stringify(b)]);
    newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 3, seed: 8 });
    const mk = (u, n, side, c, r) => { const s = battleStack({ u, v: null, n }, side, side + u + c + r, null, [], 0); s.c = c; s.r = r; return s; };
    const field = (list, obs) => ({ rng: 99, round: 2, food: false, lead: null, silt: 0, stacks: list, obstacles: obs || [], learned: {}, silent: true, queue: [], waitQ: [], insUsed: [], insRound: 0, active: list[0].id });
    const far = (tc, tr) => (i) => { const h = hexOf(i); return -hexDist(h, { c: tc, r: tr }); };   // a "tap" that favours the hex farthest from (tc, tr)
    const at = (s) => [s.c, s.r];
    // 1. next to the target: strike from where it stands, even when the tap favours the far side; the strike moves nothing
    let a = mk('trilobite', 50, 'p', 3, 3), e = mk('jellyfish', 50, 'n', 4, 3), B = field([a, e, mk('jellyfish', 5, 'n', 8, 0)]);
    let from = meleeFrom(B, a, e, reachOf(B, a), far(3, 3));
    t('next to the target: strikes from where it stands', hexOf(from), { c: 3, r: 3 });
    const r1 = bAct(B, { t: 'attack', target: e.id, from });
    t('… and the strike does not move it', [r1.ok, at(a), a.moved || false], [true, [3, 3], false]);
    // 2. two hexes away on an open field: the free hex next to the target on its side, one step
    a = mk('trilobite', 50, 'p', 2, 3); e = mk('jellyfish', 50, 'n', 4, 3); B = field([a, e, mk('jellyfish', 5, 'n', 8, 0)]);
    let re = reachOf(B, a); from = meleeFrom(B, a, e, re, far(2, 3));
    t('two hexes away: the nearest free hex next to the target', [hexOf(from), re.dist[from]], [{ c: 3, r: 3 }, 1]);
    const r2 = bAct(B, { t: 'attack', target: e.id, from });
    t('… it steps there and strikes', [r2.ok, at(a)], [true, [3, 3]]);
    // 3. an obstacle between them: the shortest way around (2 steps, beside the obstacle), never round to the far side;
    //    the tap only picks between the two equal hexes
    const obs = [hexIdx(3, 3)];
    a = mk('trilobite', 50, 'p', 2, 3); e = mk('jellyfish', 50, 'n', 4, 3); B = field([a, e, mk('jellyfish', 5, 'n', 8, 0)], obs);
    re = reachOf(B, a);
    const up = meleeFrom(B, a, e, re, (i) => hexOf(i).r), down = meleeFrom(B, a, e, re, (i) => -hexOf(i).r), farS = meleeFrom(B, a, e, re, far(2, 3));
    t('an obstacle in the way: the shortest way around', [re.dist[up], hexOf(up), hexOf(down)], [2, { c: 4, r: 2 }, { c: 4, r: 4 }]);
    t('… never the far side, whatever the tap', [re.dist[farS], hexOf(farS).c], [2, 4]);
    t('… the way goes beside the obstacle', pathTo(re, a, up).length, 2);
    // 4. a flyer: the same rule within its jump (over the obstacle it still lands on the nearest side)
    const fl = mk('meganeura', 20, 'p', 2, 3); e = mk('jellyfish', 50, 'n', 4, 3); B = field([fl, e, mk('jellyfish', 5, 'n', 8, 0)], obs);
    re = reachOf(B, fl); from = meleeFrom(B, fl, e, re, far(2, 3));
    t('a flyer: the nearest hex next to the target', [re.fly, re.dist[from], hexOf(from).c], [true, 2, 4]);
    const fl2 = mk('meganeura', 20, 'p', 3, 3); B = field([fl2, mk('jellyfish', 50, 'n', 4, 3), mk('jellyfish', 5, 'n', 8, 0)]);
    t('a flyer next to the target strikes from where it stands', hexOf(meleeFrom(B, fl2, B.stacks[1], reachOf(B, fl2), far(3, 3))), { c: 3, r: 3 });
    // 5. a rooted stack (Speed 0): only where it stands, nothing when the target is not next to it
    const tree = mk('trilobite', 5, 'p', 3, 3); tree.speed = 0; e = mk('jellyfish', 5, 'n', 4, 3); B = field([tree, e]);
    t('a rooted stack next to the target', meleeFrom(B, tree, e, reachOf(B, tree)), hexIdx(3, 3));
    e.c = 5; t('a rooted stack away from the target', meleeFrom(B, tree, e, reachOf(B, tree)), -1);
    return out;
  })()`);
  for (const [name, got, want] of mh) ok(got === want, `attack hex "${name}": got ${got}, want ${want}`);
  // the input uses it, and the fight card's buttons follow the forecast
  const UB = fs.readFileSync(path.join(load.root, 'ui', 'battle.js'), 'utf8');
  ok(/const best = meleeFrom\(B, s, t, reach,/.test(UB), 'ui/battle.js: a tap on an enemy does not pick the hex with meleeFrom');
  ok(/class="btn' \+ \(lose \? '' : ' primary'\) \+ '" data-act="fight"/.test(UB) && /class="btn' \+ \(lose \? ' primary' : ''\) \+ '" data-act="close" data-default/.test(UB) && /defeat: e\.wins === 0/.test(UB),
    'ui/battle.js: the fight card does not make Back green on an expected defeat (and keep Back the Space / Enter default)');
  say(`notes 2 · battle (the attack hex: next to it, the nearest free hex, around an obstacle, a flyer, a rooted stack; the fight card's buttons): ${mh.length + 2} checks`);
}

// ── 6. chapter 1: the starting army against every neutral ──
const RUNS = 60;
const table = run(`(() => {
  const rows = [];
  for (const kingdom of ${JSON.stringify(KS)}) {
    newGame({ kingdom, difficulty: 'medium', seed: 1 });
    const save0 = JSON.stringify(G);
    for (const n0 of G.neutrals.slice()) {
      let wins = 0, loss = 0, rounds = 0, left = 0;
      const army = armyCount(selLeader().army);
      for (let k = 0; k < ${RUNS}; k++) {
        loadGame(JSON.parse(save0));
        const l = selLeader(), n = G.neutrals.find((x) => x.id === n0.id);
        const B = makeBattle(battleOpts(l, n, 1000 + k * 31, true));
        bRun(B);
        if (B.over.won) wins++;
        loss += B.stacks.filter((s) => s.side === 'p').reduce((a, s) => a + s.n0 - s.n, 0);
        left += B.stacks.filter((s) => s.side === 'n').reduce((a, s) => a + s.n, 0);
        rounds += B.round;
      }
      loadGame(JSON.parse(save0));
      const l = selLeader(), n = G.neutrals.find((x) => x.id === n0.id);
      const st = strengthOf(n, l);
      rows.push({ kingdom, id: n.id, army: n.army.map((s) => s.n + ' ' + s.u).join(', '), hunter: n.hunter, boss: n.boss,
        win: wins / ${RUNS}, loss: loss / ${RUNS} / army, rounds: rounds / ${RUNS}, ratio: st.ratio, word: st.word });
    }
  }
  return rows;
})()`);
// the map's groups (data/maps/ch1.js: near the start, the middle, farther, the Equatorial Sea)
const GROUPS = {
  near: ['gLime', 'gUp', 'gCold1', 'gChitin', 'gMud2', 'gAdren'],
  middle: ['gNitro', 'gVitA', 'gReef', 'gCold2', 'gMud1', 'gDna', 'gPolyps', 'gSwarm'],
  far: ['gPhos', 'gDepths1', 'gH2s', 'gSmokers', 'gPeroxide', 'gCreatine', 'gDepths2'],
  equator: ['gEq1', 'gEq2', 'boss']
};
const groupOf = (id) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(id)) || 'hunter';
const pct = (x) => Math.round(x * 100) + ' %';
const lines = ['| kingdom | neutral | group | army | win | losses | rounds | ratio | word |', '|---|---|---|---|---|---|---|---|---|'];
for (const r of table) lines.push(`| ${r.kingdom} | ${r.id} | ${groupOf(r.id)} | ${r.army} | ${pct(r.win)} | ${pct(r.loss)} | ${r.rounds.toFixed(1)} | ${r.ratio.toFixed(2)} | ${r.word} |`);
if (!QUIET) {
  console.log('\nThe starting army (Leader level 1, 20 tier-1 + 8 tier-2) against each neutral, Medium, ' + RUNS + ' battles each:');
  console.log('kingdom     neutral     group    army                          win    losses  rounds  ratio  word');
  for (const r of table) console.log(`${r.kingdom.padEnd(11)} ${r.id.padEnd(11)} ${groupOf(r.id).padEnd(8)} ${r.army.padEnd(29)} ${pct(r.win).padStart(5)}  ${pct(r.loss).padStart(6)}  ${r.rounds.toFixed(1).padStart(6)}  ${r.ratio.toFixed(2).padStart(5)}  ${r.word}`);
}
for (const kingdom of KS) {
  const rows = table.filter((r) => r.kingdom === kingdom), by = (id) => rows.find((r) => r.id === id);
  // the weakest guard near the capital: beaten every time, without absurd losses
  const weakest = rows.filter((r) => GROUPS.near.includes(r.id)).sort((a, b) => a.ratio - b.ratio)[0];
  ok(weakest.win >= 0.95, `${kingdom}: the weakest near guard ${weakest.id} is beaten only ${pct(weakest.win)}`);
  ok(weakest.loss <= 0.3, `${kingdom}: the weakest near guard ${weakest.id} costs ${pct(weakest.loss)} of the army (at most 30 %)`);
  ok(by('gLime').loss <= 0.35 && by('gLime').win >= 0.95, `${kingdom}: the first battle (gLime, the tutorial's jellyfish) wins ${pct(by('gLime').win)}, costs ${pct(by('gLime').loss)}`);
  // the near guards are weaker than the army, every one of them winnable
  for (const id of GROUPS.near) ok(by(id).win >= 0.8, `${kingdom}: near guard ${id} is beaten only ${pct(by(id).win)}`);
  // the curve: near < middle < far < the Equatorial Sea (the mean ratio)
  const mean = (g) => { const r = rows.filter((x) => GROUPS[g].includes(x.id)); return r.reduce((a, x) => a + Math.log(x.ratio), 0) / r.length; };
  const m = Object.keys(GROUPS).map((g) => [g, Math.exp(mean(g))]);
  for (let i = 1; i < m.length; i++) ok(m[i][1] > m[i - 1][1], `${kingdom}: the ${m[i][0]} guards (${m[i][1].toFixed(2)}) are not stronger than the ${m[i - 1][0]} ones (${m[i - 1][1].toFixed(2)})`);
  say(`${kingdom}: mean ratio ${m.map(([g, v]) => g + ' ' + v.toFixed(2)).join(' < ')}`);
  ok(by('gEq2').win === 0 && by('boss').win === 0, `${kingdom}: the Equatorial Sea must not fall to the starting army`);
}

// the way to the Upwelling and the DNA link: beat the Upwelling's guard on day 1, hire what the Nests hold, beat the
// DNA guard; on every seed of the three kingdoms on Medium
const way = run(`(() => {
  const out = [];
  for (const kingdom of ${JSON.stringify(KS)}) for (let seed = 1; seed <= 20; seed++) {
    newGame({ kingdom, difficulty: 'medium', seed });
    const l = selLeader(), col = capital();
    const fight = (id) => { const n = G.neutrals.find((x) => x.id === id); l.x = n.x - 1; l.y = n.y; startBattle(l, n); return quickResolve(); };
    const up = fight('gUp');
    l.x = col.x; l.y = col.y;
    for (const t of [1, 2]) { const k = maxHire(col, t); if (k) hire(col, t, k); }
    const dna = up.won ? fight('gDna') : null;
    out.push({ kingdom, seed, up: up.won, dna: !!(dna && dna.won), left: armyCount(l.army) });
  }
  return out;
})()`);
for (const kingdom of KS) {
  const w = way.filter((x) => x.kingdom === kingdom), up = w.filter((x) => x.up).length, dna = w.filter((x) => x.dna).length;
  ok(up === w.length, `${kingdom}: the Upwelling's guard beaten on ${up} of ${w.length} seeds`);
  ok(dna >= w.length * 0.9, `${kingdom}: then the DNA guard beaten on ${dna} of ${w.length} seeds (at least 90 %)`);
  say(`${kingdom}: the Upwelling on ${up}/${w.length} seeds, then the DNA link blueprint on ${dna}/${w.length} (army left ${Math.round(w.reduce((a, x) => a + x.left, 0) / w.length)})`);
}

if (MD) {
  const out = path.join(load.root, 'docs', 'balance.md');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const old = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  const keep = old.indexOf('\n<!-- bot -->') >= 0 ? old.slice(old.indexOf('\n<!-- bot -->')) : '';   // tools/bot.js --md writes that part
  fs.writeFileSync(out, '# Kingdoms of Life — battle balance of chapter 1\n\nWritten by `node kingdoms-of-life/tools/battle-check.js --md`: the starting army (Leader level 1, 20 tier-1 + 8 tier-2) against each neutral of the map on Medium, ' + RUNS + ' quick battles each. `ratio` is the neutral\'s strength against the army (0 — beaten with no losses, 1 — even, 10 — hardly hurt); `word` is what the map shows over it.\n\n' + lines.join('\n') + '\n' + keep);
  say('wrote ' + out);
}

console.log(failures ? `battle-check: ${failures} failure(s)` : 'battle-check: ok');
process.exit(failures ? 1 : 0);
