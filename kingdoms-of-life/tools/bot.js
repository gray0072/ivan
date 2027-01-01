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
// Session 11g (chapter 2, spec/chapter2.md › 13; `--ch 2`): the blocks marked "chapter 2" run only when the chapter has
// realms (CH2), so chapter 1 plays as before. The capital keeps SETTLE_MIN air-breathers in its garrison (the Nest of the
// first level that lives on the Tidal Coast after the end is built second); every profile but passive hatches a second
// Leader at the Incubator (Colony Centre 1): the first Leader's army is of the water, the hatched one's of the land
// (ROLE); at home each takes the garrison's stacks of its realm and leaves the others there, hired stacks go to the
// garrison unless they are of the realm of the Leader at home, an army of the wrong realm goes home first. Sites only of
// the Leader's realm (never the Reef: it dies), a site whose Nest is not built yet waits behind the others and its Nest is
// built first; land colonies get the Plant Meadow and Roots when the Meadow is short of Water. A ford guard is fought
// (good: when sure) when the only way seen on the map to a target crosses its zone (ch2Gate). The table adds the day the
// capital had its air-breathers, the second Leader's day, the first land colony's day and the games lost by the land rule.
// Session 11g2 (chapter 2: good ≥ decent, as a careful child plays): good's land Leader studies no fossil and runs no
// errand (the fossil bed only on a short detour of its way); good fights a side goal and a site's guard when sure with a
// margin (sureCh2: the forecast's losses under 0.8 — a near-draw is lost one time in three), and a side goal not sure yet
// waits at the end of the list instead of being dropped; it keeps the second Leader's price while it waits to hatch; its
// water Leader hires nothing while the land Leader waits for its settlers or is not yet sure of its site's guard, and the
// strongest of the Nests are hired only of the Leader's own realm; the days a site's guard is too strong go to a side goal.
// Both: a ford guard is walked to only when it will be fought (sure), and a Leader caught in a guard's zone with no way
// home nor on fights it when it wins more often than not.
// Session 12g (chapter 3, spec/chapter3.md › 13; `--ch 3`): the chapter 2 blocks run there too (two realms), with the
// blocks marked "chapter 3" on top (CH3; chapters 1 and 2 play exactly as before). Four kingdoms (Flora too). The capital
// keeps SETTLE_MIN creatures that live in the dried swamp (🐾 ☀, its conditions after pulse 1 and the end) in its garrison:
// the Nest of the first level that has one is built first and its variant is opened before any other; the swamp is
// settled only with them. The near goals are the Peat (C, free, next to the capital), the Upwelling (N, P) and the coal
// blueprint (the Peat Bog); the side goals the Swamp Mud, the Cold Upwelling and the Sea-lily Limestone for the water
// Leader, the Glossopteris Litter and the Weathered Rock for the land Leader. A guard that dies at pulse 1 by itself (a
// swamp creature on a swamp tile: the fords, the swamp's sites) is fought only when cheap. The Peat Bog is built when a
// Nest waits for O₂ (a Nest 4–5 built, next in the plan or opened by the Colony Centre, whose creature needs more O₂ than
// the air has; meanwhile the Exchange keeps the bog's price instead of trading it) and C is spare, paused when C is
// short, when no Nest waits or O₂ nears FIRE_RISK_O2 (never above it on purpose). A Leader
// in a marked fire patch (not in a colony) steps out of it before the week ends, and no site in the patch is settled
// that week. After pulse 1 took the capital's wet creatures, good raises its first land settlement to a town (the Town
// Hall), builds there the Nest of the land Leader's next settlers and hires them there. Flora: rooted (immobile) stacks
// are hired into the capital's garrison, never into an army; its Nests' Sugar comes by itself (no Sugar floor). New
// profile `swampy` (13.8): never leaves the swamp, never evolves (no egg, no seed): it settles the swamp's sites with
// its wet creatures and must lose on every difficulty. The table adds the day of the Peat Bog and the top O₂.
// Session 12i (chapter 3, good): the land Leader's pickup in the town keeps SETTLE_MIN creatures that live there after the
// end; a site whose guard is not sure is passed over for a week even when the settlers are in the army (the Leader waited
// at home for it to the end).
// Session 14g (chapter 5, spec/chapter5.md › 13; `--ch 5`): the blocks marked "chapter 5" (CH5), with the rules of
// chapters 3–4 that are not about the swamp, the water, the town or the doomed capital (CH3P, CH4P; chapters 1–4 play as
// before). The capital in the Delta counts with SETTLE_MIN 🌑 creatures in its garrison: chapter 2's air-breathers rule
// with the end's conditions (its first 🌑 variant opened first); settlers live there now and in the dark at the end; the
// Lowland (land, then sea) is settled before pulse 1 only by creatures of every stage; a land army whose site lies over
// the sea after pulse 1 walks to the drift raft (its guard first) and drifts. Two flaws of chapter 4's bot fixed for
// chapter 5 only: the plan weighs the guards on the way (wayGuards: the zones the way crosses, in the site's score and in
// the settlers hired on top) and a Leader that set out goes on while SETTLE_MIN settlers are left (no "home to hire
// more" and back). Profiles bigGarrison (good, blind to the end's 🌑: its garrisons get its biggest creatures) and
// lateDark (good, sees the 🌑 only from the asteroid's warning; balance 4-5: only from the impact, spec › 13.7).
// Session 16g (chapter 6, spec/chapter6.md › 13; `--ch 6`): the blocks marked "chapter 6" (CH6, with CH56 for the rules
// chapter 5 and 6 share; chapters 1–5 play as before). Six kingdoms (the Mammals: warm). The capital in the Lake Forest
// counts with SETTLE_MIN 🧊 creatures (chapter 5's 🌑 rule with severeCold; HOME6: the Nest of the first tier with a 🧊
// form is built first); the plan keeps the warm blood's food for a week above the settlers' Sugar (warmKeep; the Meadow
// first for the Mammals); fat is assembled when in reach (warmFree) and glycerol for every kingdom; a Together kingdom
// fights its battles itself (battle6/ins6: Alarm Call in round 1, Pack Hunt on the strongest enemy in reach, Huddle on the
// stack most beset, only with Sugar to spare; `--opt '{"noIns":true}'` lets the auto battle fight, to compare); a site the
// Shelf dries at pulse 2 is settled before it only by creatures of both stages; a site lost to hunters is the next one
// settled again, with SETTLE_MIN settlers more (lostTo). Profiles: bigGarrison and lateDark (blind to the end's 🧊 until 7
// days before it; `--opt '{"lateDay":N}'`), noCoat (never develops: no Nest variant, no egg), hungry (no Meadow, no fat)
// and swedenHome (settles only the north: Scandinavia, blind to its ice sheet, and the sites above the Lake Forest). Profiles play Medium only.
// Balance 4-5b (chapter 4, good): the Arthropods' water Leader takes the Cold Upwelling as a near goal and waits up to 8
// days for a sure fight (COLD4; `--opt '{"noCold4":true}'` without it), and the stuck counter counts only the days a
// Leader is out for its site with the settlers, not the days of side goals (`--opt '{"noReady4":true}'` without it).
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
//   --ch 2   chapter 2 (session 11g; its own section of docs/balance.md with --md); --only takes a comma list
//   --ch 3   chapter 3 (session 12g: four kingdoms and the swampy profile; its own section with --md)
//   --ch 4   chapter 4 (session 13g: five kingdoms, the profiles thirsty and stayHome; its own section with --md)
//   --ch 5   chapter 5 (session 14g: five kingdoms, the profiles bigGarrison and lateDark; its own section with --md;
//            --opt '{"noRaft":true}' never drifts)
//   --ch 6   chapter 6 (session 16g: six kingdoms, the profiles bigGarrison, lateDark, noCoat, hungry, swedenHome; its
//            own section with --md); --alldiffs plays the profiles on every difficulty too
//   --from N the first seed (session 13g: --from 25 --seeds 24 plays seeds 25–48); --opt '{"noTown":true}' passes
//            options to the bot itself (noTown, leaveAll: to compare)
//   --leave N  the good bot settles with N creatures of its founders (the biggest stacks first; the rest of a split
//            stack stays in the army) instead of whole stacks; an experiment of session 7c (docs/balance.md), off by default
//   exits 1 on a failure.

const fs = require('fs'), path = require('path');
const load = require('./sim-load');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SEEDS = +arg('--seeds', process.argv.includes('--quick') ? 6 : 24);
const FROM = +arg('--from', 1);   // session 13g: the first seed (--from 25 --seeds 24: seeds 25–48, the second half of 48)
const MD = process.argv.includes('--md'), LOG = process.argv.includes('--log'), FIGHTS = process.argv.includes('--fights'), L2 = process.argv.includes('--l2');
const ONLY = arg('--only', null);   // one row, or several with commas: --only sea:medium:good,micro:medium:good (session 10g)
const ONLY_K = arg('--kingdom', null);   // the rows of one kingdom only: --kingdom micro
const LEAVE = +arg('--leave', 0);   // good: creatures left in a settlement, the rest of a split stack stays (0: whole stacks)
const NOFOS = process.argv.includes('--nofossils');   // session 10d: good leaves the fossils and the fossil bed alone (to compare)
const FIXED = process.argv.includes('--fixed');   // session 10e: the hand-made layout on every seed (to compare)
const TWEAK = arg('--tweak', '');   // code run before each game, to try a balance change: --tweak "SETTLE_SUGAR = 5"
const CH = +arg('--ch', 1);   // session 11g: the chapter the bot plays (1, 2, 3 or 4)
const OPT = JSON.parse(arg('--opt', '{}'));   // session 13g: options of the bot itself, to compare: --opt '{"noTown":true}'

// the bot, run inside the game's context (its globals are the game's): one game from newGame to the result
function botGame(opt) {
  const LOGFIGHTS = !!opt.fights;
  // the Leader whose turn it is (a second one hatches in the Leader Incubator)
  let cur = null;
  // (chapter 5: bigGarrison and lateDark are good players in everything but the dark)
  // (chapter 6, session 16g: noCoat, hungry and swedenHome are good players too, each with one flaw)
  const NOCOAT = opt.profile === 'noCoat', HUNGRY = opt.profile === 'hungry', SWEDEN = opt.profile === 'swedenHome';
  const GOOD = opt.profile === 'good' || opt.profile === 'bigGarrison' || opt.profile === 'lateDark' || NOCOAT || HUNGRY || SWEDEN, EVOLVES = GOOD && !NOCOAT || opt.profile === 'decent' || opt.profile === 'thirsty';
  // (--l2: the good bot hatches a second Leader in the Incubator; it settles towards another biome in parallel)
  const L2 = GOOD && !!opt.l2;
  // session 11g: chapter 2 (two realms; spec/chapter2.md › 13) — its own blocks below, each marked "chapter 2"; with
  // CH2 false the bot plays chapter 1 exactly as before. Every profile but passive hatches the second Leader there.
  const CH2 = !!chapterData().realms;
  // session 12g: chapter 3 (spec/chapter3.md › 13) — its own blocks, each marked "chapter 3"; `swampy` never leaves the
  // swamp and never evolves
  const CH3 = G.chapter === 3, SWAMPY = opt.profile === 'swampy' || opt.profile === 'stayHome';
  // session 13g: chapter 4 (spec/chapter4.md › 13) — its own blocks, each marked "chapter 4"; the rules of chapter 3 that
  // are not about the swamp, the bog or the fire run there too (CH3P). `thirsty` plays as decent but never drinks, never
  // builds Roots nor the Cycad Garden and does not read the calendar; `stayHome` (chapter 3's swampy) never leaves the rift
  const CH4 = G.chapter === 4, THIRSTY = opt.profile === 'thirsty';
  // session 14g: chapter 5 (spec/chapter5.md › 13) — its own blocks, each marked "chapter 5"; the rules of chapters 3–4
  // that are not about the swamp, the water, the town or the doomed capital run there too (CH3P, CH4P). The capital in
  // the Delta counts with SETTLE_MIN 🌑 creatures in its garrison (chapter 2's air-breathers rule, with the end's 🌑).
  // `bigGarrison` plays as good but never sees the 🌑 of the end (it fills the garrisons with its biggest creatures and
  // hires no 🌑 form on purpose); `lateDark` plays as good but sees the 🌑 only from the impact (balance 4-5; 14g: its warning)
  // session 16g: chapter 6 (spec/chapter6.md › 13) — its own blocks, each marked "chapter 6"; chapter 5's rules run there
  // too (CH56: the capital lives and counts with SETTLE_MIN creatures of the end's conditions — 🧊 instead of 🌑 —, the
  // guards on the way, no town), with the warm blood's Sugar, the Shelf that the sea's fall turns to land, the bridge
  // to the Prairie only after pulse 2, fat and glycerol, the Mammals' instincts
  const CH5 = G.chapter === 5, CH6 = G.chapter === 6, CH56 = CH5 || CH6, CH3P = CH3 || CH4 || CH56, CH4P = CH4 || CH56;
  // (balance 4-5: 14g's two fixes — the guards on the way, no coming home "to hire more" — in chapter 4 too: WAY;
  // `--opt '{"noWay4":true}'` plays chapter 4 without them, as 13g–14g did)
  const WAY = CH56 || CH4 && !opt.noWay4;
  const BIGG = opt.profile === 'bigGarrison', LATE = opt.profile === 'lateDark';
  // (chapter 5: the day of the impact's warning — the asteroid's day − 7)
  const WARN5 = CH5 ? pulseDay(1) - 7 : 0;
  // (balance 4-5: lateDark sees it only on the asteroid's day, spec/chapter5.md › 13.7 "nothing about the dark until the
  // impact"; 14g's table used the warning: `--opt '{"lateDay":7}'`)
  const LATE5 = CH5 ? pulseDay(1) - (opt.lateDay != null ? opt.lateDay : 0) : 0;
  // (chapter 6, session 16g: "late 🧊" — lateDark sees the end's 🧊 only from the last warning, a week before the end:
  // the hint iceHome6; `--opt '{"lateDay":0}'`: only on the end's day)
  const LATE6 = CH6 ? G.catDay - (opt.lateDay != null ? opt.lateDay : 7) : 0;
  const blind = () => CH5 && (BIGG || LATE && G.day < LATE5) || CH6 && (BIGG || LATE && G.day < LATE6);
  // the conditions of a biome at the end as this player sees them (bigGarrison and lateDark before the warning: no 🌑)
  // (chapter 6: no 🧊)
  // (chapter 6: swedenHome does not see the ice sheet over the Amber Forest — Scandinavia lives for it, as after pulse 1)
  const condAfterB = (b) => { if (CH6 && SWEDEN && b === 'scandia') return condStage(b, 2); const c = condAfter(b); return c && blind() ? c.filter((x) => x !== (CH6 ? 'severeCold' : 'dark')) : c; };
  const HATCH = L2 || CH2 && opt.profile !== 'passive' && opt.profile !== 'wet' && !SWAMPY;
  const col = capital(), L = () => cur || selLeader(), log = [];
  const S = { won: 0, lost: 0, hunterWins: 0, hunterLosses: 0, settled: 0, lostSettl: 0, firstDna: null, evolved: [], joined: 0, carcass: 0, walls: 0, bed: 0,
    airDay: null, landDay: null, leader2: null, bogDay: null, o2Max: G.o2, fireMoves: 0, fires: 0, town: null, drinks: 0, cycad: null, roots: 0,
    darkDay: null, rafts: 0, hungry: 0, fat: null, glycerol: null, ins: 0 };
  // (chapter 6: the nights some warm creature of the player went hungry)
  if (CH6) GameEvents.on('warmFed', (e) => { if (e.hungry.length) S.hungry++; });
  // (chapter 5: the drifts of the player's Leaders on a raft)
  if (CH5) GameEvents.on('moved', (e) => { if (e.jump && objectAt(e.leader.x, e.leader.y) && objectAt(e.leader.x, e.leader.y).t === 'raft') { S.rafts++; log.push('d' + G.day + ' raft ' + e.leader.id); } });
  // (chapter 4: the drinks of the player's Leaders at a waterhole or by the sea)
  if (CH4) GameEvents.on('drank', () => { S.drinks++; });
  // (chapter 3: a rooted stack — Flora's scale trees — stays in a garrison; a guard of the swamp that pulse 1 kills by
  // itself, 13.2: every stack of it cannot live on its tile after pulse 1)
  const rooted = (u) => CH3P && (UNITS[u].traits || []).includes('immobile');
  const diesAtP1 = (n) => CH3P && !SWAMPY && !n.hunter && !n.boss && (G.pulse || 0) < 1 && !G.after && threatStep(biomeAt(n.x, n.y), 1) === 'yellow'
    && n.army.every((s) => !canLive(s, condStage(biomeAt(n.x, n.y), 1)));
  if (CH3) GameEvents.on('fire', () => { S.fires++; });
  // (chapter 6: the sites a hunter took — the next settlement there gets every founder of the army, below)
  const lostTo = {};
  GameEvents.on('settlementLost', (e) => { if (e.why !== 'catastrophe') { S.lostSettl++; log.push('d' + G.day + ' lost ' + e.colony.site); if (e.colony.site) lostTo[e.colony.site] = (lostTo[e.colony.site] || 0) + 1; } });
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
  // (chapter 2, spec/chapter2.md › 12.3 and 7.3, as its goal line: the Gene Vault, the Nest of the kingdom's first
  // air-breathers (the Sea Dwellers' Level 3 Nest), the Level 3 Nest (its developed forms live on land or in the
  // Upland), the Incubator for the land Leader, the Plant Meadow as soon as the
  // cellulose is known (Sugar is what is short), the Colony Centre 2, the second garden and factory, the Exchange; the Algae Garden
  // makes half after pulse 1, so its third level comes last)
  // (chapter 3, 13.2: the Nest of the first level whose creature lives in the dried swamp, 🐾 ☀ — the egg or the seed —
  // comes first; then the Gene Vault for its variant; the Colony Centre 2 and the Exchange next — the chapter is rich in
  // carbon and short of nitrogen, the Exchange turns one into the other —; the Plant Meadow before the Algae Garden,
  // whose swamp stops at pulse 1)
  // (chapter 5: the capital's Delta becomes 🌑 at the end — the Nest of its first 🌑 creature)
  const AIR_COND = CH3 || CH56 ? condAfter(biomeAt(col.x, col.y)) : ['land'];
  const AIR_TIER = CH2 ? [1, 2, 3, 4, 5].find((t) => canLive(baseUnitOf(G.kingdom, t), null, AIR_COND) || canLive(devUnitOf(G.kingdom, t), 'env', AIR_COND)) : 0;
  const CORE = CH2 ? 7 : L2 ? 8 : 7;
  // (chapter 4, 13.4: the capital in the rift dies at the end, so no Nest is built for its garrison; the Gene Vault, the
  // Colony Centre 2 — it opens the Town Hall —, the Exchange and the Incubator first; the start has the Meadow, the
  // garden, the factory and Nests 1–2)
  // (chapter 5, 13.1–13.2: chapter 4's order — every kingdom's first 🌑 creature is of the Level 1 Nest, which stands at
  // the start; the Gene Vault opens its variant)
  // (chapter 6, 13: chapter 5's order with the Nest of the capital's first 🧊 creature early — the Sea Dwellers' ringed
  // seal is of Nest 3 —; the Mammals build the Plant Meadow first (warm blood eats Sugar every night); hungry never
  // builds a Meadow)
  const HOME6 = CH6 ? [1, 2, 3, 4, 5].find((t) => canLive(baseUnitOf(G.kingdom, t), null, AIR_COND) || canLive(devUnitOf(G.kingdom, t), 'env', AIR_COND)) || 1 : 0;
  const PLAN6 = (G.kingdom === 'warm' ? [['meadow', 2]] : []).concat([['genes', 1], ['nest' + HOME6, 1], ['centre', 2], ['exchange', 1], ['incubator', 1], ['nest3', 1], ['meadow', 2], ['protein', 2], ['garden', 2],
    ['genes', 2], ['centre', 3], ['protein', 3], ['meadow', 3], ['nest4', 1], ['genes', 3], ['nest5', 1]]).filter((e) => !(HUNGRY && e[0] === 'meadow'));
  const PLAN = CH6 ? PLAN6 : CH4P
    ? [['genes', 1], ['centre', 2], ['exchange', 1], ['incubator', 1], ['nest3', 1], ['meadow', 2], ['protein', 2], ['garden', 2],
      ['genes', 2], ['centre', 3], ['protein', 3], ['meadow', 3], ['nest4', 1], ['genes', 3], ['nest5', 1]]
    : CH3
    ? [['nest' + (AIR_TIER || 1), 1], ['genes', 1], ['centre', 2], ['exchange', 1], ['incubator', 1], ['nest3', 1], ['meadow', 2], ['protein', 2], ['garden', 2],
      ['genes', 2], ['centre', 3], ['meadow', 3], ['protein', 3], ['nest4', 1], ['genes', 3], ['nest5', 1]]
    : CH2
    ? [['genes', 1], ['nest' + AIR_TIER, 1], ['nest3', 1], ['incubator', 1], ['meadow', 1], ['centre', 2], ['exchange', 1], ['garden', 2], ['protein', 2],
      ['meadow', 2], ['genes', 2], ['centre', 3], ['protein', 3], ['nest4', 1], ['genes', 3], ['garden', 3], ['nest5', 1]]
    : L2
    ? [['garden', 1], ['protein', 1], ['genes', 1], ['centre', 2], ['exchange', 1], ['garden', 2], ['protein', 2], ['incubator', 1], ['nest3', 1],
      ['genes', 2], ['centre', 3], ['garden', 3], ['protein', 3], ['nest4', 1], ['genes', 3], ['nest5', 1]]
    : [['garden', 1], ['protein', 1], ['genes', 1], ['centre', 2], ['garden', 2], ['exchange', 1], ['protein', 2], ['nest3', 1],
      ['genes', 2], ['centre', 3], ['garden', 3], ['protein', 3], ['nest4', 1], ['genes', 3], ['nest5', 1]];
  // good: the skills a careful player takes at a new level, best first
  const SKILL_PREF = ['anatomy', 'immunity', 'genetics', 'instinct', 'ecology', 'biochemistry'];
  const fight = (n, why) => {
    const hunter = n.hunter, before = armyCount(L().army), e = battleEstimate(L(), n), r = startBattle(L(), n);
    if (!r.ok) return null;
    // (chapter 6: the Mammals use their instincts; --opt '{"noIns":true}' fights as the auto battle)
    const res = CH6 && KINGDOMS[G.kingdom].battleRule === 'together' && !opt.noIns ? battle6() : quickResolve();
    if (res.won) { S.won++; if (hunter) S.hunterWins++; } else { S.lost++; if (hunter) S.hunterLosses++; }
    log.push('d' + G.day + ' ' + (res.won ? 'beat ' : 'LOST to ') + n.id + (why ? ' (' + why + ')' : '') + (LOGFIGHTS ? ' [est ' + e.ratio.toFixed(2) + ' lost ' + (before - armyCount(L().army)) + '/' + before + ']' : ''));
    return res;
  };
  // (chapter 6, 13: the Mammals' instincts in a battle — the auto battle never uses them, sim/instincts.js: Alarm Call in
  // round 1, Pack Hunt on the strongest enemy stack the acting stack can reach, else Huddle on the stack with the most
  // enemies beside it ("when attacked"); one a round, only with the Sugar of the next week's nights kept (and 4).
  // Side by side at the start is the deploy rule already, DEPLOY_ROWS_TOGETHER)
  function battle6() {
    const B = G.battle;
    B.silent = true;
    for (let i = 0; i < 2000 && !B.over; i++) {
      const s = stackById(B, B.active);
      if (s && s.side === 'p' && B.insRound !== B.round) ins6(B, s);
      if (B.over) break;
      if (!bAuto(B).ok) { B.over = { won: false, stall: true }; break; }
    }
    B.silent = false;
    return endBattle();
  }
  function ins6(B, s) {
    const spare = G.stock.sugar - 4 - Math.ceil(7 * warmNow().food);
    const ok = (id) => KINGDOMS[G.kingdom].instincts.includes(id) && canInstinct(B, id).ok && instinctCost(B, id) <= spare;
    const foes = B.stacks.filter((e) => e.side !== 'p' && e.n > 0), mine = B.stacks.filter((e) => e.side === 'p' && e.n > 0);
    let a = null;
    if (B.round === 1 && ok('alarmCall')) a = { t: 'instinct', id: 'alarmCall' };
    else if (ok('packHunt')) {
      const t = foes.filter((e) => hexDist(e, s) <= speedOf(B, s) + 1).sort((x, y) => y.n * y.hp - x.n * x.hp)[0];
      if (t) a = { t: 'instinct', id: 'packHunt', target: t.id };
    }
    if (!a && ok('huddle')) {
      const near = (m) => foes.filter((e) => hexDist(e, m) <= 1).length;
      const t = mine.filter((m) => near(m) > 0).sort((x, y) => near(y) - near(x))[0];
      if (t) a = { t: 'instinct', id: 'huddle', target: t.id };
    }
    if (a && bAct(B, a).ok) S.ins++;
  }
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
  // (chapter 2, good, session 11g2: a sure fight it seeks — a side goal, a site's guard — leaves a margin: a forecast
  // near a draw is lost one time in three)
  const sureCh2 = (n) => sure(n) && battleEstimate(L(), n).ratio < 0.8;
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
      const sn = snowDetour(x, y) || fossilDetour(x, y) || drinkDetour(x, y);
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
  // (notes 2 · map: a pick-up object in another group's zone is taken in peace: sim/map.js stepZone)
  const zoneOk = (o) => { const z = stepZone(o.x, o.y, pickupObject(o)); return !z || (z.hunter ? safe(z) : cheap(z)); };
  // (session 10e, the good bot reads the map: a seen Sunken Carcass whose experience gives the Leader a new level is a
  // find too — a child sees the treasure near its way and goes for it — so the level no longer depends on the carcass
  // lying on the bot's straight way)
  const fossilFinds = () => (!opt.nofos && G.bed ? G.objects.filter((o) => o.t === 'fossil' && !G.bed.shown && !G.fosMap.includes(o.id) && isSeen(o.x, o.y)).concat(bedToDig() ? [bedToDig()] : []) : []);
  const levelUp = (o) => LEADER_EXP[L().level] !== undefined && L().exp + o.exp >= LEADER_EXP[L().level];
  // (chapter 2, session 11g2: the land Leader's days are the land colonies' — it studies no fossil and takes no
  // carcass off its way; the fossil bed, in the Dry Upland, is dug only when it lies on a short detour of its way)
  const finds = () => (!GOOD ? [] : CH2 && roleOf(L()) === 'land' ? (bedToDig() && !opt.nofos ? [bedToDig()] : []).filter(zoneOk)
    : fossilFinds().concat(G.objects.filter((o) => o.t === 'carcass' && isSeen(o.x, o.y) && levelUp(o))).filter(zoneOk));
  function fossilDetour(x, y) {
    const l = L();
    if (l.x === x && l.y === y) return null;
    let best = null, bc = wayCost(l.x, l.y, x, y) + FOS_DETOUR;
    for (const o of finds()) { const p = findPath(l, o.x, o.y); if (!p) continue; const c = p.total + wayCost(o.x, o.y, x, y); if (c <= bc) { bc = c; best = o; } }
    return best;
  }
  // (chapter 4, 13.2: an army with a stack that does not tolerate ☀ drinks at a waterhole when its way crosses dry land and
  // a short detour reaches one — once a week, a drink lasts WATERHOLE_DAYS days; thirsty never drinks)
  const DRINK_DETOUR = 4;
  function drinkDetour(x, y) {
    if (!CH4 || THIRSTY || SWAMPY || opt.profile === 'passive' || opt.noDrink) return null;
    const l = L();
    if (l.x === x && l.y === y || !canDrink(l) || drinkLeft(l) > 1 || l.army.every((s) => s.n <= 0 || canLive(s, ['drought']))) return null;
    const p = findPath(l, x, y);
    if (!p || !p.steps.some((st) => (condAt(st.x, st.y) || []).includes('drought'))) return null;
    let best = null, bc = p.total + DRINK_DETOUR;
    for (const o of G.objects) {
      if (o.t !== 'waterhole' || !isSeen(o.x, o.y) || stepZone(o.x, o.y, pickupObject(o)) || o.x === x && o.y === y) continue;
      const q = findPath(l, o.x, o.y);
      if (!q) continue;
      const c = q.total + wayCost(o.x, o.y, x, y);
      if (c <= bc) { bc = c; best = o; }
    }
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
    // (chapter 2, session 11g2: no errand for the land Leader: it waits at home for its settlers)
    if (CH2 && roleOf(L()) === 'land') return false;
    const l = L();
    let best = null, bc = ERRAND_DAYS * leaderMaxMp(l);
    for (const o of finds()) { const p = findPath(l, o.x, o.y); if (p && p.total <= bc) { bc = p.total; best = o; } }
    if (!best) return false;
    if (walk0(best.x, best.y) === 'there') digHere();
    return true;
  }
  // chapter 2 (13.7, fords and the river): the guard whose zone closes the way to (x, y) — the way read on the map (the
  // fog and the neutrals put aside, as FROM_HOME), the first zone of another neutral it crosses: a ford guard before the
  // river road or the land behind it. The walk goes to it, and fights it when sure (it must be beaten to go on).
  let gate = null;
  function ch2Gate(x, y) {
    const l = L(), seen = G.map.seen, ns = G.neutrals;
    let p = null;
    G.map.seen = seen.map(() => 1); G.neutrals = [];
    try { p = findPath(l, x, y); } finally { G.map.seen = seen; G.neutrals = ns; }
    if (!p) return null;
    const own = (z) => (z.x === x && z.y === y) || (z.guards && objectById(z.guards) && objectById(z.guards).x === x && objectById(z.guards).y === y);
    for (const st of p.steps) { const z = zoneAt(st.x, st.y); if (z && !z.hunter && !own(z)) return z; }
    return null;
  }
  // (chapter 5, session 14g: the plan weighs the guards on the way — 13h's playtest: chapter 4's plan picked the nearer
  // site past a strong guard, and the Leader went home "to hire more" and back. Every zone of another guard the way to a
  // site crosses — read on the map as ch2Gate, the fog and the neutrals put aside — is a fight the plan counts: its
  // estimate in the site's score, its losses in the settlers hired on top. Kept for the day.)
  const wayMemo = {};
  // (no way at all to (x, y) for this army, the fog and the neutrals put aside: the land's far side after pulse 1)
  function wayGuards0(l, x, y) {
    const seen = G.map.seen, ns = G.neutrals;
    let p = null;
    G.map.seen = seen.map(() => 1); G.neutrals = [];
    try { p = findPath(l, x, y); } finally { G.map.seen = seen; G.neutrals = ns; }
    return !p;
  }
  function wayGuards(id) {
    const l = L(), o = objectById(id), key = l.id + ':' + id + ':' + G.day;
    if (wayMemo[key]) return wayMemo[key];
    const seen = G.map.seen, ns = G.neutrals, gd = guardOf(o), tx = gd ? gd.x : o.x, ty = gd ? gd.y : o.y;
    let p = null;
    G.map.seen = seen.map(() => 1); G.neutrals = [];
    try { p = findPath(l, tx, ty); } finally { G.map.seen = seen; G.neutrals = ns; }
    const out = [];
    out.none = !p && !(l.x === tx && l.y === ty);
    if (p) for (const st of p.steps) { const z = zoneAt(st.x, st.y); if (z && !z.hunter && z !== gd && !out.includes(z)) out.push(z); }
    return (wayMemo[key] = out);
  }
  const walkTo = (x, y) => {
    gate = null;
    // (chapter 2, session 11g2: a Leader caught in a guard's zone with no way out — the river between two fords — fights it
    // when it wins more often than not, as a child would; else it would stand there to the end)
    if (CH2 && !(L().x === x && L().y === y)) {
      const l = L(), z = zoneAt(l.x, l.y);
      if (z && !z.hunter && hasArmy(l) && !(z.x === x && z.y === y) && !findPath(l, col.x, col.y) && !findPath(l, x, y)) { const e = battleEstimate(l, z); if (e.wins * 2 > e.runs) meet(z, 'trapped'); }
    }
    for (let i = 0; i < 80; i++) {
      const l = L();
      if (l.x === x && l.y === y) return 'there';
      if (!l.plan || !findPath(l, l.plan.x, l.plan.y) || (l.plan.x !== x || l.plan.y !== y) && findPath(l, x, y)) {
        if (!planPath(l, x, y)) {
          // (chapter 5, 13.3: a land army whose goal lies over the sea after pulse 1 walks to the drift raft — its guard
          // first, when sure — and drifts; once a week)
          if (CH5 && !opt.noRaft && wayGuards0(l, x, y)) {
            const o = objectAt(l.x, l.y);
            if (o && o.t === 'raft') return 'tired';
            const rw = raftWay(l, { x, y });
            if (!rw) return 'noway';
            const g = rw.guard ? zoneAt(rw.x, rw.y) : null;
            if (g && !sure(g)) return 'blocked';
            if (g) gate = g;
            if (!planPath(l, rw.x, rw.y)) return 'noway';
          } else {
            const g = CH2 && ch2Gate(x, y);
            // (session 11g2: only towards a gate it will fight — sure — else the river between two zones traps the army)
            // (chapter 3: a guard that dies at pulse 1 by itself only when cheap)
            if (g && sure(g) && (!diesAtP1(g) || cheap(g)) && planPath(l, g.x, g.y)) gate = g;
            else { const t = toward(x, y); if (!t || (t.x === l.x && t.y === l.y)) return 'noway'; planPath(l, t.x, t.y); }
          }
        }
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
      // (notes 2 · map: not the group beside a pick-up object just taken: sim/map.js fightZone)
      const z = fightZone(l);
      // (good: a neutral met on the way is fought only when cheap, a hunter only when safe)
      // (chapter 2: the guard that closes the way is fought when sure)
      // (chapter 3, 13.2: a guard that dies at pulse 1 by itself is fought on the way only when cheap)
      // (chapter 5, good, session 14g: a guard on the way to its target — counted in its settlers — when sure with a margin)
      if (z) { if (z.x === x && z.y === y) return 'there'; if (diesAtP1(z) ? cheap(z) : GOOD ? (z.hunter ? safe(z) : cheap(z) || z === gate && sure(z) || CH56 && !!target && sureCh2(z)) : sure(z)) meet(z, z === gate ? 'the way' : 'on the way'); else return 'blocked'; }
    }
    return 'tired';
  };
  const home = () => walk(col.x, col.y);
  const atHome = () => L().x === col.x && L().y === col.y;
  // (good: two Leaders take turns on the capital's tile, so waiting next to it is waiting at home)
  // (chapter 3: the town is a home too — the land Leader waits there for its settlers)
  const homeish = () => (GOOD ? Math.max(Math.abs(L().x - col.x), Math.abs(L().y - col.y)) <= 1 : atHome()) || CH3P && towns().some((t) => t.x === L().x && t.y === L().y);
  // (chapter 3: the land Leader waits for its settlers in the town when the town raises them and is nearer to its site)
  const refill = (id, need) => {
    const town = CH3P && GOOD && roleOf(L()) === 'land' && towns()[0];
    if (town && id && need && [...need.keep, ...need.found].some((k) => town.b['nest' + k.tier] && breathes({ u: k.u, v: k.v, n: 1 }, town.x, town.y))) {
      const o = objectById(id), dT = Math.hypot(town.x - o.x, town.y - o.y), dC = Math.hypot(col.x - o.x, col.y - o.y);
      if (dT < dC) return walk(town.x, town.y);
    }
    return home();
  };

  // ── the plan of settlements ──
  // the sites in the order a player meets them (nearest first); the bot takes the first whose biome has no life yet
  // (session 10e: read from the placed map — every site, nearest to the capital first by the way's cost — instead of a
  // list written for the hand-made layout)
  const SITES = G.objects.filter((o) => o.t === 'site').map((o) => o.id).sort((a, b) => farOf(a) - farOf(b));
  const stays = (id) => condAfter(biomeAt(objectById(id).x, objectById(id).y)) !== null;
  // (chapter 5: the Lowland turns at pulse 1 as chapter 4's salt flat did — land now, sea after: 13.3)
  // (chapter 4, 13.5: a site whose biome pulse 1 turns — the salt flat becomes a lake — is settled before pulse 1 only
  // with creatures that live there now, after pulse 1 and at the end: its conditions are all three together; after
  // pulse 1 a site's conditions now are its tile's)
  const p1Turns = (id) => CH4P && !SWAMPY && !G.pulse && !G.after && threatStep(biomeAt(objectById(id).x, objectById(id).y), 1) === 'yellow';
  // (chapter 6: the Shallow Shelf, sea now and land after the sea falls at pulse 2, the same way before pulse 2: its
  // settlers live in both realms and in the end's 🧊 — the seals, the penguins, the permafrost bacteria)
  const p2Dries = (id) => CH6 && pulsesDone() < 2 && (catPulses()[1].dries || []).includes(biomeAt(objectById(id).x, objectById(id).y));
  const allStages = (b) => [...new Set([...BIOMES[b].cond, ...(condStage(b, 1) || []), ...(CH6 ? condStage(b, 2) || [] : []), ...(condAfterB(b) || [])])];
  const condNow = (id) => { const o = objectById(id), b = biomeAt(o.x, o.y); return p1Turns(id) || p2Dries(id) ? allStages(b) : CH4P ? condAt(o.x, o.y) : BIOMES[b].cond; };
  // (chapter 5: bigGarrison, and lateDark before the warning, do not see the end's 🌑)
  const condThen = (id) => { const o = objectById(id), b = biomeAt(o.x, o.y); return p1Turns(id) || p2Dries(id) ? allStages(b) : condAfterB(b); };
  // the open nest creatures that live in a condition set → [{ tier, u, v }]
  const livers = (cond) => {
    const out = []; for (let t = 1; t <= 5; t++) if (G.colonies.some((c) => c.b['nest' + t])) for (const x of nestUnits(t)) if (canLive(x.u, x.v, cond)) out.push({ tier: t, u: x.u, v: x.v });
    // (chapter 2: the creatures the Leader and the capital already have count too — the base form of a Nest evolved
    // since, the bacteria of the start in the Swamp; after the Nests' own, which are the ones hired)
    if (CH2) for (const s of L().army.concat(col.garrison)) if (canLive(s, cond) && !out.some((k) => k.u === s.u && k.v === s.v)) out.push({ tier: UNITS[s.u].tier, u: s.u, v: s.v, had: true });
    return out;
  };
  // what a site asks for: the stacks that live there after (keep), the stacks that can found it now (found)
  const needOf = (id) => {
    const now = condNow(id), then = condThen(id);
    // (chapter 3, swampy: the creatures that live there now, nothing for after)
    if (SWAMPY) { const f = livers(now); return { now, then, keep: f, found: f, two: false }; }
    const keep = livers(then), found = livers(now);
    const both = keep.filter((k) => canLive(k.u, k.v, now));
    return { now, then, keep: both.length ? both : keep, found: both.length ? both : found, two: !both.length };
  };
  const inArmy = (list) => L().army.filter((s) => list.some((k) => k.u === s.u && k.v === s.v)).reduce((a, s) => a + s.n, 0);
  // (chapter 5: bigGarrison, and lateDark before the warning, count a settlement as the end would find it without 🌑)
  // (chapter 6: swedenHome counts its Amber Forest settlement as one that lives)
  const swedenHas = () => (CH6 && SWEDEN ? G.colonies.filter((c) => !c.dead && !c.capital && biomeAt(c.x, c.y) === 'scandia' && c.garrison.reduce((a, s) => a + s.n, 0) >= SETTLE_MIN).map(() => 'scandia') : []);
  const covered = () => [...new Set((!blind() ? survivingBiomes() : [...new Set(G.colonies.filter((c) => !c.dead && (!c.capital || capitalCounts())
    && c.garrison.filter((s) => canLive(s, condAfterB(biomeAt(c.x, c.y)))).reduce((a, s) => a + s.n, 0) >= SETTLE_MIN).map((c) => biomeAt(c.x, c.y)))]).concat(swedenHas()))];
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
      // (chapter 4: stayHome settles the rift, its home, though it dies at the end)
      if (!o || !stays(id) && !(CH4 && SWAMPY) && !(CH6 && SWEDEN && biomeAt(o.x, o.y) === 'scandia') || colonyAt(o.x, o.y) || (skip[id] || 0) > G.day) return;
      // (chapter 6: swedenHome holds only the north — Europe, Scandinavia, the Steppe and the northern seas, the rows above
      // the ridge of Africa)
      if (CH6 && SWEDEN && o.y > 13) return;
      // (chapter 3: no colony in a marked fire patch that week; swampy settles only the swamp, with what lives there now)
      if (CH3 && G.fire && firePatchAt(o.x, o.y)) return;
      if (SWAMPY) { if (biomeAt(o.x, o.y) !== biomeAt(col.x, col.y) || !wayToLive(condNow(id)) || wayToLive(condNow(id)).kind !== 'hire') return; }
      else if (have.includes(biomeAt(o.x, o.y))) return;
      // (chapter 2: a site of the Leader's realm)
      if (CH2 && !siteRealmOk(id)) return;
      // the other Leader's goal is its own
      if (G.leaders.some((l) => l !== L() && state[l.id] && state[l.id].target && biomeAt(objectById(state[l.id].target).x, objectById(state[l.id].target).y) === biomeAt(o.x, o.y))) return;
      // the bot can reach life there: the variants it needs are open, or it will open them
      const then = condThen(id), now = condNow(id);
      const w1 = SWAMPY ? wayToLive(now) : wayToLive(then), w0 = wayToLive(now);
      if (!w1 || !w0) return;
      if ((opt.profile === 'lazy' || NOCOAT) && (w1.kind === 'evolve' || w0.kind === 'evolve')) return;
      const gd = guardOf(o), e = gd && hasArmy(L()) ? battleEstimate(L(), gd) : null;
      // (chapter 2: a site whose settlers' Nest is not built yet, or wants more O₂, waits behind the others)
      const later = CH2 && [w0, w1].some((w) => !col.b['nest' + w.tier] || UNITS[w.u].o2 > G.o2) ? 4 : 0;
      // (chapter 3: a site whose guard dies at pulse 1 by itself waits for it, unless the fight is cheap)
      const wait1 = CH3P && gd && diesAtP1(gd) && !cheap(gd) ? 4 : 0;
      // (chapter 5, session 14g: the guards on the way count as the site's guard does; a site the Leader's army has no way
      // to — the far side of the sea after pulse 1 — is reached by the drift raft (a day on it) or not at all)
      let way = 0;
      if (WAY) {
        const wg = wayGuards(id);
        if (wg.none) { if (!CH5 || opt.noRaft || !raftWay(L(), o)) return; way += 4; }
        for (const z of wg) { const ez = hasArmy(L()) ? battleEstimate(L(), z) : null; if (ez && ez.wins < ez.runs) way += 2 + 3 * ez.ratio; }
      }
      // (chapter 6: swedenHome settles Scandinavia first)
      const sw = CH6 && SWEDEN && biomeAt(o.x, o.y) === 'scandia' ? -3 : 0;
      const score = 0.6 * farOf(id) / mp + (needOf(id).two ? 2 : 0) + (e && e.wins < e.runs ? 2 + 3 * e.ratio : 0) + later + wait1 + way + sw;
      if (score < bs) { bs = score; best = id; }
    });
    return best;
  }
  // the creatures the site's guard would kill (the estimate), 0 when it is free
  // (chapter 5, session 14g: and the guards on its way — the settlers they will likely kill are hired on top, so one trip
  // is enough)
  const guardLoss = (id) => { const gd = guardOf(objectById(id)); return (gd && hasArmy(L()) ? battleEstimate(L(), gd).lossN : 0)
    + (WAY && hasArmy(L()) ? wayGuards(id).reduce((a, z) => a + battleEstimate(L(), z).lossN, 0) : 0); };
  // open the variants a site needs when the DNA allows (the env variant of the tier whose creature lives there)
  function evolveFor(id) {
    if (!EVOLVES) return;
    for (const cond of [condThen(id), condNow(id)]) {
      const w = wayToLive(cond);
      if (w && w.kind === 'evolve' && canEvolve(w.tier, w.v).ok) { evolve(w.tier, w.v); S.evolved.push('d' + G.day + ':' + w.tier + w.v); log.push('d' + G.day + ' evolve ' + w.tier + w.v); }
    }
  }

  // ── chapter 2 (session 11g, spec/chapter2.md › 13): the realms of the Leaders, the capital's air-breathers, the land
  // colonies' Water ──
  // each Leader keeps one realm (13.2): the first one, with the starting army, the water; the one hatched in the
  // Incubator the land (the Sea Dwellers' land army is of Ichthyostega, which lives in both). A site is a Leader's when
  // its tile is of the Leader's realm or a meeting tile (the coast).
  const ROLE = {};
  const roleOf = (l) => ROLE[l.id] || 'water';
  // (chapter 4: the Reptiles' starting army is of the land — their first Leader takes the land sites, as the hatched one)
  // (chapter 5: Flora's and the Reptiles' start armies are of the land too)
  if (CH4P && !armyRealms(G.leaders[0].army).includes('water') && armyRealms(G.leaders[0].army).includes('land')) ROLE[G.leaders[0].id] = 'land';
  const siteRealmOk = (id) => { const o = objectById(id), r = tileRealm(o.x, o.y); return !r.length || r.includes(roleOf(L())); };
  // the capital counts for the Tidal Coast when its garrison keeps SETTLE_MIN creatures that live there after the end
  // (13.3: before anything else); those are never taken out of it
  const capAfter = () => condAfterB(biomeAt(col.x, col.y));
  const airOf = (arr) => arr.filter((s) => canLive(s, capAfter())).reduce((a, s) => a + s.n, 0);
  const isNeedOf = (need, s) => !!need && [...need.keep, ...need.found].some((k) => k.u === s.u && k.v === s.v);
  // hire: the capital's air-breathers first (into its garrison), then the settlers of the Leader's next site (those
  // that wait in the garrison count: the Leader takes them at home)
  // (good, session 11g2: the second Leader's price is kept while it waits to hatch, and the water Leader hires nothing of
  // its own while the land Leader waits at home for its settlers: the land colonies are what the goal needs)
  const landWaits = () => {
    const l2 = G.leaders.find((l) => roleOf(l) === 'land'), st = l2 && state[l2.id];
    // (chapter 4: the water Leader hires for its own sites all the time when the land Leader cannot reach the biomes still
    // needed alone — the Sea Dwellers live on land only in the Polar Forest, and their good bot won no Medium game while
    // its water Leader waited; the Arthropods, the Microworld and Flora reach three land biomes, so it waits as before)
    if (!l2 || l2 === L() || CH4P && !landCan()) return false;
    if (!hasArmy(l2)) return true;
    if (!st || !st.target || !objectById(st.target)) return false;
    const c0 = cur; cur = l2;
    try {
      const nd = needOf(st.target), grp = nd.two ? nd.found : nd.keep, gd = guardOf(objectById(st.target));
      // (its settlers short, or its army not yet sure to beat the site's guard)
      return inArmy(grp) + col.garrison.filter((s) => grp.some((g) => g.u === s.u && g.v === s.v)).reduce((a, s) => a + s.n, 0) < SETTLE_MIN + 4
        || !!gd && hasArmy(l2) && !sureCh2(gd);
    } finally { cur = c0; }
  };
  // (chapter 4: the land biomes that stay, have no life yet and a creature of the kingdom can live in, now and at the end,
  // are enough for the goal)
  const landCan = () => biomesAfter().filter((b) => landBiome(b) && !covered().includes(b) && BIOMES[b].cond.includes('land')
    && wayToLive(condAfterB(b)) && wayToLive(BIOMES[b].cond)).length >= want() - covered().length;
  function ch2Hire(need, hireN, plan, keep, keepP) {
    // (opt.noAir, tools/mistakes-check.js: the child never keeps air-breathers at home)
    // (chapter 5: bigGarrison fills the capital's garrison with its biggest creatures, the highest Nest first)
    for (let t0 = 1; t0 <= 5 && !opt.noAir; t0++) {
      const t = BIGG ? 6 - t0 : t0;
      if (!col.b['nest' + t]) continue;
      // (bigGarrison takes a form without 🌑 first where its Nest has both: it never hires one on purpose)
      const nus = BIGG ? nestUnits(t).slice().sort((a, b) => canLive(a.u, a.v, ['dark']) - canLive(b.u, b.v, ['dark'])) : nestUnits(t);
      for (const nu of nus) {
        const lack = SETTLE_MIN - airOf(col.garrison);
        if (lack <= 0 || !canLive(nu.u, nu.v, capAfter())) continue;
        const n = Math.min(lack, maxHire(col, t, nu.v));
        if (n > 0) hire(col, t, n, nu.v, 'garrison');
      }
    }
    if (S.airDay === null && airOf(col.garrison) >= SETTLE_MIN) S.airDay = G.day;
    // (chapter 5: the day the capital's garrison had SETTLE_MIN 🌑 creatures — what the end really asks)
    if (CH5 && S.darkDay === null && darkCount(col.garrison) >= SETTLE_MIN) S.darkDay = G.day;
    // (chapter 6: the day it had SETTLE_MIN creatures that stand the end's 🧊)
    if (CH6 && S.darkDay === null && col.garrison.filter((s) => canLive(s, AIR_COND)).reduce((a, s) => a + s.n, 0) >= SETTLE_MIN) S.darkDay = G.day;
    if (!need || GOOD && roleOf(L()) === 'water' && hasArmy(L()) && landWaits()) return;
    const spare = (s) => (canLive(s, capAfter()) ? Math.max(0, Math.min(s.n, airOf(col.garrison) - SETTLE_MIN)) : s.n);
    for (const group of need.two ? [need.found, need.keep] : [need.keep]) {
      const k = group.find((g) => !g.had);
      if (!k || !col.b['nest' + k.tier]) continue;
      const have = inArmy(group) + col.garrison.filter((s) => group.some((g) => g.u === s.u && g.v === s.v)).reduce((a, s) => a + spare(s), 0);
      hireN(k.tier, k.v, SETTLE_MIN + 4 + (GOOD ? guardLoss(plan) : 0) + (CH6 && GOOD && lostTo[plan] ? SETTLE_MIN : 0) - have, keep, keepP);
    }
  }
  // at home the Leader takes the garrison's stacks of its realm (the water Leader a creature that also lives on land only
  // when its next site needs it), never the capital's last SETTLE_MIN air-breathers, and leaves there the stacks of the
  // other realm (hired while it stood there with no army); a full army with nothing the site needs leaves its weakest
  // other stack there
  function ch2Pickup(need, onlyNeed) {
    const l = L(), role = roleOf(l);
    const fit = (s) => canLive(s, [role]) && !(role === 'water' && canLive(s, ['land']) && !isNeedOf(need, s)) && !rooted(s.u);
    for (let i = col.garrison.length - 1; i >= 0; i--) {
      const s = col.garrison[i];
      if (!s || !fit(s) || onlyNeed && !isNeedOf(need, s)) continue;
      const n = canLive(s, capAfter()) && !opt.noAir ? Math.min(s.n, airOf(col.garrison) - SETTLE_MIN) : s.n;
      const j = l.army.findIndex((x) => x.u === s.u && x.v === s.v);
      if (n <= 0 || j < 0 && l.army.length >= ARMY_SLOTS) continue;
      moveTroops(col, l, { side: 'garrison', i }, { side: 'army', j: j < 0 ? null : j }, n);
    }
    for (let i = l.army.length - 1; i >= 0; i--) if (!canLive(l.army[i], [role]) && l.army.length > 1) transfer(col, l, 'toGarrison', i);
    if (!onlyNeed && need && l.army.length >= ARMY_SLOTS && col.garrison.some((s) => isNeedOf(need, s) && fit(s))) {
      const i = l.army.findIndex((s) => !isNeedOf(need, s));
      if (i >= 0 && l.army.length > 1 && transfer(col, l, 'toGarrison', i).ok) ch2Pickup(need, true);
    }
  }
  // a land colony: the Plant Meadow, and Roots when the Meadow is short of Water (13.6); the next site's Sugar is kept
  const meadowNeeds = (c) => PROCESSES.landPhotosynthesis.perLevel[Math.max(0, (c.b.meadow || 1) - 1)];
  // (chapter 4, 13.3: the Water of the driest of this week and the next — Roots come before a dry week; thirsty does not
  // read the calendar nor the Water line: it never builds Roots)
  const waterLow = (c) => (CH4 ? Math.min(colonyWater(c).n, colonyWater(c, weekOf(G.day) + 1).n) : colonyWater(c).n);
  function ch2Land(plan) {
    for (const c of settlements()) {
      if (!isLandColony(c)) continue;
      let busy = false;
      for (const [k, lvl] of [['meadow', 1], ['roots', 1], ['meadow', 2], ['roots', 2]]) {
        if ((c.b[k] || 0) >= lvl || k === 'roots' && (THIRSTY || waterLow(c) >= meadowNeeds(c))) continue;
        const r = canBuild(c, k);
        if (r.ok && G.stock.sugar - (r.cost.sugar || 0) >= (plan ? SETTLE_SUGAR : 0)) { build(c, k); log.push('d' + G.day + ' ' + k + lvl + ' ' + c.site); if (k === 'roots') S.roots++; }
        busy = true;
        break;
      }
      // (chapter 4, 13.3: once wax is assembled, the Meadow of a dry colony — the town first — grows to the Cycad Garden,
      // level 5, a quarter Water a Sugar; its levels 3–4 on the way; only with Sugar to spare; never thirsty)
      if (busy || !CH4 || THIRSTY || !G.bp.assembled.includes('wax') || (c.b.meadow || 0) >= 5 || towns().length && !isTown(c)) continue;
      if (waterLow(c) >= meadowNeeds(c) * PROCESSES.landPhotosynthesis.water[Math.max(0, (c.b.meadow || 1) - 1)]) continue;
      const r = canBuild(c, 'meadow');
      if (r.ok && G.stock.sugar - (r.cost.sugar || 0) >= (plan ? SETTLE_SUGAR : 0) + 20) {
        build(c, 'meadow'); log.push('d' + G.day + ' meadow' + c.b.meadow + ' ' + c.site);
        if (c.b.meadow === 5 && S.cycad === null) S.cycad = G.day;
      }
    }
  }

  // ── chapter 3 (session 12g, spec/chapter3.md › 13.3 and 13.7): the O₂ lever and the town ──
  // a Nest waits for O₂: one of the capital's Nests 4–5 — built, or in the plan once the Colony Centre opens it — raises a
  // creature whose O₂ is above the planet's now (the bog works for weeks before the Nest needs it)
  let nextK = null;
  const o2Waits = () => [4, 5].some((t) => (col.b['nest' + t] || nextK === 'nest' + t || (col.b.centre || 0) >= BUILDINGS['nest' + t].opens.centre)
    && nestUnits(t).some((x) => (UNITS[x.u].o2 || 0) > G.o2));
  // the Peat Bog: built in the capital (the wet swamp) when a Nest waits for O₂ and C is spare; paused when C is short (the
  // next building's carbon and a day of molecules first), when no Nest waits, and before O₂ nears the fire risk
  const BOG_SPARE = 60, BOG_TOP = FIRE_RISK_O2 - 1.5;
  function ch3Bog(nextC, plan) {
    if (!CH3 || SWAMPY || opt.profile === 'passive' || opt.noBog) return;
    if (!col.b.peatBog) {
      if (!o2Waits() || G.stock.C < nextC + 30 + BOG_SPARE || G.o2 >= BOG_TOP) return;
      const r = canBuild(col, 'peatBog');
      if (r.ok && G.stock.sugar - (r.cost.sugar || 0) >= (plan ? SETTLE_SUGAR : 0)) { build(col, 'peatBog'); S.bogDay = G.day; log.push('d' + G.day + ' peat bog'); }
      return;
    }
    const lvl = col.b.peatBog, off = opt.bogAll ? false : G.stock.C < nextC + PEAT_C[lvl - 1] + 30 || !o2Waits() || G.o2 >= BOG_TOP;
    if (!!col.peatOff !== off) setBog(col, off);
  }
  // the town (13.7): after pulse 1 took the capital's wet creatures, the first settlement on land that lives on becomes
  // a town; it builds the Nest of the land Leader's next settlers (levels 1–3) and hires them there
  const homeLostWet = () => (G.pulses || []).some((p) => p.list.some((e) => e.capital && e.die.length));
  function ch3Town(plan) {
    if (!CH3P || !GOOD || opt.noTown) return null;
    let town = towns()[0];
    if (!town) {
      // (chapter 4, 13.4: the capital dies at the end — the first land settlement that lives on becomes the town at once)
      if (CH3 && !homeLostWet()) return null;
      // (chapter 5: the capital lives on — with its 🌑 garrison — so no town is raised)
      if (CH56) return null;
      const c = settlements().filter((x) => isLandColony(x) && survivesAfter(x)).sort((a, b) => a.day - b.day)[0];
      if (!c) return null;
      const r = canBuild(c, 'townHall');
      if (!r.ok || G.stock.sugar - r.cost.sugar < (plan ? SETTLE_SUGAR : 0)) return null;
      build(c, 'townHall'); S.town = G.day; log.push('d' + G.day + ' town hall ' + c.site);
      town = c;
    }
    return town;
  }
  // the land Leader's next settlers, hired in the town when it can raise them (its Nests 1–3)
  function townHire(town, need, keep) {
    if (!town || !need || roleOf(L()) !== 'land') return;
    for (const group of need.two ? [need.found, need.keep] : [need.keep]) {
      const k = group.find((g) => !g.had && g.tier <= 3);
      if (!k) continue;
      if (!town.b['nest' + k.tier]) { const r = canBuild(town, 'nest' + k.tier); if (r.ok && G.stock.sugar - r.cost.sugar >= keep) { build(town, 'nest' + k.tier); log.push('d' + G.day + ' town nest' + k.tier); } continue; }
      const u = nestUnit(k.tier, k.v).u, price = unitPrice(u);
      const n = Math.min(maxHire(town, k.tier, k.v), Math.floor((G.stock.sugar - keep + 1e-9) / price.sugar));
      if (n > 0 && breathes({ u, v: k.v, n: 1 }, town.x, town.y)) hire(town, k.tier, n, k.v, L().x === town.x && L().y === town.y ? undefined : 'garrison');
    }
  }
  // at the town the land Leader takes the settlers its garrison holds above SETTLE_MIN
  // (session 12i: and above SETTLE_MIN of those that live there after the end — a town in the South kept 30 mosses of
  // ❄ and gave its ☀ horsetails away, so it died in the Great Dying: good Flora lost a third of its Medium games so)
  function townPickup(town, need) {
    if (!town || !need || L().x !== town.x || L().y !== town.y) return;
    let spare = town.garrison.reduce((a, s) => a + s.n, 0) - SETTLE_MIN - 2;
    const fate = colonyFate(town);
    let spareAfter = fate.n - SETTLE_MIN - 2;
    for (let i = town.garrison.length - 1; i >= 0 && spare > 0; i--) {
      const s = town.garrison[i], after = canLive(s, fate.cond);
      if (!isNeedOf(need, s) || rooted(s.u)) continue;
      const n = Math.min(s.n, spare, after ? spareAfter : s.n), j = L().army.findIndex((x) => x.u === s.u && x.v === s.v);
      if (n <= 0 || j < 0 && L().army.length >= ARMY_SLOTS) continue;
      if (moveTroops(town, L(), { side: 'garrison', i }, { side: 'army', j: j < 0 ? null : j }, n).ok) { spare -= n; if (after) spareAfter -= n; }
    }
  }

  function economy() {
    for (const id of G.bp.known) { const m = MOLECULES[id]; if (m.kind === 'building' && !G.bp.assembled.includes(id) && !shortOf(m.cost)) assemble(id, asmSolve(id)); }
    // (chapter 4: trehalose — no harm from dry land — on each land Leader, salt — a drink by the sea — on each Leader;
    // never thirsty)
    // (chapter 5: chlorophyll — Sugar a night while there is light — on each Leader, melanin — Defence in water — on the
    // water Leaders, sucrose — wild groups join for half the Sugar — on each Leader)
    // (chapter 6, 13: fat — the army's warm creatures eat nothing at night — on each Leader with warm creatures (hungry
    // never: it does not mind the food), glycerol — no harm from ❄ and 🧊 — on each Leader)
    if (CH4P && (EVOLVES || CH6 && NOCOAT) && !THIRSTY) for (const id of CH6 ? (HUNGRY ? ['glycerol'] : ['fat', 'glycerol']) : CH5 ? ['chlorophyll', 'melanin', 'sucrose'] : ['trehalose', 'salt']) {
      if (!G.bp.known.includes(id)) continue;
      for (const l of G.leaders) {
        if (l.mol.includes(id) || l.mol.length >= MOLECULE_SLOTS || id === 'trehalose' && roleOf(l) !== 'land' || id === 'melanin' && roleOf(l) !== 'water') continue;
        if (id === 'fat' && !l.army.some((s) => s.n > 0 && isWarm(s))) continue;
        if (G.bp.store[id]) equip(l, id);
        else if (!shortOf(MOLECULES[id].cost) && canAssemble(id).ok && assemble(id, asmSolve(id), l).ok) { log.push('d' + G.day + ' ' + id + ' on ' + l.id); if (CH6 && S[id] === null) S[id] = G.day; }
      }
    }
    // the next settlement, even while the near goals last; a guard too strong for the army: creatures before buildings
    const plan = target || pickTarget();
    const pg = plan && guardOf(objectById(plan)), hard = !!(pg && target && !cheap(pg));
    // the first CORE buildings of the plan (the chain, the Centre, the garden, the Exchange, the factory) come before
    // any creature; the later ones wait for the next settlement's Sugar
    let nextCost = 0, nextC = 0, core = false;
    nextK = null;
    // good: the second Leader hatches as soon as the Incubator stands; until then its price stays in the stock and no
    // building after the core is raised
    let leaderKeep = { sugar: 0, protein: 0 };
    if (HATCH && col.b.incubator && G.leaders.length < LEADERS_MAX) {
      if (canHireLeader(col).ok) { const r = hireLeader(col); log.push('d' + G.day + ' hatched ' + r.leader.id); if (CH2) { ROLE[r.leader.id] = 'land'; S.leader2 = G.day; } }
      else leaderKeep = LEADER_HIRE;
    }
    // (chapter 4, 13.4: the town is the new home — good raises it as soon as a land settlement that lives on stands, and
    // keeps its price from the hiring until then)
    if (CH4 && GOOD && !opt.noTown && !towns().length && settlements().some((x) => isLandColony(x) && survivesAfter(x))) {
      if (!ch3Town(null)) leaderKeep = { sugar: leaderKeep.sugar + BUILDINGS.townHall.levels[0].sugar, protein: leaderKeep.protein };
    }
    // (chapter 2: the Nest of the next site's settlers, when it is not built yet, comes first — the Arthropods' Level 4
    // Nest for the Swamp)
    const pn = CH2 && plan && [condNow(plan), condThen(plan)].map(wayToLive).find((w) => w && !col.b['nest' + w.tier]);
    const PLN = pn ? [['nest' + pn.tier, 1]].concat(PLAN) : PLAN;
    for (let pi = 0; pi < PLN.length; pi++) {
      const [k, lvl] = PLN[pi];
      if ((col.b[k] || 0) >= lvl) continue;
      if ((hard || leaderKeep.sugar) && pi >= CORE) break;
      // (chapter 5, good, 13.2: from the impact's warning no building after the core — the Sugar goes to the creatures that
      // live in the dark, and after the asteroid no new Sugar comes from light)
      if (CH5 && GOOD && G.day >= WARN5 && pi >= CORE) break;
      core = pi < CORE;
      const r = canBuild(col, k);
      if (r.ok && (core || !plan || G.stock.sugar - (r.cost.sugar || 0) >= SETTLE_SUGAR)) { build(col, k); continue; }
      if (r.ok) { nextCost = r.cost.sugar || 0; nextC = r.cost.C || 0; nextK = k; break; }
      if (r.missing || r.today) { nextCost = (r.cost || {}).sugar || 0; nextC = (r.cost || {}).C || 0; nextK = k; break; }
    }
    // the Exchange: the carbon the next building does not need goes for what is short (P, N, then the scarcer of
    // Sugar and Protein: a creature costs both); a pile of one of the two goes for the other
    if (col.b.exchange) {
      for (let i = 0; i < 20 && G.stock.protein > 30 && G.stock.protein > G.stock.sugar * 2; i++) if (!trade(col, 'protein', 'sugar', 1).ok) break;
      for (let i = 0; i < 20 && G.stock.sugar > nextCost + SETTLE_SUGAR + 30 && G.stock.sugar > G.stock.protein * 2; i++) if (!trade(col, 'sugar', 'protein', 1).ok) break;
      // (good: a creature costs Sugar and Protein alike, so a pile of one is traded for the other sooner)
      if (GOOD) for (let i = 0; i < 20 && G.stock.sugar > nextCost + SETTLE_SUGAR + 12 && G.stock.sugar > G.stock.protein + 12; i++) if (!trade(col, 'sugar', 'protein', 1).ok) break;
      // (chapter 3: while a Nest waits for O₂ and the bog is not built, its price and a few days of peat stay in the stock;
      // a working bog keeps a day of peat)
      const bogKeep = !CH3 || SWAMPY || opt.noBog || opt.profile === 'passive' ? 0 : !col.b.peatBog ? (o2Waits() && G.o2 < BOG_TOP ? BOG_SPARE : 0) : col.peatOff ? 0 : PEAT_C[col.b.peatBog - 1];
      // (chapter 4: phosphorus piles up — the Weathered Rock gives 4 a day, a DNA link takes 1 —: what is above 20 goes for
      // what is short, as the carbon does)
      if (CH4P) for (let i = 0; i < 60 && G.stock.P > 20; i++) {
        const get = G.stock.N < 15 ? 'N' : G.stock.sugar <= G.stock.protein * 1.5 ? 'sugar' : 'protein';
        if (!trade(col, 'P', get, 1).ok) break;
      }
      for (let i = 0; i < 40 && G.stock.C > nextC + 40 + bogKeep; i++) {
        const get = G.stock.P < 4 ? 'P' : G.stock.N < 15 ? 'N' : G.stock.sugar <= G.stock.protein * 1.5 ? 'sugar' : 'protein';
        if (!trade(col, 'C', get, 1).ok) break;
      }
    }
    // (chapter 3: the Peat Bog when a Nest waits for O₂, paused when C is short or O₂ nears the fire risk)
    if (CH3) ch3Bog(nextC, plan);
    // the variants the biomes without life need are opened as soon as the DNA allows (the next settlement's first,
    // then the others, lowest tier first): the Nests then raise them every week
    // (chapter 3, 13.2: the capital's dried swamp first — the egg or the seed)
    // (chapter 5, 13.1: the capital's first 🌑 creature the same way — its variant first; not seen by bigGarrison, nor by
    // lateDark before the warning)
    let homeDna = false;
    if ((CH3 || CH56) && EVOLVES) {
      const HC = CH56 ? capAfter() : AIR_COND;
      const w = wayToLive(HC);
      if (w && w.kind === 'evolve' && canEvolve(w.tier, w.v).ok) { evolve(w.tier, w.v); S.evolved.push('d' + G.day + ':' + w.tier + w.v); log.push('d' + G.day + ' evolve ' + w.tier + w.v + ' (home)'); }
      const w2 = wayToLive(HC);
      homeDna = !!w2 && w2.kind === 'evolve';   // its DNA is kept: no other variant before it
    }
    if (plan && !homeDna) evolveFor(plan);
    if (EVOLVES && !homeDna) {
      const ways = biomesAfter().filter((b) => !covered().includes(b)).flatMap((b) => [condAfterB(b), BIOMES[b].cond].map(wayToLive))
        .filter((w) => w && w.kind === 'evolve').sort((a, b) => a.tier - b.tier);
      for (const w of ways) if (canEvolve(w.tier, w.v).ok) { evolve(w.tier, w.v); S.evolved.push('d' + G.day + ':' + w.tier + w.v); log.push('d' + G.day + ' evolve ' + w.tier + w.v); }
    }
    // spare DNA (the next settlement's variants are open): the combat variant of the highest Nest, for a stronger army
    // (chapter 4: only a variant whose Nest stands — a Nest 4–5 that is not built yet kept the DNA for ever)
    const pending = biomesAfter().filter((b) => !covered().includes(b)).some((b) => [condAfterB(b), BIOMES[b].cond].some((c) => { const w = wayToLive(c) || {}; return w.kind === 'evolve' && (!CH4P || !!col.b['nest' + w.tier]); }));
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
    // (chapter 6, 13: the Sugar of the warm creatures' nights for the next week stays in the stock — not hungry)
    const warmKeep = CH6 && !HUNGRY ? Math.ceil(7 * warmNow().food) : 0;
    const reserve = (plan ? SETTLE_SUGAR : 0) + warmKeep;
    const hireN = (tier, v, want, keep = reserve + (core ? nextCost : 0), keepP = 0) => {
      const u = nestUnit(tier, v).u, n = Math.min(want, maxHire(col, tier, v), Math.floor((G.stock.sugar - keep + 1e-9) / unitPrice(u).sugar),
        Math.floor((G.stock.protein - keepP + 1e-9) / unitPrice(u).protein));
      // (chapter 2: into the garrison unless this Leader is the first one at home and the creature is of its realm — the
      // game gives a hired stack to the first Leader standing there, of either realm)
      // (chapter 3: a rooted stack always into the garrison)
      if (n > 0) hire(col, tier, n, v, CH2 && (!(leadersIn(col)[0] === L() && canLive(u, v, [roleOf(L())])) || rooted(u)) ? 'garrison' : undefined);
    };
    // (chapter 2: its own hiring, the realms kept apart)
    if (CH2) ch2Hire(need, hireN, plan, GOOD ? reserve + (core ? Math.floor(nextCost / 2) : 0) + leaderKeep.sugar : undefined, GOOD ? leaderKeep.protein : 0);
    else if (need) {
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
    // (chapter 2, good: nothing for the water Leader while the land Leader waits for its settlers)
    for (let tier = 5; tier >= 1 && !(CH2 && GOOD && roleOf(L()) === 'water' && hasArmy(L()) && landWaits()); tier--) {
      if (!col.b['nest' + tier]) continue;
      for (const nu of nestUnits(tier)) {
        // (chapter 2, good: only the creatures of the Leader's own realm — the other realm's wait for their Leader's turn)
        if (CH2 && GOOD && !canLive(nu.u, nu.v, [roleOf(L())])) continue;
        if (GOOD) hireN(tier, nu.v, Infinity, reserve + nextCost + leaderKeep.sugar, leaderKeep.protein);
        // (chapter 2: the core buildings keep their Sugar even then — the Incubator, the Meadow, the Exchange)
        else hireN(tier, nu.v, Infinity, reserve + (hard && !(CH2 && core) ? 0 : nextCost) + leaderKeep.sugar, leaderKeep.protein);
      }
    }
    // (chapter 3: the town — its Town Hall after pulse 1, the land Leader's settlers hired and taken there)
    if (CH3P) { const town = ch3Town(plan); if (town) { townHire(town, need, reserve + nextCost); townPickup(town, need); } }
    // (chapter 2: the land colonies' buildings; the stacks of the Leader's realm, the capital's air-breathers kept)
    if (CH2) { if (opt.profile !== 'passive') ch2Land(plan); if (atHome()) ch2Pickup(need); }
    // the capital's garrison: the stacks the target needs go into the army when there is room
    else if (atHome()) {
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
  // (chapter 2: the River Silt (P, N; free, near), the cellulose blueprint (the Plant Meadow) and, good, the Upwelling)
  // (chapter 3: the Peat (free, next to the capital), then good the Upwelling and the coal blueprint, decent and swampy
  // the coal blueprint — the Peat Bog's)
  // (chapter 4: the Reeds and the Lake Mud — free, in the rift —, then the land Leader the wax blueprint (the Cycad
  // Garden) and the Weathered Rock (P); stayHome only the free two)
  // (chapter 5: the Delta Mud and the Swamp Cypress Litter — free, in the Delta —, then good the Dung Field (N) and the
  // chlorophyll blueprint for a land Leader, the Chalk Ooze for a water one; decent the blueprint or the Ooze only)
  // (chapter 4, good, balance 4-5b: the Arthropods' water Leader takes the Cold Upwelling (N, P) as a near goal, waiting
  // for a sure fight as decent does — as a side goal good fought it only when cheap, on day 25, decent on day 7, and
  // decent won more than good. Only the Arthropods: their water Leader has no site of its own before the lake, and the
  // Sea Dwellers and the Microworld won 92 % of Hard with it (12 seeds); `--opt '{"noCold4":true}'` plays as before)
  const COLD4 = CH4 && GOOD && G.kingdom === 'arthropods' && !opt.noCold4;
  // (chapter 6: the Lake Mud (N) and the Leaf Litter (C) — free, by the capital —, then good the Herd Dung (N) and the
  // glycerol blueprint for a land Leader, the Kelp Forest (C) and the Whale Pump (N, P) for a water one; decent the
  // blueprint only)
  const GOALS = CH6 ? [['tile', 'srcMud'], ['tile', 'srcLitter']].concat(roleOf(G.leaders[0]) === 'land' ? (GOOD ? near(['gDung', 'gGlycerol']) : [['guard', 'gGlycerol']])
    : (GOOD ? near(['gKelp', 'gUp']) : []), [['home']])
    : CH5 ? [['tile', 'srcMud'], ['tile', 'srcCypress']].concat(roleOf(G.leaders[0]) === 'land' ? (GOOD ? near(['gDung', 'gChloro']) : [['guard', 'gChloro']])
    : (GOOD ? near(['gChalk']) : []), [['home']])
    : CH4 ? [['tile', 'srcReeds'], ['tile', 'srcMud']].concat(SWAMPY ? [] : roleOf(G.leaders[0]) === 'land' ? (GOOD ? near(['gWax', 'gRock']) : [['guard', 'gWax']]) : COLD4 ? near(['gCold']) : [], [['home']])
    : CH3 ? [['tile', 'srcPeat']].concat(GOOD ? near(['gUp', 'gCoal']) : [['guard', 'gCoal']], [['home']])
    : CH2 ? [['tile', 'srcSilt'], ['guard', 'gCell']].concat(GOOD ? near(['gUp']) : [], [['home']])
    : GOOD ? [['tile', 'bpGlycine'], ['guard', 'gDna']].concat(near(['gUp', 'gNitro', 'gLime']), [['home']])
    : [['tile', 'bpGlycine'], ['guard', 'gDna']].concat(near(['gNitro', 'gLime']), [['home']]);
  // the side goals: done while the Nests raise the next settlers (the Upwelling: N and P; the Vent: C)
  // (chapter 2: by the Leader's realm, nitrogen first — it is what the land chemistry lacks: the water Leader the Swamp
  // Mud and the Limestone Reef, the land Leader the Soil Bacteria and the Plant Litter; swapped in with its turn)
  // (chapter 3: the water Leader the Swamp Mud, the Cold Upwelling (N) and the Sea-lily Limestone; the land Leader the
  // Glossopteris Litter and the Weathered Rock; swampy only the Swamp Mud)
  // (chapter 4: the water Leader the Cold Upwelling (N, P), the Phosphorite, the Upwelling and the Reef Limestone; the land
  // Leader the wax, the Weathered Rock, the salt (before pulse 1), trehalose and the two litters)
  // (chapter 5: the water Leader the Chalk Ooze (C, P), the Polar Upwelling (N, P), the melanin blueprint and the Rudist
  // Reef (dies at the impact); the land Leader the Dung Field (N), chlorophyll and the Conifer Litter)
  // (chapter 6: the water Leader the Kelp Forest, the Whale Pump and the Phosphorite; the land Leader the Herd Dung,
  // glycerol, the Amber Resin and the Weathered Rock, and good the fat blueprint far in the Steppe)
  const SIDES = CH6 ? { water: [['guard', 'gKelp'], ['guard', 'gUp'], ['guard', 'gPhos']],
    land: [['guard', 'gDung'], ['guard', 'gGlycerol'], ['guard', 'gAmber'], ['guard', 'gRock']].concat(GOOD && !HUNGRY ? [['guard', 'gFat']] : []) }
    : CH5 ? { water: [['guard', 'gChalk'], ['guard', 'gUp'], ['guard', 'gMelanin'], ['guard', 'gReef']],
    land: [['guard', 'gDung'], ['guard', 'gChloro'], ['guard', 'gLitter']] }
    : CH4 ? (SWAMPY ? { water: [], land: [] }
    : { water: [['guard', 'gCold'], ['guard', 'gPhos'], ['guard', 'gUpw'], ['guard', 'gReef']],
      land: [['guard', 'gWax'], ['guard', 'gRock'], ['guard', 'gSalt'], ['guard', 'gTreh'], ['guard', 'gLitter'], ['guard', 'gDicro']] })
    : CH3 ? (SWAMPY ? { water: [['guard', 'gMud']], land: [] }
    : { water: (GOOD ? [] : [['guard', 'gUp']]).concat([['guard', 'gMud'], ['guard', 'gColdUp'], ['guard', 'gLime']]), land: [['guard', 'gLitter'], ['guard', 'gRock']] })
    : CH2 ? { water: (GOOD ? [] : [['guard', 'gUp']]).concat([['guard', 'gMud'], ['guard', 'gLime']]), land: [['guard', 'gSoil'], ['guard', 'gLitter']] } : null;
  let SIDE = CH2 ? SIDES.water : GOOD ? [['tile', 'srcVent']] : [['guard', 'gUp'], ['tile', 'srcVent']];
  let goal = 0, waited = 0;
  function nearGoal(t) {
    t = t || GOALS[goal];
    const next = () => { if (t === GOALS[goal]) goal++; else SIDE.splice(SIDE.indexOf(t), 1); };
    // (chapter 3: a goal no way leads to — the dried swamp for a water army after pulse 1 — is dropped, not kept for ever)
    const gone = (w, x, y) => w === 'there' || CH3P && (w === 'noway' || tileRealm(x, y).length && !tileRealm(x, y).includes(roleOf(L())));
    if (t[0] === 'tile') { const o = objectById(t[1]); if (!o) { next(); return; } if (gone(walk(o.x, o.y), o.x, o.y)) next(); return; }
    if (t[0] === 'guard') {
      const n = G.neutrals.find((x) => x.id === t[1]);
      if (!n) { const o = G.objects.find((x) => x.id === MAP_GUARDS[t[1]]); if (!o || o.owner === 'player' || o.t !== 'source' && !G.objects.includes(o)) { next(); return; } if (gone(walk(o.x, o.y), o.x, o.y)) next(); return; }
      if (CH3P && tileRealm(n.x, n.y).length && !tileRealm(n.x, n.y).includes(roleOf(L()))) { next(); return; }
      // (good: a near goal the army cannot beat yet waits as a side goal instead of keeping the Leader at home; a side
      // goal is fought only when cheap, so the settlers in the army live)
      // (chapter 4, balance 4-5b: the Cold Upwelling waits for a sure fight as decent does, up to 8 days)
      if (GOOD && t === GOALS[goal] && !sure(n) && !(COLD4 && t[1] === 'gCold')) { SIDE.push(t); goal++; return; }
      // (chapter 3, 13.2: a guard that dies at pulse 1 by itself — the Swamp Mud's, the coal blueprint's — is fought only
      // when cheap; else it waits at the end of the list: after pulse 1 what it guards is free)
      if (diesAtP1(n) && !cheap(n)) { if (t === GOALS[goal]) { SIDE.push(t); goal++; } else { SIDE.push(SIDE.splice(SIDE.indexOf(t), 1)[0]); home(); } return; }
      // (chapter 2, session 11g2: good fights a side goal when sure, as decent — the nitrogen sources are what the land
      // chemistry lacks, and a cheap fight came too seldom)
      // (chapter 2, good: a side goal not sure yet goes to the end of the list and is tried again later, not dropped —
      // the army grows)
      // (chapter 3, good: only when cheap — the nitrogen comes from the Exchange, the army is the settlers')
      if (CH2 && GOOD && t !== GOALS[goal] && !(CH3P ? cheap(n) : sureCh2(n))) { SIDE.push(SIDE.splice(SIDE.indexOf(t), 1)[0]); home(); return; }
      if (!sure(n) || GOOD && !CH2 && t !== GOALS[goal] && !cheap(n)) { if (++waited > 8) { next(); waited = 0; } else home(); return; }
      if (walk(n.x, n.y) === 'there' && zoneAt(L().x, L().y) === n && sure(n)) meet(n);
      return;
    }
    if (t[0] === 'home') { if (home() === 'there') next(); }
  }
  // the next settlement: gather the creatures, walk, beat the guard, found it
  let trying = 0, out = null;
  function settleGoal() {
    const id = target, s = objectById(id), need = needOf(id);
    // (chapter 3, 13.4: no colony in a marked fire patch that week — the site waits until the fire has burnt)
    if (CH3 && G.fire && firePatchAt(s.x, s.y)) { skip[id] = G.fire.day + 1; target = null; trying = 0; return; }
    const keepN = inArmy(need.keep), foundN = inArmy(need.found);
    // (the guard's battle may cost settlers: then the Leader goes home for more, and the site waits free)
    // (good: the creatures the guard's battle will likely cost come on top, so one trip is enough)
    const lossOf = (n) => GOOD ? Math.ceil(guardLoss(id) * n / Math.max(1, armyCount(L().army))) : 0;
    let enough = need.keep.length && need.found.length && keepN - lossOf(keepN) >= SETTLE_MIN && foundN - lossOf(foundN) >= SETTLE_MIN
      && (L().army.length > (need.two ? 2 : 1) || CH2 && Math.min(keepN - lossOf(keepN), foundN - lossOf(foundN)) > SETTLE_MIN);
    // (chapter 5, good, session 14g: once it set out with enough settlers the Leader goes on while SETTLE_MIN of them are
    // left — the estimate of a battle moves from day to day, and chapter 4's Leader went home "to hire more" and came out
    // again the next day (13h's playtest); a site with too few left after its battles sends it home)
    if (WAY && GOOD) {
      if (enough) out = id;
      else if (out === id && keepN >= SETTLE_MIN && foundN >= SETTLE_MIN && L().army.length > (need.two ? 2 : 1)) enough = true;
      else out = null;
    }
    // (chapter 3, good, session 12i: the settlers are there but a guard it cannot beat would kill them — the Leader waited
    // at home for that site to the end (the Arthropods' water Leader before Helicoprion, 0 of 3 forecasts won, while the
    // other Deep site's guard was beaten 3 of 3): as a guard that is not sure, the site is passed over for a week)
    if (CH3P && GOOD && !enough && keepN >= SETTLE_MIN && foundN >= SETTLE_MIN && guardOf(s) && !sure(guardOf(s))) {
      if (++trying > 4) { skip[id] = G.day + 7; trying = 0; target = null; }
      if (SIDE.length && G.day < G.catDay - 10) nearGoal(SIDE[0]); else home();
      return;
    }
    if (!enough) { if (SIDE.length && G.day < G.catDay - 10) nearGoal(SIDE[0]); else if (!errand()) refill(id, need); return; }
    const gd = guardOf(s);
    if (gd) {
      // a site's guard is fought when the win is cheap (the settlers mostly live), or just sure when time runs out
      // (chapter 2, good, session 11g2: sure is enough — it brought the settlers the battle costs on top, `enough`)
      // (chapter 3, 13.2: a guard that dies at pulse 1 by itself only when cheap)
      const ok = diesAtP1(gd) ? cheap(gd) : cheap(gd) || sure(gd) && G.catDay - G.day < 10 || CH2 && GOOD && sureCh2(gd);
      // (chapter 2, good: the days of waiting go to a side goal, a nitrogen or carbon source, when there is one)
      if (!ok) { if (++trying > 4) { skip[id] = G.day + 7; trying = 0; target = null; } if (CH2 && GOOD && SIDE.length && G.day < G.catDay - 10) nearGoal(SIDE[0]); else home(); return; }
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
    // (chapter 4, good: a settlement gets SETTLE_MIN + 4 creatures that live there at the end, the lowest levels first; the
    // rest stays in the army — the Reptiles, who all live in the desert, gave their whole army to their first settlement)
    // (chapter 5: the same; bigGarrison leaves its biggest creatures there, the highest levels first)
    if (CH4P && GOOD && !need.two && !opt.leave && !opt.leaveAll) {
      let left = SETTLE_MIN + 4;
      pick = idx.slice().sort((a, b) => (BIGG ? -1 : 1) * (UNITS[L().army[a].u].tier - UNITS[L().army[b].u].tier)).map((i) => { const n = Math.min(L().army[i].n, left); left -= n; return { i, n }; }).filter((e) => e.n > 0);
      if (left > 0) pick = idx;
      // (chapter 6, session 16g: a site a hunter took once is settled with every founder the army has — the Mammals'
      // settlements of 12 fell to Titanis 2 times a game and Flora's Steppe site to the bison again and again)
      if (CH6 && lostTo[id]) pick = idx;
    }
    // (chapter 2: an army of settlers only — the land Leader's — leaves its biggest stack's last creature with the Leader)
    if (CH2 && pick.length === L().army.length && pick.every((e) => typeof e === 'number')) {
      const big = pick.reduce((b, i) => (L().army[i].n > L().army[b].n ? i : b), pick[0]);
      pick = pick.map((i) => ({ i, n: L().army[i].n - (i === big ? 1 : 0) }));
    }
    const r = settle(L(), pick);
    if (!r.ok) { log.push('d' + G.day + ' settle refused at ' + id + ': ' + r.why); skip[id] = G.day + 7; target = null; return; }
    S.settled++;
    log.push('d' + G.day + ' settled ' + id);
    if (CH2 && S.landDay === null && isLandColony(r.colony)) S.landDay = G.day;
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
    // (chapter 4, balance 4-5b: only the days it is out for the site with its settlers — the days of side goals while
    // the Nests raise them passed the Arthropods' Polar site over a tile before its guard)
    const ready = !(CH4 && WAY && GOOD) || opt.noReady4 || goal < GOALS.length || out === target;
    same = g === was && !homeish() && ready ? same + 1 : g === was ? same : 0;
    was = g;
    if (still < 4 && same < 8) return;
    still = 0; same = 0;
    if (goal < GOALS.length) goal++;
    else if (target) { skip[target] = G.day + 5; target = null; }
  };
  // each Leader keeps its own goal, target and counters; they are swapped in for its turn
  function fresh(g) { return { goal: g, waited: 0, target: null, trying: 0, still: 0, where: '', same: 0, was: '', out: null }; }
  // (a Leader hatched in the Incubator skips the near goals: the first one has done them; it is the selected Leader
  // on its turn, so the creatures hired in the capital join its army)
  function load(l) {
    const t = state[l.id] || (state[l.id] = fresh(GOALS.length));
    ({ goal, waited, target, trying, still, where, same, was, out } = t); cur = l;
    if (CH2) SIDE = SIDES[roleOf(l)];
    G.sel = G.leaders.indexOf(l);
  }
  function save(l) { Object.assign(state[l.id], { goal, waited, target, trying, still, where, same, was, out }); }
  state[G.leaders[0].id] = fresh(0);
  function turn() {
    // good: the skill of a new level (decent and the others leave the choice open, as a child who never opens it)
    if (GOOD) while (L().picks && L().picks.length) { const p = L().picks[0]; pickSkill(L(), SKILL_PREF.find((k) => p.includes(k)) || p[0]); }
    // the army was lost (or a new Leader has none yet): it goes home and is given one
    if (!hasArmy(L())) { economy(); if (!atHome()) walk0(col.x, col.y); economy(); return; }
    // (chapter 2: an army of the other realm — it took what the capital had when it had none — goes home to change it)
    if (CH2 && !armyRealms(L().army).includes(roleOf(L())) && !atHome()) { economy(); walk0(col.x, col.y); economy(); return; }
    economy();
    hunters();
    digHere();
    if (!G.battle) {
      if (!lostSrc.length || !retake()) {
        if (goal < GOALS.length) nearGoal();
        else {
          // (chapter 4: next to home counts — two Leaders take turns on the capital's tile, and the one that stepped
          // aside kept a site it could not reach any more: the Arthropods' water Leader waited for the Boreal Sea to the end)
          if (!target || (CH4P ? homeish() : atHome())) target = pickTarget() || target;
          if (target) settleGoal(); else if (!errand()) home();
        }
      }
    }
    economy();
    stepAside();
    // (opt.trace: a debugging line a Leader's turn — its realm, place, near goal or target)
    if (opt.trace) console.log('  d' + G.day + ' ' + L().id + ' ' + roleOf(L()) + ' @' + L().x + ',' + L().y + ' goal ' + (goal < GOALS.length ? GOALS[goal].join(':') : '-') + ' target ' + target + ' side ' + (SIDE[0] || []).join(':') + (CH6 ? ' sugar ' + Math.round(G.stock.sugar) + ' protein ' + Math.round(G.stock.protein) + ' army ' + L().army.map((x) => x.u + (x.v ? '/' + x.v : '') + 'x' + x.n).join(',') + ' gar ' + col.garrison.map((x) => x.u + (x.v ? '/' + x.v : '') + 'x' + x.n).join(',') : ''));
    // (chapter 3, 13.4: a Leader in a marked fire patch steps out of it — unless it stands in a colony, a firebreak)
    if (CH3 && G.fire && firePatchAt(L().x, L().y) && !colonyAt(L().x, L().y) && !opt.noFireEscape) {
      const p = fireEscape(L(), G.fire.tiles);
      if (p && walk0(p.x, p.y) === 'there') { S.fireMoves++; log.push('d' + G.day + ' out of the fire patch'); }
    }
    stuck();
    // the capital's tile is left free for the other Leader when this one has nothing to do there
    // (chapter 2: always — the other Leader's realm may need the capital from far)
    if (atHome() && G.leaders.length > 1 && hasArmy(L())) {
      const other = G.leaders.find((l) => l !== L());
      if (other && (CH2 || Math.max(Math.abs(other.x - col.x), Math.abs(other.y - col.y)) <= 3)) {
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
    S.o2Max = Math.max(S.o2Max, G.o2);
    for (const l of G.leaders.slice()) { load(l); hunters(); save(l); }
    cur = null;
  }
  const R = G.result || {};
  if (G.bed) log.push('fossils ' + G.fosMap.join('+') + (G.bed.dug ? ', bed dug day ' + G.bed.dug : ''));
  if (CH3) log.push('O2 top ' + S.o2Max.toFixed(1) + (S.fires ? ', fires ' + S.fires : '') + (S.town ? ', town day ' + S.town : ''));
  return Object.assign(S, { day: G.day, passed: !!R.passed, stars: R.stars || 0, biomes: R.biomes || [], K: R.K, settlements: G.colonies.filter((c) => !c.capital).length,
    landShort: !!R.landShort,
    log: log.join(', ') });
}

// one game in a worker thread (the games run in parallel on the machine's cores)
// (required by tools/mistakes-check.js, the file only lends it botGame: no worker, no run)
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
module.exports = { botGame };
if (require.main !== module) { /* a module of another tool */ } else if (!isMainThread) {
  const { kingdom, difficulty, profile, seed, tweak, fights, l2, leave, nofos, fixed, chapter, extra } = workerData;
  const ctx = load();
  if (tweak) ctx.run(tweak);
  ctx.run(`newGame({ kingdom: '${kingdom}', difficulty: '${difficulty}', seed: ${seed}, chapter: ${chapter || 1}, fixedMap: ${!!fixed} })`);
  parentPort.postMessage(ctx.run('(' + botGame.toString() + ')(' + JSON.stringify(Object.assign({ profile, fights, l2, leave, nofos }, extra || {})) + ')'));
  return;
}

// (session 12g: chapter 3 has Flora and the swampy profile)
// (session 13g: chapter 4 has the Reptiles too, and the profiles thirsty and stayHome)
// (session 16g: chapter 6 has the Mammals, `warm`)
const KINGDOMS = ['arthropods', 'sea', 'micro'].concat(CH >= 3 ? ['flora'] : [], CH >= 4 ? ['reptiles'] : [], CH >= 6 ? ['warm'] : []).filter((k) => !ONLY_K || k === ONLY_K), DIFFS = ['easy', 'medium', 'hard'];
// (session 14g: chapter 5 has the profiles bigGarrison and lateDark, spec/chapter5.md › 13.7)
// (session 16g: chapter 6 has chapter 5's two and noCoat, hungry and swedenHome, spec/chapter6.md › 13; the profiles past
// good and decent play Medium only — the run time of six kingdoms —, `--alldiffs` plays them on every difficulty)
const PROFILES = ['good', 'decent', 'lazy', 'passive'].concat(CH === 3 ? ['swampy'] : [], CH === 4 ? ['thirsty', 'stayHome'] : [], CH === 5 || CH === 6 ? ['bigGarrison', 'lateDark'] : [], CH === 6 ? ['noCoat', 'hungry', 'swedenHome'] : []);
const ALLDIFFS = process.argv.includes('--alldiffs');
const plays = (profile, difficulty) => CH !== 6 || ALLDIFFS || profile === 'good' || profile === 'decent' || difficulty === 'medium';
const rows = [];
let failures = 0;
const fail = (m) => { failures++; console.log('FAIL ' + m); };
const t0 = Date.now();

async function main() {
  const jobs = [];
  for (const profile of PROFILES) for (const kingdom of KINGDOMS) for (const difficulty of DIFFS) {
    if (ONLY && !ONLY.split(',').includes(kingdom + ':' + difficulty + ':' + profile)) continue;   // (session 11g: a list, comma-separated)
    if (!ONLY && !plays(profile, difficulty)) continue;
    for (let seed = FROM; seed < FROM + SEEDS; seed++) jobs.push({ kingdom, difficulty, profile, seed, tweak: TWEAK, fights: FIGHTS, l2: L2, leave: LEAVE, nofos: NOFOS, fixed: FIXED, chapter: CH, extra: OPT });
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
      // (chapter 2: the day of the capital's air-breathers, of the first land colony, of the second Leader — the average
      // of the games that reached it, and how many did — and the losses by the land rule)
      air: when(games, 'airDay'), land: when(games, 'landDay'), lead2: when(games, 'leader2'), landShort: games.filter((g) => g.landShort).length,
      // (chapter 3, session 12g: the Peat Bog's day, the top O₂, the fires and the towns)
      bog: when(games, 'bogDay'), o2Max: avg((g) => g.o2Max || 0), o2Top: Math.max(...games.map((g) => g.o2Max || 0)), fires: avg((g) => g.fires || 0), town: when(games, 'town'),
      // (chapter 4, session 13g: the drinks, the Roots and the Cycad Garden)
      drinks: avg((g) => g.drinks || 0), roots: avg((g) => g.roots || 0), cycad: when(games, 'cycad'),
      // (chapter 5, session 14g: the day the capital had 8 🌑 creatures, the raft drifts)
      dark: when(games, 'darkDay'), rafts: avg((g) => g.rafts || 0),
      // (chapter 6, session 16g: the hungry nights, fat's and glycerol's day, the instincts used)
      hungry: avg((g) => g.hungry || 0), fat: when(games, 'fat'), glycerol: when(games, 'glycerol'), ins: avg((g) => g.ins || 0),
      outcome: (() => { const c = {}; for (const g of games) { const k = g.biomes.length ? g.biomes.join('+') : 'none'; c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k, v]) => k + ' ×' + v).join(', '); })()
    });
  }
  report();
}

// the average day a value was reached in the games that reached it, with how many of them did → { day, n } or null
function when(games, k) { const g = games.filter((x) => x[k] !== null && x[k] !== undefined); return g.length ? { day: g.reduce((a, x) => a + x[k], 0) / g.length, n: g.length } : null; }
function report() {
const pct = (x) => Math.round(x * 100) + ' %', f1 = (x) => x === null ? '—' : (Math.round(x * 10) / 10).toString();
// (chapter 2, session 11g: the first DNA column gives way to the days of the capital's air-breathers, the second Leader
// and the first land colony — "day (games that reached it)" — and the last column adds the losses by the land rule)
const wd = (w, n) => (w ? f1(w.day) + (w.n < n ? ' (' + w.n + ')' : '') : '—');
const head = CH === 6 ? '| profile | kingdom | difficulty | win | stars | biomes / K | 🧊 at home, day | second Leader, day | first land colony, day | fat, day | hungry nights | instincts | settled (lost to hunters) | battles won / lost | the catastrophe left life in |'
  : CH === 5 ? '| profile | kingdom | difficulty | win | stars | biomes / K | 🌑 at home, day | second Leader, day | first land colony, day | raft drifts | settled (lost to hunters) | battles won / lost | the catastrophe left life in |'
  : CH === 4 ? '| profile | kingdom | difficulty | win | stars | biomes / K | second Leader, day | first land colony, day | town, day | drinks | Roots built | Cycad Garden, day | top O₂ | settled (lost to hunters) | battles won / lost | the catastrophe left life in |'
  : CH === 3 ? '| profile | kingdom | difficulty | win | stars | biomes / K | 🐾 ☀ at home, day | second Leader, day | first land colony, day | Peat Bog, day | top O₂ (highest) | settled (lost to hunters) | battles won / lost | the catastrophe left life in |'
  : CH === 2 ? '| profile | kingdom | difficulty | win | stars | biomes / K | air-breathers at home, day | second Leader, day | first land colony, day | settled (lost to hunters) | battles won / lost | the catastrophe left life in |'
  : '| profile | kingdom | difficulty | win | stars | biomes / K | first DNA day | settled (lost to hunters) | battles won / lost | the catastrophe left life in |';
const lines = [head, CH === 6 ? '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|' : CH === 5 ? '|---|---|---|---|---|---|---|---|---|---|---|---|---|' : CH === 4 ? '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|' : CH === 3 ? '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|' : CH === 2 ? '|---|---|---|---|---|---|---|---|---|---|---|---|' : '|---|---|---|---|---|---|---|---|---|---|'];
for (const r of rows) lines.push(CH === 6
  ? `| ${r.profile} | ${r.kingdom} | ${r.difficulty} | ${pct(r.win)} | ${f1(r.stars)} | ${f1(r.biomes)} / ${r.K} | ${wd(r.dark, r.n)} | ${wd(r.lead2, r.n)} | ${wd(r.land, r.n)} | ${wd(r.fat, r.n)} | ${f1(r.hungry)} | ${f1(r.ins)} | ${f1(r.settled)} (${f1(r.lostSettl)}) | ${f1(r.won)} / ${f1(r.lost)} | ${r.outcome} |`
  : CH === 5
  ? `| ${r.profile} | ${r.kingdom} | ${r.difficulty} | ${pct(r.win)} | ${f1(r.stars)} | ${f1(r.biomes)} / ${r.K} | ${wd(r.dark, r.n)} | ${wd(r.lead2, r.n)} | ${wd(r.land, r.n)} | ${f1(r.rafts)} | ${f1(r.settled)} (${f1(r.lostSettl)}) | ${f1(r.won)} / ${f1(r.lost)} | ${r.outcome} |`
  : CH === 4
  ? `| ${r.profile} | ${r.kingdom} | ${r.difficulty} | ${pct(r.win)} | ${f1(r.stars)} | ${f1(r.biomes)} / ${r.K} | ${wd(r.lead2, r.n)} | ${wd(r.land, r.n)} | ${wd(r.town, r.n)} | ${f1(r.drinks)} | ${f1(r.roots)} | ${wd(r.cycad, r.n)} | ${f1(r.o2Max)} | ${f1(r.settled)} (${f1(r.lostSettl)}) | ${f1(r.won)} / ${f1(r.lost)} | ${r.outcome} |`
  : CH === 3
  ? `| ${r.profile} | ${r.kingdom} | ${r.difficulty} | ${pct(r.win)} | ${f1(r.stars)} | ${f1(r.biomes)} / ${r.K} | ${wd(r.air, r.n)} | ${wd(r.lead2, r.n)} | ${wd(r.land, r.n)} | ${wd(r.bog, r.n)} | ${f1(r.o2Max)} (${f1(r.o2Top)}) | ${f1(r.settled)} (${f1(r.lostSettl)}) | ${f1(r.won)} / ${f1(r.lost)} | ${r.outcome}${r.fires ? '; fires ' + f1(r.fires) : ''}${r.town ? '; town in ' + r.town.n + ', day ' + f1(r.town.day) : ''} |`
  : CH === 2
  ? `| ${r.profile} | ${r.kingdom} | ${r.difficulty} | ${pct(r.win)} | ${f1(r.stars)} | ${f1(r.biomes)} / ${r.K} | ${wd(r.air, r.n)} | ${wd(r.lead2, r.n)} | ${wd(r.land, r.n)} | ${f1(r.settled)} (${f1(r.lostSettl)}) | ${f1(r.won)} / ${f1(r.lost)} | ${r.outcome}${r.landShort ? '; ' + r.landShort + ' lost by the land rule' : ''} |`
  : `| ${r.profile} | ${r.kingdom} | ${r.difficulty} | ${pct(r.win)} | ${f1(r.stars)} | ${f1(r.biomes)} / ${r.K} | ${f1(r.dna)} | ${f1(r.settled)} (${f1(r.lostSettl)}) | ${f1(r.won)} / ${f1(r.lost)} | ${r.outcome} |`);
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
  // (chapter 3, 13.8: swampy must lose on every difficulty)
  // (chapter 4, session 13g: Easy needs two biomes, and the base forms of Flora and the Reptiles live in two biomes that
  // stay — the desert and the boreal coast or the Upland —, so lazy wins Easy there: a NOTE, docs/balance.md › Session 13g)
  // (chapter 5, session 14g: the same for Flora and the Microworld — their base forms of level 1 live in the dark already
  // (the Korsaröd fern's spores, the bacterium eats dead things), docs/balance.md › Session 14g)
  // (chapter 6, session 16g: the Mammals — every Mammal stands 🧊, their base forms too, spec/chapter6.md › 16a as built)
  const lazyEasy4 = (CH === 4 && (r.kingdom === 'flora' || r.kingdom === 'reptiles') || CH === 5 && (r.kingdom === 'flora' || r.kingdom === 'micro') || CH === 6 && r.kingdom === 'warm') && r.profile === 'lazy' && r.difficulty === 'easy';
  // (chapter 6, session 16g: on Medium too — a lazy Mammal player is a decent one, its creatures need no evolving to
  // stand the end; a NOTE, the owner's question in docs/balance.md › Session 16g)
  const lazyWarm6 = CH === 6 && r.kingdom === 'warm' && r.profile === 'lazy' && r.difficulty !== 'easy';
  if (lazyEasy4 && r.win > 0) note(tag + ' (Easy: K 2, its base forms live in two biomes that stay)');
  else if (lazyWarm6 && r.win > 0) note(tag + ' (every Mammal stands 🧊: a lazy Mammal player plays as decent)');
  else if ((r.profile === 'passive' || r.profile === 'lazy' || r.profile === 'swampy' || r.profile === 'stayHome') && r.win > 0) fail(tag + ' — a ' + r.profile + ' player must lose');
  // (chapter 4, 13.8: thirsty wins clearly less than good on Medium: 0–20 %)
  if (r.profile === 'thirsty' && r.difficulty === 'medium' && r.win > 0.2) note(tag + ' (the goal: 0 %–20 %)');
  // (chapter 5, 13.7: bigGarrison 0–20 % on Medium; lateDark mostly loses Medium)
  // (chapter 6, session 16g: not for the Mammals — every Mammal stands 🧊, so the end's 🧊 cannot catch them out; they play
  // as good there, docs/balance.md › Session 16g)
  const warm6 = CH === 6 && r.kingdom === 'warm';
  if (r.profile === 'bigGarrison' && r.difficulty === 'medium' && r.win > 0.2 && !warm6) note(tag + ' (the goal: 0 %–20 %)');
  if (r.profile === 'lateDark' && r.difficulty === 'medium' && r.win >= 0.5 && !warm6) note(tag + ' (the goal: under 50 %)');
  // (chapter 6, 13: noCoat never develops — the base forms of the five old kingdoms do not stand 🧊: 0–20 %; hungry builds
  // no Meadow — the Mammals win clearly less than good (15 points or more) but not 0 %; swedenHome holds only the north —
  // fair: 20–80 %, the Amber Forest's settlement is lost after the warnings and the north has four biomes that live)
  const gm6 = CH === 6 && rows.find((q) => q.profile === 'good' && q.difficulty === r.difficulty && q.kingdom === r.kingdom);
  if (CH === 6 && r.profile === 'noCoat' && r.difficulty === 'medium' && r.win > 0.2 && !warm6) note(tag + ' (the goal: 0 %–20 %)');
  if (CH === 6 && r.profile === 'hungry' && r.difficulty === 'medium' && warm6 && gm6 && (r.win > gm6.win - 0.15 || r.win === 0)) note(tag + ` (the goal: above 0 % and 15 points or more below good, ${pct(gm6.win)})`);
  if (CH === 6 && r.profile === 'swedenHome' && r.difficulty === 'medium' && (r.win < 0.2 || r.win > 0.8)) note(tag + ' (the goal: 20 %–80 %)');
  if (CH === 6 && r.profile === 'good' && r.difficulty === 'easy' && r.win < 0.95) note(tag + ' (the goal: 95 % or more)');
  if (r.profile === 'good' && r.difficulty === 'easy' && r.win < 0.9) fail(tag + ' — Easy should be won almost always');
  // (chapter 5, session 14g: the owner's rule — good Medium 70–90 %, good Hard 30–60 %)
  // (balance 4-5: the same goals for chapter 4)
  const range = (CH >= 6 ? { 'good medium': [0.75, 0.9], 'good hard': [0.5, 0.7] } : CH >= 4 ? { 'good medium': [0.7, 0.9], 'good hard': [0.3, 0.6], 'decent medium': [0.2, 0.5] } : { 'good medium': [0.65, 0.9], 'good hard': [0.15, 0.6], 'decent medium': [0.2, 0.5] })[r.profile + ' ' + r.difficulty];
  if (range && (r.win < range[0] || r.win > range[1])) note(tag + ` (the goal: ${pct(range[0])}–${pct(range[1])})`);
  // (balance 4-5, chapters 4–5: good Hard below good Medium, decent Medium below good Medium, for each kingdom)
  const gm = rows.find((q) => q.profile === 'good' && q.difficulty === 'medium' && q.kingdom === r.kingdom);
  if (CH >= 4 && gm && (r.profile === 'good' && r.difficulty === 'hard' || r.profile === 'decent' && r.difficulty === 'medium') && r.win >= gm.win && r.win > 0) note(tag + ` (the goal: below good Medium, ${pct(gm.win)})`);
}

if (MD && !ONLY && !ONLY_K && CH === 6) {
  // session 16g: chapter 6's table has its own part of docs/balance.md, between its two markers (before the mistakes)
  const out = path.join(load.root, 'docs', 'balance.md');
  const old = fs.readFileSync(out, 'utf8');
  const a = old.indexOf('\n<!-- bot ch6 -->'), b = old.indexOf('\n<!-- bot ch6 end -->');
  const sec = '\n<!-- bot ch6 -->\n\n## The bot: chapter 6 to its end\n\nWritten by `node kingdoms-of-life/tools/bot.js --ch 6 --md` (' + SEEDS +
    ' seeds a row; each seed plays its own reshuffled map of chapter 6). Six kingdoms (the Mammals too). The profiles are chapter 5\'s, with the rules of chapter 6 (spec/chapter6.md › 13): the capital in the Lake Forest counts when 8 creatures of its garrison stand the end\'s hard frost (🧊), so the Nest of its first 🧊 creature is built early and its variant opened before any other; a settlement is founded with creatures that live there now and in the end\'s conditions; the Shallow Shelf, sea now and land after the sea falls, is settled before it only with creatures of both realms that stand 🧊; the Prairie is reached on foot only after the sea falls; the plan weighs the guards on the way; the Sugar of the warm creatures\' nights for the next week is kept, the Mammals build the Plant Meadow first; fat goes on each Leader with warm creatures and glycerol on each Leader; the Mammals use Alarm Call, Pack Hunt and Huddle in battle. No town (the capital lives). The profiles past good and decent play Medium only. lazy never evolves; passive never settles; bigGarrison never sees the end\'s 🧊 (the biggest creatures in the garrisons); lateDark ("late 🧊") sees it only from the last warning, a week before the end; noCoat plays as good but never develops; hungry plays as good but builds no Meadow and keeps no Sugar for the nights; swedenHome plays as good but holds only the north and does not see the ice sheet over the Amber Forest (it settles it first). "🧊 at home": the day the capital\'s garrison had 8 creatures that stand 🧊. "hungry nights": the nights some warm creature of the player went hungry. "instincts": the Mammals\' instincts used in a game. The days are the average of the games that reached them (in brackets how many did, when not all).\n\n' +
    lines.join('\n') + '\n' + (noteLines.length ? '\n' + noteLines.map(t => '- Out of its range: ' + t).join('\n') + '\n' : '') + '\n<!-- bot ch6 end -->';
  const m = old.indexOf('\n<!-- mistakes -->');
  const text = a >= 0 && b >= 0 ? old.slice(0, a) + sec + old.slice(b + '\n<!-- bot ch6 end -->'.length)
    : m >= 0 ? old.slice(0, m) + sec + '\n' + old.slice(m) : old.replace(/\n*$/, '\n') + sec + '\n';
  fs.writeFileSync(out, text);
  console.log('wrote ' + out);
} else if (MD && !ONLY && !ONLY_K && CH === 5) {
  // session 14g: chapter 5's table has its own part of docs/balance.md, between its two markers (before the mistakes)
  const out = path.join(load.root, 'docs', 'balance.md');
  const old = fs.readFileSync(out, 'utf8');
  const a = old.indexOf('\n<!-- bot ch5 -->'), b = old.indexOf('\n<!-- bot ch5 end -->');
  const sec = '\n<!-- bot ch5 -->\n\n## The bot: chapter 5 to its end\n\nWritten by `node kingdoms-of-life/tools/bot.js --ch 5 --md` (' + SEEDS +
    ' seeds a row; each seed plays its own reshuffled map of chapter 5). Five kingdoms. The profiles are chapter 4\'s, with the rules of chapter 5 (spec/chapter5.md › 13): the capital in the Delta counts when 8 creatures of its garrison live in the dark (🌑), so its first 🌑 creature is hired into the garrison first (its variant before any other); a settlement is founded with creatures that live there now and in the dark at the end; the Lowland, land now and sea after the High Sea, is settled before it only with creatures of both realms that live in the dark; a land army whose site lies on the far side after the High Sea drifts on the raft (its guard first); the plan weighs the guards on the way to a site and hires the settlers they will cost on top, and a Leader that set out goes on while it has 8 settlers; chlorophyll, melanin and sucrose go on the Leaders; from the asteroid\'s warning good builds nothing after the core. No town (the capital lives). lazy never evolves; passive never settles; bigGarrison plays as good but never sees the 🌑 of the end (the biggest creatures in the garrisons); lateDark plays as good but sees the 🌑 only from the impact (spec/chapter5.md › 13.7; 14g used the asteroid\'s warning, a week before it). "🌑 at home": the day the capital\'s garrison had 8 creatures that live in the dark. The days are the average of the games that reached them (in brackets how many did, when not all).\n\n' +
    lines.join('\n') + '\n' + (noteLines.length ? '\n' + noteLines.map(t => '- Out of its range: ' + t).join('\n') + '\n' : '') + '\n<!-- bot ch5 end -->';
  const m = old.indexOf('\n<!-- mistakes -->');
  const text = a >= 0 && b >= 0 ? old.slice(0, a) + sec + old.slice(b + '\n<!-- bot ch5 end -->'.length)
    : m >= 0 ? old.slice(0, m) + sec + '\n' + old.slice(m) : old.replace(/\n*$/, '\n') + sec + '\n';
  fs.writeFileSync(out, text);
  console.log('wrote ' + out);
} else if (MD && !ONLY && !ONLY_K && CH === 4) {
  // session 13g: chapter 4's table has its own part of docs/balance.md, between its two markers (before the mistakes)
  const out = path.join(load.root, 'docs', 'balance.md');
  const old = fs.readFileSync(out, 'utf8');
  const a = old.indexOf('\n<!-- bot ch4 -->'), b = old.indexOf('\n<!-- bot ch4 end -->');
  const sec = '\n<!-- bot ch4 -->\n\n## The bot: chapter 4 to its end\n\nWritten by `node kingdoms-of-life/tools/bot.js --ch 4 --md` (' + SEEDS +
    ' seeds a row; each seed plays its own reshuffled map of chapter 4). Five kingdoms (the Reptiles too). The profiles are chapter 3\'s, with the rules of chapter 4 (spec/chapter4.md › 13): the capital in the rift dies at the end and does not count, so no Nest is built for its garrison; the Reptiles\' first Leader takes the land sites (their start army is of the land); the near goals are the Reeds and the Lake Mud (free, in the rift), the land Leader\'s the wax blueprint and the Weathered Rock; a site whose biome pulse 1 turns (the salt flat) is settled before it only with creatures that live there now, after the Long Rain and at the end; an army with a stack without ☀ drinks at a waterhole on a short detour when its way crosses dry land; trehalose goes on the land Leaders, salt on every Leader; spare phosphorus is traded at the Exchange; a land colony gets Roots before a dry week, and once wax is known the Meadow of a dry colony grows to the Cycad Garden. good raises its first land settlement that lives on to a town at once (it keeps the Town Hall\'s price until then) and settles with 12 creatures that live there, the lowest levels first. lazy never evolves; passive never settles; thirsty plays as decent but never drinks, never builds Roots nor the Cycad Garden and equips no trehalose; stayHome (chapter 3\'s swampy) never leaves the rift and never evolves (it must lose). The days are the average of the games that reached them (in brackets how many did, when not all).\n\n' +
    lines.join('\n') + '\n' + (noteLines.length ? '\n' + noteLines.map(t => '- Out of its range: ' + t).join('\n') + '\n' : '') + '\n<!-- bot ch4 end -->';
  const m = old.indexOf('\n<!-- mistakes -->');
  const text = a >= 0 && b >= 0 ? old.slice(0, a) + sec + old.slice(b + '\n<!-- bot ch4 end -->'.length)
    : m >= 0 ? old.slice(0, m) + sec + '\n' + old.slice(m) : old.replace(/\n*$/, '\n') + sec + '\n';
  fs.writeFileSync(out, text);
  console.log('wrote ' + out);
} else if (MD && !ONLY && !ONLY_K && CH === 3) {
  // session 12g: chapter 3's table has its own part of docs/balance.md, between its two markers (before the mistakes)
  const out = path.join(load.root, 'docs', 'balance.md');
  const old = fs.readFileSync(out, 'utf8');
  const a = old.indexOf('\n<!-- bot ch3 -->'), b = old.indexOf('\n<!-- bot ch3 end -->');
  const sec = '\n<!-- bot ch3 -->\n\n## The bot: chapter 3 to its end\n\nWritten by `node kingdoms-of-life/tools/bot.js --ch 3 --md` (' + SEEDS +
    ' seeds a row; each seed plays its own reshuffled map of chapter 3). The profiles are chapter 2\'s, with the rules of chapter 3 (spec/chapter3.md › 13): the capital\'s garrison keeps 8 creatures that live in the dried swamp (🐾 ☀) first — the Nest of the egg or the seed first, its variant before any other —, so the capital counts for the Coal Swamp after pulse 1; the near goals are the Peat, the Upwelling and the coal blueprint; a guard that dies at pulse 1 by itself is fought only when cheap; the Peat Bog is built when a Nest waits for O₂, paused when C is short or O₂ nears 30 %; a Leader steps out of a marked fire patch; good raises its first land settlement to a town after pulse 1. Flora\'s rooted stacks stay in the garrison. lazy never evolves, passive never settles, swampy never leaves the swamp and never evolves (it must lose). "top O₂": the game\'s highest planet O₂, the average (the highest of all the games). The days are the average of the games that reached them (in brackets how many did, when not all).\n\n' +
    lines.join('\n') + '\n' + (noteLines.length ? '\n' + noteLines.map(t => '- Out of its range: ' + t).join('\n') + '\n' : '') + '\n<!-- bot ch3 end -->';
  const m = old.indexOf('\n<!-- mistakes -->');
  const text = a >= 0 && b >= 0 ? old.slice(0, a) + sec + old.slice(b + '\n<!-- bot ch3 end -->'.length)
    : m >= 0 ? old.slice(0, m) + sec + '\n' + old.slice(m) : old.replace(/\n*$/, '\n') + sec + '\n';
  fs.writeFileSync(out, text);
  console.log('wrote ' + out);
} else if (MD && !ONLY && !ONLY_K && CH === 2) {
  // session 11g: chapter 2's table has its own part of docs/balance.md, between its two markers (before the mistakes)
  const out = path.join(load.root, 'docs', 'balance.md');
  const old = fs.readFileSync(out, 'utf8');
  const a = old.indexOf('\n<!-- bot ch2 -->'), b = old.indexOf('\n<!-- bot ch2 end -->');
  const sec = '\n<!-- bot ch2 -->\n\n## The bot: chapter 2 to its end\n\nWritten by `node kingdoms-of-life/tools/bot.js --ch 2 --md` (' + SEEDS +
    ' seeds a row; the map of chapter 2 is the hand-made one). The profiles are chapter 1\'s, with the rules of chapter 2 (spec/chapter2.md › 13): two Leaders, one for each realm (the first, with the starting army, takes the water sites, the one hatched in the Incubator the land sites); the capital\'s garrison keeps 8 air-breathers first, so it counts for the Tidal Coast; a guard whose zone closes the way (a ford) is fought when sure; the Nest of the next site\'s settlers is built first; a land colony builds the Plant Meadow, and Roots when the Meadow is short of Water. lazy never evolves, passive never settles. The days are the average of the games that reached them (in brackets how many did, when not all).\n\n' +
    lines.join('\n') + '\n' + (noteLines.length ? '\n' + noteLines.map(t => '- Out of its range: ' + t).join('\n') + '\n' : '') + '\n<!-- bot ch2 end -->';
  const m = old.indexOf('\n<!-- mistakes -->');
  const text = a >= 0 && b >= 0 ? old.slice(0, a) + sec + old.slice(b + '\n<!-- bot ch2 end -->'.length)
    : m >= 0 ? old.slice(0, m) + sec + '\n' + old.slice(m) : old.replace(/\n*$/, '\n') + sec + '\n';
  fs.writeFileSync(out, text);
  console.log('wrote ' + out);
} else if (MD && !ONLY && !ONLY_K) {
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
