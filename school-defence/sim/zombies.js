'use strict';

// School Defence — the zombies: walking, banging, being hit, stumbling (SPEC › Zombies). What makes a kind special is
// its entry in ZOMBIE_MOVES; the loop knows no kind by name. The bosses add their entries in sim/bosses.js.
//
// ZOMBIE_MOVES.<kind> = {
//   spawn(z)          sets the flags and timers when it enters
//   step(z, dt)       before walking; true: the kind did its own move, no walking or banging this step
//   block(z, post)    a post stands in its way; true: handled (a jump), no banging
//   stone(z)          a stone (or a slip) reached it; returns what was interrupted ('pole', 'sign', 'cast' …) or null
//   ko(z, kind)       it was knocked out by a hit of this kind
//   ground(z)         a stun or a push reaches it in the air: put it down
// }
const ZOMBIE_MOVES = {
  jumper: {
    spawn(z) { z.flags.pole = true; },
    block(z, post) {
      if (!z.flags.pole || postStats(post.kind, post.level, post.mastery).tall) return false;
      z.jumpFrom = z.x;
      z.jumpTo = post.col - JUMP_LAND;
      setAct(z, 'jump', JUMP_TIME);
      GameEvents.emit('jump', { z });
      return true;
    },
    step(z) {
      if (z.act !== 'jump') return false;
      const k = Math.min(1, (S.time - z.actAt) / JUMP_TIME);
      z.x = z.jumpFrom + (z.jumpTo - z.jumpFrom) * k;
      z.y = Math.sin(Math.PI * k) * JUMP_HEIGHT;
      if (k >= 1) { z.y = 0; this.lose(z); setAct(z, 'walk', 0); }
      return true;
    },
    lose(z) { z.flags.pole = false; z.speed = z.baseSpeed * ZOMBIES.jumper.speed2 / ZOMBIES.jumper.speed; },
    ground(z) { if (z.act === 'jump') { z.x = z.jumpFrom; z.y = 0; this.lose(z); } },
    stone(z) {
      if (!z.flags.pole) return null;
      this.ground(z);
      this.lose(z);
      return 'pole';
    }
  },
  sign: {
    step(z) { if (z.flags.signDown && S.time >= z.signUntil) z.flags.signDown = false; return false; },
    stone(z) {
      if (!z.flags.sign) return null;
      z.flags.signDown = true;
      z.signUntil = S.time + SIGN_DOWN_TIME;
      return 'sign';
    }
  },
  piggy: {
    spawn(z) { z.flags.rider = true; },
    // the small one runs on alone; a splash gets both
    ko(z, kind) {
      z.flags.rider = false;
      const rider = spawnZombie(ZOMBIES.piggy.rider, z.lane, z.x, z.wave);
      if (kind === 'splash') knockOut(rider, kind);
    }
  }
};

// ── coming in ──

function spawnZombie(kind, lane, x, wave, opts) {
  const def = ZOMBIES[kind], hp = Math.round(def.hp * S.diff.hp * S.hpFactor), armour = Math.round(def.armour * S.diff.hp * S.hpFactor);
  const speed = def.speed * (1 + (S.rng() * 2 - 1) * (def.boss ? 0 : SPEED_SPREAD));
  const z = {
    id: S.nextId++, kind, lane, x, y: 0, hp, hpMax: hp, armour, armourMax: armour,
    act: 'walk', actAt: S.time, actT: 0, phase: 1, speed, baseSpeed: speed, slow: 1,
    wetUntil: 0, stumbleUntil: 0, immuneUntil: 0, stunUntil: 0, blindUntil: 0, flags: {}, boss: !!def.boss,
    hitAt: -9, seed: Math.floor(S.rng() * 1e6),
    wave, parts: Math.round(def.parts * (S.def.drops === undefined ? 1 : S.def.drops)), bornAt: S.time, bangT: 0, slipped: {}, gone: false
  };
  if (def.wide) z.flags.wide = true;
  if (armour > 0) z.flags[def.armourWhat] = true;
  Object.assign(z, opts);
  S.zombies.push(z);
  const moves = ZOMBIE_MOVES[kind];
  if (moves && moves.spawn) moves.spawn(z);
  GameEvents.emit('spawn', { z });
  if (z.boss) { S.boss = z; GameEvents.emit('bossCome', { z }); }
  return z;
}

function setAct(z, act, length) {
  if (z.act === act) return;
  z.act = act;
  z.actAt = S.time;
  z.actT = length || 0;
}

// ── a step ──

function stepZombies(dt) {
  for (const z of S.zombies.slice()) if (!zombieOut(z)) stepZombie(z, dt);
  S.zombies = S.zombies.filter((z) => {
    if (z.gone) { countStand(z, S.time); return false; }
    if (z.act !== 'ko' && z.act !== 'cured') return true;
    countStand(z, z.actAt);
    return S.time - z.actAt < KO_TIME;
  });
}
function countStand(z, until) { S.stats.longestStand = Math.max(S.stats.longestStand, until - z.bornAt); }

function stepZombie(z, dt) {
  if (z.stunUntil > S.time) { setAct(z, 'stun', z.stunUntil - S.time); return; }
  if (z.stumbleUntil > S.time) { setAct(z, 'stumble', z.stumbleUntil - S.time); return; }
  const moves = ZOMBIE_MOVES[z.kind];
  if (moves && moves.step && moves.step(z, dt)) return;
  if (!z.boss && followSoup(z, dt)) return;
  walkOrBang(z, dt);
}

function walkOrBang(z, dt) {
  const moves = ZOMBIE_MOVES[z.kind], step = walkSpeed(z) * dt;
  const post = postInWay(z, step);
  if (post) {
    if (moves && moves.block && moves.block(z, post)) return;
    z.x = Math.max(Math.min(z.x, post.col + 1), z.x - step);
    zombieBangs(z, dt, post);
    return;
  }
  const wall = barricadeInWay(z, step);
  if (wall) { z.x = Math.max(Math.min(z.x, BARRICADE_X), z.x - step); zombieBangs(z, dt, wall); return; }
  setAct(z, 'walk', 0);
  z.bangT = 0;
  z.x -= step;
  trySlip(z);
  if (z.x <= THROUGH_X) zombieThrough(z);
}

// cells a second now: the ground, the strongest thing that slows it, its own state
function walkSpeed(z) {
  const rubber = ZOMBIES[z.kind].rubber;
  let slow = z.slow;
  if (!rubber && !isFlying(z)) {
    const floor = floorUnder(z);
    if (floor) slow = Math.min(slow, postStats(floor.kind, floor.level, floor.mastery).slow);
    for (const zone of S.zones) if (zone.slow && zone.until > S.time && inArea(z, zone.lane, zone.x, zone.r)) slow = Math.min(slow, zone.slow);
  }
  return z.speed * slow * groundFactor(z);
}
function floorUnder(z) {
  const col = Math.floor(z.x);
  return S.posts.find((p) => POSTS[p.kind].floor && p.col === col && inLane(z, p.lane)) || null;
}
// the nearest post a zombie would walk into with this step (or already stands in)
function postInWay(z, step) {
  let best = null;
  const dodges = ZOMBIES[z.kind].dodges;
  for (const p of S.posts) {
    if (POSTS[p.kind].floor || (dodges && !POSTS[p.kind].wall) || !inLane(z, p.lane) || z.x <= p.col || z.x - step > p.col + 1) continue;
    if (!best || p.col > best.col) best = p;
  }
  return best;
}
function barricadeInWay(z, step) {
  if (z.x - step > BARRICADE_X || z.x <= 0) return null;
  return S.barricades.find((b) => !b.broken && inLane(z, b.lane)) || null;
}

function zombieBangs(z, dt, target) {
  if (z.act !== 'bang') { setAct(z, 'bang', 0); z.bangT = BANG_PERIOD / 2; }
  z.bangT -= dt;
  if (z.bangT > 0) return;
  z.bangT += BANG_PERIOD;
  const damage = ZOMBIES[z.kind].bang * BANG_PERIOD;
  GameEvents.emit('bang', { target, z });
  if (target.kind) damagePost(target, damage); else damageBarricade(target, damage);
}

// running ones slip on a Soapy Floor, once on each
function trySlip(z) {
  if (!isRunning(z)) return;
  const floor = floorUnder(z);
  if (!floor || z.slipped[floor.id] || z.x > floor.col + 0.6) return;
  z.slipped[floor.id] = true;
  interruptZombie(z);
  z.stumbleUntil = Math.max(z.stumbleUntil, S.time + SLIP_TIME);
  z.immuneUntil = Math.max(z.immuneUntil, z.stumbleUntil + STUMBLE_IMMUNE);
  S.stats.slipped++;
  GameEvents.emit('slip', { z });
}
function isRunning(z) { return !!ZOMBIES[z.kind].runs && z.speed >= z.baseSpeed && !isFlying(z); }

// the smell of soup: walk to the pot in its own lane and eat; nobody bangs meanwhile
function followSoup(z, dt) {
  const pot = S.zones.find((s) => s.kind === 'soup' && s.until > S.time && laneGap(z, s.lane) <= s.sides && Math.abs(z.x - s.x) <= s.r);
  if (!pot || isFlying(z)) return false;
  const dx = pot.x - z.x, step = Math.min(Math.abs(dx), walkSpeed(z) * LURE_SPEED * dt);
  if (Math.abs(dx) <= LURE_NEAR || (dx < 0 && (postInWay(z, step) || barricadeInWay(z, step)))) { setAct(z, 'eat', 0); return true; }
  setAct(z, 'walk', 0);
  z.x += Math.sign(dx) * step;
  return true;
}

// ── being hit ──

// kind: 'light' | 'heavy' | 'splash' | 'zap' | 'wave'; straight: flew along the lane, a shield in front takes it
function damageZombie(z, damage, kind, straight) {
  if (zombieOut(z) || damage <= 0) return;
  const def = ZOMBIES[z.kind];
  if (kind === 'zap' && def.zapFactor) damage *= def.zapFactor;
  let rest = damage;
  if (z.armour > 0) {
    if (def.shield) {
      if (straight && !z.flags.signDown) { z.armour -= damage; rest = 0; }
    } else {
      const factor = kind === 'light' ? LIGHT_VS_ARMOUR : 1, taken = Math.min(z.armour, damage * factor);
      z.armour -= taken;
      rest = damage - taken / factor;
    }
    if (z.armour <= 1e-6) breakArmour(z);
  }
  z.hp = Math.max(0, z.hp - rest);
  z.hitAt = S.time;
  GameEvents.emit('hit', { z, damage, kind, x: z.x, y: z.y, lane: z.lane });
  if (z.hp <= 1e-6) knockOut(z, kind);
}
function breakArmour(z) {
  const what = ZOMBIES[z.kind].armourWhat;
  z.armour = 0;
  z.flags[what] = z.flags.signDown = false;
  if (what !== 'cart') S.stats.hats++;
  GameEvents.emit('armourBreak', { z, what });
}

function knockOut(z, kind) {
  if (zombieOut(z)) return;
  z.hp = 0;
  z.y = 0;
  setAct(z, 'ko', KO_TIME);
  S.stats.knocked++;
  if (S.boss === z) S.boss = null;
  GameEvents.emit('ko', { z, parts: z.parts });
  earnParts(z.parts, z.lane, z.x);
  const moves = ZOMBIE_MOVES[z.kind];
  if (moves && moves.ko) moves.ko(z, kind);
}

function wetZombie(z) {
  if (ZOMBIES[z.kind].rubber || zombieOut(z)) return;
  if (z.wetUntil <= S.time) S.stats.soaked++;
  z.wetUntil = S.time + WET_TIME;
}
// what a stone or a slip breaks off
function interruptZombie(z) {
  const moves = ZOMBIE_MOVES[z.kind], what = moves && moves.stone ? moves.stone(z) : null;
  if (what) GameEvents.emit('interrupt', { z, what });
  return what;
}
function putDown(z) { const moves = ZOMBIE_MOVES[z.kind]; if (moves && moves.ground) moves.ground(z); }

function stumbleZombie(z, time) {
  if (zombieOut(z) || S.time < z.immuneUntil || z.stunUntil > S.time) return false;
  z.stumbleUntil = S.time + (z.boss ? Math.min(time, BOSS_STUMBLE) : time);
  z.immuneUntil = z.stumbleUntil + STUMBLE_IMMUNE;
  S.stats.stumbles++;
  GameEvents.emit('stumble', { z });
  return true;
}
function stunZombie(z, time) {
  if (zombieOut(z)) return;
  putDown(z);
  z.stunUntil = Math.max(z.stunUntil, S.time + time * (z.boss ? BOSS_STUN : 1));
}
function pushZombie(z, cells) {
  if (zombieOut(z) || z.boss || cells <= 0) return;
  putDown(z);
  z.x = Math.min(SPAWN_X, z.x + cells);
  GameEvents.emit('push', { z });
}
