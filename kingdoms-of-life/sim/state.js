'use strict';

// Kingdoms of Life — the shared state G and a new game (spec/code.md › The state). G is one plain JSON-able object:
// everything a game needs to go on is in it, and sim/save.js writes it whole. newGame builds it from the chapter's
// data (data/chapters.js), its map (data/maps/), the difficulty (constants.js DIFFICULTY) and the kingdom; the
// Leader starts in the capital with the kingdom's tier 1 and 2 base forms. Session 11a: chapters by number — a
// kingdom's creatures come from its line of the chapter (KINGDOMS[k].lines, baseUnitOf / devUnitOf), a map may name its
// own letters (`legend`), a chapter may have its own start (`start`) and the legacy of the chapter before
// (`legacy`: chapterLegacy). No DOM: runs in Node (tools/sim-load.js).
// Used by every sim/ file, render/, ui/, game.js and the tools.

let G = null;

function chapterData() { return CHAPTERS[G.chapter]; }
function mapData() { return MAPS[chapterData().map]; }
// the price of one creature (session 11j): the chapter's own `unitCosts` (data/chapters.js: chapter 2's bacteria cost
// more) or the creature's `cost`; what hiring pays and shows (a Nest, a dwelling, the bot), not what a body is made of
function unitPrice(u) { const P = G && CHAPTERS[G.chapter] && CHAPTERS[G.chapter].unitCosts; return P && P[u] || UNITS[u].cost; }

// a stack of creatures (spec/code.md › Stack)
function makeStack(u, n, v = null) { return { u, v, n, hurt: 0 }; }

// how many creatures a stack of the data has for a kingdom (session 10g): `nFor: { sea: 8 }` overrides `n` for that
// kingdom (a map guard's stack, a hunter of CHAPTERS[n].hunters); the one place the count is read, before the difficulty
function stackN(s, kingdom) { return s.nFor && s.nFor[kingdom] != null ? s.nFor[kingdom] : s.n; }

// the stack list of a neutral from the map: `alt` when the army holds the player's kingdom or its kin (session 13b: a
// wild creature with `kin`, the Reptiles' Hyperodapedon and Coelophysis; no guard of chapters 1–3 holds kin and has an
// `alt`); × the difficulty. Session 14g: a stack's `nEasy` is its number on Easy in place of `n` and `nFor` (chapter 5's
// middle guards keep their draft numbers there: the newcomer's goal line was made with them)
function neutralArmy(spec, kingdom, mult, diff) {
  const own = spec.army.some((s) => UNITS[s.u].kingdom === kingdom || UNITS[s.u].kin === kingdom);
  const list = own && spec.alt ? spec.alt : spec.army;
  const nOf = (s) => (diff === 'easy' && s.nEasy != null ? s.nEasy : stackN(s, kingdom));
  return list.map((s) => makeStack(s.u, spec.boss ? s.n : Math.max(1, Math.round(nOf(s) * mult))));
}

// the move points a Leader gets each day: LEADER_MOVE, the kingdom's trait (Swimmers), Ecology III
function leaderMaxMp(l) {
  const k = KINGDOMS[G.kingdom];
  // (session 12c: uric acid, + move points a day on land: sim/air.js landMoveOf)
  return LEADER_MOVE + (k.trait.leaderMove || 0) + ((l.skills.ecology || 0) >= 3 ? ECOLOGY_MOVE_BONUS : 0) + (l.bonusMp || 0) + (typeof landMoveOf === 'function' ? landMoveOf(l) : 0);
}

// a Leader's sight radius: LEADER_SIGHT and its molecules (Vitamin A; sim/blueprints.js leaderBonus)
function leaderSight(l) { return LEADER_SIGHT + leaderBonus(l, 'sight'); }

// a new Leader of the kingdom at (x, y) with an army; its name is picked by the game's randomness
function newLeader(x, y, army) {
  const names = KINGDOMS[G.kingdom].leaderNames, taken = G.leaders.map((l) => l.name);
  const free = names.filter((n) => !taken.includes(n));
  const l = {
    id: 'L' + (G.leaders.length + 1), name: Rng.pick(free.length ? free : names), x, y, mp: 0,
    level: LEADER_START.level, exp: 0, att: LEADER_START.att, def: LEADER_START.def, ins: LEADER_START.ins,
    skills: {}, picks: [], mol: [], army: army || [], plan: null
  };
  l.mp = leaderMaxMp(l);
  return l;
}

// the line of a kingdom in a chapter (the game's chapter by default): [[base, developed] × 5] or null
function lineOf(kingdom, ch) {
  const K = KINGDOMS[kingdom];
  return K && K.lines ? K.lines[ch || (G && G.chapter) || 1] || null : null;
}
// the base form of a kingdom's tier (in the game's chapter, or chapter `ch`)
function baseUnitOf(kingdom, tier, ch) {
  const line = lineOf(kingdom, ch);
  if (line) return line[tier - 1] ? line[tier - 1][0] : null;
  for (const id in UNITS) { const u = UNITS[id]; if (u.kingdom === kingdom && u.tier === tier && u.form === 'base') return id; }
  return null;
}
// the developed form of a kingdom's tier (a base form may have another developed form in another chapter)
function devUnitOf(kingdom, tier, ch) {
  const line = lineOf(kingdom, ch);
  if (line) return line[tier - 1] ? line[tier - 1][1] : null;
  const b = baseUnitOf(kingdom, tier, ch);
  return b ? UNITS[b].dev : null;
}

// session 11a: the realm a creature lives in (the realm conditions of its `tol`, as one key: 'water', 'land' or
// 'land,water')
function realmOf(u) { return UNITS[u].tol.filter((c) => CONDITIONS[c] && CONDITIONS[c].realm).sort().join(','); }

// a Leader raised to level n at the start (a chapter's `start.leaderLevel`, the legacy): the levels' stats and skill
// choices as levelUp gives them, without its event
function startLevel(l, n) {
  while (l.level < n && l.level < LEADER_EXP.length) {
    l.level++;
    l[Rng.pick(['att', 'def', 'ins'])]++;
    const pick = skillChoices(l);
    if (pick.length) l.picks.push(pick);
  }
  l.exp = Math.max(l.exp, LEADER_EXP[l.level - 1] || 0);
}

// session 11a: the legacy of the chapter before (spec/chapter2.md › 4): its building molecules are known and assembled,
// the artifacts assembled in it (Progress) are known, and its best stars give LEGACY_STARS → G.legacy
function chapterLegacy(ch) {
  const L = ch.legacy;
  if (!L) return null;
  const prog = typeof Progress !== 'undefined' ? Progress : null;
  const stars = prog ? prog.stars(L.from).stars : 0, past = prog ? (prog.get().chapters[L.from] || {}).mols || [] : [];
  const add = (list, id) => { if (MOLECULES[id] && !list.includes(id)) list.push(id); };
  for (const m of L.known || []) { add(G.bp.known, m); add(G.bp.assembled, m); }
  const mols = past.filter((m) => MOLECULES[m] && MOLECULES[m].kind === 'artifact');
  for (const m of mols) add(G.bp.known, m);
  const out = { from: L.from, stars, mols, level: 0, atoms: 1, mol: null };
  for (let s = 1; s <= stars; s++) {
    const b = LEGACY_STARS[s] || {};
    if (b.leaderLevel) out.level = b.leaderLevel;
    if (b.atoms) out.atoms = b.atoms;
    // session 12a: the chapter may name its own molecule for ★★★ (chapter 3: chapter 2's bone mineral)
    const mol = b.mol && (L.mol || b.mol);
    if (mol && MOLECULES[mol]) out.mol = mol;
  }
  if (out.atoms !== 1) for (const a of STOCK_ATOMS) G.stock[a] = Math.round(G.stock[a] * out.atoms);
  if (out.mol) { add(G.bp.known, out.mol); G.bp.store[out.mol] = (G.bp.store[out.mol] || 0) + 1; }
  if (out.level) for (const l of G.leaders) startLevel(l, out.level);
  G.legacy = out;
  return out;
}

// the kingdoms a chapter can be played with: chapter 1's three (PLAYABLE_KINGDOMS, the start screen) and a later
// kingdom from the chapter where its line begins (session 12b: Flora from chapter 3)
function chapterKingdoms(n) {
  const ch = CHAPTERS[n];
  return ch ? ch.kingdoms.filter((k) => KINGDOMS[k] && (PLAYABLE_KINGDOMS.includes(k) || !!(KINGDOMS[k].lines && KINGDOMS[k].lines[n]))) : [];
}

function newGame({ kingdom, difficulty, chapter = 1, seed, fixedMap = false } = {}) {
  const ch = CHAPTERS[chapter], md = MAPS[ch.map], diff = DIFFICULTY[difficulty] ? difficulty : 'medium', D = DIFFICULTY[diff];
  kingdom = ch.kingdoms.includes(kingdom) ? kingdom : PLAYABLE_KINGDOMS[0];
  seed = seed === undefined ? (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0 : seed >>> 0;
  // session 10e: the map's things dealt to their slots by the seed (sim/mapgen.js); `fixedMap` keeps the hand-made layout
  const pm = placeMap(md, seed, fixedMap);
  G = {
    v: SAVE_VERSION, seed, rng: Rng.seed(seed),
    chapter, kingdom, difficulty: diff,
    day: 1, catDay: 1 + ch.cat.days[diff], after: false, pulse: 0, pulses: [],
    map: { w: md.w, h: md.h, b: [], seen: [] },
    objects: [], neutrals: [], leaders: [], sel: 0, colonies: [],
    stock: {}, o2: ch.o2Start, o2Week: { photo: 0, breath: 0 }, o2Last: null, lastDay: null,
    // session 11c: the CO₂ bar of a chapter that has one (only shown)
    co2: ch.co2Start === undefined ? undefined : ch.co2Start,
    // session 14c: the planet's Light of a chapter that has it (chapter 5, sim/light.js)
    light: ch.light === undefined ? undefined : ch.light,
    evo: {}, mutation: null, hunterAttack: null, settledN: 0, bp: { known: ['glucose'], assembled: [], store: {} }, bpSeen: {},
    atlas: {}, atlasNew: {}, hints: {}, mentor: null, battle: null, result: null, fosMap: [], bed: bedOfMap(pm), forest: [],
    cheated: false, stats: { steps: 0, captured: 0, blueprints: 0, snow: 0, battles: 0, won: 0, lost: 0 }
  };
  const legend = md.legend || BIOME_BY_LETTER;   // a map's own letters (chapter 2)
  for (let y = 0; y < md.h; y++) for (let x = 0; x < md.w; x++) {
    G.map.b.push(legend[md.rows[y][x]] || 'rock');
    G.map.seen.push(0);
  }
  // objects: a source takes its kind's atoms; springs and fossils remember the Leaders who used them
  for (const o of pm.objects) {
    // session 11a: a blueprint whose molecule is not in the data yet (chapter 2's land chemistry, session 11c) stays off
    if (o.t === 'blueprint' && !MOLECULES[o.mol]) continue;
    // session 13a: so does an object of a kind not in the data yet (chapter 4's waterholes, session 13c; the volcanic
    // fissure, 13d); session 14d: and one the catastrophe places later (`later`: chapter 5's crater, session 14e)
    if (!OBJECT_TYPES[o.t] || OBJECT_TYPES[o.t].later) continue;
    // session 14e: the crater of chapter 5's asteroid appears only at the impact (sim/chapter.js placeCrater)
    if (o.t === 'crater') continue;
    const obj = o;
    if (obj.t === 'source') {
      const k = SOURCE_KINDS[obj.kind];
      Object.assign(obj, { atom: k.atom, amount: k.amount, extra: deepCopy(k.extra), name: k.name, owner: null });
    }
    if (obj.t === 'spring' || obj.t === 'fossil' || obj.t === 'tidepool') obj.used = [];
    // a creature dwelling (session 8a): no owner, one week's growth waiting
    if (obj.t === 'dwelling') Object.assign(obj, { owner: null, name: DWELLING_KINDS[obj.unit].name, avail: dwellingGrowth(obj) });
    G.objects.push(obj);
  }
  for (const n of pm.neutrals) {
    // session 16g: `notFor` — a guard not placed for those kingdoms (chapter 6's musk oxen that come onto the dry Shelf
    // at pulse 2: Flora's settlers there cannot fight them; the hunters' `notFor` below)
    if ((n.notFor || []).includes(kingdom)) continue;
    const g = { id: n.id, x: n.x, y: n.y, army: neutralArmy(n, kingdom, D.neutral, diff), hunter: false, active: true,
      guards: n.guards || null, boss: !!n.boss, path: [] };
    // balance 4-5: a guard with `from: k` waits off the map until pulse k brings it (sim/chapter.js guardsCome: chapter
    // 5's crocodiles of the flooded Lowland); its army is the kingdom's and the difficulty's from the start
    if (n.from) { (G.laterGuards || (G.laterGuards = [])).push(Object.assign(g, { from: n.from })); continue; }
    G.neutrals.push(g);
  }
  // hunters: the chapter's list without the player's kingdom (nor those that do not hunt it: `notFor`), as many as the
  // difficulty says; they wait until week 2
  // (session 12a: `for` — only for those kingdoms: chapter 3's plant eater hunts Flora)
  // (session 11j: `hunterCount` — a chapter's own number by difficulty: chapter 2's Expert has 3, spec/chapter2.md › 11)
  const nHunt = ch.hunterCount && ch.hunterCount[diff] != null ? ch.hunterCount[diff] : D.hunters;
  const hunters = ch.hunters.filter((h) => UNITS[h.u].kingdom !== kingdom && !(h.notFor || []).includes(kingdom) && (!h.for || h.for.includes(kingdom))).slice(0, nHunt);
  // session 11b: on a map with both realms a hunter starts on a free spawn of its own realm (sim/realms.js)
  const used = new Set();
  hunters.forEach((h, i) => {
    const army = [makeStack(h.u, Math.max(1, Math.round(stackN(h, kingdom) * D.neutral)))];
    let p = md.hunterSpawns[i % md.hunterSpawns.length];
    if (ch.realms) p = md.hunterSpawns.find((q, k) => !used.has(k) && canLive(army[0], realmConds(BIOMES[legend[md.rows[q.y][q.x]]].cond))) || p;
    used.add(md.hunterSpawns.indexOf(p));
    G.neutrals.push({ id: 'hunter' + (i + 1), x: p.x, y: p.y, army, hunter: true, active: false, guards: null, boss: false, path: [] });
  });
  // the capital and its buildings; the Nests start with one week of growth
  const cap = md.capital;
  const S = ch.start || {};   // session 11a: a chapter's own start
  const col = { id: 'capital', x: cap.x, y: cap.y, capital: true, b: Object.assign({}, S.buildings || START_BUILDINGS), avail: {}, garrison: [], builtDay: 0 };
  for (const k in col.b) if (BUILDINGS[k].tier) col.avail[BUILDINGS[k].tier] = UNITS[baseUnitOf(kingdom, BUILDINGS[k].tier)].growth;
  G.colonies.push(col);
  const stock = S.stock || START_STOCK;
  for (const k in stock) G.stock[k] = Math.round(stock[k] * D.start);
  for (let t = 1; t <= 5; t++) G.evo[t] = { env: false, combat: false };
  let army = START_ARMY.map((s) => makeStack(baseUnitOf(kingdom, s.tier), s.n));
  // session 11a: in a chapter with two realms the Leader's first army is of one realm; the others wait in the garrison
  if (ch.realms) { const r = realmOf(army[0].u); col.garrison = army.filter((s) => realmOf(s.u) !== r); army = army.filter((s) => realmOf(s.u) === r); }
  G.leaders.push(newLeader(cap.x, cap.y, army));
  if (S.leaderLevel) startLevel(G.leaders[0], S.leaderLevel);
  chapterLegacy(ch);
  reveal(cap.x, cap.y, leaderSight(G.leaders[0]));
  if (typeof atlasStart === 'function') atlasStart();
  return G;
}

// a saved game back as G (sim/save.js checks it is readable first); older versions are migrated here
function loadGame(obj) {
  G = obj;
  if (!G.chapter) G.chapter = 1;   // session 11a: chapters by number (every save so far is chapter 1's)
  if (!G.stats) G.stats = {};
  for (const l of G.leaders) { if (l.plan === undefined) l.plan = null; if (!l.picks) l.picks = []; }
  if (G.battle === undefined) G.battle = null;
  if (!G.o2Week) G.o2Week = { photo: 0, breath: 0 };
  if (G.o2Last === undefined) G.o2Last = null;
  if (G.lastDay === undefined) G.lastDay = null;
  if (!G.bp.store) G.bp.store = {};
  if (G.mutation === undefined) G.mutation = null;
  if (G.hunterAttack === undefined) G.hunterAttack = null;
  if (G.settledN === undefined) G.settledN = G.colonies.filter((c) => !c.capital).length;
  if (!G.atlasNew) G.atlasNew = {};
  if (G.result === undefined) G.result = null;
  // session 10d: the fossil map and the fossil bed
  if (!G.fosMap) G.fosMap = [];
  if (G.bed === undefined) G.bed = bedOfMap(MAPS[CHAPTERS[G.chapter].map]);
  // session 11c: the CO₂ bar (a save of chapter 2 from 11a / 11b starts it now)
  if (G.co2 === undefined && CHAPTERS[G.chapter].co2Start !== undefined) G.co2 = CHAPTERS[G.chapter].co2Start;
  // session 11e: the pulses of the catastrophe (a save from before: none came, or all of them once it came)
  if (G.pulse === undefined) G.pulse = G.after ? (CHAPTERS[G.chapter].cat.pulses || [0]).length : 0;
  if (!G.pulses) G.pulses = [];
  if (!G.forest) G.forest = [];   // session 12b: the forest round Flora's colonies
  // session 14c: the Light (a save of chapter 5 from 14a starts it now, after the impact at its pulse's value)
  if (G.light === undefined && CHAPTERS[G.chapter].light !== undefined) { const lp = (CHAPTERS[G.chapter].cat.pulses || []).findIndex((p) => p.light !== undefined); G.light = lp >= 0 && (G.pulse || 0) > lp ? (typeof CHAPTERS[G.chapter].cat.pulses[lp].light === 'number' ? CHAPTERS[G.chapter].cat.pulses[lp].light : CHAPTERS[G.chapter].cat.pulses[lp].light[G.difficulty]) : CHAPTERS[G.chapter].light; }
  return G;
}

function snapshot() { return deepCopy(G); }

// the week of a day: day 1–7 is week 1
function weekOf(day) { return Math.floor((day - 1) / DAYS_PER_WEEK) + 1; }
// days left before the catastrophe (0 on its day)
function daysLeft() { return Math.max(0, G.catDay - G.day); }
function selLeader() { return G.leaders[G.sel] || G.leaders[0]; }
