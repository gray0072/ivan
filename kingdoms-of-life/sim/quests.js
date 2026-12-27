'use strict';

// Kingdoms of Life — the mentor's quest of the week and the question of the week (session 9d, spec/learning.md › Quest
// and question of the week; HMM3's Seer's Hut). At the start of each week from week 2 (`weekStart`) the mentor gives one
// quest (data/quests.js QUEST_KINDS) the player can do this week: the kinds are tried in an order turned by the week
// (the last week's kind goes last), and the first one that is reachable now is taken — a free source or Marine Snow a
// path reaches within QUEST_DAYS days, a guard of a source the battle estimate says is a sure win, creatures the stock
// can pay for, a blueprint that can be assembled, a variant that can be opened, a site in a biome that stays where the army can live, a building
// that can be built. G.quest = { week, kind, target, name, n, have, done, reward }; the events count it on
// (`captured`, `battleEnd` / `fled` / `joined`, `visited` snow, `hired`, `dwellingHired`, `assembled`, `evolved`, `settled`, `built`); at n
// the reward goes to the stock (or the first Leader's experience) and `questDone` is emitted. A quest not done is gone
// at the next week's start, with no penalty; none is offered when the catastrophe is a day away, and a place must be
// reached before it.
// The question: G.quiz = { week, id, ans } — a question of data/quests.js QUIZ whose Atlas card is open and that was not
// answered right before (G.quizDone); answerQuiz(i) → { ok, right, reward } (a right answer: QUIZ_REWARD; a wrong one:
// nothing lost). The choices' order and the picks come from hashes of the seed, never from G.rng, so the game's
// randomness (and the bot's balance) does not move. No DOM: emits `questOffered`, `questDone`, `quizAnswered`.
// Used by ui/quests.js and the tools (quests-check, bot).

const QUEST_DAYS = 4;          // a place in a quest is at most this many days of moves away
const QUEST_ORDER = ['capture', 'snow', 'hire', 'assemble', 'guard', 'evolve', 'settle', 'build'];
// session 11f, a chapter with both realms (spec/chapter2.md › 12.3): the kinds of chapter 1 and four of its own — cross
// the river at a ford, found a colony on land, air-breathers in the capital's garrison (the coast will be dry land at
// the end), Humus (the Marine Snow of the land)
const QUEST_ORDER_CH2 = ['capture', 'landColony', 'humus', 'hire', 'airHome', 'assemble', 'ford', 'guard', 'evolve', 'snow', 'settle', 'build'];
// session 12f, chapter 3 (spec/chapter3.md › 12.3): bury carbon in a Peat Bog, fly over the river, grow forest (Flora),
// creatures of dry land in the capital's garrison before the swamp dries; chapter 2's ford and Humus stay, its land
// colony and air-breathers give way to them
const QUEST_ORDER_CH3 = ['capture', 'dryHome', 'peat', 'hire', 'fly', 'assemble', 'forest', 'guard', 'evolve', 'humus', 'settle', 'ford', 'build', 'snow'];
// session 13f, chapter 4 (spec/chapter4.md › 12.3): drink at a waterhole, raise a town in a biome that stays (the capital
// in the rift dies at the end), the Cycad Garden (the Plant Meadow's top level); chapter 2's land colony and Humus stay
const QUEST_ORDER_CH4 = ['capture', 'town', 'drink', 'hire', 'landColony', 'assemble', 'cycad', 'guard', 'evolve', 'humus', 'settle', 'ford', 'build', 'snow'];
// session 14f, chapter 5 (spec/chapter5.md › 12.3): creatures that live in the dark in the capital's garrison (the capital
// counts at the end), cross to Gondwana before the High Sea, the fossil with feathers; chapter 4's town and drink are not
// chapter 5's
// (session 14g: and drift on a raft to the far coast, after the High Sea split the land)
const QUEST_ORDER_CH5 = ['capture', 'darkHome', 'cross', 'hire', 'feather', 'raft', 'assemble', 'guard', 'evolve', 'humus', 'settle', 'landColony', 'build', 'snow'];
// session 16f, chapter 6 (spec/chapter6.md › 12.3): creatures that stand 🧊 in the capital's garrison (the capital counts
// at the end), the warm creatures fed night after night, the walk to America over the land bridge (after the sea falls),
// the Messel fossil bed; chapter 5's darkHome, cross, feather and raft are not chapter 6's
const QUEST_ORDER_CH6 = ['capture', 'iceReady', 'hire', 'warmFed', 'bridge', 'assemble', 'messel', 'guard', 'evolve', 'humus', 'settle', 'landColony', 'build', 'snow'];
const questOrder = () => (G.chapter === 6 ? QUEST_ORDER_CH6 : G.chapter === 5 ? QUEST_ORDER_CH5 : G.chapter === 4 ? QUEST_ORDER_CH4 : G.chapter === 3 ? QUEST_ORDER_CH3 : twoRealms() ? QUEST_ORDER_CH2 : QUEST_ORDER);
// session 13f: the waterholes a Leader that may drink this week reaches within the quest's days (nearest first), and
// the settlement in a biome that stays that can raise its Town Hall today, or its Plant Meadow to the Cycad Garden
const waterholesFor = (l) => (canDrink(l) ? G.objects.filter((o) => o.t === 'waterhole').map((o) => ({ o, p: l.x === o.x && l.y === o.y ? null : findPath(l, o.x, o.y) }))
  .filter((e) => e.p && e.p.days <= questReach()).sort((a, b) => a.p.days - b.p.days) : []);
// each Leader with an army and the waterhole it drinks at → [{ l, o }] (its nearest one no other Leader takes or stands on)
function drinkPlan() {
  const out = [];
  for (const l of G.leaders) {
    if (!armyCount(l.army)) continue;
    const e = waterholesFor(l).find((x) => !out.some((y) => y.o === x.o) && !G.leaders.some((m) => m !== l && m.x === x.o.x && m.y === x.o.y));
    if (e) out.push({ l, o: e.o });
  }
  return out;
}
const CYCAD_LEVEL = BUILDINGS.meadow.levels.length;
const townCan = (c) => !c.capital && !c.dead && condAfter(biomeAt(c.x, c.y)) !== null && !c.b.townHall && canBuild(c, 'townHall').ok;
const cycadCan = (c) => !c.dead && (c.b.meadow || 0) === CYCAD_LEVEL - 1 && canBuild(c, 'meadow').ok;
// session 12f: the conditions of the capital's tile after pulse 1 (the dried swamp, 🐾 ☀), and how many creatures of
// the garrison live in them
const dryCond = () => { const c = capital(); return condStage(biomeAt(c.x, c.y), 1) || []; };
const dryLives = (s) => s.n > 0 && canLive(s, dryCond());
const dryHomeCount = () => capital().garrison.filter(dryLives).reduce((a, s) => a + s.n, 0);
const PEAT_QUEST_C = 30, FOREST_QUEST_MAX = 3;
// session 14f: the creatures of the capital's garrison that live in the dark (chapter 5's end), and the nearest tile of
// the Gondwana Plain a Leader reaches within the quest's days, out of every neutral's zone → { l, x, y, days } or null
const darkLives = (s) => s.n > 0 && canLive(s, ['dark']);
const darkHomeCount = () => capital().garrison.filter(darkLives).reduce((a, s) => a + s.n, 0);
function crossTarget() {
  let best = null;
  for (const l of G.leaders) {
    if (!armyCount(l.army)) continue;
    // (the nearest few tiles by distance: a path search for each tile of the plain would be slow)
    const cand = [];
    for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) {
      if (biomeAt(x, y) === 'gondwana' && !zoneAt(x, y) && !objectAt(x, y)) cand.push({ x, y, d: Math.max(Math.abs(x - l.x), Math.abs(y - l.y)) });
    }
    for (const c of cand.sort((a, b) => a.d - b.d).slice(0, 6)) {
      const p = findPath(l, c.x, c.y);
      if (p && p.days <= questReach() && (!best || p.days < best.days)) best = { l, x: c.x, y: c.y, days: p.days };
    }
  }
  return best;
}
// session 14g: the drift raft a Leader reaches within the quest's days (the nearest; no guard on it, seen, the Leader has
// not drifted this week, its army lives on the far coast and no Leader stands there) → { l, o, days } or null
function raftTarget() {
  let best = null;
  for (const l of G.leaders) {
    if (!armyCount(l.army) || l.raftWeek === weekOf(G.day)) continue;
    for (const o of G.objects) {
      const to = o.t === 'raft' ? objectById(o.pair) : null;
      if (!to || guardOf(o) || zoneAt(o.x, o.y) || !isSeen(o.x, o.y) || notBreathing(l.army, to.x, to.y).length || leaderAt(o.x, o.y) || leaderAt(to.x, to.y)) continue;
      const p = findPath(l, o.x, o.y);
      if (p && p.days <= questReach() && (!best || p.days < best.days)) best = { l, o, days: p.days };
    }
  }
  return best;
}
// session 16f: the creatures of the capital's garrison that stand 🧊 (chapter 6's end); the nearest tile of the Prairie
// (America) a Leader reaches within the quest's days, out of every neutral's zone → { l, x, y, days } or null; the nights
// in a row the warm creatures must eat
// (the capital's own conditions at the end, 🐾 and 🧊: krill stand the frost but not the land)
const iceLives = (s) => { const c = capital(); return s.n > 0 && canLive(s, (c && condAfter(biomeAt(c.x, c.y))) || ['severeCold']); };
const iceHomeCount = () => capital().garrison.filter(iceLives).reduce((a, s) => a + s.n, 0);
const WARM_FED_NIGHTS = 5;
function bridgeTarget() {
  let best = null;
  for (const l of G.leaders) {
    if (!armyCount(l.army)) continue;
    const cand = [];
    for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) {
      if (biomeAt(x, y) === 'prairie' && !zoneAt(x, y) && !objectAt(x, y)) cand.push({ x, y, d: Math.max(Math.abs(x - l.x), Math.abs(y - l.y)) });
    }
    for (const c of cand.sort((a, b) => a.d - b.d).slice(0, 6)) {
      const p = findPath(l, c.x, c.y);
      if (p && p.days <= questReach() && (!best || p.days < best.days)) best = { l, x: c.x, y: c.y, days: p.days };
    }
  }
  return best;
}
// session 11f: the creatures that breathe air (the 🐾 realm), and how many of them stand in the capital's garrison
const airBreathes = (s) => s.n > 0 && canLive(s, ['land']);
const airHomeCount = () => capital().garrison.filter(airBreathes).reduce((a, s) => a + s.n, 0);
// the ford tiles of the map (seen or not: a quest names the river, the path finds the gate)
const fordList = () => { const out = []; for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) if (biomeAt(x, y) === 'ford' && passable(x, y)) out.push({ x, y }); return out; };

// DNA as a reward only once it matters (as the HUD shows it); else the kind's other reward
function dnaMatters() { return G.stock.dna > 0 || G.bp.known.includes('nucleotide') || G.colonies.some((c) => c.b.genes); }
function questReward(kind) {
  const K = QUEST_KINDS[kind];
  return deepCopy(K.reward.dna && !dnaMatters() && K.alt ? K.alt : K.reward);
}

// days of moves from the nearest Leader to (x, y), or Infinity
function questDays(x, y) {
  let best = Infinity;
  for (const l of G.leaders) {
    if (l.x === x && l.y === y) return 0;
    const p = findPath(l, x, y);
    if (p && p.days < best) best = p.days;
  }
  return best;
}
const sureWin = (n) => G.leaders.some((l) => { const e = battleEstimate(l, n); return e.wins === e.runs; });
// at most QUEST_DAYS days away, and the place reached before the catastrophe
const questReach = () => Math.min(QUEST_DAYS, daysLeft() - 1);
const nearest = (list) => list.map((o) => ({ o, d: questDays(o.x, o.y) })).filter((e) => e.d <= questReach()).sort((a, b) => a.d - b.d);

// a kind's quest if the player can do it this week, else null → { kind, target, name, n }
const QUEST_TRY = {
  capture() {
    const e = nearest(G.objects.filter((o) => o.t === 'source' && o.owner !== 'player' && !guardOf(o)))[0];
    return e ? { target: e.o.id, name: e.o.name, n: 1 } : null;
  },
  snow() {
    const list = nearest(G.objects.filter((o) => o.t === 'snow'));
    return list.length ? { n: Math.min(2, list.length) } : null;
  },
  guard() {
    for (const o of G.objects.filter((s) => s.t === 'source' && s.owner !== 'player')) {
      const g = guardOf(o);
      // (session 10e: not a hunter that took the source: it roams and grows, so "sure" on Monday is not sure on Sunday)
      if (!g || g.boss || g.hunter || !g.active || questDays(g.x, g.y) > questReach() || !sureWin(g)) continue;
      // (session 13f, chapter 4: the same Leader reaches it and is sure to win — a fish that would win does not walk to a rock
      // in the desert; chapters 1–3 as before)
      if (G.chapter >= 4 && !G.leaders.some((l) => { const p = findPath(l, g.x, g.y), e = battleEstimate(l, g); return p && p.days <= questReach() && e.wins === e.runs; })) continue;
      return { target: g.id, name: o.name, n: 1 };
    }
    return null;
  },
  hire() {
    const col = capital();
    let best = 0;
    // (only a Nest that can hire now: a full garrison with no slot for the creature, or too little O₂, refuses)
    for (let t = 1; t <= 5; t++) if (canHire(col, t, 1, null).ok) best = Math.max(best, maxHire(col, t, null));
    return best >= 3 ? { n: Math.min(10, Math.max(3, Math.floor(best * 0.7))) } : null;
  },
  assemble() { return G.bp.known.some((id) => canAssemble(id).ok) ? { n: 1 } : null; },
  evolve() {
    for (let t = 1; t <= 5; t++) for (const k of EVO_KINDS) if (canEvolve(t, k).ok) return { n: 1 };
    return null;
  },
  settle(land) {
    if (G.stock.sugar < SETTLE_SUGAR) return null;
    // only a biome that stays after the catastrophe (a settlement in a red one dies with it), and enough settlers that
    // can live there (SETTLE_MIN; the Leader keeps at least one creature: part of a stack stays with it when all could
    // stay, as the settlement window allows), with twice the creatures the guard's battle is likely to cost on top (a real battle can cost more than the estimate)
    const enough = (o) => {
      const g = guardOf(o), cond = condAt(o.x, o.y);
      if (g && !sureWin(g)) return false;
      return G.leaders.some((l) => {
        // (session 13f, chapter 4: the Leader with the settlers reaches the site itself — another Leader may stand on it)
        if (G.chapter >= 4 && !(l.x === o.x && l.y === o.y) && !((findPath(l, o.x, o.y) || { days: Infinity }).days <= questReach())) return false;
        const live = l.army.filter((s) => canLive(s, cond));
        let n = live.reduce((a, s) => a + s.n, 0);
        if (live.length && live.length === l.army.length) n -= 1;
        return n >= SETTLE_MIN + (g ? 2 * battleEstimate(l, g).lossN + 1 : 0);
      });
    };
    // (session 11f: `land` — only a site on a land tile, the 🐾 condition: the quest "Found a colony on land")
    const sites = G.objects.filter((o) => o.t === 'site' && !colonyAt(o.x, o.y) && threatOf(biomeAt(o.x, o.y)) !== 'red' &&
      (!land || (condAt(o.x, o.y) || []).includes('land')) && enough(o));
    return nearest(sites).length ? { n: 1 } : null;
  },
  // ── session 11f: the kinds of chapter 2 ──
  landColony() { return QUEST_TRY.settle(true); },
  humus() {
    // (session 13f, chapter 4: not inside a neutral's zone — the walk stops at its edge —, nor on a biome the next pulse
    // changes this week: the salt flat floods under a land army)
    const np = G.chapter >= 4 ? nextPulse() : null, turns = (o) => !!np && np.left <= DAYS_PER_WEEK && biomeAt(o.x, o.y) in catPulses()[np.i].changes;
    const list = nearest(G.objects.filter((o) => o.t === 'humus' && (G.chapter < 4 || (!zoneAt(o.x, o.y) && !turns(o)))));
    return list.length ? { n: Math.min(2, list.length) } : null;
  },
  // a ford some Leader's army reaches within the quest's days (a Leader already on a ford: not a quest)
  ford() {
    if (G.leaders.some((l) => biomeAt(l.x, l.y) === 'ford')) return null;
    return nearest(fordList()).length ? { n: 1 } : null;
  },
  // SETTLE_MIN air-breathers in the capital's garrison, when the Nests and the Leaders' armies have enough of them now
  airHome() {
    const have = airHomeCount(), cap = capital();
    if (have >= SETTLE_MIN) return null;
    let can = have;
    for (let t = 1; t <= 5; t++) if (cap.b['nest' + t]) for (const x of nestUnits(t)) if (airBreathes({ u: x.u, v: x.v, n: 1 })) can += maxHire(cap, t, x.v);
    for (const l of G.leaders) {
      const p = l.x === cap.x && l.y === cap.y ? { days: 0 } : findPath(l, cap.x, cap.y);
      if (p && p.days <= questReach()) can += l.army.filter(airBreathes).reduce((a, s) => a + s.n, 0);
    }
    return can >= SETTLE_MIN ? { n: SETTLE_MIN, have } : null;
  },
  // ── session 12f: the kinds of chapter 3 ──
  // creatures of dry land into the capital's garrison, before pulse 1 dries the swamp (the 12e rule: the capital stands,
  // its wet creatures die), when the Nests and the Leaders have enough of them now
  dryHome() {
    const p = typeof nextPulse === 'function' ? nextPulse() : null;
    if (!p || p.i !== 0 || p.last || !capitalSafe(1)) return null;
    const have = dryHomeCount(), cap = capital();
    if (have >= SETTLE_MIN) return null;
    // (the Sugar of one hire only: two Nests share it; a lone Leader keeps one stack)
    let hire = 0;
    for (let t = 1; t <= 5; t++) if (cap.b['nest' + t]) for (const x of nestUnits(t)) if (dryLives({ u: x.u, v: x.v, n: 1 })) hire = Math.max(hire, maxHire(cap, t, x.v));
    let can = have + hire;
    for (const l of G.leaders) {
      const p2 = l.x === cap.x && l.y === cap.y ? { days: 0 } : findPath(l, cap.x, cap.y);
      if (!p2 || p2.days > questReach()) continue;
      const dry = l.army.filter(dryLives);
      can += dry.reduce((a, s) => a + s.n, 0);
      if (dry.length && dry.length === l.army.length && G.leaders.length === 1) can -= Math.min(...dry.map((s) => s.n));
    }
    return can >= SETTLE_MIN ? { n: SETTLE_MIN, have } : null;
  },
  // a Peat Bog that works now (or can be built in the capital today), and the carbon to bury
  peat() {
    const works = G.colonies.some((c) => typeof bogWant === 'function' && bogWant(c) > 0);
    if (!works && !canBuild(capital(), 'peatBog').ok) return null;
    return { n: PEAT_QUEST_C, base: G.buried || 0 };
  },
  // an army of only flyers, with the river within the quest's days
  fly() {
    for (const l of G.leaders) {
      if (!armyFlies(l.army)) continue;
      for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) {
        if (!riverTile(x, y)) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const p = findPath(l, x + dx, y + dy);
          if (p && p.days <= questReach()) return { n: 1 };
        }
      }
    }
    return null;
  },
  // Flora: forest grows one tile a week round each colony (sim/traits.js growForest), so more tiles next week ask for
  // one more colony this week: offered when a settlement can be started now; counted at the next week's start
  forest() {
    const t = KINGDOMS[G.kingdom] && KINGDOMS[G.kingdom].trait;
    if (!t || !t.forest || daysLeft() < DAYS_PER_WEEK) return null;
    const grow = G.colonies.filter((c) => !c.dead).length;
    if (!QUEST_TRY.settle()) return null;
    return { n: Math.min(FOREST_QUEST_MAX, grow + 1) };
  },
  // ── session 13f: the kinds of chapter 4 ──
  // a drink at a waterhole for each Leader with an army (at most two) that reaches one this week, each at its own
  // waterhole (two Leaders never stand on one tile)
  drink() {
    if (G.chapter !== 4) return null;
    const n = drinkPlan().length;
    return n ? { n: Math.min(2, n) } : null;
  },
  // the Town Hall of a settlement in a biome that stays, that can be built today
  town() {
    if (G.chapter !== 4) return null;
    const c = G.colonies.find(townCan);
    return c ? { n: 1, col: c.id } : null;
  },
  // the Cycad Garden (the Plant Meadow's top level) in a colony whose Meadow stands one level below it, today
  cycad() {
    if (G.chapter !== 4) return null;
    const c = G.colonies.find(cycadCan);
    return c ? { n: 1, col: c.id } : null;
  },
  // ── session 14f: the kinds of chapter 5 ──
  // SETTLE_MIN creatures that live in the dark in the capital's garrison, when the Nests and the Leaders have them now
  darkHome() {
    if (G.chapter !== 5) return null;
    const have = darkHomeCount(), cap = capital();
    if (have >= SETTLE_MIN) return null;
    let hire = 0;
    for (let t = 1; t <= 5; t++) if (cap.b['nest' + t]) for (const x of nestUnits(t)) if (darkLives({ u: x.u, v: x.v, n: 1 })) hire = Math.max(hire, maxHire(cap, t, x.v));
    let can = have + hire;
    for (const l of G.leaders) {
      const p = l.x === cap.x && l.y === cap.y ? { days: 0 } : findPath(l, cap.x, cap.y);
      if (!p || p.days > questReach()) continue;
      const dark = l.army.filter(darkLives);
      can += dark.reduce((a, s) => a + s.n, 0);
      if (dark.length && dark.length === l.army.length && G.leaders.length === 1) can -= Math.min(...dark.map((s) => s.n));
    }
    return can >= SETTLE_MIN ? { n: SETTLE_MIN, have } : null;
  },
  // a Leader walks onto the Gondwana Plain before the High Sea floods the bridge (the pulse is more than the quest's days
  // away, so it is reached before)
  cross() {
    if (G.chapter !== 5 || G.leaders.some((l) => biomeAt(l.x, l.y) === 'gondwana')) return null;
    const p = nextPulse();
    if (!p || p.i !== 0 || p.left <= questReach()) return null;
    return crossTarget() ? { n: 1 } : null;
  },
  // the fossil with feathers (the map's fossil whose card is the Archaeopteryx feather), free of guards and in reach
  feather() {
    if (G.chapter !== 5) return null;
    const e = nearest(G.objects.filter((o) => o.t === 'fossil' && o.card === 'fossilFeather' && !guardOf(o) && !zoneAt(o.x, o.y)))[0];
    return e ? { target: e.o.id, n: 1 } : null;
  },
  // ── session 14g: the last kind of chapter 5 ──
  // a drift on a raft to the far coast, once the High Sea has split the land (the map's `splitAt` pulse is behind)
  raft() {
    if (G.chapter !== 5 || pulsesDone() < (mapData().splitAt || 1)) return null;
    const t = raftTarget();
    return t ? { target: t.o.id, n: 1 } : null;
  },
  // ── session 16f: the kinds of chapter 6 ──
  // SETTLE_MIN creatures that stand 🧊 in the capital's garrison, when the Nests and the Leaders have them now
  iceReady() {
    if (G.chapter !== 6) return null;
    const have = iceHomeCount(), cap = capital();
    if (have >= SETTLE_MIN) return null;
    let hire = 0;
    for (let t = 1; t <= 5; t++) if (cap.b['nest' + t]) for (const x of nestUnits(t)) if (iceLives({ u: x.u, v: x.v, n: 1 })) hire = Math.max(hire, maxHire(cap, t, x.v));
    let can = have + hire;
    for (const l of G.leaders) {
      const p = l.x === cap.x && l.y === cap.y ? { days: 0 } : findPath(l, cap.x, cap.y);
      if (!p || p.days > questReach()) continue;
      const ice = l.army.filter(iceLives);
      can += ice.reduce((a, s) => a + s.n, 0);
      if (ice.length && ice.length === l.army.length && G.leaders.length === 1) can -= Math.min(...ice.map((s) => s.n));
    }
    return can >= SETTLE_MIN ? { n: SETTLE_MIN, have } : null;
  },
  // the warm creatures fed WARM_FED_NIGHTS nights in a row (fat counts: a free army is fed), when there are warm
  // creatures and the Sugar for those nights now, and the end is further away
  warmFed() {
    if (G.chapter !== 6 || daysLeft() <= WARM_FED_NIGHTS) return null;
    const w = warmNow();
    if (!w.stacks.length || (G.stock.sugar || 0) < WARM_FED_NIGHTS * w.food) return null;
    return { n: WARM_FED_NIGHTS };
  },
  // a Leader walks to America (the Prairie) once the sea has fallen and the land is one (the land bridge)
  bridge() {
    if (G.chapter !== 6 || pulsesDone() < 2 || G.leaders.some((l) => biomeAt(l.x, l.y) === 'prairie')) return null;
    return bridgeTarget() ? { n: 1 } : null;
  },
  // dig at the Messel fossil bed: it is marked on the map, not dug, and a Leader reaches it within the quest's days
  messel() {
    if (G.chapter !== 6 || !G.bed || G.bed.dug) return null;
    const o = bedObject();
    if (!o || guardOf(o) || zoneAt(o.x, o.y)) return null;
    return G.leaders.some((l) => (l.x === o.x && l.y === o.y) || ((findPath(l, o.x, o.y) || { days: Infinity }).days < questReach())) ? { n: 1 } : null;
  },
  build() {
    const col = capital();
    return Object.keys(BUILDINGS).some((k) => canBuild(col, k).ok) ? { n: 1 } : null;
  }
};

// the quest of this week: the first kind the player can do, in the order turned by the week
function pickQuest(week) {
  const last = G.quest && G.quest.kind;
  const turn = (week - 2) * 3;
  const ORDER = questOrder(), order = ORDER.slice(turn % ORDER.length).concat(ORDER.slice(0, turn % ORDER.length)).filter((k) => k !== last);
  if (last) order.push(last);
  for (const kind of order) {
    const q = QUEST_TRY[kind]();
    if (q) return Object.assign({ week, kind, target: null, name: null, have: 0, done: false, reward: questReward(kind) }, q);
  }
  return null;
}

// the question of the week: an open card's question not answered right yet, picked by a hash of the seed and the week
function pickQuiz(week) {
  const done = G.quizDone || [];
  const ids = Object.keys(QUIZ).filter((id) => G.atlas[QUIZ[id].card] && !done.includes(id));
  if (!ids.length) return null;
  return { week, id: ids[hashString(G.seed + ':' + week) % ids.length], ans: null };
}

// the three answers in a fixed order for the game: [{ text, right }]
function quizChoices(id) {
  const Q = QUIZ[id], list = [{ text: Q.right, right: true }].concat(Q.wrong.map((t) => ({ text: t, right: false })));
  const turn = hashString(G.seed + ':' + id) % 3;
  return list.slice(turn).concat(list.slice(0, turn));
}

function giveReward(r) {
  for (const k in r) {
    if (k === 'exp') { const l = G.leaders[0]; if (l) gainExp(l, r[k]); } else G.stock[k] = (G.stock[k] || 0) + r[k];
  }
}

// answers the question of the week with choice i → { ok, right, reward } or a refusal
function answerQuiz(i) {
  const z = G.quiz;
  if (!z || z.ans !== null) return refuse('No question this week.');
  const ch = quizChoices(z.id)[i];
  if (!ch) return refuse('No such answer.');
  z.ans = i;
  const right = ch.right, reward = right ? deepCopy(dnaMatters() ? QUIZ_REWARD : QUIZ_ALT) : null;
  if (right) { giveReward(reward); (G.quizDone = G.quizDone || []).push(z.id); }
  z.right = right;
  GameEvents.emit('quizAnswered', { id: z.id, right, reward });
  return { ok: true, right, reward };
}

// counts the quest on
function questCount(kind, n, target) {
  const q = G && G.quest;
  if (!q || q.done || q.kind !== kind || (q.target && target !== q.target)) return;
  q.have = Math.min(q.n, q.have + (n || 1));
  if (q.have < q.n) return;
  q.done = true;
  giveReward(q.reward);
  GameEvents.emit('questDone', { quest: q });
}

GameEvents.on('weekStart', (out) => {
  // (session 12f: last week's forest quest counts the tiles that grew at this week's start, before the new quest)
  if (G && G.quest && G.quest.kind === 'forest' && out && out.forest && out.forest.length) questCount('forest', out.forest.length);
  if (!G || G.result || out.week < 2) return;
  // no quest in the catastrophe's last days (nothing is offered that cannot be done before it)
  G.quest = daysLeft() >= 2 ? pickQuest(out.week) : null;
  G.quiz = pickQuiz(out.week);
  if (G.quest) GameEvents.emit('questOffered', { quest: G.quest });
});
GameEvents.on('captured', ({ obj }) => questCount('capture', 1, obj.id));
GameEvents.on('battleEnd', ({ result, won }) => { if (won && result) questCount('guard', 1, result.neutral); });
// a guard that swims away from a much stronger army, or joins it, is beaten too
GameEvents.on('fled', ({ neutral }) => { if (neutral) questCount('guard', 1, neutral.id); });
GameEvents.on('joined', ({ neutral }) => { if (neutral) questCount('guard', 1, neutral.id); });
GameEvents.on('visited', ({ res }) => { if (res && res.kind === 'snow' && !res.charcoal) questCount(res.humus ? 'humus' : 'snow', 1); });
GameEvents.on('hired', ({ n }) => questCount('hire', n));
GameEvents.on('dwellingHired', ({ n }) => questCount('hire', n));
GameEvents.on('assembled', () => questCount('assemble', 1));
GameEvents.on('evolved', () => questCount('evolve', 1));
GameEvents.on('settled', () => questCount('settle', 1));
GameEvents.on('built', ({ colony }) => { if (colony && colony.capital) questCount('build', 1); });
// session 11f: the quests of chapter 2 — a Leader steps onto a ford; a colony founded on a land tile; the air-breathers of
// the capital's garrison counted again whenever creatures move (the count is what stands there, not what was added)
GameEvents.on('moved', ({ leader }) => { if (G && leader && biomeAt(leader.x, leader.y) === 'ford') questCount('ford', 1); });
GameEvents.on('settled', ({ colony }) => { if (G && colony && (condAt(colony.x, colony.y) || []).includes('land')) questCount('landColony', 1); });
function airHomeCheck() {
  const q = G && G.quest;
  if (!q || q.done || q.kind !== 'airHome') return;
  const n = airHomeCount();
  if (n > q.have) questCount('airHome', n - q.have);
}
for (const ev of ['hired', 'transferred', 'rearranged', 'dayEnd']) GameEvents.on(ev, airHomeCheck);
// session 12f: the quests of chapter 3 — the carbon the Peat Bogs buried since the quest came, a flying army over a river
// tile, the creatures of dry land in the capital's garrison (counted again whenever creatures move)
GameEvents.on('dayEnd', () => {
  const q = G && G.quest;
  if (!q || q.done || q.kind !== 'peat') return;
  const n = Math.floor((G.buried || 0) - (q.base || 0));
  if (n > q.have) questCount('peat', n - q.have);
});
GameEvents.on('moved', ({ leader }) => { if (G && leader && G.chapter === 3 && riverTile(leader.x, leader.y) && armyFlies(leader.army)) questCount('fly', 1); });
// session 13f: the quests of chapter 4 — a drink at a waterhole, the Town Hall far from the rift, the Cycad Garden
GameEvents.on('drank', ({ how }) => { if (how === 'waterhole') questCount('drink', 1); });
GameEvents.on('built', ({ colony, key, level }) => {
  if (!G || G.chapter !== 4 || !colony) return;
  if (key === 'townHall' && condAfter(biomeAt(colony.x, colony.y)) !== null) questCount('town', 1);
  if (key === 'meadow' && (level || colony.b.meadow) >= CYCAD_LEVEL) questCount('cycad', 1);
});
function dryHomeCheck() {
  const q = G && G.quest;
  if (!q || q.done || q.kind !== 'dryHome') return;
  const n = dryHomeCount();
  if (n > q.have) questCount('dryHome', n - q.have);
}
for (const ev of ['hired', 'transferred', 'rearranged', 'dayEnd']) GameEvents.on(ev, dryHomeCheck);
// session 14f: the quests of chapter 5 — the creatures of the dark in the capital's garrison (counted again whenever
// creatures move), a Leader on the Gondwana Plain, the fossil with feathers studied
function darkHomeCheck() {
  const q = G && G.quest;
  if (!q || q.done || q.kind !== 'darkHome') return;
  const n = darkHomeCount();
  if (n > q.have) questCount('darkHome', n - q.have);
}
for (const ev of ['hired', 'transferred', 'rearranged', 'dayEnd']) GameEvents.on(ev, darkHomeCheck);
GameEvents.on('moved', ({ leader }) => { if (G && G.chapter === 5 && leader && biomeAt(leader.x, leader.y) === 'gondwana') questCount('cross', 1); });
GameEvents.on('visited', ({ obj, res }) => { if (G && G.chapter === 5 && obj && obj.card === 'fossilFeather' && res && res.kind === 'fossil') questCount('feather', 1, obj.id); });

// session 15d (the owner's note 12: "the quest keeps its yellow ring after I did it, tapped it and read it"): the quest
// chip's dot means something new to read — this week's quest or question not seen yet, or the quest done and its card
// not opened since. The cause was a dot drawn while the question of the week waited, whatever was read.
// G.questSeen = { week, quest, done, quiz }: questSeen('quest' | 'done' | 'quiz') marks one as read this week.
function questSeen(what) {
  const w = weekOf(G.day);
  if (!G.questSeen || G.questSeen.week !== w) G.questSeen = { week: w };
  G.questSeen[what] = true;
}
function questDot() {
  if (!G) return false;
  const w = weekOf(G.day), s = G.questSeen && G.questSeen.week === w ? G.questSeen : {};
  const q = G.quest && G.quest.week === w ? G.quest : null, z = G.quiz && G.quiz.week === w ? G.quiz : null;
  return !!((q && !s.quest) || (q && q.done && !s.done) || (z && z.ans === null && !s.quiz));
}

// session 14g: a drift on a raft (sim/leader.js raftDrift: a jump that ends on the far raft; the quest's target is the
// raft it starts from)
GameEvents.on('moved', ({ leader, jump }) => {
  const o = G && G.chapter === 5 && jump && leader ? objectAt(leader.x, leader.y) : null;
  if (o && o.t === 'raft') questCount('raft', 1, o.pair);
});
// session 16f: the quests of chapter 6 — the creatures that stand 🧊 in the capital's garrison (counted again whenever
// creatures move), the warm creatures fed (a hungry night starts the count again), a Leader in America, the bed dug
function iceReadyCheck() {
  const q = G && G.quest;
  if (!q || q.done || q.kind !== 'iceReady') return;
  const n = iceHomeCount();
  if (n > q.have) questCount('iceReady', n - q.have);
}
for (const ev of ['hired', 'transferred', 'rearranged', 'dayEnd']) GameEvents.on(ev, iceReadyCheck);
GameEvents.on('warmFed', (rec) => {
  const q = G && G.quest;
  if (!q || q.done || q.kind !== 'warmFed' || !rec) return;
  if (rec.hungry.length) { q.have = 0; return; }
  if (rec.ate.length || rec.free.length) questCount('warmFed', 1);
});
GameEvents.on('moved', ({ leader }) => { if (G && G.chapter === 6 && leader && biomeAt(leader.x, leader.y) === 'prairie') questCount('bridge', 1); });
GameEvents.on('dug', () => { if (G && G.chapter === 6) questCount('messel', 1); });
