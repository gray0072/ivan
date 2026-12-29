'use strict';

// School Defence — the bosses (SPEC › Bosses): entries of ZOMBIE_MOVES like any other kind. A boss's special move is
// prepared for castTime (act 'cast') and happens after castHit of it (the end, if not given); a stone in that time cancels
// it, and the next try comes after castRetry. The bosses of days 15–30 are in sim/bosses-late.js.

// Counts down to the next move and prepares it. Returns true while the boss is busy with it.
function stepCast(z, dt, move, perform) {
  if (z.act === 'cast') return castRuns(z, move, perform);
  z.castT -= dt;
  if (z.castT > 0 || z.x > TARGET_X) return false;
  startCast(z, move);
  return true;
}
function startCast(z, move) {
  z.castT = z.castEvery;
  z.castDone = false;
  z.move = move;
  setAct(z, 'cast', z.def.castTime);
  GameEvents.emit('bossCast', { z, move });
}
function castRuns(z, move, perform) {
  const t = S.time - z.actAt, def = z.def;
  if (!z.castDone && t >= def.castTime * (def.castHit || 1)) {
    z.castDone = true;
    GameEvents.emit('bossMove', { z, move });
    perform(z);
    if (z.act !== 'cast') return true;
  }
  if (t < def.castTime) return true;
  setAct(z, 'walk', 0);
  return false;
}
function cancelCast(z) {
  if (z.act !== 'cast' || z.castDone) return null;
  z.castT = z.def.castRetry;
  setAct(z, 'walk', 0);
  if (z.moves.cancel) z.moves.cancel(z);
  GameEvents.emit('bossCancel', { z });
  return 'cast';
}

ZOMBIE_MOVES.strongman = {
  spawn(z) { z.castT = ZOMBIES.strongman.castFirst; z.castEvery = ZOMBIES.strongman.castEvery; },
  step(z, dt) { return stepCast(z, dt, 'dumbbell', this.throwDumbbell); },
  stone: cancelCast,
  // at the nearest post in any lane; floors are safe
  throwDumbbell(z) {
    let best = null, near = Infinity;
    for (const p of S.posts) {
      if (POSTS[p.kind].floor) continue;
      const d = Math.hypot(p.col + 0.5 - z.x, laneGap(z, p.lane));
      if (d < near) { near = d; best = p; }
    }
    if (best) addShot('dumbbell', z.lane, z.x, best.lane, best.col + 0.5, ZOMBIES.strongman.throwTime, { from: z.id, postId: best.id, damage: ZOMBIES.strongman.throwDamage });
  }
};

// The School Bus. phase 1: drives in, 2: stands at the gate and lets zombies out, 3: drives off to other lanes,
// 4: out of patience, rolls to the school (so that a day always ends).
ZOMBIE_MOVES.bus = {
  spawn(z) {
    const def = ZOMBIES.bus;
    z.lane = Math.min(z.lane, LANES - 2);
    z.x = def.awayX;
    z.castT = z.castEvery = def.moveEvery;
    z.unloadT = def.unloadFirst;
    z.patience = def.patience;
  },
  step(z, dt) {
    const def = ZOMBIES.bus;
    if (z.phase !== 4) z.patience -= dt;
    if (z.phase === 1) {
      z.x = Math.max(def.parkX, z.x - z.speed * dt);
      if (z.x <= def.parkX) z.phase = 2;
      return true;
    }
    if (z.phase === 2) {
      if (z.patience <= 0 && z.act !== 'cast') { z.phase = 4; z.speed = def.lastSpeed; return false; }
      z.unloadT -= dt;
      if (z.unloadT <= 0) { z.unloadT = def.unloadEvery; this.unload(z); }
      stepCast(z, dt, 'honk', () => { z.phase = 3; });
      return true;
    }
    if (z.phase === 3) {
      z.x += z.speed * dt;
      if (z.x >= def.awayX) {
        const lanes = [];
        for (let lane = 0; lane < LANES - 1; lane++) if (lane !== z.lane) lanes.push(lane);
        z.lane = lanes[Math.floor(S.rng() * lanes.length)];
        z.phase = 1;
      }
      return true;
    }
    return false;
  },
  unload(z) {
    const def = ZOMBIES.bus;
    def.cargo.forEach((kind, i) => {
      const out = spawnZombie(kind, z.lane + (i % 2), def.doorX - Math.floor(i / 2) * 0.35, z.wave);
      out.parts = Math.round(out.parts * def.cargoParts);
    });
  },
  stone: cancelCast,
  ko(z) { spawnZombie(ZOMBIES.bus.driver, z.lane, Math.min(z.x, ZOMBIES.bus.doorX), z.wave); }
};
