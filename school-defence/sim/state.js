'use strict';

// School Defence — the shared state of a day, S (spec/contracts.md › The state of a day), and the small helpers every
// file of sim/ uses. startDay() makes S, simStep() in sim/day.js moves it. No DOM, no drawing, no sound, no tr().

let S = null;

// a refusal of the rules: `why` is an English text with {params}; the UI shows tr(why, params)
function refuse(why, params) { return { ok: false, why, params: params || {} }; }

// Makes the state of a day.
//   opts: { difficulty, progress, loadout, seed, hpFactor }   hpFactor is for the tools: how far a day is from its edge
function startDay(day, opts) {
  const o = opts || {};
  const def = DAYS[day], difficulty = DIFFICULTY[o.difficulty] ? o.difficulty : 'easy', diff = DIFFICULTY[difficulty];
  const p = o.progress || Progress.empty();
  const rng = makeRng(((o.seed === undefined ? 1 : o.seed) * 7919 + day * 104729) >>> 0);
  S = {
    day, difficulty, def, diff,
    time: 0, phase: 'ready', wave: 0, waves: def.waves.length, breakLeft: diff.firstWave, incoming: [],
    parts: 0, lives: 0, livesMax: 0,
    lanes: def.lanes.slice(), blocked: {},
    weather: { rain: !!def.weather.rain, night: !!def.weather.night },
    loadout: Progress.loadout(p, day, o.loadout),
    posts: [], zombies: [], shots: [], zones: [], barricades: [], teachers: {},
    hero: { reload: 0, shots: 0 },
    boss: null, belt: null, lanterns: null,
    supplies: (def.supplies || []).map((box) => ({ after: box.after, parts: Math.round(box.parts * diff.parts) })),
    lamps: (def.lamps || []).map(([lane, col]) => ({ lane, col })), curing: false, dawnAt: 0, hasteUntil: 0, hasteBy: 1,
    stats: {
      through: [0, 0, 0, 0, 0], knocked: 0, stones: 0, partsEarned: 0,
      soaked: 0, slipped: 0, stumbles: 0, repairs: 0, builds: 0, balloonsPopped: 0, hats: 0, cured: 0, usedTeachers: {}, longestStand: 0
    },
    cheated: false, rng, result: null,
    // the sim's own (not for the UI)
    up: Object.assign({}, p.upgrades), firstWin: !Progress.best(p, day), tough: diff.hp * (def.tough || 1) * (def[difficulty] || 1) * (o.hpFactor || 1),
    crowdMax: day <= CROWD_EARLY_DAYS ? CROWD_MAX_EARLY : CROWD_MAX, nextId: 1, queue: [], nextQueue: null, countCarry: 0, laneBag: [], pack: (def.pack && def.pack[difficulty]) || diff.pack, packLane: 0, packLeft: 0, cleared: 0, mopLeft: 0, beltT: BELT_PERIOD, beltBag: [], shouters: [], puddles: []
  };
  for (const [lane, col, what] of def.blocked) { S.blocked[lane + ',' + col] = what; if (what === 'puddle') S.puddles[lane * COLS + col] = true; }
  S.parts = Math.round(def.parts * diff.parts) + upgradeSum('parts');
  S.lives = S.livesMax = diff.lives + upgradeSum('lives');
  S.mopLeft = upgradeValue('mop', 0);
  const hp = upgradeValue('barricade', BARRICADE_HP);
  for (let lane = 0; lane < LANES; lane++) S.barricades.push({ lane, hp, hpMax: hp, broken: false });
  for (const id of S.loadout.teachers) S.teachers[id] = { cd: 0, cdMax: teacherStats(id).cd };
  for (const [kind, lane, col, level] of def.prebuilt || []) placePost(kind, lane, col, level || 1, 0);
  if (def.special === 'delivery') { S.belt = []; while (S.belt.length < BELT_START) S.belt.push(nextBox()); }
  if (def.special === 'blackout') S.lanterns = def.lanterns || 0;
  S.nextQueue = planWave(1);
  GameEvents.emit('dayStart', {});
  return S;
}

// ── numbers of the bought upgrades ──

// The value of a field over all upgrades bought: the last one on the board that has it wins ("needs" chains grow).
function upgradeValue(field, base) {
  let v = base;
  for (const id of UPGRADE_IDS) if (S.up[id] && UPGRADES[id][field] !== undefined) v = UPGRADES[id][field];
  return v;
}
function upgradeSum(field) {
  let v = 0;
  for (const id of UPGRADE_IDS) if (S.up[id] && UPGRADES[id][field] !== undefined) v += UPGRADES[id][field];
  return v;
}

// ── zombies on the field ──

function zombieOut(z) { return z.gone || z.act === 'ko' || z.act === 'cured'; }
// a wide one (the School Bus) stands in its lane and the next
function inLane(z, lane) { return z.lane === lane || (!!z.flags.wide && z.lane + 1 === lane); }
function laneGap(z, lane) { return z.flags.wide ? Math.min(Math.abs(z.lane - lane), Math.abs(z.lane + 1 - lane)) : Math.abs(z.lane - lane); }
// in a round area: a lane counts as AREA_LANE cells
function inArea(z, lane, x, r) {
  const dl = laneGap(z, lane) * AREA_LANE, dx = z.x - x;
  return dx * dx + dl * dl <= r * r + 1e-9;
}
// posts can aim at it: on the field and in the light
function canAim(z) { return !zombieOut(z) && z.x <= TARGET_X && (!S.weather.night || (z.lit === undefined ? isLit(z.lane, z.x) > 0 : z.lit)); }
// high in the air: straight shots and floors miss it
function isFlying(z) { return z.y > 0.5; }
// it flies on purpose (a balloon, the cannon): what falls from above misses it too, only a zap, a drone or a stone finds it
function isAloft(z) { return !!z.flags.balloon || z.act === 'fly'; }

// the zombie nearest to a place in a lane (spec/contracts.md: for tests, the UI uses View.zombieAtPx)
function zombieAt(lane, x, radius) {
  let best = null;
  for (const z of S.zombies) {
    if (zombieOut(z) || !inLane(z, lane)) continue;
    const d = Math.abs(z.x - x);
    if (d <= radius && (!best || d < Math.abs(best.x - x))) best = z;
  }
  return best;
}
function zombieById(id) { return S.zombies.find((z) => z.id === id) || null; }

// ── parts and zones ──

function earnParts(n, lane, x) {
  if (n <= 0) return;
  S.parts += n;
  S.stats.partsEarned += n;
  GameEvents.emit('parts', { n, lane, x });
}
function addZone(kind, lane, x, r, last) {
  const zone = { id: S.nextId++, kind, lane, x, r, at: S.time, until: S.time + last };
  S.zones.push(zone);
  return zone;
}
