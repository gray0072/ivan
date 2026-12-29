'use strict';

// School Defence — the posts of days 16–24 (SPEC › Posts) and the masteries that do something of their own (SPEC › Levels
// and masteries); those that only change numbers are in data/posts.js. All numbers are there.
//
// POST_ACTS.<act>(post, stats)       like in sim/posts.js: when it is ready
// POST_RUNS.<act>(post, stats, dt)   every step, with its own clocks (the drones)
// POST_SKILLS['<post>.<mastery>'] = { every: the field with the seconds, act(post, stats) → true when it did something }

// ── the Static Generator: from the first zombie to the nearest ones around, in any lane ──
POST_ACTS.zap = (post, stats) => {
  let z = firstTarget(post, stats, (t) => inLane(t, post.lane)) || firstTarget(post, stats, (t) => laneGap(t, post.lane) === 1);
  if (!z) return false;
  const hit = [];
  while (z && hit.length < stats.jumps) {
    hit.push(z);
    let next = null, near = stats.jumpRange + 1e-9;
    for (const o of S.zombies) {
      if (zombieOut(o) || o.x > TARGET_X || hit.includes(o)) continue;
      const d = Math.hypot(o.x - z.x, laneGap(o, z.lane));
      if (d <= near) { near = d; next = o; }
    }
    z = next;
  }
  post.shotAt = S.time;
  const points = [{ lane: post.lane, x: post.col + 0.5, y: 0.8 }, ...hit.map((o) => ({ lane: o.lane, x: o.x, y: o.y + 0.4 }))];
  GameEvents.emit('zap', { post, points });
  hit.forEach((o, i) => damageZombie(o, stats.damage * Math.pow(stats.jumpKeep, i) * (isWet(o) ? stats.wetFactor : 1), 'zap', false));
  return true;
};

// ── the School Band: a wave of sound in three lanes, at flying ones too. Whoever was pushed holds its ears for a while ──
POST_ACTS.wave = (post, stats) => {
  const x = post.col + 0.5;
  const list = S.zombies.filter((z) => !zombieOut(z) && laneGap(z, post.lane) <= stats.sides && z.x >= x - 0.5 && z.x <= x + stats.range);
  if (!list.some(canAim)) return false;
  post.shotAt = S.time;
  const zone = addZone('wave', post.lane, x, stats.range, 0.7);
  GameEvents.emit('shoot', { post, shot: { id: zone.id, kind: 'note', lane: post.lane, x, y: 0.5, tx: x + stats.range, tlane: post.lane, t: 0, T: 0.7, from: post.id } });
  for (const z of list) {
    damageZombie(z, stats.damage, 'wave', false);
    if (zombieOut(z) || z.pushedUntil > S.time) continue;
    z.pushedUntil = S.time + PUSH_IMMUNE;
    if (stats.stun) stunZombie(z, stats.stun); else pushZombie(z, stats.push);
  }
  return true;
};

// ── the Foam Volcano: once a second everything in the jet ──
function inJet(post, stats) {
  const x = post.col + 0.5;
  return S.zombies.filter((z) => !zombieOut(z) && !isAloft(z) && inLane(z, post.lane) && z.x >= x - 0.5 && z.x <= x + stats.range);
}
POST_ACTS.jet = (post, stats) => {
  const list = inJet(post, stats);
  if (!list.some(canAim)) return false;
  const x = post.col + 0.5, last = 1 / stats.rate;
  post.shotAt = S.time;
  addZone('foam', post.lane, x + stats.range / 2, stats.range / 2, last);
  GameEvents.emit('shoot', { post, shot: { id: S.nextId++, kind: 'foam', lane: post.lane, x, y: 0.5, tx: x + stats.range, tlane: post.lane, t: 0, T: last, from: post.id } });
  for (const z of list) {
    if (!z.def.rubber) { z.foamSlow = stats.foamSlow; z.foamUntil = S.time + last + FOAM_LEFT; }
    damageZombie(z, stats.damage, 'splash', false);
  }
  return true;
};

// ── the Drone Pad: post.drones = [{ lane, x, cd }], lane between two lanes while it flies ──
// It carries its own lamp: it finds zombies in the dark too. Two drones take different zombies.
const droneReach = (post, stats) => Math.min(TARGET_X, post.col + 0.5 + stats.range);
function droneTarget(post, stats, taken) {
  let best = null;
  for (const z of S.zombies) {
    if (zombieOut(z) || z.x > droneReach(post, stats) || laneGap(z, post.lane) > stats.sides || taken.includes(z)) continue;
    if (!best || z.x < best.x) best = z;
  }
  return best;
}
const POST_RUNS = {
  drone(post, stats, dt) {
    if (!post.drones) post.drones = [];
    while (post.drones.length < stats.drones) post.drones.push({ lane: post.lane, x: post.col + 0.5, cd: 0.5 * post.drones.length });
    const taken = [];
    for (const d of post.drones) {
      const z = droneTarget(post, stats, taken) || (taken.length ? taken[0] : null);
      if (z) taken.push(z);
      const toLane = z ? z.lane : post.lane, toX = z ? z.x : post.col + 0.5, far = Math.hypot(toX - d.x, toLane - d.lane), go = Math.min(far, DRONE_SPEED * dt);
      if (far > 1e-6) { d.x += (toX - d.x) * go / far; d.lane += (toLane - d.lane) * go / far; }
      d.cd = Math.max(0, d.cd - dt);
      if (!z || d.cd > 0 || far > DRONE_NEAR) continue;
      d.cd = 1 / stats.rate;
      postShoots(post, addShot(stats.shot, z.lane, d.x, z.lane, z.x, DRONE_DROP, { from: post.id, y: 1.4, damage: stats.damage, hit: stats.kind, wet: stats.wet, zombieId: z.id }));
    }
  }
};

// ── masteries ──

const POST_SKILLS = {
  // the Springboard: the one that bangs on it flies back
  'desk.b': { every: 'throwEvery', act(post, stats) {
    const z = S.zombies.find((o) => o.act === 'bang' && !o.boss && !zombieOut(o) && inLane(o, post.lane) && Math.abs(o.x - (post.col + 1)) < 0.15);
    if (z) pushZombie(z, stats.throwBack);
    return !!z;
  } },
  // the Super glue: the one on it stays; a cart and a charge first
  'soap.b': { every: 'glueEvery', act(post, stats) {
    const list = S.zombies.filter((o) => !zombieOut(o) && !o.boss && !o.def.rubber && !isFlying(o) && inLane(o, post.lane) && Math.floor(o.x) === post.col && o.heldUntil <= S.time);
    const z = list.find((o) => o.flags.cart || o.flags.charge) || list[0];
    if (!z) return false;
    if (z.flags.cart) breakArmour(z);
    addZone('glue', post.lane, z.x, 0.5, stats.glue);
    return holdZombie(z, stats.glue, 'glued');
  } },
  // the Football cannon: a football between the tennis balls
  'tennis.a': { every: 'ballEvery', act(post, stats) {
    if (!straightTarget(post.lane, post.col + 0.5, stats.range)) return false;
    shootStraight(post, 'football', post.lane, stats, { damage: stats.ballDamage, hit: 'heavy', push: stats.ballPush });
    return true;
  } },
  // the Magnet: a bucket, a helmet or a sign flies to it; of the Digger's bucket a piece
  'static.b': { every: 'magnetEvery', act(post, stats) {
    const x = post.col + 0.5;
    const z = S.zombies.find((o) => !zombieOut(o) && o.armour > 0 && !o.flags.cart && Math.hypot(o.x - x, laneGap(o, post.lane)) <= stats.magnetRange);
    if (!z) return false;
    if (z.boss && z.armour > stats.magnetBoss) z.armour -= stats.magnetBoss; else breakArmour(z);
    GameEvents.emit('magnet', { post, z });
    return true;
  } },
  // the Net of the drone: the healthiest one in its lanes
  'drone.b': { every: 'netEvery', act(post, stats) {
    let best = null;
    for (const z of S.zombies) {
      if (zombieOut(z) || z.boss || z.heldUntil > S.time || z.x > droneReach(post, stats) || laneGap(z, post.lane) > stats.sides) continue;
      if (!best || z.hp + z.armour > best.hp + best.armour) best = z;
    }
    if (!best) return false;
    const d = post.drones && post.drones[0] || { lane: post.lane, x: post.col + 0.5 };
    postShoots(post, addShot('net', best.lane, d.x, best.lane, best.x, DRONE_DROP, { from: post.id, y: 1.4, damage: 0, zombieId: best.id, net: stats.net }));
    return true;
  } },
  // the Cola geyser
  'foam.a': { every: 'burstEvery', act(post, stats) {
    const list = inJet(post, stats);
    if (!list.some(canAim)) return false;
    addZone('cola', post.lane, post.col + 0.5 + stats.range / 2, stats.range / 2, 0.8);
    for (const z of list) damageZombie(z, stats.burstDamage, 'splash', false);
    return true;
  } }
};
function skillEvery(post) {
  const skill = POST_SKILLS[post.kind + '.' + post.mastery];
  return skill ? postStats(post.kind, post.level, post.mastery)[skill.every] : 0;
}
function stepSkill(post, stats, dt) {
  const skill = POST_SKILLS[post.kind + '.' + post.mastery];
  if (!skill) return;
  post.skillCd = Math.max(0, post.skillCd - dt);
  if (post.skillCd > 0 || !skill.act(post, stats)) return;
  post.skillCd = stats[skill.every];
  post.skillAt = S.time;
  GameEvents.emit('skill', { post, mastery: post.mastery });
}
// the dust of the Eraser cloud: whoever coughs cannot bang
function coughAt(lane, x, time) {
  addZone('dust', lane, x, COUGH_R, 1);
  for (const z of S.zombies) {
    if (zombieOut(z) || !inLane(z, lane) || Math.abs(z.x - x) > COUGH_R || isAloft(z)) continue;
    z.coughUntil = S.time + time;
    z.flags.cough = true;
  }
}
