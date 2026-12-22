'use strict';

// Kingdoms of Life — the colony processes: atoms → the molecules of life, and planet O₂ (spec/life.md › Floor 2,
// › Planet O₂). Once a day (economy.js endDay calls runProcesses after the day's income) every process building of
// every colony makes its molecule from the kingdom's stock as far as its capacity (data/processes.js perLevel, × the
// biome's light for photosynthesis, × the Biochemistry skill of a Leader standing there) and the atoms allow. Short
// of an atom, every process that needs it gets the same share of what there is (so none stops completely while there
// is some), rounded down; the atoms left over go one molecule at a time to the process closest to its next one.
// Photosynthesis adds O2_PER_SUGAR to the planet for each sugar; once a week (startWeek) the breathing of the
// kingdom's creatures of tier O2_BREATH_TIERS and up takes O2_PER_BREATH each. A shortage is reported with its way
// out (wayToAtom: the nearest source of the atom not yet captured, or the Colony Centre for C, or the Exchange).
// No DOM; texts are English keys with params of ids (ui/text.js Txt.why renders them). Used by sim/economy.js,
// sim/colony.js, ui/colony.js, ui/hud.js and tools/economy-check.js.

// the light factor of photosynthesis in a biome (0 = too dark: an Algae Garden cannot stand there)
function photoOf(biome) {
  const B = BIOMES[biome];
  return B.photo !== undefined ? B.photo : PHOTO_BY_LIGHT[B.light] || 0;
}

// can a process run in a colony's biome (light for photosynthesis, its own biome for chemosynthesis)
function processFits(proc, col) {
  const P = PROCESSES[proc], b = biomeAt(col.x, col.y);
  if (P.light && photoOf(b) <= 0) return false;
  if (P.biome && P.biome !== b) return false;
  return true;
}

// a Leader with the Biochemistry skill standing in the colony: its bonus (the best of them)
function biochemOf(col) {
  let best = 0;
  for (const l of G.leaders) if (l.x === col.x && l.y === col.y) best = Math.max(best, BIOCHEM_BONUS[l.skills.biochemistry || 0] || 0);
  return best;
}

// molecules a day a process building can make in a colony at its level (0 when not built or it does not fit)
function processCap(col, key) {
  const B = BUILDINGS[key], lvl = col.b[key] || 0;
  if (!B || !B.process || !lvl || !processFits(B.process, col)) return 0;
  const P = PROCESSES[B.process];
  let cap = P.perLevel[lvl - 1];
  if (P.light) cap *= photoOf(biomeAt(col.x, col.y));
  cap *= 1 + biochemOf(col);
  return Math.round(cap);
}

// every running process of the kingdom: [{ col, key, proc, cap, from, makes }]
function processList() {
  const out = [];
  for (const col of G.colonies) {
    for (const key in col.b) {
      const cap = processCap(col, key);
      if (!cap) continue;
      const proc = BUILDINGS[key].process, P = PROCESSES[proc];
      out.push({ col, key, proc, cap, from: P.from, makes: P.makes });
    }
  }
  return out;
}

// what the processes would take and make from a stock (no change to G): the plan of runProcesses, also shown by the
// colony screen's flow diagram for tomorrow. → { list: [{ …entry, made, short: [atom…] }], need, used, made }
function planProcesses(stock) {
  const list = processList().map((e) => Object.assign({}, e, { made: 0, short: [] }));
  const need = {};
  for (const e of list) for (const a in e.from) need[a] = (need[a] || 0) + e.cap * e.from[a];
  const ratio = {};
  for (const a in need) ratio[a] = need[a] > 0 ? Math.min(1, (stock[a] || 0) / need[a]) : 1;
  const left = Object.assign({}, stock);
  const rest = [];
  for (const e of list) {
    let f = 1;
    for (const a in e.from) f = Math.min(f, ratio[a]);
    const want = e.cap * f;
    e.made = Math.floor(want + 1e-9);
    for (const a in e.from) left[a] -= e.made * e.from[a];
    rest.push({ e, frac: want - e.made });
  }
  // the atoms left over: one more molecule to the processes closest to their next one, while the atoms allow
  rest.sort((p, q) => q.frac - p.frac);
  for (const { e } of rest) {
    if (e.made >= e.cap) continue;
    if (Object.keys(e.from).every((a) => left[a] >= e.from[a])) {
      e.made++;
      for (const a in e.from) left[a] -= e.from[a];
    }
  }
  const used = {}, made = { sugar: 0, protein: 0, dna: 0 };
  for (const e of list) {
    for (const a in e.from) used[a] = (used[a] || 0) + e.made * e.from[a];
    made[e.makes] += e.made;
    if (e.made < e.cap) for (const a in e.from) if (ratio[a] < 1) e.short.push(a);
  }
  return { list, need, used, made };
}

// the day's processes: takes the atoms, adds the molecules and the planet's oxygen → { made, o2, short: [...] }
// short: [{ col: colonyId, key, proc, made, cap, atoms: [atom…], way: { why, params, go } }]
function runProcesses() {
  const plan = planProcesses(G.stock);
  for (const a in plan.used) G.stock[a] -= plan.used[a];
  for (const k in plan.made) G.stock[k] = (G.stock[k] || 0) + plan.made[k];
  let o2 = 0;
  for (const e of plan.list) if (PROCESSES[e.proc].o2) o2 += e.made * O2_PER_SUGAR;
  addO2(o2, 'photo');
  const short = plan.list.filter((e) => e.short.length).map((e) => ({
    col: e.col.id, key: e.key, proc: e.proc, made: e.made, cap: e.cap, atoms: e.short.slice(), way: wayToAtom(e.short[0], e.col)
  }));
  G.lastDay = { made: plan.made, used: plan.used, o2, short: short.map((s) => ({ col: s.col, key: s.key, made: s.made, cap: s.cap, atoms: s.atoms })) };
  return { made: plan.made, o2, short };
}

// changes planet O₂ within O2_MIN…O2_MAX and counts it in the week's balance (kind: 'photo' | 'breath')
function addO2(d, kind) {
  if (!G.o2Week) G.o2Week = { photo: 0, breath: 0 };
  const before = G.o2;
  G.o2 = Math.round(clamp(G.o2 + d, O2_MIN, O2_MAX) * 1000) / 1000;
  G.o2Week[kind] = Math.round((G.o2Week[kind] + G.o2 - before) * 1000) / 1000;
}

// the creatures of the kingdom that breathe noticeably (tier O2_BREATH_TIERS and up): in armies and garrisons
function breathers() {
  let n = 0;
  const count = (army) => { for (const s of army) if (UNITS[s.u].tier >= O2_BREATH_TIERS) n += s.n; };
  for (const l of G.leaders) count(l.army);
  for (const c of G.colonies) count(c.garrison);
  return n;
}
// the O₂ the week's breathing will take (a positive number, % of the planet)
function breathingOfWeek() { return breathers() * O2_PER_BREATH; }

// the end of a week (startWeek calls it before the new week begins): breathing takes its oxygen; the week's balance
// moves to G.o2Last and a new one starts
function breatheWeek() {
  addO2(-breathingOfWeek(), 'breath');
  G.o2Last = G.o2Week || { photo: 0, breath: 0 };
  G.o2Week = { photo: 0, breath: 0 };
  return G.o2Last;
}

// eight directions from a vector (screen y down)
function dirWord(dx, dy) {
  const a = Math.atan2(-dy, dx), i = (Math.round(a / (Math.PI / 4)) + 8) % 8;
  return ['to the east', 'to the north-east', 'to the north', 'to the north-west', 'to the west', 'to the south-west', 'to the south', 'to the south-east'][i];
}

// the way out of a shortage of an atom for a colony: { why, params, go } — the nearest seen source of it not yet
// captured (session 11b: one a Leader's army can breathe at); for C with none, the next Colony Centre level; else the
// Exchange or exploring
function wayToAtom(atom, col) {
  col = col || G.colonies[0];
  let best = null, bd = Infinity;
  for (const o of G.objects) {
    if (o.t !== 'source' || o.owner === 'player' || !isSeen(o.x, o.y)) continue;
    if (o.atom !== atom && !(o.extra && o.extra[atom])) continue;
    // session 11b: in a chapter with two realms, only a source some Leader's army can breathe at (a fish army is never
    // sent to the forest's Plant Litter)
    if (realmsHard() && !G.leaders.some((l) => armyCount(l.army) && !notBreathing(l.army, o.x, o.y).length)) continue;
    const d = Math.max(Math.abs(o.x - col.x), Math.abs(o.y - col.y));
    if (d < bd) { bd = d; best = o; }
  }
  if (best) {
    return { why: 'Capture the {src}: {n} tile {dir}.|Capture the {src}: {n} tiles {dir}.', params: { src: best.kind, n: bd, dir: dirWord(best.x - col.x, best.y - col.y) },
      go: { kind: 'tile', x: best.x, y: best.y, id: best.id } };
  }
  if (atom === 'C' && col.capital && (col.b.centre || 1) < BUILDINGS.centre.levels.length) {
    return { why: 'Raise the Colony Centre: more C from the water.', params: {}, go: { kind: 'build', key: 'centre' } };
  }
  if (G.colonies.some((c) => c.b.exchange)) return { why: 'Trade for {atom} at the Metabolism Exchange.', params: { atom }, go: { kind: 'exchange' } };
  return { why: 'Explore the map to find a source of {atom}.', params: { atom }, go: null };
}
