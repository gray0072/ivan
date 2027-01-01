'use strict';

// Kingdoms of Life — a battle (spec/battle.md): the BATTLE_W × BATTLE_H hex field (sim/hex.js), the player's stacks on
// the left and the neutral's on the right (a big neutral stack split into groups), obstacles of the biome from the
// battle's seed, rounds with the turn order by Speed (on a tie the sides take turns), and on a stack's turn: move,
// attack (move and strike, the target strikes back once a round), shoot, wait, defend; the Leader's instinct once a
// round (sim/instincts.js); retreat. Neutrals — and the player's side in the auto battle — follow the rules of
// sim/battleai.js, so the auto battle and the quick battle are the same code: quickResolve() just runs it to the end.
//
// The battle is one JSON-able object B (G.battle while a real one goes on, so it saves and loads mid-battle) with its
// own seeded randomness (B.rng, sim/combat.js bRand); nothing in it reads G after the start, so the estimates
// (battleEstimate: a few quick battles on copies, the strength word on the map and the confirm card) and
// tools/battle-check.js run it without touching the game. endBattle() applies the result to G: the survivors, the
// experience, Marine Snow on the battle tile, Hydrogen peroxide's revive, the beaten neutral removed (a guarded object
// becomes free), or a beaten Leader back in the capital without an army.
// Emits (a real battle only; B.silent mutes the copies): battleStart, battleTurn {id}, battleMove {id, from, path, jump},
// battleHit {a, t, dmg, kills, before, kind, mult}, battleNote {id, what}, battleInstinct {id, by, target}, battleEnd {result}.

// ── building a battle ──

// split a neutral's group into up to NEUTRAL_GROUPS stacks on the field, as in HMM3 (session 9b): one, one more for
// every 2 × NEUTRAL_GROUP[tier] creatures and one more or not from the battle's seed; a group of two kinds
// shares the stacks; the Master of the Era and a small group (under half a NEUTRAL_GROUP) stay one stack
function neutralGroups(army, boss, B) {
  const out = [], kinds = army.filter((st) => st.n > 0).length, cap = Math.max(1, Math.floor(NEUTRAL_GROUPS / Math.max(1, kinds)));
  for (const st of army) {
    if (st.n <= 0) continue;
    const tier = UNITS[st.u].tier, extra = B ? bInt(B, 0, 1) : 0;
    const k = boss || st.n * 2 < NEUTRAL_GROUP[tier] ? 1 : clamp(1 + Math.floor(st.n / (2 * NEUTRAL_GROUP[tier])) + extra, 1, Math.min(cap, st.n));
    for (let i = 0; i < k; i++) out.push({ u: st.u, v: st.v || null, n: Math.floor(st.n / k) + (i < st.n % k ? 1 : 0), src: out.length });
  }
  return out.slice(0, ARMY_SLOTS);
}

// comfort (session 9b, a kid's HMM3 morale): the player's stacks are all of the Leader's kingdom (no joined strangers;
// a wild kin of the kingdom counts as its own, session 10f) → each stack that can live in the battle's biome has
// COMFORT_CHANCE after its action to act once more, once a round
function armyComfort(lead, army) {
  return !!(lead && lead.kingdom) && army.some((st) => st.n > 0) && army.every((st) => st.n <= 0 || UNITS[st.u].kingdom === lead.kingdom || UNITS[st.u].kin === lead.kingdom);
}

// a new battle object. o: { army, lead (sim/combat.js leaderBattle), enemy, x, y, biome, cond, food, seed, neutral,
// boss, silent, wall, shore } — wall (session 8a): the Shell Wall of the colony the player's side defends, + this
// Defence; shore (session 11d): the biome the player's side comes from when it is of the other realm (a battle "in the
// shallows": the field shows both, nobody has a realm penalty)
function makeBattle(o) {
  const B = {
    v: 1, rng: (o.seed >>> 0) || 1, seed: o.seed >>> 0, round: 0, turn: 0, x: o.x, y: o.y, biome: o.biome, cond: o.cond || [],
    food: !!o.food, lead: o.lead || null, leader: o.lead ? o.lead.id : null, neutral: o.neutral || null, boss: !!o.boss,
    stacks: [], obstacles: [], queue: [], waitQ: [], active: null, insRound: 0, insUsed: [], silt: 0, auto: false,
    over: null, learned: {}, silent: !!o.silent, wall: o.wall || 0, comfort: false
  };
  o.army.forEach((st, i) => { if (st.n > 0) B.stacks.push(battleStack(st, 'p', 'p' + i, B.lead, B.cond, i)); });
  if (B.wall) for (const s of B.stacks) if (s.side === 'p') s.def += B.wall;
  B.comfort = armyComfort(B.lead, o.army);
  if (B.comfort) for (const s of B.stacks) if (s.side === 'p' && !s.notol) s.comfort = true;
  neutralGroups(o.enemy, o.boss, B).forEach((st, i) => B.stacks.push(battleStack(st, 'n', 'n' + i, null, [], i)));
  // session 12c: pinene's resin slows the enemy's arthropods (sim/air.js)
  if (typeof resinSlow === 'function') resinSlow(B);
  // session 11d: a battle with a root fungus (`web`) checks the threads in every stack's Speed (sim/combat.js speedOf)
  if (B.stacks.some((s) => hasTrait(s, 'web'))) B.web = true;
  if (o.shore) B.shore = o.shore;
  // (session 16d: an army whose stacks fight Together starts side by side, so the rule works from the first round)
  for (const side of ['p', 'n']) {
    const list = B.stacks.filter((s) => s.side === side), together = list.some(hasTogether);
    const rows = (together ? DEPLOY_ROWS_TOGETHER : DEPLOY_ROWS)[Math.min(5, list.length)] || [];
    list.forEach((s, i) => { s.c = side === 'p' ? 0 : BATTLE_W - 1; s.r = rows[i]; });
  }
  placeObstacles(B);
  beginRound(B);
  nextTurn(B);
  return B;
}

// obstacles of the biome in the middle columns, never shutting one side off from the other
function placeObstacles(B) {
  const [lo, hi] = BATTLE_OBSTACLES[B.biome] || BATTLE_OBSTACLES.default;
  const want = bInt(B, lo, hi);
  for (let tries = 0; tries < 30; tries++) {
    const obs = [];
    while (obs.length < want) {
      const i = hexIdx(bInt(B, 2, BATTLE_W - 3), bInt(B, 0, BATTLE_H - 1));
      if (!obs.includes(i)) obs.push(i);
    }
    B.obstacles = obs;
    if (fieldOpen(B)) return;
  }
  B.obstacles = [];
}
// can every stack reach the other side's column around the obstacles
function fieldOpen(B) {
  const seen = new Set();
  const q = [];
  for (let r = 0; r < BATTLE_H; r++) { const i = hexIdx(0, r); if (!B.obstacles.includes(i)) { seen.add(i); q.push(i); } }
  while (q.length) {
    const { c, r } = hexOf(q.shift());
    for (const h of hexAround(c, r)) { const i = hexIdx(h.c, h.r); if (!seen.has(i) && !B.obstacles.includes(i)) { seen.add(i); q.push(i); } }
  }
  for (let r = 0; r < BATTLE_H; r++) if (!seen.has(hexIdx(BATTLE_W - 1, r))) return false;
  return true;
}

function bEmit(B, type, data) { if (!B.silent) GameEvents.emit(type, data); }

// ── the field ──

function isObstacle(B, c, r) { return B.obstacles.includes(hexIdx(c, r)); }
function hexFree(B, c, r) { return hexIn(c, r) && !isObstacle(B, c, r) && !stackAt(B, c, r); }

// where a stack can go this turn → { dist: [steps or −1 by hex index], prev, fly }; a jet swimmer jumps over stacks and
// obstacles (it lands on a free hex); session 12d: a flyer (`fly`, the griffinflies) flies over them the same way
function overFlies(s) { return hasTrait(s, 'jet') || hasTrait(s, 'fly'); }
function reachOf(B, s) {
  const N = BATTLE_W * BATTLE_H, dist = new Array(N).fill(-1), prev = new Array(N).fill(-1);
  const start = hexIdx(s.c, s.r), sp = speedOf(B, s), fly = overFlies(s);
  dist[start] = 0;
  const q = [start];
  while (q.length) {
    const i = q.shift(), d = dist[i];
    if (d >= sp) continue;
    const { c, r } = hexOf(i);
    for (const h of hexAround(c, r)) {
      const j = hexIdx(h.c, h.r);
      if (dist[j] >= 0) continue;
      if (!fly && !hexFree(B, h.c, h.r)) continue;
      dist[j] = d + 1; prev[j] = i; q.push(j);
    }
  }
  // a jet swimmer passes over taken hexes but cannot stop on them
  if (fly) for (let i = 0; i < N; i++) if (i !== start && dist[i] > 0) { const { c, r } = hexOf(i); if (!hexFree(B, c, r)) dist[i] = -1; }
  return { dist, prev, fly };
}
// the hexes from the stack to i (without its own), along the reach
function pathTo(reach, s, i) {
  if (reach.fly) return [i];
  const out = [];
  for (let k = i; k >= 0 && k !== hexIdx(s.c, s.r); k = reach.prev[k]) out.push(k);
  return out.reverse();
}
// can the stack stand on hex i this turn (its own hex counts)
function canStand(B, s, reach, i) {
  if (i === hexIdx(s.c, s.r)) return true;
  return reach.dist[i] > 0;
}
// the hexes next to target t the stack can strike it from this turn
function attackHexes(B, s, t, reach) {
  if (s.speed === 0) return hexDist(s, t) === 1 ? [hexIdx(s.c, s.r)] : [];
  return hexAround(t.c, t.r).map((h) => hexIdx(h.c, h.r)).filter((i) => canStand(B, s, reach, i));
}
// notes 2 · battle (the owner's note: "it stands next to the target and walks around it"): the hex the player's melee
// stack strikes target t from when t is tapped — where it stands when it is already next to t; else the hex next to t
// it reaches in the fewest steps (reach.dist: around obstacles and stacks for a walker, over them for a flyer), ties:
// the one nearest the stack in a straight line, then the one `near(i)` scores lowest (ui/battle.js: the tap's point).
// The arrows of the other sides stay for an explicit choice. The AI keeps its own choice (sim/battleai.js). → index or −1
function meleeFrom(B, s, t, reach, near) {
  const hexes = attackHexes(B, s, t, reach), own = hexIdx(s.c, s.r);
  if (!hexes.length) return -1;
  if (hexes.includes(own)) return own;
  const o = hexCentre(s.c, s.r);
  let best = -1, k0 = 0, k1 = 0, k2 = 0;
  for (const i of hexes) {
    const h = hexOf(i), p = hexCentre(h.c, h.r), a = reach.dist[i], b = Math.round(((p.x - o.x) ** 2 + (p.y - o.y) ** 2) * 1e6), c = near ? near(i) : 0;
    if (best < 0 || a < k0 || (a === k0 && (b < k1 || (b === k1 && c < k2)))) { best = i; k0 = a; k1 = b; k2 = c; }
  }
  return best;
}
// can stack s shoot now (a shooter with shots left; a camouflaged target cannot be shot in the first round)
// (session 16d: `echo`, the bats, hears a camouflaged enemy)
function canShoot(B, s, t) { return s.shots > 0 && t && t.n > 0 && t.side !== s.side && !(hasTrait(t, 'camouflage') && B.round === 1 && !hasTrait(s, 'echo')); }
function canLunge(B, s) { return hasTrait(s, 'lunge') && B.round % LUNGE_EVERY === 0; }

// ── rounds and turns ──

function beginRound(B) {
  B.round++;
  for (const s of B.stacks) if (s.n > 0) { s.retal = 1; s.acted = false; s.waited = false; s.cheered = false; }
  // session 13b: a Boom's −Attack is over after its rounds
  for (const s of B.stacks) if (s.boomTo && s.boomTo < B.round) s.boomTo = 0;
  // session 16d: Pack Hunt's −Defence and Alarm Call's +Attack +Speed last to the end of their round
  for (const s of B.stacks) { if (s.packTo && s.packTo < B.round) s.packTo = 0; if (s.alarmTo && s.alarmTo < B.round) s.alarmTo = 0; }
  // Division (Microworld): at the start of a round its small stacks bring back a share of those lost in this battle —
  // a trait of the creatures, so it works with a Leader, in a garrison and on the neutrals' side alike
  if (B.round > 1) {
    for (const s of B.stacks) {
      const tr8 = KINGDOMS[s.kingdom] && KINGDOMS[s.kingdom].trait;
      if (!tr8 || !tr8.regrow || s.n <= 0 || !tr8.regrowTiers.includes(s.tier)) continue;
      const back = Math.floor((s.n0 - s.n) * tr8.regrow);
      if (back > 0) { s.n += back; bEmit(B, 'battleNote', { id: s.id, what: 'division', n: back }); }
    }
  }
  B.queue = turnOrder(B);
  B.waitQ = [];
}

// the order of a round: by Speed, from highest; on a tie the player's side and the neutrals take turns
function turnOrder(B) {
  const list = B.stacks.filter((s) => s.n > 0);
  const k = {};
  const rank = new Map();
  for (const s of list) { const key = speedOf(B, s) + s.side; k[key] = (k[key] || 0); rank.set(s.id, k[key]++); }
  list.sort((a, b) => speedOf(B, b) - speedOf(B, a) || rank.get(a.id) - rank.get(b.id) || (a.side === 'p' ? -1 : 1) - (b.side === 'p' ? -1 : 1));
  return list.map((s) => s.id);
}
// the coming turns: the active stack, the rest of the round, the waiting ones, then the next round (for the order bar)
function upcoming(B, max = 8) {
  const out = [];
  const add = (id) => { const s = stackById(B, id); if (s && s.n > 0 && !out.includes(s) && out.length < max) out.push(s); };
  if (B.active) add(B.active);
  B.queue.forEach(add);
  B.waitQ.forEach(add);
  if (out.length < max) {
    const next = turnOrder(B);
    for (const id of next) { const s = stackById(B, id); if (out.length < max && s && !out.includes(s)) out.push(s); }
  }
  return out;
}

function sideAlive(B, side) { return B.stacks.some((s) => s.side === side && s.n > 0); }
function checkOver(B) {
  if (B.over) return true;
  if (!sideAlive(B, 'n')) B.over = { won: true };
  else if (!sideAlive(B, 'p')) B.over = { won: false };
  return !!B.over;
}

// session 12b, rooted stacks (spec/chapter3.md › 6.5): nobody can ever reach anybody — every stack left is rooted
// (Speed 0), has no shots, sends out nothing and has no enemy next to it. Checked at the start of a round: the battle
// ends as a standoff (both sides keep what is left; sim/battle.js endBattle), never by the round limit
function standoff(B) {
  const live = B.stacks.filter((s) => s.n > 0);
  for (const s of live) {
    if (s.speed > 0 || hasTrait(s, 'lunge') || (hasTrait(s, 'spawnBacteria') && B.round <= SPAWN_ROUNDS)) return false;
    if (s.shots > 0 && live.some((e) => e.side !== s.side)) return false;
    if (enemyNear(B, s)) return false;
  }
  return live.length > 0;
}
// the same before a battle, from the two armies: only rooted creatures without shots on both sides
function rootedOnly(army) {
  return army.some((st) => st.n > 0) && army.every((st) => st.n <= 0 ||
    (UNITS[st.u].speed === 0 && !UNITS[st.u].shots && !UNITS[st.u].traits.some((t) => t === 'spawnBacteria' || t === 'lunge')));
}

// the start of a stack's turn: Defend and Roll Up end, a cyst passes its turn, a starfish regrows, a Stentor grows
// back, a stromatolite sends out bacteria
function startTurn(B, s) {
  s.defend = 0; s.shield = 0;
  // (session 16d: Huddle ends at the stack's own turn, as Roll Up; a stack a Titanoboa holds (`squeeze`) passes this turn)
  if (s.huddle) s.huddle = 0;
  if (s.cyst) { s.cyst = false; s.acted = true; bEmit(B, 'battleNote', { id: s.id, what: 'cyst' }); return false; }
  if (s.held) { s.held = false; s.acted = true; B.learned.held = true; bEmit(B, 'battleNote', { id: s.id, what: 'held' }); return false; }
  if (hasTrait(s, 'regen10') && (s.hurt > 0 || s.n < s.n0)) {
    const back = healStack(s, Math.round(REGEN_SHARE * stackHealth0(s)));
    bEmit(B, 'battleNote', { id: s.id, what: 'regen', n: back });
  }
  // session 12b: Calamites (`regrow`) grows back the same share from its underground stems
  if ((hasTrait(s, 'shooterRegrow') || hasTrait(s, 'regrow')) && (s.hurt > 0 || s.n < s.n0)) {
    const back = healStack(s, Math.max(1, Math.round(REGROW_SHARE * (stackHealth0(s) - stackHealth(s)))));
    bEmit(B, 'battleNote', { id: s.id, what: 'regen', n: back });
  }
  if (hasTrait(s, 'spawnBacteria') && B.round <= SPAWN_ROUNDS) spawnBacteria(B, s);
  // session 16d, `filter` (the blue whale): in a sea with krill it filters food and gets back FILTER_SHARE of its Health
  if (hasTrait(s, 'filter') && FILTER_BIOMES.includes(B.biome) && (s.hurt > 0 || s.n < s.n0)) {
    const back = healStack(s, Math.max(1, Math.round(FILTER_SHARE * stackHealth0(s))));
    bEmit(B, 'battleNote', { id: s.id, what: 'filter', n: back });
  }
  // session 16d, `feed` (sea-ice algae, the start of the polar food chain): each own stack next to it gets back FEED_N
  // lost creatures (never more than it started with)
  if (hasTrait(s, 'feed')) {
    for (const h of hexAround(s.c, s.r)) {
      const o = stackAt(B, h.c, h.r);
      if (!o || o.side !== s.side || !(o.hurt > 0 || o.n < o.n0)) continue;
      const back = healStack(o, FEED_N * o.hp);
      bEmit(B, 'battleNote', { id: o.id, what: 'feed', n: back });
    }
  }
  // session 12b, `resinHeal` (Walchia): its resin heals the Flora stacks of its side next to it
  if (hasTrait(s, 'resinHeal')) {
    for (const h of hexAround(s.c, s.r)) {
      const o = stackAt(B, h.c, h.r);
      if (!o || o.side !== s.side || o.kingdom !== 'flora' || !(o.hurt > 0 || o.n < o.n0)) continue;
      const back = healStack(o, Math.max(1, Math.round(RESIN_SHARE * stackHealth0(o))));
      bEmit(B, 'battleNote', { id: o.id, what: 'resin', n: back });
    }
  }
  B.active = s.id; B.turn++;
  bEmit(B, 'battleTurn', { id: s.id });
  return true;
}

// a stromatolite's mat (or a Prototaxites: its unit's `spawn`, soil bacteria; session 11d) sends out SPAWN_PER bacteria for each of its creatures, in the first SPAWN_ROUNDS rounds: they
// join the stack it sent out before when that one still lives next to it, else they make a new stack on a free hex
// next to it, which acts from the next round. They fight for its side but stay in the water after the battle (no
// `src`: not part of the army, not counted in its losses)
function spawnBacteria(B, s) {
  const n = s.n * SPAWN_PER;
  let k = B.stacks.find((o) => o.spawnOf === s.id && o.n > 0 && hexDist(o, s) === 1);
  if (k) { k.n += n; k.n0 += n; } else {
    const h = hexAround(s.c, s.r).find((x) => hexFree(B, x.c, x.r));
    if (!h) return;
    const mine = s.side === 'p';
    k = battleStack({ u: UNITS[s.u].spawn || SPAWN_UNIT, v: null, n }, s.side, s.side + 's' + B.stacks.length, mine ? B.lead : null, mine ? B.cond : [], null);
    k.c = h.c; k.r = h.r; k.spawnOf = s.id; k.acted = true;
    B.stacks.push(k);
  }
  bEmit(B, 'battleNote', { id: k.id, what: 'spawn', n });
}

// the next stack to act (a new round when this one is over)
function nextTurn(B) {
  B.active = null;
  for (let guard = 0; guard < 400; guard++) {
    if (checkOver(B)) return;
    let id = B.queue.shift();
    if (id === undefined) id = B.waitQ.shift();
    if (id === undefined) {
      if (B.round >= BATTLE_MAX_ROUNDS) { B.over = { won: false, stall: true }; return; }
      beginRound(B);
      if (standoff(B)) { B.over = { won: false, standoff: true }; bEmit(B, 'battleNote', { id: null, what: 'standoff' }); return; }
      continue;
    }
    const s = stackById(B, id);
    if (!s || s.n <= 0 || s.acted) continue;
    if (startTurn(B, s)) return;
  }
  B.over = { won: false, stall: true };
}

// ── strikes ──

// one strike of a on t (kind: 'strike', 'strike2', 'retal', 'shot', 'lunge', 'pierce', 'sweep')
function strikeOnce(B, a, t, kind, opts = {}) {
  if (t.cyst) { bEmit(B, 'battleHit', { a: a.id, t: t.id, dmg: 0, kills: 0, before: t.n, kind, mult: [], immune: true }); return { dmg: 0, kills: 0 }; }
  // session 13b, Tail Drop: this strike hits only the tail the stack left behind
  if (t.tail && t.tail === B.round) {
    t.tail = 0; B.learned.tail = true;
    bEmit(B, 'battleHit', { a: a.id, t: t.id, dmg: 0, kills: 0, before: t.n, kind, mult: [], immune: true, tail: true });
    bEmit(B, 'battleNote', { id: t.id, what: 'tail' });
    return { dmg: 0, kills: 0 };
  }
  const r = rollDamage(B, a, t, opts), before = t.n;
  const kills = applyDamage(t, r.dmg);
  // session 16d: the Great Smilodon's ambush is its first strike only; a thick hide softens the first strike only
  if (hasTrait(a, 'ambush')) a.ambushed = true;
  if (r.mult.some((m) => m.k === 'hide')) t.hideUsed = true;
  for (const m of r.mult) if (m.k === 'ambush' || m.k === 'raid' || m.k === 'hide') B.learned[m.k] = true;
  for (const m of r.mult) { if (m.k === 'ph') B.learned.ph = m.why; else if (m.k === 'food') B.learned.food = true; else if (m.k === 'virus') B.learned.virus = true; else if (m.k === 'crush') B.learned.crush = true; }
  if (hasTrait(a, 'venom') && t.n > 0) t.attDown = Math.max(t.attDown, ADAPTATIONS.venom.attDown);
  bEmit(B, 'battleHit', { a: a.id, t: t.id, dmg: r.dmg, kills, before, kind, mult: r.mult });
  if (before > 0 && t.n === 0 && hasTrait(t, 'fallingTrunk')) trunkFalls(B, t, a);
  // spines: a melee attacker takes back a share of the damage it dealt
  if (!opts.shot && !opts.lunge && !opts.flat && hasTrait(t, 'spines') && a.n > 0 && r.dmg > 0) {
    const back = Math.max(1, Math.round(r.dmg * ADAPTATIONS.spines.reflect)), b2 = a.n;
    const k2 = applyDamage(a, back);
    bEmit(B, 'battleHit', { a: t.id, t: a.id, dmg: back, kills: k2, before: b2, kind: 'spines', mult: [] });
    if (a.n === 0 && hasTrait(a, 'fallingTrunk')) trunkFalls(B, a, t);
  }
  return { dmg: r.dmg, kills };
}

// session 12b, `fallingTrunk` (the scale trees): when the last tree of a stack falls, its trunk hits TRUNK_HEXES hexes
// in a row — towards the stack that felled it when that one stands next to it, else forward (towards the other side) —
// each enemy stack there for TRUNK_HP_MULT × one tree's Health, a flat blow (no Attack, no Defence; it can fell
// another tree, whose trunk falls in turn: each stack dies once, so the chain ends)
function trunkFalls(B, t, by) {
  const d = by && by.n !== undefined && hexDist(t, by) === 1 ? hexDirTo(t, by) : (t.side === 'p' ? 0 : 3);
  const hit = [];
  let h = { c: t.c, r: t.r };
  for (let k = 0; k < TRUNK_HEXES; k++) {
    h = hexStep(h.c, h.r, d);
    if (!h) break;
    const e = stackAt(B, h.c, h.r);
    if (e && e.side !== t.side) hit.push(e);
  }
  B.learned.trunk = true;
  bEmit(B, 'battleNote', { id: t.id, what: 'trunk', n: hit.length, dir: d });
  const trunk = { id: t.id, side: t.side, body: 'neutral', traits: [], link: null, att: 0, attDown: 0, n: 1 };
  for (const e of hit) if (e.n > 0) strikeOnce(B, trunk, e, 'trunk', { flat: UNITS[t.u].hp * TRUNK_HP_MULT });
}

// a melee attack: the strike (and the second target of a piercing or sweeping creature), the retaliation once a
// round, the second strike of a double striker
function melee(B, a, t) {
  const d = hexDirTo(a, t);
  strikeOnce(B, a, t, 'strike');
  if (hasTrait(a, 'pierce') && d >= 0) {
    const h = hexStep(t.c, t.r, d), b = h && stackAt(B, h.c, h.r);
    if (b && b.side !== a.side) strikeOnce(B, a, b, 'pierce');
  }
  if (hasTrait(a, 'sweep')) {
    const b = hexAround(a.c, a.r).map((h) => stackAt(B, h.c, h.r)).find((o) => o && o !== t && o.side !== a.side);
    if (b) strikeOnce(B, a, b, 'sweep');
  }
  if (a.n > 0 && canRetaliate(a, t)) { t.retal--; strikeOnce(B, t, a, 'retal'); }
  if (hasTrait(a, 'doubleStrike') && a.n > 0 && t.n > 0) strikeOnce(B, a, t, 'strike2');
  // session 16d, `squeeze` (Titanoboa): the stack it coils round passes its next turn (never the Master of the Era)
  if (hasTrait(a, 'squeeze') && a.n > 0 && t.n > 0 && !UNITS[t.u].boss) { t.held = true; bEmit(B, 'battleNote', { id: t.id, what: 'squeeze' }); }
}

// ── actions ──

function bRefuse(why, params) { return { ok: false, why, params: params || {} }; }

// the active stack does an action → { ok } or a refusal. a: { t: 'move', to } | { t: 'attack', target, from } |
// { t: 'shoot', target } | { t: 'lunge', target } | { t: 'wait' } | { t: 'defend' } | { t: 'retreat' } |
// { t: 'instinct', id, target, to } (an instinct does not end the turn)
function bAct(B, a) {
  if (B.over) return bRefuse('The battle is over.');
  if (a.t === 'retreat') { B.over = { won: false, retreat: true }; B.active = null; return { ok: true }; }
  const s = stackById(B, B.active);
  if (!s) return bRefuse('No stack is acting now.');
  if (a.t === 'instinct') return useInstinct(B, a.id, a.target, a.to);
  if (a.t === 'move') {
    const reach = reachOf(B, s);
    if (!(reach.dist[a.to] > 0)) return bRefuse('It cannot swim there this turn.');
    const path = pathTo(reach, s, a.to), h = hexOf(a.to), from = hexIdx(s.c, s.r);
    s.c = h.c; s.r = h.r; s.moved = true;
    bEmit(B, 'battleMove', { id: s.id, from, path, jump: reach.fly });
  } else if (a.t === 'attack') {
    const t = stackById(B, a.target);
    if (!t || t.n <= 0 || t.side === s.side) return bRefuse('Pick an enemy stack.');
    const reach = reachOf(B, s), from = a.from === undefined ? hexIdx(s.c, s.r) : a.from;
    if (!attackHexes(B, s, t, reach).includes(from)) return bRefuse('It cannot reach that enemy this turn.');
    if (from !== hexIdx(s.c, s.r)) {
      const path = pathTo(reach, s, from), h = hexOf(from), at = hexIdx(s.c, s.r);
      s.c = h.c; s.r = h.r; s.moved = true;
      bEmit(B, 'battleMove', { id: s.id, from: at, path, jump: reach.fly });
    }
    melee(B, s, t);
  } else if (a.t === 'shoot') {
    const t = stackById(B, a.target);
    if (!canShoot(B, s, t)) return bRefuse(s.shots > 0 ? 'It cannot shoot that target.' : 'No shots left.');
    s.shots--;
    strikeOnce(B, s, t, 'shot', { shot: true });
  } else if (a.t === 'lunge') {
    const t = stackById(B, a.target);
    if (!canLunge(B, s) || !t || t.n <= 0 || t.side === s.side) return bRefuse('It cannot lunge now.');
    strikeOnce(B, s, t, 'lunge', { lunge: true });
  } else if (a.t === 'wait') {
    if (s.waited) return bRefuse('It has waited already this round.');
    s.waited = true;
    B.waitQ.push(s.id);
    bEmit(B, 'battleNote', { id: s.id, what: 'wait' });
    nextTurn(B);
    return { ok: true };
  } else if (a.t === 'defend') {
    s.defend = hasTrait(s, 'rollUp') ? ROLLUP_DEFEND_PCT : DEFEND_PCT;
    bEmit(B, 'battleNote', { id: s.id, what: 'defend', n: s.defend });
  } else return bRefuse('Unknown action.');
  // the turn is over (Shoal: a stack may act once more; comfort: a chance of one more action after a move, a strike or
  // a shot, once a round); session 13b: Bask ends with the turn
  s.acted = true;
  if (s.bask) s.bask = 0;
  if (s.again && s.n > 0) { s.again = false; s.acted = false; B.queue.unshift(s.id); }
  else if (s.comfort && !s.cheered && s.n > 0 && a.t !== 'defend' && !checkOver(B) && bRand(B) < COMFORT_CHANCE) {
    s.cheered = true; s.acted = false; B.queue.unshift(s.id);
    bEmit(B, 'battleNote', { id: s.id, what: 'comfort' });
  }
  nextTurn(B);
  return { ok: true };
}

// the AI's action for the active stack (the neutrals, and the player's side in the auto battle)
function bAuto(B) { const s = stackById(B, B.active); return s ? bAct(B, chooseAction(B, s)) : bRefuse('No stack is acting now.'); }
// runs a battle object to its end with the AI on both sides
function bRun(B) {
  for (let i = 0; i < 2000 && !B.over; i++) { const r = bAuto(B); if (!r.ok) { B.over = { won: false, stall: true }; break; } }
  return B.over;
}

// ── a battle of the game (G.battle) ──

// can the Leader fight this neutral now → { ok } or a refusal with the way out
function canFight(leader, neutral) {
  if (G.battle) return { ok: false, why: 'A battle is going on.' };
  if (!neutral || !G.neutrals.includes(neutral)) return { ok: false, why: 'Nobody to fight here.' };
  if (!leader.army.some((s) => s.n > 0)) return { ok: false, why: 'Your Leader has no army: hire creatures in the capital.', go: { kind: 'colony', id: 'capital' } };
  if (Math.max(Math.abs(leader.x - neutral.x), Math.abs(leader.y - neutral.y)) > 1) return { ok: false, why: 'Go next to it first.', go: { kind: 'tile', x: neutral.x, y: neutral.y } };
  // session 12b: rooted trees against rooted guards would only stand and look at each other
  if (rootedOnly(leader.army) && rootedOnly(neutral.army)) {
    return { ok: false, why: 'Nobody could reach anybody: your trees are rooted, and so are they. Bring creatures that move or shoot from the capital.', go: { kind: 'colony', id: 'capital' }, rooted: true };
  }
  return { ok: true };
}

function battleOpts(leader, neutral, seed, silent) {
  const shore = shoreOf(leader, neutral);
  return {
    army: deepCopy(leader.army), lead: leaderBattle(leader), enemy: deepCopy(neutral.army), x: neutral.x, y: neutral.y,
    biome: biomeAt(neutral.x, neutral.y), cond: (shore ? condAt(leader.x, leader.y) : condAt(neutral.x, neutral.y)) || [], food: weekOf(G.day) >= FOOD_CHAIN_WEEK,
    seed, neutral: neutral.id, boss: neutral.boss, silent, wall: wallOf(leader, neutral), shore
  };
}
// session 11d, battles between realms (spec/chapter2.md › 8.3): a Leader that attacks from a tile of the other realm
// (a water army from the river on a land guard, a land army from the bank on a swamp guard) fights "in the shallows":
// the field shows both biomes, the soft conditions are those of the attacker's own tile, and nobody has a realm
// penalty (sim/combat.js battleStack leaves the realms out) → the attacker's biome, or null (one realm, or chapter 1)
function shoreOf(leader, neutral) {
  if (!realmsHard()) return null;
  const a = tileRealm(leader.x, leader.y), b = tileRealm(neutral.x, neutral.y);
  return a.join() !== b.join() ? biomeAt(leader.x, leader.y) : null;
}
// the Shell Wall's Defence when a hunter attacks a Leader standing in a settlement that has one (session 8a), else 0
function wallOf(leader, neutral) {
  const col = neutral && neutral.hunter ? colonyAt(leader.x, leader.y) : null;
  return col && col.b.wall ? WALL_DEF : 0;
}

function startBattle(leader, neutral) {
  const can = canFight(leader, neutral);
  if (!can.ok) return can;
  G.battle = makeBattle(battleOpts(leader, neutral, Rng.int(1, 0x7ffffffe), true));
  if (G.hunterAttack && G.hunterAttack.n === neutral.id) G.hunterAttack = null;
  G.battle.silent = false;
  G.stats.battles = (G.stats.battles || 0) + 1;
  GameEvents.emit('battleStart', { battle: G.battle });
  bEmit(G.battle, 'battleTurn', { id: G.battle.active });
  return { ok: true, battle: G.battle };
}

// an action in the battle of the game; when it ends the battle, its result is applied (r.result)
function act(action) {
  const B = G.battle;
  if (!B) return bRefuse('No battle is going on.');
  const r = bAct(B, action);
  if (r.ok && B.over) r.result = endBattle();
  return r;
}
// the AI plays the active stack (a neutral's turn, or the player's in the auto battle)
function autoTurn() {
  const B = G.battle;
  if (!B) return bRefuse('No battle is going on.');
  const s = stackById(B, B.active);
  return act(chooseAction(B, s));
}
// the quick battle: the rest of the battle by the auto battle's rules, at once → the result
function quickResolve() {
  const B = G.battle;
  if (!B) return null;
  B.silent = true;
  bRun(B);
  B.silent = false;
  return endBattle();
}

// the result of the battle applied to the game → { won, retreat, leader, unit, losses: { p, n }, exp, level, snow,
// revived, learned, rounds }; G.battle is cleared
function endBattle() {
  const B = G.battle;
  if (!B || !B.over) return null;
  const leader = G.leaders.find((l) => l.id === B.leader), neutral = G.neutrals.find((n) => n.id === B.neutral);
  const won = !!B.over.won, standoffEnd = !!B.over.standoff;
  const lost = (side) => {
    const out = {};
    for (const s of B.stacks) if (s.side === side && s.n0 > s.n && !s.spawnOf) out[s.u] = (out[s.u] || 0) + s.n0 - s.n;
    return Object.keys(out).map((u) => ({ u, n: out[u] }));
  };
  const res = { won, retreat: !!B.over.retreat, stall: !!B.over.stall, standoff: standoffEnd, leader: B.leader, neutral: B.neutral,
    unit: (neutral && neutral.army[0] && neutral.army[0].u) || (B.stacks.find((s) => s.side === 'n') || {}).u,
    losses: { p: lost('p'), n: lost('n') }, exp: 0, level: 0, snow: null, revived: 0, learned: Object.assign({}, B.learned),
    rounds: B.round, instincts: B.insUsed.slice(), boss: B.boss, x: B.x, y: B.y };
  if (leader) {
    const before = leader.level;
    if (won || standoffEnd) {
      // survivors keep their stacks; Hydrogen peroxide brings back a share of the dead (session 12b: a standoff keeps
      // the survivors where they stand, with no experience and no revive)
      const revive = B.lead && won ? B.lead.revive || 0 : 0;
      leader.army = leader.army.map((st, i) => {
        const b = B.stacks.find((s) => s.side === 'p' && s.src === i);
        if (!b) return st;
        const back = revive ? Math.round((b.n0 - b.n) * revive) : 0;
        res.revived += back;
        // (session 16c: a hungry stack stays hungry until a night it eats, sim/climate.js)
        const ns = makeStack(st.u, b.n + back, st.v);
        if (st.hungry) ns.hungry = true;
        return ns;
      }).filter((st) => st.n > 0);
      res.exp = won ? Math.round(B.stacks.filter((s) => s.side === 'n').reduce((a, s) => a + s.n0 * s.hp, 0) / EXP_DIV) : 0;
      if (res.exp) gainExp(leader, res.exp);
      res.level = leader.level - before;
    } else {
      // defeat or retreat: the Leader returns to the capital without an army; level, skills and molecules stay
      leader.army = [];
      const cap = capital();
      leader.x = cap.x; leader.y = cap.y; leader.plan = null;
    }
  }
  if (neutral) {
    if (won) {
      G.neutrals.splice(G.neutrals.indexOf(neutral), 1);
      // session 12e: the Master of the Era beaten gives its chapter's blueprint (sim/chapter.js bossReward: cysteine in chapter 3)
      if (neutral.boss && typeof bossReward === 'function') res.mol = bossReward();
      // Marine Snow: a share of the C and N of the dead's protein (protein = 2 C + 1 N) sinks on the battle tile;
      // decomposers (bacteria) of the army that live break more of it down (× DECOMPOSER_SNOW_MULT)
      const protein = B.stacks.reduce((a, s) => a + (s.n0 - s.n) * UNITS[s.u].cost.protein, 0);
      const from = PROCESSES.proteinSynthesis ? PROCESSES.proteinSynthesis.from : { C: 2, N: 1 };
      res.decomposers = B.stacks.some((s) => s.side === 'p' && s.n > 0 && hasTrait(s, 'decomposer'));
      const share = SNOW_SHARE * (res.decomposers ? DECOMPOSER_SNOW_MULT : 1);
      const snow = { C: Math.round(share * protein * (from.C || 0)), N: Math.round(share * protein * (from.N || 0)) };
      if (snow.C + snow.N > 0) {
        // session 11c: on a land tile the remains become Humus (the same share), in the sea Marine Snow
        const here = objectAt(B.x, B.y), kind = (condAt(B.x, B.y) || []).includes('land') ? 'humus' : 'snow';
        if (here && here.t === kind) { here.C += snow.C; here.N += snow.N; } else if (!here) G.objects.push({ id: (kind === 'humus' ? 'humB' : 'snowB') + G.stats.battles, t: kind, C: snow.C, N: snow.N, x: B.x, y: B.y });
        res.snow = snow;
        if (kind === 'humus') res.humus = true;
      }
    } else {
      // the neutral stays with its survivors
      const left = {};
      for (const s of B.stacks) if (s.side === 'n' && s.n > 0) left[s.u + '|' + (s.v || '')] = (left[s.u + '|' + (s.v || '')] || 0) + s.n;
      neutral.army = Object.keys(left).map((k) => { const [u, v] = k.split('|'); return makeStack(u, left[k], v || null); });
    }
  }
  // the atlas cards the battle opened (spec/learning.md, sim/atlas.js)
  if (typeof atlasOpen === 'function') {
    if (B.learned.ph) atlasOpen('acidsBases');
    if (B.learned.virus) atlasOpen('virus');
    if (res.decomposers && res.snow) atlasOpen('decomposers');
    if (B.learned.food) atlasOpen('foodChains');
    if (B.insUsed.length) atlasOpen('respiration');
  }
  if (!standoffEnd) G.stats[won ? 'won' : 'lost'] = (G.stats[won ? 'won' : 'lost'] || 0) + 1;
  G.battle = null;
  G.lastBattle = res;
  GameEvents.emit('battleEnd', { result: res, won, losses: res.losses });
  return res;
}

// ── estimates: the strength word over a neutral, the confirm card, fleeing ──

const estCache = new Map();
// a few quick battles on copies → { runs, wins, ratio, lossN, count, enemyLeft } — ratio is the neutral's strength
// against the army as a power ratio (Lanchester's square law from what was left: a win with nothing lost → 0, an
// even fight → 1, a loss that hardly hurt the neutral → 10), so STRENGTH_WORDS and FLEE_RATIO read it as before
function battleEstimate(leader, neutral) {
  const key = JSON.stringify([leader.army, leader.att, leader.def, leader.ins, leader.mol, leader.skills, neutral.id, neutral.army,
    neutral.x, neutral.y, weekOf(G.day) >= FOOD_CHAIN_WEEK, G.after, wallOf(leader, neutral), shoreOf(leader, neutral)]);
  if (estCache.has(key)) return estCache.get(key);
  const power = (B, side, start) => B.stacks.filter((s) => s.side === side).reduce((a, s) => a + (start ? s.n0 * s.hp : stackHealth(s)) / s.hp * unitPower(s.u), 0);
  let wins = 0, logSum = 0, lossN = 0, enemyLeft = 0;
  const runs = ESTIMATE_RUNS;
  for (let k = 0; k < runs; k++) {
    const B = makeBattle(battleOpts(leader, neutral, (hashString(neutral.id) + 7919 * (k + 1)) >>> 0, true));
    const p0 = power(B, 'p', true), n0 = power(B, 'n', true);
    bRun(B);
    const mine = p0 ? power(B, 'p') / p0 : 0, theirs = n0 ? power(B, 'n') / n0 : 0;
    let ratio;
    if (B.over.won) { wins++; ratio = Math.sqrt(Math.max(0, 1 - mine * mine)); } else ratio = 1 / Math.sqrt(Math.max(0.01, 1 - theirs * theirs));
    logSum += Math.log(Math.max(0.01, ratio));
    lossN += B.stacks.filter((s) => s.side === 'p').reduce((a, s) => a + s.n0 - s.n, 0);
    enemyLeft += B.stacks.filter((s) => s.side === 'n').reduce((a, s) => a + s.n, 0);
  }
  const out = { runs, wins, ratio: Math.exp(logSum / runs), lossN: Math.round(lossN / runs), count: armyCount(leader.army), enemyLeft: Math.round(enemyLeft / runs) };
  if (estCache.size > 300) estCache.clear();
  estCache.set(key, out);
  return out;
}

// a weak neutral steps out of the way of a much stronger army (spec/adventure.md › Neutrals; never the first battle
// of a game, the Master of the Era or a creature that cannot move)
function fleesFrom(neutral, leader) {
  if (neutral.boss || neutral.army.some((s) => UNITS[s.u].speed === 0)) return false;
  if (FIRST_BATTLE_NO_FLEE && !(G.stats.battles > 0)) return false;
  const e = battleEstimate(leader, neutral);
  return e.wins === e.runs && e.ratio <= 1 / FLEE_RATIO;
}
// the neutral swims away: it is gone, and what it guarded is free
function letFlee(neutral) {
  const i = G.neutrals.indexOf(neutral);
  if (i < 0) return false;
  G.neutrals.splice(i, 1);
  GameEvents.emit('fled', { neutral });
  return true;
}

// ── neutrals that offer to join (session 8a, as in HMM3; spec/adventure.md › Neutrals) ──
// A neutral much weaker than the army (a sure win, and its strength at most 1 / JOIN_RATIO of the army's: the map's
// "very weak") offers to join it, for Sugar (JOIN_PRICE × its creatures' Protein + Sugar: food for the way). Never in
// the first battle of a game, never a hunter (it hunts), the Master of the Era, a creature that cannot move, nor a
// virus (`noJoin`: on its own it is not alive). The player chooses: join, fight (the experience) or let them go (they
// swim away, as a neutral weaker by FLEE_RATIO does by itself).
// → { sugar, n, stacks } or null
function joinOffer(neutral, leader) {
  if (!neutral || neutral.hunter || neutral.boss || neutral.army.some((s) => UNITS[s.u].noJoin || UNITS[s.u].speed === 0)) return null;
  if (FIRST_BATTLE_NO_FLEE && !(G.stats.battles > 0)) return null;
  // session 11b: creatures that cannot breathe on the Leader's tile, or would mix the army's realms, do not follow it
  if (realmsHard() && (notBreathing(neutral.army, leader.x, leader.y).length || !armyRealms(leader.army.concat(neutral.army)).length)) return null;
  const e = battleEstimate(leader, neutral);
  if (e.wins !== e.runs || e.ratio > 1 / JOIN_RATIO) return null;
  // (session 14c: sucrose's "Nectar" — the Leader carries it: they join for `joinMult` × the Sugar, HMM3's Diplomacy)
  const jm = leaderBonus(leader, 'joinMult') || 1;
  const sugar = Math.ceil(JOIN_PRICE * jm * neutral.army.reduce((a, s) => a + s.n * (UNITS[s.u].cost.protein + UNITS[s.u].cost.sugar), 0) - 1e-9);
  return jm !== 1 ? { sugar, n: armyCount(neutral.army), stacks: neutral.army.map((s) => makeStack(s.u, s.n, s.v || null)), nectar: true }
    : { sugar, n: armyCount(neutral.army), stacks: neutral.army.map((s) => makeStack(s.u, s.n, s.v || null)) };
}
// can they join now → { ok, cost, offer } or a refusal: no offer, no free slot (the Leader card to merge stacks),
// Sugar short (the way to Sugar)
function canJoin(neutral, leader) {
  const o = joinOffer(neutral, leader);
  if (!o) return { ok: false, why: 'They do not want to join: only a much stronger army is followed.' };
  if (Math.max(Math.abs(leader.x - neutral.x), Math.abs(leader.y - neutral.y)) > 1) return { ok: false, why: 'Go next to it first.', go: { kind: 'tile', x: neutral.x, y: neutral.y } };
  const army = deepCopy(leader.army);
  if (!o.stacks.every((s) => addStack(army, deepCopy(s)))) {
    // session 15b (owner's note 18): a group of two kinds needs two free slots — the old line said "no free slot" to an
    // army with one; now it counts the slots the group needs and those free (a stack of the same kind merges)
    const need = joinSlots(leader.army, o.stacks), free = ARMY_SLOTS - leader.army.length;
    if (need > 1) return { ok: false, why: 'They are {k} kinds and need {k} free slots: your army has {f}. Merge two stacks of the same kind or dismiss one.', params: { k: need, f: free }, go: { kind: 'leader', id: leader.id }, full: true, need, free };
    return { ok: false, why: 'No free slot in the army for {unit}: merge two stacks of the same kind first.', params: { unit: o.stacks[0].u }, go: { kind: 'leader', id: leader.id }, full: true, need, free };
  }
  const cost = { sugar: o.sugar }, missing = shortOf(cost);
  if (missing) return { ok: false, why: 'Needs {cost}: short of {missing}.', params: { cost, missing }, missing, go: sugarWay(capital(), 'join') };
  return { ok: true, cost, offer: o };
}
// the free slots a group needs in an army: one for each of its kinds that does not merge with a stack there (session 15b)
function joinSlots(army, stacks) {
  const kinds = [];
  for (const s of stacks) if (!army.some((a) => a.u === s.u && (a.v || null) === (s.v || null)) && !kinds.some((k) => k.u === s.u && (k.v || null) === (s.v || null))) kinds.push(s);
  return kinds.length;
}
// they join: the Sugar is paid, the stacks go into the army (merged with the same kind), the neutral is gone and what it
// guarded is free; emits `joined`
function joinArmy(neutral, leader) {
  const r = canJoin(neutral, leader);
  if (!r.ok) return r;
  pay(r.cost);
  for (const s of r.offer.stacks) addStack(leader.army, s);
  G.neutrals.splice(G.neutrals.indexOf(neutral), 1);
  G.stats.joined = (G.stats.joined || 0) + r.offer.n;
  GameEvents.emit('joined', { neutral, leader, n: r.offer.n, unit: r.offer.stacks[0].u, cost: r.cost });
  return { ok: true, n: r.offer.n, unit: r.offer.stacks[0].u, cost: r.cost };
}
