'use strict';

// School Defence — the school: barricades, their repair, the lives (SPEC › The school).

function barricadeAt(lane) { return S.barricades[lane]; }

// health bought for one part: the Workshop makes it cheaper
function repairRate() { return REPAIR_HP / upgradeValue('repair', 1); }
// what one repair brings back: a broken barricade is first nailed up in a hurry, for a price that can be paid at such a
// moment; the next repair makes it whole
function repairGoal(b) { return b.broken ? b.hpMax * REBUILD_SHARE : b.hpMax; }
function repairPrice(lane) {
  const b = S.barricades[lane];
  return b ? Math.ceil((repairGoal(b) - b.hp) / repairRate() - 1e-9) : 0;
}

// repairs as much as the parts allow
function repair(lane) {
  if (!S || S.result) return refuse('The day is over');
  const b = S.barricades[lane];
  if (!b || !S.lanes.includes(lane)) return refuse('Nobody comes this way today');
  const price = repairPrice(lane);
  if (price <= 0) return refuse('This barricade is whole');
  if (S.parts < 1) return refuse('{n} parts short', { n: price });
  const spent = Math.min(price, S.parts);
  S.parts -= spent;
  b.hp = Math.min(repairGoal(b), b.hp + spent * repairRate());
  b.broken = false;
  S.stats.repairs++;
  GameEvents.emit('repair', { lane });
  return { ok: true, spent };
}

function damageBarricade(b, damage) {
  if (b.broken) return;
  b.hp = Math.max(0, b.hp - damage);
  if (b.hp <= 0) { b.broken = true; GameEvents.emit('barricadeBreak', { lane: b.lane }); }
}

// a share of the lost health comes back (a break, the Craft teacher)
function mendBarricade(b, share) {
  b.hp = Math.min(b.hpMax, b.hp + b.hpMax * share);
  if (b.hp > 0) b.broken = false;
}

// a zombie is inside: a life is lost, a boss takes them all; the mop sweeps the first one out,
// and the door is slammed as after a lost life: else the next one is in a second later
function zombieThrough(z) {
  z.gone = true;
  bossGone(z);
  if (S.mopLeft > 0 && !z.boss) { S.mopLeft--; GameEvents.emit('mop', { z }); slamDoor(z.lane); return; }
  S.stats.through[z.lane]++;
  S.lives = Math.max(0, S.lives - (z.guest ? GUEST_LIVES : z.boss ? S.lives : 1));
  GameEvents.emit('through', { z, lane: z.lane, lives: S.lives });
  if (S.lives > 0) slamDoor(z.lane);
}

// After a zombie got in the door is slammed: the others in the lane fly back and the barricade is half whole again. So a
// broken lane costs lives one by one and leaves time to mend it, instead of losing the day in a few seconds.
function slamDoor(lane) {
  const b = S.barricades[lane];
  b.hp = Math.max(b.hp, b.hpMax * SLAM_BARRICADE);
  b.broken = false;
  const hit = S.def.slam || (S.livesMax - S.lives <= S.diff.slamFull ? SLAM_HIT : SLAM_LATER);
  GameEvents.emit('slam', { lane });
  earnParts(Math.round((SLAM_PARTS + SLAM_PARTS_DAY * S.day) * S.diff.slamParts), lane, 0.5);
  for (const z of S.zombies.slice()) {
    if (zombieOut(z) || !inLane(z, lane) || z.x >= SLAM_REACH) continue;
    pushZombie(z, SLAM_PUSH);
    if (!z.boss) damageZombie(z, (z.hpMax + z.armourMax) * hit * 1.001, 'heavy', false);
  }
}
