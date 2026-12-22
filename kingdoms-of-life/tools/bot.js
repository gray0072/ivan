#!/usr/bin/env node
'use strict';

// Kingdoms of Life — a bot plays chapter 1 to its end (tools/sim-load.js, no DOM) for the three kingdoms, on every
// difficulty, on many seeds, and prints the balance table (spec/world.md › Result of the chapter, docs/balance.md):
//   - decent: the plan of a thinking child. The economy of the careful player of tools/evolution-check.js
//     (assembles the building blueprints with asmSolve, builds the chain, hires everything it can pay for, trades
//     at the Exchange), the near guards first (glycine, the DNA link, the Nitrogen and Limestone guards), then one
//     settlement after another: for the next biome that stays and has no life yet it opens the variant that can live
//     there after the catastrophe (❄ cold, ⬇ depth), hires it, walks there (never on a current or a whirlpool; a guard
//     is fought only when battleEstimate is sure and cheap), founds the settlement; while it waits for settlers it takes
//     the Upwelling and the vent; on the
//     Muddy Floor, stagnant now and cold after, it founds it with creatures that live there now and leaves the cold
//     ones in it too. Hunters: a forced attack is fought (quickResolve), a hunter is chased only when the estimate is
//     sure, else the Leader steps off its way for the night. It never fights the Master of the Era.
//   - good (session 6a): decent, played with more care. It takes the skills of a new level (Anatomy, Immunity,
//     Genetics first), takes the Upwelling (its phosphorus feeds the Gene Vault) among the near goals, rides a current
//     or a whirlpool when the way is shorter, hires the settlers the guard's battle will likely cost on top, trades a
//     pile of Sugar for Protein sooner, fights a neutral on the way only when cheap and a hunter only with a wide
//     margin, and never ends its day within a night's reach of a hunter it should not meet.
//     --l2: it also hatches a second Leader in the Leader Incubator, which settles towards another biome in parallel
//     (in session 6a this lost more than it won: the Nests' creatures, not the Leaders' steps, set the pace).
//   - lazy: decent, but it never evolves (only the creatures the kingdom has at the start settle).
//   - passive: builds, hires and takes the near guards, but never settles and never evolves.
// Targets (session 6c, docs/balance.md): good wins Easy ~always, Medium on 65–90 % of the seeds, Hard on 15–60 % (tuned
// to 20–50 % for each kingdom; 24 seeds move a rate by about 10 %);
// decent wins Medium sometimes (20–50 %); lazy and passive never win. A lazy or passive win, or good losing Easy,
// fails the run; a Medium or Hard rate out of its range is printed as a NOTE (a few seeds move it by 10 %).
// Session 7a: a path goes round objects and enters only its target, so every profile now walks first to the Marine Snow
// its straight way would cross (a child taps the pile it sees), as it picked it up on the way before.
// Session 8a (more of HMM3): every profile but passive takes a neutral that offers to join into its army when the Sugar
// allows (SETTLE_SUGAR + 20 kept), else fights it as before; every profile picks up a Sunken Carcass (the atoms; good:
// the experience when it gives a new level) and trains in a Tide Pool (Attack) when its straight way crosses them, as it
// does with Marine Snow; good builds a Shell Wall in a settlement a hunter is heading for (once a Limestone Rock is owned). No profile takes the
// Jellyfish Polyps (a dwelling) yet, so no hunter goes for them.
// Session 10d (the fossil map and the fossil bed, sim/fossils.js): good studies a fossil not studied yet when a short
// detour reaches it (at most FOS_DETOUR move points more than its way), and while it waits for settlers or has nothing
// to do it swims to the nearest such fossil, or to the marked fossil bed, within ERRAND_DAYS days; on the bed it digs
// (the rest of the day). The others never do (a child who does not open the fossil map). The run prints how often good
// dug the bed and got ★★★.
// Session 10e (a new map every game): the bot reads the placed map instead of a route written for the hand-made one.
// The cost of the way from the capital to each tile (the biomes never move) orders the sites (0.6 × the days of the way
// to the guard, + 2 for a two-step site, + the penalty of a guard it may not beat) and the near source guards (the one
// that gives phosphorus first, then the nearest); good also goes for a seen Sunken Carcass that gives a new level.
// Balance is tuned in the data (constants.js, data/), never in the rules.
//
//   node kingdoms-of-life/tools/bot.js [--seeds N] [--quick] [--md] [--log] [--fights] [--l2] [--only arthropods:medium:good[,sea:hard:good]]
//     [--kingdom micro]
//   --tweak "code" runs before each game (try a balance change without editing the data)
//   --quick  6 seeds (the default is 24); --md writes the table into docs/balance.md (its "The bot" section)
//   --log    each game's story; --fights adds each battle's estimate and losses to it
//   --nofossils  good does not study fossils nor dig the fossil bed (session 10d; to compare)
//   --fixed  every seed plays the hand-made layout of the map (session 10e: by default each seed deals the map's things
//            to their slots, sim/mapgen.js, so the 24 seeds are 24 different maps; to compare)
//   --leave N  the good bot settles with N creatures of its founders (the biggest stacks first; the rest of a split
//            stack stays in the army) instead of whole stacks; an experiment of session 7c (docs/balance.md), off by default
//   exits 1 on a failure.

const fs = require('fs'), path = require('path');
const load = require('./sim-load');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SEEDS = +arg('--seeds', process.argv.includes('--quick') ? 6 : 24);
const MD = process.argv.includes('--md'), LOG = process.argv.includes('--log'), FIGHTS = process.argv.includes('--fights'), L2 = process.argv.includes('--l2');
const ONLY = arg('--only', null);   // one row, or several with commas: --only sea:medium:good,micro:medium:good (session 10g)
const ONLY_K = arg('--kingdom', null);   // the rows of one kingdom only: --kingdom micro
const LEAVE = +arg('--leave', 0);   // good: creatures left in a settlement, the rest of a split stack stays (0: whole stacks)
const NOFOS = process.argv.includes('--nofossils');   // session 10d: good leaves the fossils and the fossil bed alone (to compare)
const FIXED = process.argv.includes('--fixed');   // session 10e: the hand-made layout on every seed (to compare)
const TWEAK = arg('--tweak', '');   // code run before each game, to try a balance change: --tweak "SETTLE_SUGAR = 5"

// the bot, run inside the game's context (its globals are the game's): one game from newGame to the result
function botGame(opt) {
  const LOGFIGHTS = !!opt.fights;
  // the Leader whose turn it is (a second one hatches in the Leader Incubator)
  let cur = null;
  const GOOD = opt.profile === 'good', EVOLVES = GOOD || opt.profile === 'decent';
  // (--l2: the good bot hatches a second Leader in the Incubator; it settles towards another biome in parallel)
  const L2 = GOOD && !!opt.l2;
  const col = capital(), L = () => cur || selLeader(), log = [];
  const S = { won: 0, lost: 0, hunterWins: 0, hunterLosses: 0, settled: 0, lostSettl: 0, firstDna: null, evolved: [], joined: 0, carcass: 0, walls: 0, bed: 0 };
  GameEvents.on('settlementLost', (e) => { if (e.why !== 'catastrophe') { S.lostSettl++; log.push('d' + G.day + ' lost ' + e.colony.site); } });
  const lostSrc = [];
  GameEvents.on('sourceLost', (e) => lostSrc.push(e.obj.id));
  // the guards of the placed map (session 10e: the things of the map are dealt by the seed) and what they guard
  const MAP_GUARDS = {};
  for (const n of G.neutrals) if (n.guards) MAP_GUARDS[n.id] = n.guards;
  // session 10e, the bot reads the map: the biomes never move, so a player knows the way over the sea; the cost of the
  // way from the capital to every tile (the biomes' move points, the objects and the neutrals put aside) orders its goals
  const FROM_HOME = (() => {
    const w = G.map.w, n = w * G.map.h, d = new Float64Array(n).fill(Infinity), done = new Uint8Array(n);
    const c0 = capital(), open = [c0.y * w + c0.x];
    d[open[0]] = 0;
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (d[open[i]] < d[open[bi]]) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (done[cur]) continue;
      done[cur] = 1;
      const cx = cur % w, cy = (cur - cx) / w;
      for (const [dx, dy] of DIRS8) {
        const nx = cx + dx, ny = cy + dy, diag = dx !== 0 && dy !== 0;
        if (!passable(nx, ny) || diag && (!passable(cx + dx, cy) || !passable(cx, cy + dy))) continue;
        const ni = ny * w + nx, c = d[cur] + BIOMES[biomeAt(nx, ny)].move * (diag ? DIAG_COST : 1);
        if (c < d[ni] - 1e-9) { d[ni] = c; open.push(ni); }
      }
    }
    return d;
  })();
  // how far a thing is from home: to its guard when it has one (the battle is where the way ends)
  const farOf = (id) => {
    const o = objectById(id) || G.neutrals.find((x) => x.id === id);
    if (!o) return Infinity;
    const g = o.army ? o : guardOf(o) || o;
    return FROM_HOME[g.y * G.map.w + g.x];
  };
  // the build plan: [building, level] in order; the bot waits for what it cannot pay for yet (a lock is passed over)
  // (good: the Leader Incubator right after the second garden, for a second Leader that settles in parallel)
  const CORE = L2 ? 8 : 7;
  const PLAN = L2
    ? [['garden', 1], ['protein', 1], ['genes', 1], ['centre', 2], ['exchange', 1], ['garden', 2], ['protein', 2], ['incubator', 1], ['nest3', 1],
      ['genes', 2], ['centre', 3], ['garden', 3], ['protein', 3], ['nest4', 1], ['genes', 3], ['nest5', 1]]
    : [['garden', 1], ['protein', 1], ['genes', 1], ['centre', 2], ['garden', 2], ['exchange', 1], ['protein', 2], ['nest3', 1],
      ['genes', 2], ['centre', 3], ['garden', 3], ['protein', 3], ['nest4', 1], ['genes', 3], ['nest5', 1]];
  // good: the skills a careful player takes at a new level, best first
  const SKILL_PREF = ['anatomy', 'immunity', 'genetics', 'instinct', 'ecology', 'biochemistry'];
  const fight = (n, why) => {
    const hunter = n.hunter, before = armyCount(L().army), e = battleEstimate(L(), n), r = startBattle(L(), n);
    if (!r.ok) return null;
    const res = quickResolve();
    if (res.won) { S.won++; if (hunter) S.hunterWins++; } else { S.lost++; if (hunter) S.hunterLosses++; }
    log.push('d' + G.day + ' ' + (res.won ? 'beat ' : 'LOST to ') + n.id + (why ? ' (' + why + ')' : '') + (LOGFIGHTS ? ' [est ' + e.ratio.toFixed(2) + ' lost ' + (before - armyCount(L().army)) + '/' + before + ']' : ''));
    return res;
  };
  // session 8a: a neutral that offers to join (HMM3) is taken into the army when the Sugar allows, with the Sugar of a
  // settlement and a margin kept (a child takes the free creatures); else it is fought as before (passive: always fought)
  const meet = (n, why) => {
    if (opt.profile !== 'passive' && !n.hunter) {
      const o = joinOffer(n, L());
      if (o && G.stock.sugar - o.sugar >= SETTLE_SUGAR + 20 && canJoin(n, L()).ok) {
        joinArmy(n, L()); S.joined += o.n; log.push('d' + G.day + ' joined ' + n.id + ' (' + o.n + ' for ' + o.sugar + ' Sugar)');
        return { won: true, joined: true };
      }
    }
    return fight(n, why);
  };
  const sure = (n) => { if (!hasArmy(L())) return false; const e = battleEstimate(L(), n); return e.wins === e.runs; };
  // a fight worth seeking: sure, and cheap (the army keeps most of its strength)
  const cheap = (n) => sure(n) && battleEstimate(L(), n).ratio < 0.6;
  // good: a hunter is let near only when the estimate leaves a wide margin (a lost hunter battle costs the whole army)
  const safe = (n) => sure(n) && battleEstimate(L(), n).ratio < 0.45;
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
  // good: a current or a whirlpool is ridden on purpose when it makes the way to the goal shorter (a human sees the
  // arrow of the current and uses it): the Leader walks onto it, it throws the Leader to its end, the walk goes on
  const walk = (x, y) => {
    const rides = G.objects.filter((o) => o.t === 'current' || o.t === 'whirlpool');
    const off = () => { G.objects = G.objects.filter((o) => !rides.includes(o)); };
    const on = () => { for (const o of rides) if (!G.objects.includes(o)) G.objects.push(o); };
    off();
    try {
      const r = GOOD ? bestRide(rides, x, y) : null;
      if (r) {
        const w = walk0(r.x, r.y);
        if (w !== 'there') return w;
        on(); const res = visit(L(), r); off();
        log.push('d' + G.day + ' ride ' + r.id + (res.kind === r.t ? '' : ' (refused)'));
      }
      return walk0(x, y);
    } finally { on(); }
  };
  // the cost of a way from (fx, fy) to (x, y): the path's points when the tiles are seen, else a guess by distance
  const wayCost = (fx, fy, x, y) => {
    const l = L(), ox = l.x, oy = l.y, mp = l.mp;
    l.x = fx; l.y = fy; l.mp = leaderMaxMp(l);
    const p = fx === x && fy === y ? { total: 0 } : findPath(l, x, y);
    l.x = ox; l.y = oy; l.mp = mp;
    return p ? p.total : Math.max(Math.abs(x - fx), Math.abs(y - fy)) * 1.6;
  };
  // Marine Snow on the way is picked up (session 7a: a path no longer crosses an object, so nothing is picked up by
  // chance any more; a child sees the pile on the map and taps it): the first pile the straight way (the path with the
  // piles put aside) would cross is visited first
  function snowDetour(x, y) {
    const l = L();
    if (l.x === x && l.y === y) return null;
    // (session 8a: a Sunken Carcass and a Tide Pool the Leader has not trained in are picked up the same way)
    const piles = G.objects.filter((o) => (o.t === 'snow' || o.t === 'carcass' || o.t === 'tidepool' && !o.used.includes(l.id)) && isSeen(o.x, o.y));
    if (!piles.length) return null;
    const all = G.objects;
    G.objects = all.filter((o) => !piles.includes(o));
    let p;
    try { p = findPath(l, x, y); } finally { G.objects = all; }
    if (!p) return null;
    for (const st of p.steps) {
      const o = piles.find((q) => q.x === st.x && q.y === st.y);
      if (o) return findPath(l, o.x, o.y) ? o : null;
    }
    return null;
  }
  function bestRide(rides, x, y) {
    const l = L();
    if (l.x === x && l.y === y) return null;
    const direct = wayCost(l.x, l.y, x, y);
    let best = null, bc = direct - 3;
    for (const o of rides) {
      const to = o.t === 'current' ? o.to : rides.find((p) => p.id === o.pair);
      if (!to || (l.x === o.x && l.y === o.y) || !passable(to.x, to.y) || neutralAt(to.x, to.y) || leaderAt(to.x, to.y) || zoneAt(o.x, o.y)) continue;
      const p = findPath(l, o.x, o.y);
      if (!p) continue;
      const c = p.total + wayCost(to.x, to.y, x, y);
      if (c < bc) { bc = c; best = o; }
    }
    return best;
  }
  const walk0 = (x, y) => {
    for (let k = 0; k < 6; k++) {
      const sn = snowDetour(x, y) || fossilDetour(x, y);
      if (!sn) break;
      const w = walkTo(sn.x, sn.y);
      if (w !== 'there') return w;
      digHere();
    }
    return walkTo(x, y);
  };
  // session 10d (good): the fossils not studied yet and the marked fossil bed — a short detour on the way, an errand while
  // it waits; on the bed it digs
  const FOS_DETOUR = 6, ERRAND_DAYS = 1;
  const bedToDig = () => (GOOD && G.bed && G.bed.shown && !G.bed.dug ? bedObject() : null);
  const zoneOk = (o) => { const z = zoneAt(o.x, o.y); return !z || (z.hunter ? safe(z) : cheap(z)); };
  // (session 10e, the good bot reads the map: a seen Sunken Carcass whose experience gives the Leader a new level is a
  // find too — a child sees the treasure near its way and goes for it — so the level no longer depends on the carcass
  // lying on the bot's straight way)
  const fossilFinds = () => (!opt.nofos && G.bed ? G.objects.filter((o) => o.t === 'fossil' && !G.bed.shown && !G.fosMap.includes(o.id) && isSeen(o.x, o.y)).concat(bedToDig() ? [bedToDig()] : []) : []);
  const levelUp = (o) => LEADER_EXP[L().level] !== undefined && L().exp + o.exp >= LEADER_EXP[L().level];
  const finds = () => (GOOD ? fossilFinds().concat(G.objects.filter((o) => o.t === 'carcass' && isSeen(o.x, o.y) && levelUp(o))).filter(zoneOk) : []);
  function fossilDetour(x, y) {
    const l = L();
    if (l.x === x && l.y === y) return null;
    let best = null, bc = wayCost(l.x, l.y, x, y) + FOS_DETOUR;
    for (const o of finds()) { const p = findPath(l, o.x, o.y); if (!p) continue; const c = p.total + wayCost(o.x, o.y, x, y); if (c <= bc) { bc = c; best = o; } }
    return best;
  }
  function digHere() {
    const b = bedToDig();
    if (!b || L().x !== b.x || L().y !== b.y || !canDig(L()).ok) return false;
    dig(L()); S.bed = G.day; log.push('d' + G.day + ' dug the fossil bed');
    return true;
  }
  function errand() {
    if (!GOOD) return false;
    if (digHere()) return true;
    const l = L();
    let best = null, bc = ERRAND_DAYS * leaderMaxMp(l);
    for (const o of finds()) { const p = findPath(l, o.x, o.y); if (p && p.total <= bc) { bc = p.total; best = o; } }
    if (!best) return false;
    if (walk0(best.x, best.y) === 'there') digHere();
    return true;
  }
  const walkTo = (x, y) => {
    for (let i = 0; i < 80; i++) {
      const l = L();
      if (l.x === x && l.y === y) return 'there';
      if (!l.plan || !findPath(l, l.plan.x, l.plan.y) || (l.plan.x !== x || l.plan.y !== y) && findPath(l, x, y)) {
        if (!planPath(l, x, y)) { const t = toward(x, y); if (!t || (t.x === l.x && t.y === l.y)) return 'noway'; planPath(l, t.x, t.y); }
      }
      // (good: the day's walk never ends within a night's reach of a hunter it should not meet: a step that would
      // leave too few points to step away is not taken — a source captured on the way can turn a hunter towards it)
      if (GOOD) {
        const p = currentPath(l), st = p && p.steps[0];
        if (st && st.today && l.mp - st.cost < 3 && danger(st.x, st.y) && !danger(l.x, l.y)) return 'tired';
      }
      const r = moveStep(l);
      if (!r.ok) return r.tired ? 'tired' : 'noway';
      // session 8a: the choice of a carcass (good: the experience when it gives a new level, else the atoms) and of a
      // tide pool (Attack)
      const here = objectAt(l.x, l.y);
      if (r.res && r.res.kind === 'carcass' && here) {
        const lvlUp = GOOD && LEADER_EXP[l.level] !== undefined && l.exp + here.exp >= LEADER_EXP[l.level];
        takeCarcass(l, here, lvlUp ? 'exp' : 'atoms'); S.carcass++; log.push('d' + G.day + ' carcass ' + (lvlUp ? 'exp' : 'atoms'));
      }
      if (r.res && r.res.kind === 'tidepool' && here) train(l, here, 'att');
      const z = zoneAt(l.x, l.y);
      // (good: a neutral met on the way is fought only when cheap, a hunter only when safe)
      if (z) { if (z.x === x && z.y === y) return 'there'; if (GOOD ? (z.hunter ? safe(z) : cheap(z)) : sure(z)) meet(z, 'on the way'); else return 'blocked'; }
    }
    return 'tired';
  };
  const home = () => walk(col.x, col.y);
  const atHome = () => L().x === col.x && L().y === col.y;
  // (good: two Leaders take turns on the capital's tile, so waiting next to it is waiting at home)
  const homeish = () => GOOD ? Math.max(Math.abs(L().x - col.x), Math.abs(L().y - col.y)) <= 1 : atHome();

  // ── the plan of settlements ──
  // the sites in the order a player meets them (nearest first); the bot takes the first whose biome has no life yet
  // (session 10e: read from the placed map — every site, nearest to the capital first by the way's cost — instead of a
  // list written for the hand-made layout)
  const SITES = G.objects.filter((o) => o.t === 'site').map((o) => o.id).sort((a, b) => farOf(a) - farOf(b));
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
    // the easiest site first: near ones before far ones (session 10e: by the days of the way from the capital on the
    // placed map), one step before two (the Muddy Floor: two kinds of settlers, a long stay), a guard the army beats for
    // sure before one it does not (by how much stronger it is)
    let best = null, bs = Infinity;
    const mp = leaderMaxMp(L());
    SITES.forEach((id) => {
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
      const score = 0.6 * farOf(id) / mp + (needOf(id).two ? 2 : 0) + (e && e.wins < e.runs ? 2 + 3 * e.ratio : 0);
      if (score < bs) { bs = score; best = id; }
    });
    return best;
  }
  // the creatures the site's guard would kill (the estimate), 0 when it is free
  const guardLoss = (id) => { const gd = guardOf(objectById(id)); return gd && hasArmy(L()) ? battleEstimate(L(), gd).lossN : 0; };
  // open the variants a site needs when the DNA allows (the env variant of the tier whose creature lives there)
  function evolveFor(id) {
    if (!EVOLVES) return;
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
    // good: the second Leader hatches as soon as the Incubator stands; until then its price stays in the stock and no
    // building after the core is raised
    let leaderKeep = { sugar: 0, protein: 0 };
    if (L2 && col.b.incubator && G.leaders.length < LEADERS_MAX) {
      if (canHireLeader(col).ok) { const r = hireLeader(col); log.push('d' + G.day + ' hatched ' + r.leader.id); }
      else leaderKeep = LEADER_HIRE;
    }
    for (let pi = 0; pi < PLAN.length; pi++) {
      const [k, lvl] = PLAN[pi];
      if ((col.b[k] || 0) >= lvl) continue;
      if ((hard || leaderKeep.sugar) && pi >= CORE) break;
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
      // (good: a creature costs Sugar and Protein alike, so a pile of one is traded for the other sooner)
      if (GOOD) for (let i = 0; i < 20 && G.stock.sugar > nextCost + SETTLE_SUGAR + 12 && G.stock.sugar > G.stock.protein + 12; i++) if (!trade(col, 'sugar', 'protein', 1).ok) break;
      for (let i = 0; i < 40 && G.stock.C > nextC + 40; i++) {
        const get = G.stock.P < 4 ? 'P' : G.stock.N < 15 ? 'N' : G.stock.sugar <= G.stock.protein * 1.5 ? 'sugar' : 'protein';
        if (!trade(col, 'C', get, 1).ok) break;
      }
    }
    // the variants the biomes without life need are opened as soon as the DNA allows (the next settlement's first,
    // then the others, lowest tier first): the Nests then raise them every week
    if (plan) evolveFor(plan);
    if (EVOLVES) {
      const ways = biomesAfter().filter((b) => !covered().includes(b)).flatMap((b) => [condAfter(b), BIOMES[b].cond].map(wayToLive))
        .filter((w) => w && w.kind === 'evolve').sort((a, b) => a.tier - b.tier);
      for (const w of ways) if (canEvolve(w.tier, w.v).ok) { evolve(w.tier, w.v); S.evolved.push('d' + G.day + ':' + w.tier + w.v); log.push('d' + G.day + ' evolve ' + w.tier + w.v); }
    }
    // spare DNA (the next settlement's variants are open): the combat variant of the highest Nest, for a stronger army
    const pending = biomesAfter().filter((b) => !covered().includes(b)).some((b) => [condAfter(b), BIOMES[b].cond].some((c) => (wayToLive(c) || {}).kind === 'evolve'));
    if (EVOLVES && !pending && G.stock.dna >= 12) {
      for (let t = 5; t >= 1; t--) if (col.b['nest' + t] && canEvolve(t, 'combat').ok) { evolve(t, 'combat'); S.evolved.push('d' + G.day + ':' + t + 'combat'); log.push('d' + G.day + ' evolve ' + t + 'combat'); break; }
    }
    // session 8a (good): a Shell Wall in a settlement a hunter is heading for (its way on the map ends there), before the
    // Sugar goes to creatures; the Sugar of the next settlement is kept
    if (GOOD) for (const c of G.colonies) {
      if (c.capital || c.b.wall || !activeHunters().some((n) => { const p = hunterPlan(n); return p && p.target.id === c.id; })) continue;
      const r = canBuild(c, 'wall');
      if (r.ok && G.stock.sugar - r.cost.sugar >= (plan ? SETTLE_SUGAR : 0)) { build(c, 'wall'); S.walls++; log.push('d' + G.day + ' wall ' + c.site); }
    }
    // hire: first what the next settlement lacks (its founders, its keepers, a spare stack on the Muddy Floor), then
    // the strongest; the Sugar to found the settlement stays in the stock
    const need = plan ? needOf(plan) : null;
    const reserve = plan ? SETTLE_SUGAR : 0;
    const hireN = (tier, v, want, keep = reserve + (core ? nextCost : 0), keepP = 0) => {
      const u = nestUnit(tier, v).u, n = Math.min(want, maxHire(col, tier, v), Math.floor((G.stock.sugar - keep + 1e-9) / UNITS[u].cost.sugar),
        Math.floor((G.stock.protein - keepP + 1e-9) / UNITS[u].cost.protein));
      if (n > 0) hire(col, tier, n, v);
    };
    if (need) {
      for (const group of need.two ? [need.found, need.keep] : [need.keep]) {
        const k = group[0];
        // creatures for two settlements when the same ones can live in another biome still without life (one trip)
        const more = !!k && group === need.keep && SITES.some((id) => id !== plan && stays(id) && !covered().includes(biomeAt(objectById(id).x, objectById(id).y))
          && !colonyAt(objectById(id).x, objectById(id).y) && biomeAt(objectById(id).x, objectById(id).y) !== biomeAt(objectById(plan).x, objectById(plan).y)
          && canLive(k.u, k.v, condNow(id)) && canLive(k.u, k.v, condThen(id)));
        if (k && col.b['nest' + k.tier]) hireN(k.tier, k.v, (more ? 2 * SETTLE_MIN : SETTLE_MIN) + 4 + (GOOD ? guardLoss(plan) : 0) - inArmy(group), GOOD ? reserve + (core ? Math.floor(nextCost / 2) : 0) : undefined);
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
          if (maxHire(col, t, nu.v) > 0) { hireN(t, nu.v, GOOD ? 6 : 1, GOOD ? reserve : undefined); break; }
        }
      }
    }
    for (let tier = 5; tier >= 1; tier--) {
      if (!col.b['nest' + tier]) continue;
      for (const nu of nestUnits(tier)) {
        if (GOOD) hireN(tier, nu.v, Infinity, reserve + nextCost + leaderKeep.sugar, leaderKeep.protein);
        else hireN(tier, nu.v, Infinity, reserve + (hard ? 0 : nextCost) + leaderKeep.sugar, leaderKeep.protein);
      }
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
        // (session 10e: again only when it moved — a full garrison refuses, and a reshuffled map found that loop)
        if (i >= 0 && L().army.length > 1 && transfer(col, L(), 'toGarrison', i).ok) economy();
      }
    }
  }
  // (good: a hunter that would cost much of the army is avoided too, not only one it might lose to)
  const danger = (x, y) => activeHunters().some((n) => Math.max(Math.abs(n.x - x), Math.abs(n.y - y)) <= HUNTER_STEPS + 1 && !safe(n));
  const onWay = (x, y) => activeHunters().some((n) => !(GOOD ? safe(n) : sure(n)) && (hunterPlan(n) || { steps: [] }).steps.some((s) => s.x === x && s.y === y));
  function hunters() {
    const a = pendingHunterAttack();
    if (a && a.l === L()) fight(a.n, 'forced');
    for (const n of activeHunters()) {
      const d = Math.max(Math.abs(n.x - L().x), Math.abs(n.y - L().y));
      const p = hunterPlan(n);
      // (good: a hunter is chased only to save a settlement, or when it is close and cheap to beat)
      const threat = (p && p.target.kind === 'colony') ? sure(n) : GOOD ? d <= HUNTER_STEPS && safe(n) : d <= HUNTER_STEPS + 3 && cheap(n);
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
  // (good: the Upwelling too, its phosphorus is what the Gene Vault needs after the first few DNA)
  // (session 10e: the source guards in the order of the placed map, as a player who reads the map: the source that
  // gives phosphorus first — the rare atom of the DNA, the Gene Vault waits for it — then the nearest first)
  const givesP = (id) => { const o = objectById(MAP_GUARDS[id]); return o && SOURCE_KINDS[o.kind] && SOURCE_KINDS[o.kind].extra.P ? 1 : 0; };
  const near = (ids) => ids.filter((id) => G.neutrals.some((n) => n.id === id)).sort((a, b) => givesP(b) - givesP(a) || farOf(a) - farOf(b)).map((id) => ['guard', id]);
  const GOALS = GOOD ? [['tile', 'bpGlycine'], ['guard', 'gDna']].concat(near(['gUp', 'gNitro', 'gLime']), [['home']])
    : [['tile', 'bpGlycine'], ['guard', 'gDna']].concat(near(['gNitro', 'gLime']), [['home']]);
  // the side goals: done while the Nests raise the next settlers (the Upwelling: N and P; the Vent: C)
  const SIDE = GOOD ? [['tile', 'srcVent']] : [['guard', 'gUp'], ['tile', 'srcVent']];
  let goal = 0, waited = 0;
  function nearGoal(t) {
    t = t || GOALS[goal];
    const next = () => { if (t === GOALS[goal]) goal++; else SIDE.splice(SIDE.indexOf(t), 1); };
    if (t[0] === 'tile') { const o = objectById(t[1]); if (!o) { next(); return; } if (walk(o.x, o.y) === 'there') next(); return; }
    if (t[0] === 'guard') {
      const n = G.neutrals.find((x) => x.id === t[1]);
      if (!n) { const o = G.objects.find((x) => x.id === MAP_GUARDS[t[1]]); if (!o || o.owner === 'player' || o.t !== 'source' && !G.objects.includes(o)) { next(); return; } if (walk(o.x, o.y) === 'there') next(); return; }
      // (good: a near goal the army cannot beat yet waits as a side goal instead of keeping the Leader at home; a side
      // goal is fought only when cheap, so the settlers in the army live)
      if (GOOD && t === GOALS[goal] && !sure(n)) { SIDE.push(t); goal++; return; }
      if (!sure(n) || GOOD && t !== GOALS[goal] && !cheap(n)) { if (++waited > 8) { next(); waited = 0; } else home(); return; }
      if (walk(n.x, n.y) === 'there' && zoneAt(L().x, L().y) === n && sure(n)) meet(n);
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
    // (good: the creatures the guard's battle will likely cost come on top, so one trip is enough)
    const lossOf = (n) => GOOD ? Math.ceil(guardLoss(id) * n / Math.max(1, armyCount(L().army))) : 0;
    const enough = need.keep.length && need.found.length && keepN - lossOf(keepN) >= SETTLE_MIN && foundN - lossOf(foundN) >= SETTLE_MIN
      && L().army.length > (need.two ? 2 : 1);
    if (!enough) { if (SIDE.length && G.day < G.catDay - 10) nearGoal(SIDE[0]); else if (!errand()) home(); return; }
    const gd = guardOf(s);
    if (gd) {
      // a site's guard is fought when the win is cheap (the settlers mostly live), or just sure when time runs out
      const ok = cheap(gd) || sure(gd) && G.catDay - G.day < 10;
      if (!ok) { if (++trying > 4) { skip[id] = G.day + 7; trying = 0; target = null; } home(); return; }
      if (walk(gd.x, gd.y) === 'there' && zoneAt(L().x, L().y) === gd && sure(gd)) meet(gd);
      return;
    }
    if (walk(s.x, s.y) !== 'there') return;
    const idx = L().army.map((x, i) => i).filter((i) => need.found.some((k) => k.u === L().army[i].u && k.v === L().army[i].v));
    if (G.stock.sugar < SETTLE_SUGAR) return;   // waits on the site for the Sugar
    // --leave N (good, session 7c, off by default): the settlement gets N creatures of the founders, the biggest stacks
    // first, and the rest of a split stack stays in the army for the battles and the next settlement
    let pick = idx;
    if (GOOD && opt.leave > 0) {
      let left = opt.leave;
      pick = idx.slice().sort((a, b) => L().army[b].n - L().army[a].n).map((i) => { const n = Math.min(L().army[i].n, left); left -= n; return { i, n }; }).filter((e) => e.n > 0);
    }
    const r = settle(L(), pick);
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
    still = k === where && !homeish() ? still + 1 : 0;
    where = k;
    // the same goal for 8 days while the army is ready (a loop between two ways) counts too
    const g = goal + ':' + target;
    same = g === was && !homeish() ? same + 1 : g === was ? same : 0;
    was = g;
    if (still < 4 && same < 8) return;
    still = 0; same = 0;
    if (goal < GOALS.length) goal++;
    else if (target) { skip[target] = G.day + 5; target = null; }
  };
  // each Leader keeps its own goal, target and counters; they are swapped in for its turn
  function fresh(g) { return { goal: g, waited: 0, target: null, trying: 0, still: 0, where: '', same: 0, was: '' }; }
  // (a Leader hatched in the Incubator skips the near goals: the first one has done them; it is the selected Leader
  // on its turn, so the creatures hired in the capital join its army)
  function load(l) {
    const t = state[l.id] || (state[l.id] = fresh(GOALS.length));
    ({ goal, waited, target, trying, still, where, same, was } = t); cur = l;
    G.sel = G.leaders.indexOf(l);
  }
  function save(l) { Object.assign(state[l.id], { goal, waited, target, trying, still, where, same, was }); }
  state[G.leaders[0].id] = fresh(0);
  function turn() {
    // good: the skill of a new level (decent and the others leave the choice open, as a child who never opens it)
    if (GOOD) while (L().picks && L().picks.length) { const p = L().picks[0]; pickSkill(L(), SKILL_PREF.find((k) => p.includes(k)) || p[0]); }
    // the army was lost (or a new Leader has none yet): it goes home and is given one
    if (!hasArmy(L())) { economy(); if (!atHome()) walk0(col.x, col.y); economy(); return; }
    economy();
    hunters();
    digHere();
    if (!G.battle) {
      if (!lostSrc.length || !retake()) {
        if (goal < GOALS.length) nearGoal();
        else {
          if (!target || atHome()) target = pickTarget() || target;
          if (target) settleGoal(); else if (!errand()) home();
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
    // tools/mistakes-check.js: a child's mistake done each morning before the bot plays (not defined in a bot run)
    if (typeof botDayHook === 'function') botDayHook();
    for (const l of G.leaders.slice()) { load(l); turn(); save(l); }
    cur = null;
    endDay();
    for (const l of G.leaders.slice()) { load(l); hunters(); save(l); }
    cur = null;
  }
  const R = G.result || {};
  if (G.bed) log.push('fossils ' + G.fosMap.join('+') + (G.bed.dug ? ', bed dug day ' + G.bed.dug : ''));
  return Object.assign(S, { day: G.day, passed: !!R.passed, stars: R.stars || 0, biomes: R.biomes || [], K: R.K, settlements: G.colonies.filter((c) => !c.capital).length,
    log: log.join(', ') });
}

// one game in a worker thread (the games run in parallel on the machine's cores)
// (required by tools/mistakes-check.js, the file only lends it botGame: no worker, no run)
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
module.exports = { botGame };
if (require.main !== module) { /* a module of another tool */ } else if (!isMainThread) {
  const { kingdom, difficulty, profile, seed, tweak, fights, l2, leave, nofos, fixed } = workerData;
  const ctx = load();
  if (tweak) ctx.run(tweak);
  ctx.run(`newGame({ kingdom: '${kingdom}', difficulty: '${difficulty}', seed: ${seed}, fixedMap: ${!!fixed} })`);
  parentPort.postMessage(ctx.run('(' + botGame.toString() + ')(' + JSON.stringify({ profile, fights, l2, leave, nofos }) + ')'));
  return;
}

const KINGDOMS = ['arthropods', 'sea', 'micro'].filter((k) => !ONLY_K || k === ONLY_K), DIFFS = ['easy', 'medium', 'hard'], PROFILES = ['good', 'decent', 'lazy', 'passive'];
const rows = [];
let failures = 0;
const fail = (m) => { failures++; console.log('FAIL ' + m); };
const t0 = Date.now();

async function main() {
  const jobs = [];
  for (const profile of PROFILES) for (const kingdom of KINGDOMS) for (const difficulty of DIFFS) {
    if (ONLY && !ONLY.split(',').includes(kingdom + ':' + difficulty + ':' + profile)) continue;
    for (let seed = 1; seed <= SEEDS; seed++) jobs.push({ kingdom, difficulty, profile, seed, tweak: TWEAK, fights: FIGHTS, l2: L2, leave: LEAVE, nofos: NOFOS, fixed: FIXED });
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
      bed: games.filter((g) => g.bed).length / n, three: games.filter((g) => g.stars === 3).length / n,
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
// session 10d: the fossil bed (only good digs) and the third star
const fos = rows.filter((r) => r.profile === 'good');
if (fos.length) console.log('fossil bed (good): ' + fos.map((r) => `${r.kingdom} ${r.difficulty} dug ${pct(r.bed)}, ★★★ ${pct(r.three)}`).join('; '));

// the targets (see the header): failures and NOTE lines
let notes = 0; const noteLines = [];
const note = (t) => { notes++; noteLines.push(t); console.log('NOTE ' + t); };
for (const r of rows) {
  const tag = `${r.profile} ${r.kingdom} ${r.difficulty}: win ${pct(r.win)}`;
  if ((r.profile === 'passive' || r.profile === 'lazy') && r.win > 0) fail(tag + ' — a ' + r.profile + ' player must lose');
  if (r.profile === 'good' && r.difficulty === 'easy' && r.win < 0.9) fail(tag + ' — Easy should be won almost always');
  const range = { 'good medium': [0.65, 0.9], 'good hard': [0.15, 0.6], 'decent medium': [0.2, 0.5] }[r.profile + ' ' + r.difficulty];
  if (range && (r.win < range[0] || r.win > range[1])) note(tag + ` (the goal: ${pct(range[0])}–${pct(range[1])})`);
}

if (MD && !ONLY && !ONLY_K) {
  const out = path.join(load.root, 'docs', 'balance.md');
  const old = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  const cut = old.indexOf('\n<!-- bot -->');
  const end = old.indexOf('\n<!-- bot end -->');   // the hand-written notes after it stay
  const text = (cut >= 0 ? old.slice(0, cut) : old.replace(/\n*$/, '')) + '\n<!-- bot -->\n\n## The bot: chapter 1 to its end\n\nWritten by `node kingdoms-of-life/tools/bot.js --md` (' + SEEDS +
    ' seeds a row). Each seed plays its own map (session 10e). good: a careful child who knows the rules and reads the map (one Leader; skills, the Upwelling early, currents, a margin of settlers for the guard\'s battle, keeps away from hunters); decent: the plan of a thinking child (near guards, the chain, then the next biome that stays: open the variant that lives there, hire, settle); lazy: the same without evolving; passive: never settles nor evolves. `biomes / K`: the biomes where life survived, and how many the difficulty needs. Battles are a game\'s average, the last column the two most common outcomes.\n\n' + lines.join('\n') + '\n' + (noteLines.length ? '\n' + noteLines.map(t => '- Out of its range: ' + t).join('\n') + '\n' : '') +
    (end >= 0 ? old.slice(end) : '\n<!-- bot end -->\n');
  fs.writeFileSync(out, text);
  console.log('wrote ' + out);
}
console.log(failures ? `bot: ${failures} failure(s)` : 'bot: ok' + (notes ? ` (${notes} balance goal(s) not reached yet, see NOTE)` : ''));
process.exit(failures ? 1 : 0);
}
if (require.main === module && isMainThread) main();
