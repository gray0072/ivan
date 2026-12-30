'use strict';

// School Defence — the zombies: walking, banging, being hit, stumbling (SPEC › Zombies). What makes a kind special is
// its entry in ZOMBIE_MOVES; the loop knows no kind by name. The kinds of days 17–23 add theirs in sim/zombies-late.js,
// the bosses in sim/bosses.js and sim/bosses-late.js. z.def is the entry of its kind in ZOMBIES (or of ARTISTS, the look).
//
// ZOMBIE_MOVES.<kind> = {
//   spawn(z)          sets the flags and timers when it enters
//   step(z, dt)       before walking; true: the kind did its own move, no walking or banging this step
//   block(z, post)    a post stands in its way; true: handled (a jump), no banging
//   wall(z, barricade)   the same at a barricade
//   stone(z)          a stone (or a slip) reached it; returns what was interrupted ('pole', 'sign', 'cast' …) or null
//   ko(z, kind)       it was knocked out by a hit of this kind
//   ground(z, why)    a stun ('stun') or a push ('push') reaches it in the air: put it down
//   cancel(z)         a boss: its move was cancelled (a stone, a stun)
//   refuse(z)         true: it cannot be knocked out now (the Mayor goes on to the next part)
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

const NO_MOVES = {};

// ── coming in ──

function spawnZombie(kind, lane, x, wave, opts) {
  const look = opts && opts.look, def = look ? ARTISTS[look] : ZOMBIES[kind], strong = def.boss ? 1 : S.def.strong || 1;
  const hp = Math.round(def.hp * S.tough * strong), armour = Math.round(def.armour * S.tough * strong);
  const speed = def.speed * (1 + (S.rng() * 2 - 1) * (def.boss ? 0 : SPEED_SPREAD));
  const z = {
    id: S.nextId++, kind, look: look || null, def, lane, x, y: 0, hp, hpMax: hp, armour, armourMax: armour,
    act: 'walk', actAt: S.time, actT: 0, phase: 1, speed, baseSpeed: speed, slow: 1,
    wetUntil: 0, stumbleUntil: 0, immuneUntil: 0, stunUntil: 0, blindUntil: 0, flags: {}, boss: !!def.boss,
    heldUntil: 0, quietUntil: 0, coughUntil: 0, foamUntil: 0, foamSlow: 1, pushedUntil: 0, guest: false,
    hitAt: -9, seed: Math.floor(S.rng() * 1e6),
    wave, parts: Math.round(def.parts * strong * (S.def.drops === undefined ? 1 : S.def.drops)), bornAt: S.time, bangT: 0, slipped: {}, gone: false
  };
  if (def.wide) z.flags.wide = true;
  if (armour > 0) z.flags[def.armourWhat] = true;
  Object.assign(z, opts);
  S.zombies.push(z);
  const moves = z.moves = (look && ARTIST_MOVES[look]) || ZOMBIE_MOVES[kind] || NO_MOVES;
  if (moves.spawn) moves.spawn(z);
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
  S.shouters = S.zombies.filter((z) => z.flags.megaphone && !zombieOut(z) && !isQuiet(z));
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
  clearStates(z);
  if (z.act === 'fall' && falls(z)) return;
  if (z.heldUntil > S.time) { setAct(z, 'stun', z.heldUntil - S.time); return; }
  if (z.stunUntil > S.time) { setAct(z, 'stun', z.stunUntil - S.time); return; }
  if (z.stumbleUntil > S.time) { setAct(z, 'stumble', z.stumbleUntil - S.time); return; }
  if (S.curing && !z.def.doses) { comeForDose(z, dt); return; }
  if (z.moves.step && z.moves.step(z, dt)) return;
  if (!z.boss && followSoup(z, dt)) return;
  walkOrBang(z, dt);
}

function walkOrBang(z, dt) {
  const moves = z.moves, step = walkSpeed(z) * dt;
  const post = postInWay(z, step);
  if (post) {
    if (moves.block && moves.block(z, post)) return;
    z.x = Math.max(Math.min(z.x, post.col + 1), z.x - step);
    zombieBangs(z, dt, post);
    return;
  }
  const wall = barricadeInWay(z, step);
  if (wall) {
    if (moves.wall && moves.wall(z, wall)) return;
    z.x = Math.max(Math.min(z.x, BARRICADE_X), z.x - step);
    zombieBangs(z, dt, wall);
    return;
  }
  setAct(z, z.flags.charge ? 'charge' : 'walk', 0);
  z.bangT = 0;
  z.x -= step;
  trySlip(z);
  if (z.x <= THROUGH_X) zombieThrough(z);
}

// cells a second now: the ground, the strongest thing that slows it, the strongest that hurries it, its own state
function walkSpeed(z) {
  let slow = z.slow;
  if (!z.def.rubber) {
    if (z.blindUntil > S.time) slow = Math.min(slow, z.blindSlow);
    if (!isFlying(z)) {
      const floor = floorUnder(z);
      if (floor) slow = Math.min(slow, postStats(floor.kind, floor.level, floor.mastery).slow || 1);
      if (z.foamUntil > S.time) slow = Math.min(slow, z.foamSlow);
      for (const zone of S.zones) if (zone.slow && zone.until > S.time && inArea(z, zone.lane, zone.x, zone.r)) slow = Math.min(slow, zone.slow);
    }
  }
  z.flags.slowed = slow < 1;
  return z.speed * slow * groundFactor(z) * hurry(z);
}
// a Shouter near it, a loud chord, a speech
function hurry(z) {
  let fast = S.hasteUntil > S.time ? S.hasteBy : 1;
  for (const s of S.shouters) if (s !== z && !z.boss && s.def.shout > fast && inArea(z, s.lane, s.x, s.def.shoutRange)) fast = s.def.shout;
  return fast;
}
function floorUnder(z) {
  const col = Math.floor(z.x);
  for (const p of lanePosts(z.lane).floor) if (p.col === col) return p;
  if (z.flags.wide) for (const p of lanePosts(z.lane + 1).floor) if (p.col === col) return p;
  return null;
}
// the nearest post a zombie would walk into with this step (or already stands in)
function postInWay(z, step) {
  const best = postAhead(z, step, z.lane, null);
  return z.flags.wide ? postAhead(z, step, z.lane + 1, best) : best;
}
function postAhead(z, step, lane, best) {
  for (const p of lanePosts(lane).solid) {
    if (z.x <= p.col || z.x - step > p.col + 1 || (best && p.col <= best.col)) continue;
    if ((z.def.dodges && !POSTS[p.kind].wall) || (z.def.strides && !postStats(p.kind, p.level, p.mastery).tall)) continue;
    best = p;
  }
  return best;
}
function barricadeInWay(z, step) {
  if (z.x - step > BARRICADE_X || z.x <= 0) return null;
  const b = S.barricades[z.lane], b2 = z.flags.wide ? S.barricades[z.lane + 1] : null;
  return !b.broken ? b : b2 && !b2.broken ? b2 : null;
}

function zombieBangs(z, dt, target) {
  if (z.coughUntil > S.time) { setAct(z, 'stumble', z.coughUntil - S.time); return; }
  if (z.act !== 'bang') { setAct(z, 'bang', 0); z.bangT = BANG_PERIOD / 2; }
  z.bangT -= dt;
  if (z.bangT > 0) return;
  z.bangT += BANG_PERIOD;
  const damage = z.def.bang * BANG_PERIOD;
  GameEvents.emit('bang', { target, z });
  if (target.kind) damagePost(target, damage); else damageBarricade(target, damage);
}

// running ones slip on a Soapy Floor, once on each
function trySlip(z) {
  if (!isRunning(z)) return;
  const floor = floorUnder(z);
  if (!floor || POSTS[floor.kind].act !== 'soap' || z.slipped[floor.id] || z.x > floor.col + 0.6) return;
  z.slipped[floor.id] = true;
  interruptZombie(z);
  z.stumbleUntil = Math.max(z.stumbleUntil, S.time + SLIP_TIME);
  z.immuneUntil = Math.max(z.immuneUntil, z.stumbleUntil + STUMBLE_IMMUNE);
  S.stats.slipped++;
  GameEvents.emit('slip', { z });
  const back = postStats(floor.kind, floor.level, floor.mastery).slideBack;
  if (back) pushZombie(z, back);
  damageZombie(z, SLIP_HIT, 'heavy', false);
}
function isRunning(z) { return !!z.def.runs && z.speed >= z.baseSpeed && !isFlying(z); }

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
  if (zombieOut(z) || damage <= 0 || S.curing) return;
  if (z.moves.shield) damage = z.moves.shield(z, damage, straight);
  if (damage <= 0) return;
  const def = z.def;
  if (def.takes && def.takes[kind] !== undefined) damage *= def.takes[kind];
  let rest = damage;
  if (z.armour > 0) {
    if (def.shield) {
      if (straight && !z.flags.signDown && !(z.flags.sign && z.flags.painted)) { z.armour -= damage; rest = 0; }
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
  const what = z.def.armourWhat;
  z.armour = 0;
  z.flags[what] = z.flags.signDown = false;
  if (what !== 'cart') S.stats.hats++;
  GameEvents.emit('armourBreak', { z, what });
}

function knockOut(z, kind) {
  if (zombieOut(z) || (z.moves.refuse && z.moves.refuse(z))) return;
  z.hp = 0;
  z.y = 0;
  setAct(z, 'ko', KO_TIME);
  S.stats.knocked++;
  bossGone(z);
  GameEvents.emit('ko', { z, parts: z.parts });
  earnParts(z.parts, z.lane, z.x);
  if (z.moves.ko) z.moves.ko(z, kind);
}
// the bar shows another boss, if there is one (day 29)
function bossGone(z) { if (S.boss === z) S.boss = S.zombies.find((o) => o.boss && o !== z && !zombieOut(o)) || null; }

function wetZombie(z) {
  if (z.def.rubber || zombieOut(z)) return;
  if (z.wetUntil <= S.time) S.stats.soaked++;
  z.wetUntil = S.time + WET_TIME;
}
// what a stone or a slip breaks off
function interruptZombie(z) {
  const what = z.moves.stone ? z.moves.stone(z) : null;
  if (what) GameEvents.emit('interrupt', { z, what });
  return what;
}
function putDown(z, why) { if (z.moves.ground) z.moves.ground(z, why); }

function stumbleZombie(z, time) {
  if (zombieOut(z) || S.time < z.immuneUntil || z.stunUntil > S.time || z.act === 'cast') return false;
  z.stumbleUntil = S.time + (z.boss ? Math.min(time, BOSS_STUMBLE) : time);
  z.immuneUntil = z.stumbleUntil + STUMBLE_IMMUNE;
  S.stats.stumbles++;
  GameEvents.emit('stumble', { z });
  return true;
}
function stunZombie(z, time) {
  if (zombieOut(z)) return;
  putDown(z, 'stun');
  cancelCast(z);
  z.stunUntil = Math.max(z.stunUntil, S.time + time * (z.boss ? BOSS_STUN : 1));
}
function pushZombie(z, cells) {
  if (zombieOut(z) || z.boss || cells <= 0) return;
  putDown(z, 'push');
  z.x = Math.min(SPAWN_X, z.x + cells);
  GameEvents.emit('push', { z });
}

// ── what lasts a while: painted, quiet, coughing, netted, glued (z.flags, for the drawing and the rules) ──

function isQuiet(z) { return z.quietUntil > S.time || z.blindUntil > S.time; }
function clearStates(z) {
  const f = z.flags;
  if (f.painted && z.blindUntil <= S.time) f.painted = false;
  if (f.quiet && z.quietUntil <= S.time) f.quiet = false;
  if (f.cough && z.coughUntil <= S.time) f.cough = false;
  if ((f.netted || f.glued) && z.heldUntil <= S.time) f.netted = f.glued = false;
}
// paint over the eyes: walks slowly, a sign and a megaphone do not work
function paintZombie(z, time, slow) {
  if (z.def.rubber || zombieOut(z)) return;
  z.blindUntil = S.time + time;
  z.blindSlow = slow;
  z.flags.painted = true;
}
// held on the spot by a net or by glue ('netted', 'glued'); bosses tear it
function holdZombie(z, time, how) {
  if (zombieOut(z) || z.boss) return false;
  interruptZombie(z);
  putDown(z, 'stun');
  z.heldUntil = Math.max(z.heldUntil, S.time + time);
  z.flags[how] = true;
  return true;
}
// out of the air: a popped balloon, a stone in the flight
function dropZombie(z) { z.fallFrom = z.y; setAct(z, 'fall', FALL_TIME); }
function falls(z) {
  const k = Math.min(1, (S.time - z.actAt) / FALL_TIME);
  z.y = z.fallFrom * (1 - k * k);
  if (k < 1) return true;
  z.y = 0;
  setAct(z, 'walk', 0);
  return false;
}
