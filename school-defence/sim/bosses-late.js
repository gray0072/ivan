'use strict';

// School Defence — the bosses of days 15–30 (SPEC › Bosses) and the artists of the Circus: entries of ZOMBIE_MOVES and
// ARTIST_MOVES. The warning before a move and its cancelling are in sim/bosses.js.

// every zombie walks `haste` times as fast for a while (a chord, a march, a speech)
function hurryAll(haste, time) { S.hasteBy = haste; S.hasteUntil = S.time + time; }

// The Rock Star: the guitar goes up, then the posts in three lanes fall silent and everybody runs
ZOMBIE_MOVES.rockstar = {
  spawn(z) { z.castT = z.def.castFirst; z.castEvery = z.def.castEvery; },
  step(z, dt) {
    if (z.flags.playing && S.time >= z.playUntil) z.flags.playing = false;
    return stepCast(z, dt, 'chord', this.chord);
  },
  stone: cancelCast,
  chord(z) {
    const def = z.def;
    for (const p of S.posts) if (Math.abs(p.lane - z.lane) <= def.silenceLanes) p.off = S.time + def.silence;
    hurryAll(def.haste, def.hasteTime);
    z.flags.playing = true;
    z.playUntil = S.time + def.hasteTime;
  }
};

// The Digger: digs out the post it stands at and throws it away; between two of them it bangs with the bucket. The bucket
// in front is its armour: straight shots hit it, everything else passes it by.
ZOMBIE_MOVES.digger = {
  spawn(z) { z.castT = z.def.castFirst; z.castEvery = z.def.castEvery; },
  step(z, dt) {
    if (z.act === 'cast') return castRuns(z, 'dig', this.throwAway);
    z.castT -= dt;
    return false;
  },
  block(z, post) {
    if (z.castT > 0) return false;
    z.x = Math.max(z.x, post.col + 1);
    z.digPost = post.id;
    z.flags.load = post.kind;
    startCast(z, 'dig');
    return true;
  },
  stone: cancelCast,
  cancel(z) { z.flags.load = null; },
  throwAway(z) {
    z.flags.load = null;
    const post = S.posts.find((p) => p.id === z.digPost);
    if (post) damagePost(post, post.hp);
  }
};

// The Circus. phase 1: comes to the gate, 2: the show, 4: out of patience, walks to the school (so that a day always
// ends). The show goes on whatever is thrown at the Ringmaster; the one shot from the cannon can be knocked down.
ZOMBIE_MOVES.circus = {
  spawn(z) {
    z.castT = z.def.castFirst;
    z.castEvery = z.def.castEvery;
    z.patience = z.def.patience;
    z.act2 = 0;
    z.flags.empty = true;
  },
  step(z, dt) {
    const def = z.def;
    if (z.phase === 1) {
      z.x = Math.max(def.parkX, z.x - z.speed * dt);
      if (z.x <= def.parkX) z.phase = 2;
      return true;
    }
    if (z.phase === 4) return false;
    z.patience -= dt;
    if (z.patience <= 0 && z.act !== 'cast') { z.phase = 4; z.speed = def.lastSpeed; z.flags.empty = true; return false; }
    const move = def.show[z.act2 % def.show.length], was = z.act;
    stepCast(z, dt, move, this.perform);
    if (z.act === 'cast' && was !== 'cast') this.announce(z, move);
    if (z.act !== 'cast') setAct(z, 'walk', 0);
    return true;
  },
  // where the flying one will land is seen during the whole warning and the flight
  announce(z, move) {
    const def = z.def;
    z.flags.empty = move !== 'cannon';
    z.aimLane = S.lanes[Math.floor(S.rng() * S.lanes.length)];
    z.aimX = def.landX[0] + S.rng() * (def.landX[1] - def.landX[0]);
    if (move === 'cannon') addZone('aim', z.aimLane, z.aimX, 0.5, def.castTime * def.castHit + def.flyTime);
  },
  perform(z) {
    const def = z.def, move = z.move;
    z.act2++;
    z.flags.empty = true;
    if (move === 'cannon') {
      spawnZombie('walker', z.aimLane, z.x - 0.4, z.wave, { look: 'cannon', act: 'fly', flight: { x0: z.x - 0.4, x1: z.aimX, lane0: z.lane, at: S.time, T: def.flyTime, h: def.flyHeight }, flyLane: z.lane });
    } else {
      const n = move === 'acrobats' ? def.acrobats : 1, first = Math.floor(S.rng() * S.lanes.length);
      for (let i = 0; i < n; i++) spawnZombie(move === 'acrobats' ? 'jumper' : 'walker', S.lanes[(first + i * 2) % S.lanes.length], SPAWN_X, z.wave, { look: move === 'acrobats' ? 'acrobat' : 'stilts' });
    }
  }
};

const ARTIST_MOVES = {
  acrobat: ZOMBIE_MOVES.jumper,
  stilts: { spawn(z) { z.flags.stilts = true; } },
  // over the whole field; flyLane is where it is between the lanes, for the drawing
  cannon: {
    step(z) {
      const f = z.flight;
      if (!f) return false;
      const k = Math.min(1, (S.time - f.at) / f.T);
      z.x = f.x0 + (f.x1 - f.x0) * k;
      z.y = Math.sin(Math.PI * k) * f.h;
      z.flyLane = f.lane0 + (z.lane - f.lane0) * k;
      if (k >= 1) this.land(z);
      return true;
    },
    land(z) { z.flight = null; z.flyLane = z.lane; z.y = 0; setAct(z, 'walk', 0); },
    // down it comes where it is, and sits there for a moment
    stone(z) {
      if (!z.flight) return null;
      z.flight = null;
      z.flyLane = z.lane;
      dropZombie(z);
      z.stunUntil = S.time + FALL_TIME + z.def.fallStun;
      return 'flight';
    },
    ground(z, why) { if (why === 'stun') this.stone(z); }
  }
};

// The Mayor. phase 1: a parade float behind a wall of balloons (straight shots only pop them, slowly; a stone pops one at
// once); 2: on foot with Sign-bearers and speeches; 3: dawn, the vaccine: nothing hurts the Mayor any more, `doses` cure.
ZOMBIE_MOVES.mayor = {
  spawn(z) {
    const def = z.def;
    z.castT = def.castFirst;
    z.castEvery = def.castEvery;
    z.flags.balloons = def.balloons;
    z.balloonLeft = def.balloonHp;
    z.balloonT = def.balloonEvery;
  },
  step(z, dt) {
    const def = z.def;
    if (z.phase === 3) return false;
    if (z.phase === 1) {
      if (z.hp <= z.hpMax * def.walkFrom) this.onFoot(z);
      else if (z.flags.balloons < def.balloons && (z.balloonT -= dt) <= 0) { z.balloonT = def.balloonEvery; z.flags.balloons++; }
    }
    return stepCast(z, dt, z.phase === 1 ? 'march' : 'speech', this.speak);
  },
  speak(z) {
    hurryAll(z.def.haste, z.def.hasteTime);
    if (z.phase === 2) for (let i = 0; i < z.def.guardsMore; i++) spawnZombie('sign', anyLane(), SPAWN_X, z.wave);
  },
  onFoot(z) {
    cancelCast(z);
    z.phase = 2;
    z.speed = z.def.speed2;
    z.flags.balloons = 0;
    GameEvents.emit('bossPart', { z, part: 2 });
    for (let i = 0; i < z.def.guards; i++) {
      const lane = S.lanes[(z.lane + 1 + i) % S.lanes.length];
      spawnZombie('sign', lane, Math.min(SPAWN_X, Math.max(z.x, 5) + 0.5 + 0.4 * i), z.wave);
    }
  },
  // what reaches the Mayor of a hit
  shield(z, damage, straight) {
    if (z.phase === 3) return 0;
    if (z.phase !== 1 || !straight || z.flags.balloons <= 0) return damage;
    z.balloonLeft -= damage;
    if (z.balloonLeft <= 0) this.pop(z);
    return 0;
  },
  pop(z) {
    z.flags.balloons--;
    z.balloonLeft = z.def.balloonHp;
    z.balloonT = z.def.balloonEvery;
    S.stats.balloonsPopped++;
  },
  stone(z) {
    const cast = cancelCast(z);
    if (z.phase !== 1 || z.flags.balloons <= 0) return cast;
    this.pop(z);
    return cast || 'balloon';
  },
  // knocked out? No: the sun rises
  refuse(z) {
    if (z.phase === 3) { cureZombie(z); return true; }
    if (z.phase === 1) this.onFoot(z);
    dawnBreaks(z);
    return true;
  }
};

// Day 30, the last part: it is light, the helicopter sprays, every stone is a dose of the vaccine. The Mayor's bar now
// shows the doses still needed.
function dawnBreaks(z) {
  cancelCast(z);
  z.phase = 3;
  z.speed = Math.min(z.def.speed3, (z.x - THROUGH_X) / CURE_TIME);
  z.hp = z.hpMax = z.def.doses;
  z.flags.cure = 0;
  S.curing = true;
  S.dawnAt = S.time;
  S.weather.night = false;
  S.hasteUntil = 0;
  for (const o of S.zombies) if (!zombieOut(o)) { putDown(o, 'stun'); o.stunUntil = Math.max(o.stunUntil, S.time + DAWN_PAUSE); }
  // the rest of the town comes for its dose, instead of those who still waited at the gate
  S.queue = planGroups(S.def.dawn || [], S.wave).map((q) => ({ kind: q.kind, lane: q.lane, wave: q.wave, t: S.time + q.at }));
  GameEvents.emit('bossPart', { z, part: 3 });
  GameEvents.emit('dawn', { z });
}
// From dawn on nobody but the Mayor bangs or breaks in: they walk up to the first post or to the door and wait there.
function comeForDose(z, dt) {
  const step = CURE_PACE * z.baseSpeed / z.def.speed * dt, flies = z.flags.balloon;
  z.flags.charge = false;
  setAct(z, flies ? 'fly' : 'walk', 0);
  if (z.x - step >= BARRICADE_X && (flies || !postInWay(z, step))) z.x -= step;
}
// A dose of the vaccine: one tap cures anybody but the Mayor. Every dose counts for the town, whoever gets it; with the
// last of them the Mayor and all the others are well.
function cureZombie(z) {
  if (zombieOut(z)) return;
  const mayor = S.zombies.find((o) => o.def.doses && !zombieOut(o));
  if (z !== mayor) becomeWell(z);
  if (!mayor) return;
  mayor.hp--;
  mayor.flags.cure = 1 - mayor.hp / mayor.def.doses;
  if (z === mayor) { z.hitAt = S.time; GameEvents.emit('dose', { z, left: z.hp }); }
  if (mayor.hp > 0) return;
  S.queue = [];
  for (const o of S.zombies.slice()) becomeWell(o);
}
function becomeWell(z) {
  if (zombieOut(z)) return;
  z.y = 0;
  z.flags.balloon = false;
  setAct(z, 'cured', KO_TIME);
  S.stats.cured++;
  bossGone(z);
  GameEvents.emit('cured', { z });
}
