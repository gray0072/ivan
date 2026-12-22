'use strict';

// Kingdoms of Life — the shared state G and a new game (spec/code.md › The state). G is one plain JSON-able object:
// everything a game needs to go on is in it, and sim/save.js writes it whole. newGame builds it from the chapter's
// data (data/chapters.js), its map (data/maps/), the difficulty (constants.js DIFFICULTY) and the kingdom; the
// Leader starts in the capital with the kingdom's tier 1 and 2 base forms. No DOM: runs in Node (tools/sim-load.js).
// Used by every sim/ file, render/, ui/, game.js and the tools.

let G = null;

function chapterData() { return CHAPTERS[G.chapter]; }
function mapData() { return MAPS[chapterData().map]; }

// a stack of creatures (spec/code.md › Stack)
function makeStack(u, n, v = null) { return { u, v, n, hurt: 0 }; }

// the stack list of a neutral from the map: `alt` when the army holds the player's kingdom; × the difficulty
function neutralArmy(spec, kingdom, mult) {
  const own = spec.army.some((s) => UNITS[s.u].kingdom === kingdom);
  const list = own && spec.alt ? spec.alt : spec.army;
  return list.map((s) => makeStack(s.u, spec.boss ? s.n : Math.max(1, Math.round(s.n * mult))));
}

// the move points a Leader gets each day: LEADER_MOVE, the kingdom's trait (Swimmers), Ecology III
function leaderMaxMp(l) {
  const k = KINGDOMS[G.kingdom];
  return LEADER_MOVE + (k.trait.leaderMove || 0) + ((l.skills.ecology || 0) >= 3 ? ECOLOGY_MOVE_BONUS : 0) + (l.bonusMp || 0);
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

// the base form of a kingdom's tier
function baseUnitOf(kingdom, tier) {
  for (const id in UNITS) { const u = UNITS[id]; if (u.kingdom === kingdom && u.tier === tier && u.form === 'base') return id; }
  return null;
}

function newGame({ kingdom, difficulty, chapter = 1, seed } = {}) {
  const ch = CHAPTERS[chapter], md = MAPS[ch.map], diff = DIFFICULTY[difficulty] ? difficulty : 'medium', D = DIFFICULTY[diff];
  kingdom = ch.kingdoms.includes(kingdom) ? kingdom : PLAYABLE_KINGDOMS[0];
  seed = seed === undefined ? (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0 : seed >>> 0;
  G = {
    v: SAVE_VERSION, seed, rng: Rng.seed(seed),
    chapter, kingdom, difficulty: diff,
    day: 1, catDay: 1 + ch.cat.days[diff], after: false,
    map: { w: md.w, h: md.h, b: [], seen: [] },
    objects: [], neutrals: [], leaders: [], sel: 0, colonies: [],
    stock: {}, o2: ch.o2Start, o2Week: { photo: 0, breath: 0 }, o2Last: null, lastDay: null,
    evo: {}, mutation: null, hunterAttack: null, settledN: 0, bp: { known: ['glucose'], assembled: [], store: {} }, bpSeen: {},
    atlas: {}, atlasNew: {}, hints: {}, mentor: null, battle: null, result: null, fosMap: [], bed: bedOfMap(md),
    cheated: false, stats: { steps: 0, captured: 0, blueprints: 0, snow: 0, battles: 0, won: 0, lost: 0 }
  };
  for (let y = 0; y < md.h; y++) for (let x = 0; x < md.w; x++) {
    G.map.b.push(BIOME_BY_LETTER[md.rows[y][x]] || 'rock');
    G.map.seen.push(0);
  }
  // objects: a source takes its kind's atoms; springs and fossils remember the Leaders who used them
  for (const o of md.objects) {
    const obj = deepCopy(o);
    if (obj.t === 'source') {
      const k = SOURCE_KINDS[obj.kind];
      Object.assign(obj, { atom: k.atom, amount: k.amount, extra: deepCopy(k.extra), name: k.name, owner: null });
    }
    if (obj.t === 'spring' || obj.t === 'fossil' || obj.t === 'tidepool') obj.used = [];
    // a creature dwelling (session 8a): no owner, one week's growth waiting
    if (obj.t === 'dwelling') Object.assign(obj, { owner: null, name: DWELLING_KINDS[obj.unit].name, avail: dwellingGrowth(obj) });
    G.objects.push(obj);
  }
  for (const n of md.neutrals) {
    G.neutrals.push({ id: n.id, x: n.x, y: n.y, army: neutralArmy(n, kingdom, D.neutral), hunter: false, active: true,
      guards: n.guards || null, boss: !!n.boss, path: [] });
  }
  // hunters: the chapter's list without the player's kingdom (nor those that do not hunt it: `notFor`), as many as the
  // difficulty says; they wait until week 2
  const hunters = ch.hunters.filter((h) => UNITS[h.u].kingdom !== kingdom && !(h.notFor || []).includes(kingdom)).slice(0, D.hunters);
  hunters.forEach((h, i) => {
    const p = md.hunterSpawns[i % md.hunterSpawns.length];
    G.neutrals.push({ id: 'hunter' + (i + 1), x: p.x, y: p.y, army: [makeStack(h.u, Math.max(1, Math.round(h.n * D.neutral)))],
      hunter: true, active: false, guards: null, boss: false, path: [] });
  });
  // the capital and its buildings; the Nests start with one week of growth
  const cap = md.capital;
  const col = { id: 'capital', x: cap.x, y: cap.y, capital: true, b: Object.assign({}, START_BUILDINGS), avail: {}, garrison: [], builtDay: 0 };
  for (const k in col.b) if (BUILDINGS[k].tier) col.avail[BUILDINGS[k].tier] = UNITS[baseUnitOf(kingdom, BUILDINGS[k].tier)].growth;
  G.colonies.push(col);
  for (const k in START_STOCK) G.stock[k] = Math.round(START_STOCK[k] * D.start);
  for (let t = 1; t <= 5; t++) G.evo[t] = { env: false, combat: false };
  const army = START_ARMY.map((s) => makeStack(baseUnitOf(kingdom, s.tier), s.n));
  G.leaders.push(newLeader(cap.x, cap.y, army));
  reveal(cap.x, cap.y, leaderSight(G.leaders[0]));
  if (typeof atlasStart === 'function') atlasStart();
  return G;
}

// a saved game back as G (sim/save.js checks it is readable first); older versions are migrated here
function loadGame(obj) {
  G = obj;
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
  return G;
}

function snapshot() { return deepCopy(G); }

// the week of a day: day 1–7 is week 1
function weekOf(day) { return Math.floor((day - 1) / DAYS_PER_WEEK) + 1; }
// days left before the catastrophe (0 on its day)
function daysLeft() { return Math.max(0, G.catDay - G.day); }
function selLeader() { return G.leaders[G.sel] || G.leaders[0]; }
