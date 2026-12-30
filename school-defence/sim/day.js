'use strict';

// School Defence — the course of a day: waves, breaks, the belt, winning and losing, the cheats (SPEC › A day).

// ── a step ──

function simStep(dt) {
  if (!S || S.result) return;
  S.time += dt;
  stepTeachers(dt);
  stepHero(dt);
  stepWaves(dt);
  if (S.phase !== 'ready') {
    stepBelt(dt);
    lightZombies();
    if (!S.curing) stepPosts(dt); // from dawn on the pupils only watch
    stepShots(dt);
    stepZombies(dt);
    S.zones = S.zones.filter((zone) => zone.until > S.time);
    payWaves();
    if (S.lives <= 0) endDay(false);
    else if (S.wave >= S.waves && !S.queue.length && S.zombies.every(zombieOut) && S.cleared >= S.waves) endDay(true);
  }
  S.incoming = S.result ? [] : comingSoon();
}

// ── waves ──

// The zombies of a wave as a list { kind, lane, at }, at: s from its start, with the difficulty's count. What is left of
// a share is carried to the next group, so the sum is right; a boss and a lone zombie of a new kind always come.
function planWave(n) { return S.def.waves[n - 1] ? planGroups(S.def.waves[n - 1], n) : null; }
function planGroups(groups, n) {
  const list = [];
  for (const g of groups) {
    const boss = ZOMBIES[g.kind].boss;
    const exact = boss ? g.n : g.n * S.diff.count + S.countCarry;
    const count = boss ? g.n : Math.max(1, Math.round(exact));
    if (!boss) S.countCarry = exact - count;
    const lanes = g.lanes === 'any' ? null : g.lanes, first = lanes ? Math.floor(S.rng() * lanes.length) : 0;
    for (let i = 0; i < count; i++) {
      const lane = lanes ? lanes[(first + i) % lanes.length] : anyLane(), behind = lanes ? 0 : Math.min(i, S.pack - 1 - S.packLeft); // its place in its pack
      list.push({ kind: g.kind, lane, at: g.at + (i - behind * (1 - PACK_GAP)) * g.gap, wave: n, guest: !!g.guest });
    }
  }
  return list.sort((a, b) => a.at - b.at);
}
// Open lanes from a shuffled bag, so that no lane is forgotten and none is flooded by chance. `pack` of them come one behind the
// other in the same lane before the next lane has its turn.
function anyLane() {
  if (S.packLeft > 0) { S.packLeft--; return S.packLane; }
  if (!S.laneBag.length) S.laneBag = rngShuffled(S.lanes);
  S.packLeft = (S.pack) - 1;
  return S.packLane = S.laneBag.pop();
}
function rngShuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(S.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function stepWaves(dt) {
  if (S.phase === 'ready') {
    if (S.breakLeft > 0) { S.breakLeft = Math.max(0, S.breakLeft - dt); if (S.breakLeft === 0) startWave(); }
    return;
  }
  // a full yard: the next ones wait outside; an empty one: they hurry up
  if (S.queue.length) {
    let n = standing();
    const wait = n >= S.crowdMax ? dt : n ? 0 : Math.min(0, S.time + INCOMING_TIME - S.queue[0].t);
    if (wait) for (const q of S.queue) q.t += wait;
    for (; S.queue.length && S.queue[0].t <= S.time && n < S.crowdMax; n++) { const q = S.queue.shift(); spawnZombie(q.kind, q.lane, SPAWN_X, q.wave, q.guest ? { guest: true } : null); }
  }
  if (S.phase === 'wave' && !S.queue.length && S.wave < S.waves) startBreak();
  else if (S.phase === 'break') { S.breakLeft = Math.max(0, S.breakLeft - dt * (standing() > CROWD ? CROWD_CLOCK : 1)); if (S.breakLeft === 0) startWave(); }
}
// how many are in the yard: a player who falls behind gets time
function standing() {
  let n = 0;
  for (const z of S.zombies) if (!zombieOut(z)) n++;
  return n;
}
function startBreak() {
  S.phase = 'break';
  S.breakLeft = S.def.breakTime || WAVE_BREAK;
  S.nextQueue = planWave(S.wave + 1);
  openBoxes(S.wave);
  if (S.diff.freeRepair) for (const lane of S.lanes) if (!S.barricades[lane].broken) mendBarricade(S.barricades[lane], S.diff.freeRepair);
  GameEvents.emit('breakStart', { left: S.breakLeft });
}
function startWave() {
  S.phase = 'wave';
  S.breakLeft = 0;
  S.wave++;
  openBoxes(S.wave - 1);
  const list = S.nextQueue || planWave(S.wave) || [];
  S.nextQueue = null;
  for (const q of list) S.queue.push({ kind: q.kind, lane: q.lane, wave: q.wave, guest: q.guest, t: S.time + q.at });
  S.queue.sort((a, b) => a.t - b.t);
  GameEvents.emit('waveStart', { wave: S.wave, last: S.wave >= S.waves });
}
// day 28: the boxes of parts that come over the fence after wave n
function openBoxes(n) {
  while (S.supplies.length && S.supplies[0].after <= n) {
    const { parts } = S.supplies.shift();
    S.parts += parts;
    S.stats.partsEarned += parts;
    GameEvents.emit('supplies', { n: parts, left: S.supplies.length });
  }
}
// the shadows at the gate
function comingSoon() {
  const list = [];
  for (const q of S.queue) if (q.t - S.time <= INCOMING_TIME) list.push({ kind: q.kind, lane: q.lane, in: q.t - S.time });
  if (S.nextQueue && S.breakLeft > 0) {
    for (const q of S.nextQueue) if (S.breakLeft + q.at <= INCOMING_TIME) list.push({ kind: q.kind, lane: q.lane, in: S.breakLeft + q.at });
  }
  return list;
}
// a wave with no zombie left pays, in the order of the waves
function payWaves() {
  while (S.cleared < S.wave) {
    const n = S.cleared + 1;
    if (S.queue.some((q) => q.wave <= n) || S.zombies.some((z) => z.wave <= n && !zombieOut(z))) return;
    S.cleared = n;
    const bonus = S.def.waveBonus === undefined ? WAVE_BONUS : S.def.waveBonus;
    S.parts += bonus;
    S.stats.partsEarned += bonus;
    GameEvents.emit('waveClear', { wave: n, bonus });
  }
}

function startWaves() { if (S && S.phase === 'ready' && S.waves > 0) startWave(); }
// what "Next wave now" pays at this moment
function earlyBonus() { return S && S.phase === 'break' ? Math.round(Math.ceil(S.breakLeft) * EARLY_BONUS * upgradeValue('early', 1)) : 0; }
function callNextWave() {
  if (!S || S.phase !== 'break') return 0;
  const paid = earlyBonus();
  S.parts += paid;
  S.stats.partsEarned += paid;
  startWave();
  return paid;
}

// ── the belt of day 7 ──

function stepBelt(dt) {
  if (!S.belt) return;
  S.beltT -= dt;
  if (S.beltT > 0) return;
  S.beltT += BELT_PERIOD;
  if (S.belt.length < BELT_MAX) S.belt.push(nextBox());
}
function nextBox() {
  if (!S.beltBag.length) S.beltBag = rngShuffled(S.def.boxes);
  return S.beltBag.pop();
}

// ── the end ──

function endDay(won) {
  if (S.result) return;
  const lost = S.livesMax - S.lives;
  const stars = !won ? 0 : lost === 0 ? 3 : S.lives > S.livesMax / 2 ? 2 : 1;
  const most = Math.max(...S.stats.through);
  for (const z of S.zombies) if (!zombieOut(z)) countStand(z, S.time);
  S.phase = won ? 'won' : 'lost';
  S.result = { won, stars, livesLost: lost, worstLane: most > 0 ? S.stats.through.indexOf(most) : null, reward: won && S.firstWin && !S.cheated ? S.def.reward : null };
  GameEvents.emit('dayEnd', { won, stars });
}

// ── cheats (SPEC › Cheats), 1–8; the day does not count any more ──

function cheat(n) {
  if (!S || S.result || !CHEATS[n]) return false;
  S.cheated = true;
  CHEATS[n]();
  return true;
}
const CHEATS = {
  1() { endDay(true); },
  2() { endDay(false); },
  3() { S.parts += CHEAT_PARTS; },
  4() { if (S.wave < S.waves) startWave(); },
  5() { for (const z of S.zombies.slice()) knockOut(z, 'splash'); },
  6() { S.lives = S.livesMax; for (const b of S.barricades) mendBarricade(b, 1); },
  7() { for (const id in S.teachers) S.teachers[id].cd = 0; },
  8() { if (S.wave < S.waves) { S.queue = []; S.nextQueue = null; S.wave = S.waves - 1; startWave(); } }
};
